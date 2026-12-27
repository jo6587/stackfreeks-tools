// 서버 이전 도구(tools/vps-migration-checklist)가 만드는 명령이 옮겨 온 파일(PHP 원문, .env, .git)을 밖에 보여 주지 않는지 확인한다.
//   node scripts/check_vps_php.js [index.html 경로]
// 1) 모든 구성: 파일을 보내기 전에 새 웹 서버를 닫는지, 여는 줄은 확인(webtry) 뒤에만 있는지, 되살리기는 열지 않는지, 되살린 뒤 3단계를 다시 끝내기 전에 4단계가 막히는지
// 2) 가짜 명령과 가짜 응답(원문/정상/502/시험 못 함)으로 그 단계를 실제로 돌려, 정상일 때만 웹 서버를 켜는지
// 3) 앱·컨테이너가 되풀이해 죽거나, 서비스가 mask이거나, 사이트가 5xx일 때 이름·주소를 대고 멈추는지(옛 서버도 5xx였으면 알리기만), 마지막 복사가 덜 끝났거나 볼륨 파일이 빠졌으면 멈추는지
// 4) 모든 구성의 명령을 bash -i로 읽어도 바뀌지 않는지(붙여 넣을 때 ! 와 탭)
// 5) 닫혀 있다고 말할 때 재부팅 뒤에도 닫혀 있는지(enabled가 남지 않는지), 다시 보낼 때도 먼저 닫는지, 되살린 뒤 전처럼 켜는 명령이 맞는지
// 6) 비밀번호 앞뒤 빈칸·탭·역슬래시·한글이 그대로 가는지, 아무 비밀번호나 되는 계정이면 됐다고 하지 않는지, 틀리게 넣은 비밀번호가 다시 넣으면 바뀌는지
// 7) 3b를 빼먹으면 4단계가 파일 이름을 대고 멈추는지, 같은 초에 두 번 하거나 사본을 뜨다 끊겨도 첫 사본이 남는지, 막힌 단계가 상태를 바꾸지 않는지
// 8) 옛 서버에서는 안 보이던 PHP 코드가 새 서버에서 글로 보이면(짧은 태그, PHP로 안 돌리는 확장자 등) 여는 줄보다 먼저 파일 이름을 대고 멈추는지, 옛 서버도 그랬으면 알리기만 하는지, 코드로 치는 것이 맞는지(<?xml은 아님)
// 9) 폴더 밖을 가리키는 링크, 로그인 계정의 .ssh, 없는 DEFINER 사용자, 새 서버에서 안 켜질 컨테이너를 이름을 대고 알리거나 멈추는지, 되돌릴 때 손으로 멈춘 컨테이너를 켜는지
// 10) 비밀번호를 명령 인자로 넘기지 않는지(ps에 보인다)
// 네트워크·Docker·새 패키지 없이 Linux와 Windows Git Bash에서 돈다.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { spawn } = require('child_process');
const page = process.argv[2] || path.join(__dirname, '..', 'tools', 'vps-migration-checklist', 'index.html');
const html = fs.readFileSync(page, 'utf8').replace(/\r\n/g, '\n');
const a = html.indexOf('function check(o)'), z = html.indexOf('// ─── Draw ───');
if (a < 0 || z < a) { console.log('FAIL 페이지에서 명령을 만드는 부분을 찾지 못했어요'); process.exit(1); }
const REDO = (html.match(/const REDO = .*/) || [''])[0];
const api = vm.runInNewContext(`const ko=()=>false,L=(en)=>en,sfT=k=>k,BASE={},ICON={php:1,ssl:1,pg:1,redis:1,docker:1,node:1,cron:1},done=new Set();let plan=[];${html.slice(a, z)}
;({check,blocks,guarded,plan:o=>plan=build(o),script,markdown})`, {});
let bad = 0, n = 0;
const fail = m => { bad++; if (bad <= 25) console.log('FAIL ' + m); };

const SVC = ['ssl', 'pg', 'redis', 'docker', 'node', 'cron'], REST = ['fw', 'keys', 'home', 'backup'];
const conf = (web, sql, on, user = 'root', php = true) => {
  const o = { domain: 'shop.test', oldip: '203.0.113.10', newip: '203.0.113.20', user, port: '22', site: '/var/www/site', app: '/srv/app', db: 'shop', dbuser: 'shop_user', pgdb: 'crm', web, sql };
  [...SVC, ...REST].forEach(k => o[k] = on.includes(k)); o.php = php; o.hasSite = !!web || php; o.hasApp = o.docker || o.node; o.live = !!(php || sql || o.pg || o.redis || o.docker || o.node); return o;
};

// ── 1) 글로 보기
const texts = new Set();
for (const web of ['nginx', 'apache', '']) for (const sql of ['', 'mysql', 'mariadb']) for (let m = 0; m < 1 << SVC.length; m++) for (const php of [true, false]) {
  const o = conf(web, sql, SVC.filter((_, i) => m >> i & 1).concat((m ^ m >> 1) & 1 ? REST : []), m % 2 ? 'ubuntu' : 'root', php), who = [web || 'no web', php ? 'php' : '', sql, ...SVC.filter(k => o[k])].filter(Boolean).join('+');
  if (!web && !php && !sql && !(m & 31)) continue;
  if (Object.keys(api.check(o)).length) { fail(who + ': 구성이 거절됐어요'); continue; }
  const plan = api.plan(o), all = plan.flatMap(s => s.steps), restore = all.find(x => x.id === 'restore'), webd = web === 'apache' ? 'apache2' : 'nginx'; n++;
  if (restore && !restore.cmd.includes('redo3') || web && !restore || web && !/\[web\]/.test(restore.cmd)) fail(who + ': undo3가 "3단계를 다시 해야 함"을 남기지 않아요');
  if (restore) plan.find(s => s.id === 'switch').steps.filter(x => x.cmd && !x.back && (x.at === 'new' || x.at === 'old') && x.id !== 'cron').forEach(x => {
    const g = api.guarded({ at: x.at, steps: [x] }, o, 'x').split('\n\n# ')[0];
    if (!g.includes('redo3')) fail(`${who}: ${x.no} ${x.id}가 undo3 뒤에도 막히지 않아요`);
  });
  // ssh -n은 표준 입력을 버려서, 뒤에 붙인 목록이 빈 파일이 된다
  all.forEach(x => (x.cmd || '').split('\n').forEach(l => { if (/\bssh\b.* -n .*<< 'END'/.test(l)) fail(`${who}: ${x.id}가 ssh -n에 내용을 넣어요`); }));
  const s2 = all.find(x => x.id === 'send2'); if (s2) { const l = (s2.cmd.match(/\/last'" << 'END'\n([\s\S]*?)END\n/) || [])[1], need = plan.find(s => s.id === 'switch').steps, end = need.findIndex(x => x.id === 'startnew');
    if (l === undefined || need.slice(0, end).some(x => !x.back && x.at === 'new' && !l.includes(`[${x.id}]`))) fail(who + ': 마지막 복사에 남은 단계 목록이 없어요'); }
  // 대화형 bash는 ! 뒤에 글자가 붙으면 앞서 친 명령으로 바꾸고, 탭은 이름 채우기로 읽는다
  for (const s of plan) for (const b of api.blocks(s)) { const x = api.guarded(b, o, 'x') || b.steps.map(y => y.cmd).join('\n'); if (!x) continue; const h = x.match(/![^\s=]|\t/);
    if (h) fail(`${who}: 붙여 넣으면 바뀌는 줄이 있어요(${b.steps.map(y => y.id)}): ${x.slice(Math.max(0, h.index - 60), h.index + 40).replace(/\n/g, ' ')}`); }
  for (const x of all.filter(x => x.cmd)) {
    if (/before-move\/(pm2-list-)?\$\(date/.test(x.cmd.replace(/mktemp "[^"]*"/g, ''))) fail(`${who}: ${x.id}의 사본 이름이 같은 초에 겹쳐요`);
    if (/\b(mysql|mysqldump|mariadb)\b[^\n|]* (-p\S|--password=|-e "[^"]*IDENTIFIED BY)|\bPGPASSWORD=|docker run[^\n]* -e |redis-cli[^\n]* -a /.test(x.cmd)) fail(`${who}: ${x.id}가 비밀번호를 명령 인자로 넘겨요`);
    if (/(?<!IFS= )read (-r [a-z]; do|-rsp)/.test(x.cmd)) fail(`${who}: ${x.id}가 앞뒤 빈칸을 잘라 읽어요`);
    if (x.at === 'old') { const g = api.guarded({ at: 'old', steps: [x], back: x.back }, o, 'x').split('\n\n# ')[0]; if (/\brm |touch /.test(g)) fail(`${who}: ${x.id}가 막힐지 정하기도 전에 새 서버의 상태를 바꿔요`); }
  }
  // 2026-12-28: 목록에 없는 DB, 순서를 어긴 블록, 비밀번호보다 덤프 먼저, 예약 이벤트
  { const C = id => (all.find(x => x.id === id) || { cmd: '' }).cmd, at = (t, k) => { const i = t.indexOf(k); return i < 0 ? 1e9 : i; }, pre = id => { const x = all.find(y => y.id === id); return api.guarded({ at: x.at, steps: [x] }, o, 'x').split('\n\n# ')[0]; };
    if (o.sql || o.pg) { if (at(C('collect'), 'not in your list') > at(C('collect'), 'rsync -a') || at(C('fresh'), 'not in your list') === 1e9) fail(who + ': 목록에 없는 데이터베이스를 복사하기 전에 말하지 않아요'); }
    if (!/settings\.sum \] \|\|.*Run block 3a/.test(pre('fresh')) || !/settings\.sum \] \|\|.*Run block 3a/.test(pre('send2')) || !/ \] \|\|.*Run block 3a on the old server first/.test(pre('boot'))) fail(who + ': 순서를 어겼을 때 먼저 할 블록을 말하지 않아요');
    const no = all.find(x => x.id === 'startnew').note; if (!o.web && !o.hasApp && /site does not answer|사이트가 답하지/.test(no)) fail(who + ': 하지 않는 사이트 응답 검사를 한다고 적었어요');
    if (o.sql) { const ids = all.map(x => x.id); if (ids.indexOf('sums1') > ids.indexOf('dbuser') || at(C('dbuser'), 'sha256sum --status -c') > at(C('dbuser'), 'read -rsp')) fail(who + ': 덤프를 보기 전에 비밀번호를 바꿔요');
      if (!/event_scheduler = ON/.test(C('startnew')) || !/systemctl restart/.test(C('startnew')) || !/event_scheduler/.test(C('boot')) || !/event_scheduler/.test(no)) fail(who + ': 예약 이벤트가 안 도는 것을 말하지 않아요');
      if (all.some(x => x.at === 'new' && /SET GLOBAL event_scheduler|^\s*(printf|cat)[^\n]*zz-event/m.test((x.cmd || '').replace(/echo "[^"]*"/g, '')))) fail(who + ': 새 서버의 event_scheduler를 말없이 바꿔요');
      if (m % 8 === 0 && [api.script(o), api.markdown(o)].some(t => !t.includes('m_safe_ev') || !/event_scheduler = ON/.test(t))) fail(who + ': 받는 파일에 예약 이벤트가 없어요'); } }
  for (const id of ['fresh', 'startnew']) if (!all.find(x => x.id === id).cmd.includes('LATE=')) fail(`${who}: ${id}가 3b를 빼먹었는지 보지 않아요`);
  if (SVC.filter(k => o[k]).length < 2 || SVC.every(k => o[k])) all.filter(x => x.cmd && x.at !== 'dns').forEach(x => texts.add(x.cmd));
  { const S = id => all.find(s => s.id === id), T = id => { const x = S(id); return x ? (Array.isArray(x.cmd) ? x.cmd.join('\n') : x.cmd) : ''; }; if (S('back')) { if (!/touch \S*old-off/.test(T('stop')) || !/touch \S*old-off/.test(T('stopold'))) fail(`${who}: 옛 서버를 끈 것을 적지 않아요`); if (!/^if \[ -e \S*old-off \]; then echo "STOP/.test(T('collect'))) fail(`${who}: 꺼진 옛 서버에서 첫 복사를 해요`); if (!/rm -f [^\n]*old-off/.test(T('back'))) fail(`${who}: undo2가 표시를 안 지워요`); } }
  // 폴더를 옮기는 모든 구성: 첫 복사와 마지막 복사 앞에서 링크를 보고, .ssh를 통째로 빼지 않는다
  if (o.hasSite || o.hasApp) for (const [id, b] of [['links', 'send1'], ['fresh', 'send2']]) { const i = all.findIndex(x => x.id === id), j = all.findIndex(x => x.id === b); if (i < 0 || i > j || !/outside\(\)/.test(all[i].cmd) || /--exclude=\.ssh/.test(all[j].cmd)) fail(`${who}: ${b} 앞에서 폴더 밖을 가리키는 링크를 찾지 않거나 .ssh를 말없이 빼요`); }
  for (const x of all) if (/^dump/.test(x.id) && !/STOP: the dump of/.test(x.cmd)) fail(`${who}: ${x.id}가 끊긴 덤프를 말하지 않아요`);
  if (o.docker) for (const [id, re] of [['clash', /project_name|same Docker Compose project name/], ['unvol', /same Docker Compose project name/], ['backnew', /\$\(rival\)/], ['scan', /containers run here/], ['fresh', /containers run here/], ['compose', /\$\(here 1\)/], ['startnew', /\$\(here\)/], ['back', /docker start/]]) if (!re.test((all.find(x => x.id === id) || { cmd: '' }).cmd)) fail(`${who}: ${id}가 옛 서버에서 돌던 컨테이너를 보지 않아요`);
  if (sql && !['insql1', 'insql2'].every(id => /error 1449/.test(all.find(x => x.id === id).cmd))) fail(who + ': 데이터를 넣은 뒤 DEFINER 사용자가 있는지 보지 않아요');
  if (!web) continue;
  if (!all.find(x => x.id === 'web').cmd.includes('redo3')) fail(who + ': 웹 설정 단계가 끝난 것을 지우지 않아요');
  // 새 서버에서 웹 서버를 켜는 줄: 그 단계 안에서 먼저 webtry를 부르고, 결과를 본 뒤여야 한다
  const on = new RegExp(`systemctl (--now )?(enable --now|start|restart|reload|reload-or-restart)( --now)? ("?\\$|\\S+ )*${webd}\\b|for u in [^;]*\\b${webd}\\b[^;]*; do systemctl enable --now`);
  all.filter(x => x.at === 'new' && x.cmd).forEach(x => {
    const l = x.cmd.split('\n').map(s => s.replace(/echo "[^"]*"/g, 'echo')), i = l.findIndex(s => on.test(s)), t = l.indexOf('webtry');
    if (i >= 0 && !(t >= 0 && t < i && l.slice(t, i + 1).some(s => /"\$R"/.test(s)))) fail(`${who}: ${x.no || 'undo'} ${x.id}가 PHP 확인 없이 웹 서버를 켜요: ${l[i].slice(0, 90)}`);
    if (i >= 0 && !l.slice(0, i).some(s => /see\.sh new .*exit 1/.test(s))) fail(`${who}: ${x.no || 'undo'} ${x.id}가 글로 보일 PHP 파일을 안 보고 웹 서버를 켜요`);
  });
  const s1 = all.find(x => x.id === 'send1').cmd, shut = s1.search(/^if \[ "\$1" = before \]; then\n  ON=.*\n  was .*systemctl disable --now/m), call = s1.search(/files\.sh before/), first = s1.search(/^\s*rsync .*(\/var\/www\/site\/|\/srv\/app\/|"\$p") \S+:\//m);
  if (shut < 0 || call < shut || first < call) fail(who + ': 파일을 보내기 전에 새 웹 서버를 닫지 않아요');
  if (restore.cmd.split('\n').some(s => on.test(s.replace(/echo "[^"]*"/g, 'echo')))) fail(who + ': 되살리기가 예전 설정으로 웹 서버를 열어요');
  // 새 서버의 웹 서버를 stop만 하면 재부팅 때 열린다
  all.filter(x => x.at === 'new' && x.cmd).forEach(x => { if (new RegExp(`systemctl stop ${webd}\\b`).test(x.cmd)) fail(`${who}: ${x.no || 'undo'} ${x.id}가 웹 서버를 끄기만 해서 재부팅하면 열려요`); });
  // 받는 파일(.sh, .md)에도 같은 확인이 들어 있어야 한다
  if (m % 8 === 0) for (const [k, t] of [['.sh', api.script(o)], ['.md', api.markdown(o)]]) if ((t.match(/^webtry$/mg) || []).length < 2) fail(`${who}: ${k}에 확인이 빠졌어요`);
}
console.log(`구성 ${n}개를 봤어요. 어긋난 것 ${bad} (${Math.round(process.uptime())}초)`);

// ── 2) 가짜 서버에서 돌려 보기
const BASH = process.env.BASH_BIN || (process.platform === 'win32' ? ['C:/Program Files/Git/bin/bash.exe', 'C:/Program Files (x86)/Git/bin/bash.exe'].find(fs.existsSync) : 'bash');
const FAKE = String.raw`
log() { echo "$*" >> "$X/log"; }
id() { echo 0; }; hostname() { echo 203.0.113.20; }; sleep() { if [ "$1" = 10 ]; then : > "$X/slept"; fi; }; ip() { :; }; mount() { :; }; rsync() { :; }; a2enmod() { :; }; a2dismod() { :; }; install() { mkdir -p "${'$'}{@: -1}"; }
readlink() { echo "net$INSIDE"; }
ssh() { bash -c "${'$'}{@: -1}"; }; crontab() { :; }; mkdir() { if [ "$1" = -m ]; then shift 2; fi; command mkdir "$@"; }; mv() { if [ "$1" = -T ]; then shift; fi; command mv "$@"; }
date() { if [ -e "$X/clock" ]; then echo 2026-12-24-061500; else command date "$@"; fi; }
mysqldump() { if [ "$SAY" = cut ]; then head -c 2 "$X/db"; kill -9 $BASHPID; fi; cat "$X/db" 2>/dev/null; }
unshare() { if [ "$SAY" = closed ]; then echo "unshare: Operation not permitted" >&2; return 1; fi; case "$*" in *"see.sh in"*) cat "$X/seen" 2>/dev/null || echo 'done 1'; return;; esac; while [ "$1" != bash ]; do shift; done; INSIDE=1 "$@"; }
conf() { printf 'server { listen 80; server_name shop.test; root %s; }\n' "$X/var/www/site"; }
nginx() { case "$1" in -T) conf;; -t) :;; *) log "inside:$INSIDE nginx";; esac; }
apache2() { log "inside:$INSIDE apache2"; }; apache2ctl() { :; }
ss() { echo "LISTEN 0 511 0.0.0.0:80 0.0.0.0:* users:((\"$WEBD\",pid=9,fd=6))"; echo 'LISTEN 0 511 0.0.0.0:3000 0.0.0.0:* users:(("node",pid=8,fd=6))'; }
tick() { local n=0; if [ "$DOWN" = "$1" ]; then n=$(cat "$X/tick" 2>/dev/null || echo 0); echo $((n + 1)) > "$X/tick"; fi; if [ "$DOWN" = "$1-late" ] && [ -e "$X/up" ]; then n=9; fi; echo "$n"; }
pm2() { if [ "$1" = jlist ]; then echo "[{\"name\":\"crm\",\"pm_id\":0,\"pm2_env\":{\"status\":\"online\",\"restart_time\":$(tick app-loop),\"pm_uptime\":1}}]"; fi; }
pol() { if [ -e "$X/dk-no" ]; then echo no; else echo always; fi; }; run() { if [ -e "$X/dk-off" ]; then echo false; else echo true; fi; }
docker() { case "$*" in *working_dir*) :;; "update --restart=no"*) : > "$X/dk-no";; "stop c1"*) : > "$X/dk-off";; *".Mounts"*) if [ -e "$X/dk" ]; then echo "$X/srv/app/html"; fi;; *"{{or "*) echo "/other $(pol) $(run)";; *"RestartPolicy"*) echo "$(run) $(pol)";; *"ps -aq"*) echo c1;; inspect*RestartCount*) echo "container:/shop-web-1 $(tick box-loop) x";; inspect*) echo "/shop-web-1 running 0";; esac; }
xargs() { case "$*" in *docker*) cat > /dev/null; while [ "$1" != docker ]; do shift; done; "$@" c1;; *) command xargs "$@";; esac; }
mysql() { case "$*" in *"-u shop_user"*) if [ -e "$X/stale" ]; then return 1; fi; [ -e "$X/anypw" ] || [ "$MYSQL_PWD" = "$(cat "$X/realpw"; echo .)" ] || [ "$MYSQL_PWD." = "$(cat "$X/realpw"; echo .)" ];; *"BINARY TRIM"*) cat "$X/nodef" 2>/dev/null || :;; *"IDENTIFIED BY"*) echo "$*" >> "$X/argpw"; pwsql "$2";; *"SHOW CREATE USER"*) echo "CREATE USER shop_user";; *"COUNT(*) FROM mysql.user"*) if [ -e "$X/stale" ]; then echo 1; else echo 0; fi;; *"SHOW DATABASES"*) if [ -e "$X/db" ]; then echo shop; fi;; *information_schema*) :;; "") local I; I=$(cat; echo .); case "$I" in *"IDENTIFIED BY"*) pwsql "${'$'}{I%.}";; *) if [ -e "$X/db" ]; then printf %s "${'$'}{I%.}" > "$X/db"; else printf %s "${'$'}{I%.}"; fi;; esac;; esac; }
pwsql() { printf '%s\n' "$1" >> "$X/sql"; case "$1" in ALTER*) rm -f "$X/stale";; esac; }
getent() { printf 'root:x:0:0::/root:/bin/bash\n'; if [ -n "$HOMES_AT" ]; then echo "dep:x:1500:1500::$HOMES_AT:/bin/bash"; fi; }
psql() { :; }; pg_dumpall() { :; }; pg_restore() { cat; }; runuser() { [ "$DOWN" != postgresql ]; }
php() { case "$*" in *function_exists*) [ "$SAY" != nophp ];; esac; }
curl() { local o=/dev/null w= u= f k= y; while [ $# -gt 0 ]; do case "$1" in -o) o=$2; shift;; -w) w=$2; shift;; -K) k=$2; shift;; -m|--connect-to) shift;; -*) :;; *) u=$1;; esac; shift; done
  f="$X/var/www/site/${'$'}{u##*/}"; local c=200
  case "$SAY" in raw) if [ -f "$f" ]; then cat "$f" > "$o"; else c=403; echo no > "$o"; fi;; 502) c=502; echo bad > "$o";; 500) case "$u" in *sf-move-*) printf 42-ok > "$o";; *) c=500; echo err > "$o";; esac;; *) case "$u" in *sf-move-*) printf 42-ok > "$o";; *) echo hello > "$o";; esac;; esac
  case "$u:$SAY" in *:3000/:port500) c=500;; esac; if [ "$DOWN" = site-soon ] && [ -e "$X/slept" ]; then c=502; fi
  case "$w" in *redirect*) echo "$c ";; *) echo "$c";; esac; }
systemctl() { local a="$*"; case "$DOWN:$a" in "unit-soon:is-active -q php8.3-fpm"*) [ ! -e "$X/slept" ]; return;; esac; case "$a" in "is-enabled $WEBD") if [ -e "$X/en" ]; then echo enabled; else echo disabled; return 1; fi; return;; "is-active $WEBD") if [ -e "$X/up" ]; then echo active; else echo inactive; return 3; fi; return;; "is-enabled -q $WEBD") [ -e "$X/en" ]; return;; "is-enabled -q docker") return 0;; "is-enabled -q "*) [ "$SAY" = other-on ]; return;; esac; if [ -n "$DOWN" ]; then case "$a" in *" $DOWN"|*" $DOWN.service") return 1;; esac; fi; case "$a" in list-unit-files*) if [ "$SAY" = modphp ]; then return 1; fi; echo "php8.3-fpm.service enabled enabled";; "is-active -q $WEBD") [ -e "$X/up" ];; "is-active -q "nginx|"is-active -q "apache2|"is-active -q caddy"|"is-active -q lighttpd") [ "$SAY" = other ];; is-active*|is-enabled*) :;;
  *"$WEBD"*) case "$a" in "disable --now"*) rm -f "$X/up" "$X/en";; disable*) rm -f "$X/en";; stop*) rm -f "$X/up";; "enable --now"*) : > "$X/en"; : > "$X/up"; log "OPEN $a";; enable*) : > "$X/en";; *) : > "$X/up"; log "OPEN $a";; esac;; esac; }
export -f php log id hostname sleep ip mount rsync a2enmod a2dismod install readlink unshare conf nginx apache2 apache2ctl ss curl systemctl tick pm2 docker xargs mysql psql runuser ssh crontab mv mkdir date mysqldump pol run pwsql getent
`;
const root = fs.mkdtempSync(path.join(process.platform === 'win32' ? os.tmpdir() : os.homedir(), 'vps-php-')) /* Linux의 /tmp는 도구가 옮기지 않는 자리라 홈에 만든다 */.replace(/\\/g, '/');
const posix = p => process.platform === 'win32' ? p.replace(/^([A-Za-z]):/, (_, d) => '/' + d.toLowerCase()) : p;
let k = 0;
const SEE = web => { const x = api.plan(conf(web, '', [])).flatMap(s => s.steps).find(x => x.id === 'see'); return x && x.cmd.match(/<< 'SEE'\n([\s\S]*?)\nSEE\n/)[1]; };
function fix(t, x) { return t.replace(/\/(root|run|srv\/app|var\/www)(?=[\/"\s;)]|$)/gm, (m, _p, i, s) => /[\w.}*]/.test(s[i - 1] || '') ? m : x + m).replace(/\/etc\/(hosts|nginx|apache2|php)\b/g, (m, _p, i, s) => /[\w.}*]/.test(s[i - 1] || '') ? m : x + m); }
function box(web) {
  const d = `${root}/${k++}`, w = web === 'apache' ? 'apache2' : 'nginx', put = (f, t) => { fs.mkdirSync(path.dirname(d + f), { recursive: true }); fs.writeFileSync(d + f, t); };
  put('/var/www/site/index.php', '<?php $db_password = "SECRET"; ?>\n'); put('/root/.server-move.state/last', ''); put(`/etc/${w}/${w}.conf`, 'x\n'); put('/etc/hosts', '127.0.0.1 localhost\n'); put('/etc/apache2/envvars', 'APACHE_RUN_DIR=$X/run/apache2; APACHE_LOCK_DIR=$X/run/lock\n');
  put('/etc/apache2/sites-enabled/shop.conf', `<VirtualHost *:80>\nServerName shop.test\nDocumentRoot ${posix(d)}/var/www/site\n</VirtualHost>\n`);
  put(`/root/move/etc/${w}/${w}.conf`, 'x\n'); ['web-need', 'web-dirs', 'web-copy'].forEach(f => put(`/root/move/${f}.txt`, '')); put('/root/move/site-code', '200\n'); put('/root/move/settings.sum', `a${'0'.repeat(63)}  etc/hosts\n`); put('/root/.ssh/id_move', ''); put('/root/move/db-mysql.sql', 'x\n'); put('/root/move/SHA256SUMS', '73cb3858a687a8494ca3323053016282f3dad39d42cf62ca4e79dda2aac7d9ac  db-mysql.sql\n'); put(`/root/before-move/2026-01-01-000000/${w}/${w}.conf`, 'x\n'); put('/run/x', ''); put('/root/move/definers-old.txt', ''); put('/root/move/pm2-run.txt', 'crm\n'); put('/root/.server-move.state/pm2-ours', 'crm\n'); const see = SEE(web); if (see) put('/root/move/see.sh', fix(see, posix(d))); put('/up', ''); put('/en', '');
  return d;
}
async function run(d, web, text, say, down = '', pre = '') {
  const x = posix(d), w = web === 'apache' ? 'apache2' : 'nginx';
  fs.writeFileSync(d + '/log', '');
  const t = fix(text.replace('for try in 1 2 3 4 5 6 7 8 9 10;', 'for try in 1 2;').replace('for s in http https; do : >', 'for s in http; do : >').replace(/^for i in 1 2 3; do sleep/gm, 'for i in 1 2; do sleep'), x);
  fs.writeFileSync(d + '/run.sh', `export X='${x}' SAY=${say} DOWN='${down}' WEBD=${w} INSIDE=\n${FAKE}\nmkdir -p "$X/root"; echo 'new shop.test 203.0.113.10 to 203.0.113.20' > "$X/root/.server-move"\n${pre}\n${t}\n`);
  const r = await new Promise(done => { const p = spawn(BASH, [d + '/run.sh'], { timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, MSYS_NO_PATHCONV: '1' } }); let stdout = '', stderr = '';
    p.stdout.on('data', b => stdout += b); p.stderr.on('data', b => stderr += b); p.on('error', e => done({ status: -1, stderr: String(e) })); p.on('close', status => done({ status, stdout, stderr })); }), log = fs.readFileSync(d + '/log', 'utf8');
  return { rc: r.status, out: (r.stdout || '') + (r.stderr || ''), opened: /^OPEN/m.test(log), up: fs.existsSync(d + '/up'), en: fs.existsSync(d + '/en'), inside: /^inside:1/m.test(log), left: fs.readdirSync(d + '/var/www/site').filter(f => /^sf-move/.test(f)) };
}
const want = (name, r, ok, re, mayOpen) => { n++; const e = [];
  if (ok ? r.rc !== 0 : r.rc === 0) e.push(`종료 코드 ${r.rc}`); if (!mayOpen && (r.opened !== ok || r.up !== ok)) e.push(r.up || r.opened ? '웹 서버를 열었어요' : '웹 서버가 안 열렸어요'); if (!ok && !mayOpen && r.en) e.push('재부팅하면 웹 서버가 열려요');
  if (re && !re.test(r.out)) e.push('이유를 말하지 않아요'); if (r.left.length) e.push('시험 파일이 남았어요: ' + r.left);
  if (e.length) { fail(`${name}: ${e.join(', ')}`); if (process.env.SHOW) console.log(r.out); } else console.log('  맞음 ' + name + ' → ' + ((r.out.match(/^(STOP|NOTE|PHP runs)[^\n]{0,110}/m) || ['연 상태'])[0])); };
const jobs = [], add = f => jobs.push(f);
const parts = o => { const steps = api.plan(o).flatMap(s => s.steps); return [steps, id => { const x = steps.find(s => s.id === id); return api.guarded({ at: x.at, back: x.back, steps: [x] }, o, id); }]; };
for (const web of ['nginx', 'apache']) {
  const [steps, g] = parts(conf(web, '', []));
  for (const id of ['web', 'startnew']) for (const [name, say, ok, re] of [['정상', 'ok', true], ...(web === 'apache' ? [['mod_php(FPM 없음)', 'modphp', true]] : []), ['원문', 'raw', false, /STOP: .*plain text/], ['502', '502', false, /STOP: .*502/], ['따로 시험할 수 없음', 'closed', false, /STOP: .*private/]])
    add(async () => want(`${web} ${id} ${name}`, await run(box(web), web, g(id), say), ok, re));
  // 새 서버와 옛 서버의 시험 결과를 견주기: [이름, 새 서버, 옛 서버(null = 모름), 통과?, 말]
  const row = (st, why, kind, f, ini = '') => [st, why, kind, f, ini].join('\t'), INI = '/etc/php/8.3/fpm/php.ini';
  for (const id of ['web', 'startnew']) for (const [name, now, was, ok, re, extra] of [
    ['짧은 태그가 새 서버에서만 글로', [row('text', 'S', 'S', 'config.php', INI), row('ok', '', 'F', 'index.php')], [row('ok', '', 'S', 'config.php'), row('ok', '', 'F', 'index.php')], false, /STOP: \w+ would show the code[\s\S]*\/config\.php\n[\s\S]*short_open_tag = On in \S*\/etc\/php\/8\.3\/fpm\/php\.ini/],
    ['.inc가 새 서버에서만 글로', [row('text', 'r', 'F', 'inc/db.inc')], [row('ok', '', 'F', 'inc/db.inc')], false, /STOP: \w+ would show the code[\s\S]*\/inc\/db\.inc\n[\s\S]*PHP does not run for these here: \.inc\./],
    ['낯선 확장자가 새 서버에서만 글로', [row('text', 'r', 'F', 'a.shop')], [row('ok', '', 'F', 'a.shop')], false, /STOP: \w+ would show the code[\s\S]*\/a\.shop\n/],
    ['첫 복사 뒤 옛 서버에 생긴 파일이 글로', [row('text', 'S', 'S', 'new.php', INI)], [row('ok', '', 'S', 'config.php')], false, /STOP: \w+ would show the code[\s\S]*\/new\.php\n/],
    ['옛 서버에서도 글로 보이던 백업', [row('text', 'r', 'F', 'config.php.bak'), row('ok', '', 'F', 'index.php')], [row('text', 'r', 'F', 'config.php.bak'), row('ok', '', 'F', 'index.php')], true, /NOTE: anyone can read the PHP code[\s\S]*\/config\.php\.bak\n/],
    ['옛 서버 결과를 모르는데 .php가 글로', [row('text', 'S', 'S', 'config.php', INI)], null, false, /STOP: \w+ would show the code[\s\S]*not known/],
    ['글로 보이는 것을 받아들임', [row('text', 'r', 'F', 'a.inc')], [row('ok', '', 'F', 'a.inc')], true, /PHP runs here/, 'a.inc'],
    ['글로 보이는 것 없음', [row('ok', '', 'S', 'config.php', INI)], [row('ok', '', 'S', 'config.php')], true, /None shows its code here/],
    ['시험이 끝까지 못 감', null, [row('ok', '', 'F', 'index.php')], false, /STOP: could not test which PHP files[\s\S]*no room/]])
    add(async () => { const d = box(web), at = l => l.map(x => x.replace(/^((?:[^\t]*\t){3})/, `$1${posix(d)}/var/www/site/`)).join('\n') + `\ndone ${l.length}\n`;
      fs.writeFileSync(d + '/seen', now ? at(now) : 'no room\n'); if (was) fs.writeFileSync(d + '/root/move/php-seen', at(was)); if (extra) fs.writeFileSync(d + '/root/.server-move.state/php-text-ok', `${posix(d)}/var/www/site/${extra}\n`);
      want(`${web} ${id} ${name}`, await run(d, web, g(id), 'ok'), ok, re); });
  add(async () => want(`${web} PHP는 되는데 사이트가 500, 옛 서버는 200`, await run(box(web), web, g('startnew'), '500'), false, /STOP: .*http\S+shop\.test\S* answers 500/, true));
  // undo3: 전 설정이 원문을 보여 주면 닫힌 채로 끝나고, 3단계를 다시 하기 전에는 4b가 열지 않는다
  add(async () => {
    const d = box(web), u = await run(d, web, g('restore'), 'raw'); n++;
    if (u.rc !== 0 || u.opened || u.up || u.en || !/stays closed/.test(u.out)) { fail(`${web} undo3 원문: 종료 코드 ${u.rc}, ${u.up ? '웹 서버가 열려 있어요' : '닫힘'}`); if (process.env.SHOW) console.log(u.out); } else console.log(`  맞음 ${web} undo3 원문 → 닫힌 채로 끝남`);
    fs.rmSync(d + '/up', { force: true }); fs.writeFileSync(d + '/root/.server-move.state/last', '');
    want(`${web} undo3 뒤 4단계만`, await run(d, web, g('startnew'), 'ok'), false, /STOP: undo\d .*stage 3/);
  });
  add(async () => { const s = steps.find(x => x.id === 'send1').cmd.match(/<< 'END'\n([\s\S]*?)\nEND\n/)[1], d = box(web), r = await run(d, web, `(\nset -- before /b\n${s}\n)`, 'other'); n++;
    if (r.rc === 0 || !/STOP: (nginx|apache2) is on, or starts after a reboot/.test(r.out)) fail(`${web} 다른 웹 서버가 켜져 있는데 첫 복사: ` + r.out.slice(0, 200)); else console.log(`  맞음 ${web} 다른 웹 서버가 켜져 있는데 첫 복사 → STOP`); });
  // 첫 복사: 설정을 확인하기 전에는 새 서버의 웹 서버를 닫는다
  add(async () => {
    const send = steps.find(s => s.id === 'send1').cmd.match(/<< 'END'\n([\s\S]*?)\nEND\n/)[1], f = await run(box(web), web, `(\nset -- before /b\n${send}\n)`, 'raw'); n++;
    if (f.up || f.en) { fail(`${web} 첫 복사: 웹 서버가 열린 채로 파일이 와요`); if (process.env.SHOW) console.log(f.out); } else console.log(`  맞음 ${web} 첫 복사 → 웹 서버를 먼저 닫음`);
  });
}
// ── 3) 켜진 것과 사이트 응답
{
  const web = 'nginx', app = conf(web, '', ['pg', 'node', 'docker'], 'root', false), php = conf(web, 'mariadb', []);
  const t = (name, o, say, down, ok, re, files = {}, mayOpen) => add(async () => { const d = box(web); fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.rmSync(d + '/up'); fs.rmSync(d + '/en'); for (const f in files) fs.writeFileSync(d + '/root/move/' + f, files[f]);
    want(name, await run(d, web, parts(o)[1]('startnew'), say, down), ok, re, mayOpen); });
  t('앱·컨테이너 정상', app, 'ok', '', true);
  t('PM2 앱이 되풀이해 죽음', app, 'ok', 'app-loop', false, /STOP: .*app:crm-0\(starts again and again\)/);
  t('PM2 앱이 여는 도중에 죽음', app, 'ok', 'app-loop-late', false, /STOP: .*app:crm-0\(starts again and again\)/, {}, true);
  t('컨테이너가 되풀이해 죽음', app, 'ok', 'box-loop', false, /STOP: .*container:\/shop-web-1\(starts again and again\)/);
  for (const u of ['postgresql', 'pm2-root', 'docker', 'nginx']) t(`${u} mask`, app, 'ok', u, false, new RegExp(`STOP: .*${u}`));
  t('PHP-FPM이 연 뒤 몇 초 만에 죽음', php, 'ok', 'unit-soon', false, /STOP: it all started, but.*php8\.3-fpm/, {}, true); t('사이트가 연 뒤 몇 초 만에 502', php, 'ok', 'site-soon', false, /STOP: it all started, but.*answers 502/, {}, true);
  t('mariadb mask', php, 'ok', 'mariadb', false, /STOP: .*mariadb/); t('php8.3-fpm mask', php, 'ok', 'php8.3-fpm', false, /STOP: .*php8\.3-fpm/);
  const L = '4.8 Load the database [insql2]\n4.9 Load PostgreSQL [inpg2]\n';
  add(async () => { const d = box(web); fs.rmSync(d + '/up'); fs.rmSync(d + '/en'); fs.writeFileSync(d + '/root/.server-move.state/last', L); want('마지막 복사가 덜 끝났는데 열기', await run(d, web, parts(conf(web, 'mariadb', ['pg']))[1]('startnew'), 'ok'), false, /STOP: the last copy is not finished[\s\S]*4\.8 Load the database\n[\s\S]*4\.9 Load PostgreSQL\n/); });
  // 자료를 넣다가 실패하면 그 단계 이름이 남고, 다시 해서 끝나면 지워진다
  for (const [id, sql, svc, f] of [['insql2', 'mysql', [], 'db-mysql.sql'], ['insql2', 'mariadb', [], 'db-mysql.sql'], ['inpg2', '', ['pg'], 'db-crm.pgdump']]) add(async () => {
    const d = box(web), g = parts(conf(web, sql, svc))[1](id), last = () => fs.readFileSync(d + '/root/.server-move.state/last', 'utf8'), who = `${sql || 'postgresql'} 넣기`; n++;
    fs.writeFileSync(d + '/root/move/db-roles.sql', ''); fs.rmSync(d + '/root/move/' + f, { force: true }); const a = await run(d, web, g, 'ok'), x = last(); fs.writeFileSync(d + '/root/move/' + f, 'x\n'); const b = await run(d, web, g, 'ok'), y = last();
    if (a.rc === 0 || !x.includes(`[${id}]`) || b.rc !== 0 || y.includes('[')) { fail(`${who} 실패 뒤 다시: ${a.rc} ${JSON.stringify(x)} ${b.rc} ${JSON.stringify(y)}`); if (process.env.SHOW) console.log(a.out, b.out); } else console.log(`  맞음 ${who} 실패하면 이름이 남고, 다시 하면 이어짐`); });
  // 볼륨 파일이 하나 빠졌거나 덜 왔으면 건너뛰지 않고 이름을 대고 멈춘다
  for (const [name, b, ok] of [['다 옴', 'xxxx\n', true], ['하나가 덜 옴', 'x', false], ['하나가 빠짐', null, false], ['목록이 없음', 'xxxx\n', false]]) add(async () => { const d = box(web), v = d + '/root/move/volumes/'; n++;
    fs.mkdirSync(v); fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(v + 'a.tgz', 'xx\n'); if (b) fs.writeFileSync(v + 'b.tgz', b); if (name !== '목록이 없음') fs.writeFileSync(v + 'list', '3 a.tgz\n5 b.tgz\n');
    const r = await run(d, web, parts(app)[1]('unvol'), 'ok');
    if ((r.rc === 0) !== ok || !ok && !/STOP: these volume files[\s\S]*\n  (b\.tgz|all of them)\n/.test(r.out)) { fail(`볼륨 파일 ${name}: ${r.rc} ` + r.out.slice(0, 200)); if (process.env.SHOW) console.log(r.out); } else console.log(`  맞음 볼륨 파일 ${name} → ${ok ? 'OK' : 'STOP'}`); });
  // 옛 서버 쪽 단계가 끝까지 안 됐으면 보내지 않는다
  add(async () => { const d = box(web); fs.writeFileSync(d + '/root/move/need4', '4.3 Dump the database and check that the file is complete [dumpsql2]\n'); const s = parts(php)[0].find(x => x.id === 'send2').cmd, a = await run(d, web, `( set -eo pipefail\n${s}\n)`, 'ok'); n++;
    if (a.rc === 0 || !/STOP: the last copy is not ready[\s\S]*4\.3 Dump/.test(a.out)) fail('덤프가 덜 됐는데 보내기: ' + a.out.slice(0, 200)); else console.log('  맞음 덤프가 덜 됐는데 보내기 → STOP'); });
  t('사이트 500, 옛 서버는 200', app, '500', '', false, /STOP: .*http\S+shop\.test\S* answers 500/, {}, true);
  t('사이트 500, 옛 서버도 500', app, '500', '', true, /NOTE: http\S+shop\.test\S* answers 500/, { 'site-code': '500\n' });
  t('앱 포트 500, 옛 서버는 200', app, 'port500', '', false, /STOP: .*port 3000 answers 500/, { 'site-ports.txt': '3000 200\n' }, true);
}
// ── 5)~7) 재부팅, 비밀번호, 3b 빼먹기, 사본 이름, 막힌 단계
{
  const ok1 = (name, bad, r) => { n++; if (bad) { fail(`${name}: ${bad}`); if (process.env.SHOW) console.log(r && r.out); } else console.log('  맞음 ' + name); };
  const stF = (d, f) => d + '/root/.server-move.state/' + f, has = (d, f) => fs.existsSync(stF(d, f)), set = (d, up, en) => { if (!up) fs.rmSync(d + '/up', { force: true }); if (!en) fs.rmSync(d + '/en', { force: true }); };
  const filesSh = (steps, id, how) => `(\nset -- ${how} /b\n${steps.find(s => s.id === id).cmd.match(/files\.sh'" << 'END'\n([\s\S]*?)\nEND\n/)[1]}\n)`;
  for (const [web, what, o] of [['nginx', '정적', conf('nginx', '', [], 'root', false)], ['apache', 'PHP', conf('apache', '', [])]]) {
    const w = web === 'apache' ? 'apache2' : 'nginx', [steps, g] = parts(o);
    for (const [up, en, cmd] of [[1, 1, `systemctl enable --now ${w}`], [0, 1, `systemctl enable ${w}`], [1, 0, `systemctl start ${w}`], [0, 0, 'leave it off']].slice(0, web === 'nginx' ? 4 : 2)) add(async () => {
      const d = box(web); set(d, up, en); const r = await run(d, web, g('restore'), 'ok');
      ok1(`${web} ${what} undo3(전: ${up ? '켜짐' : '꺼짐'}·${en ? 'enabled' : 'disabled'}) → 재부팅해도 닫힘, 전처럼 켜는 명령`, r.rc ? `종료 코드 ${r.rc}` : r.up || r.en ? '재부팅하면 열려요' : !r.out.includes(cmd) && '켜는 명령이 달라요', r); });
    for (const [id, up, en] of web === 'nginx' ? [['send1', 1, 1], ['send1', 0, 1], ['send2', 1, 1]] : [['send1', 0, 1], ['send2', 1, 1]]) add(async () => {
      const d = box(web); set(d, up, en); fs.writeFileSync(stF(d, 'web'), 'x\n'); const r = await run(d, web, filesSh(steps, id, 'before'), 'ok');
      ok1(`${web} ${what} ${id} 다시(새 서버: ${up ? '켜짐' : '꺼짐'}·${en ? 'enabled' : 'disabled'}) → 파일보다 먼저 닫음`, r.rc ? `종료 코드 ${r.rc}` : r.up ? '열린 채로 파일이 와요' : r.en ? '재부팅하면 열려요' : !/closed until/.test(r.out) && '닫았다고 말하지 않아요', r); });
    add(async () => { const d = box(web), r = await run(d, web, filesSh(steps, 'send1', 'before'), 'other-on'); ok1(`${web} 다른 웹 서버가 꺼져 있지만 enabled → STOP`, r.rc === 0 || !/STOP: .*starts after a reboot/.test(r.out) ? '그냥 지나가요' : '', r); });
  }
  add(async () => { const d = box('nginx'); fs.mkdirSync(d + '/srv/app/html', { recursive: true }); fs.writeFileSync(d + '/dk', ''); set(d); const [steps] = parts(conf('', '', ['docker'], 'root', false)), r = await run(d, 'nginx', filesSh(steps, 'send1', 'before'), 'ok');
    ok1('앱 폴더를 쓰는 컨테이너가 새 서버에서 돎 → 먼저 끄고 재부팅해도 안 켜짐', r.rc || !fs.existsSync(d + '/dk-no') || !fs.existsSync(d + '/dk-off') || !/NOTE: container other/.test(r.out) || !/^container:other always true$/m.test(fs.readFileSync(stF(d, 'was'), 'utf8')) ? '열린 채예요' : '', r); });
  add(async () => { const d = box('nginx'); set(d); const g = parts(conf('nginx', '', [], 'root', false))[1], r = await run(d, 'nginx', g('boot'), 'ok'); ok1('재부팅 확인이 꺼진 것을 대기 전에 원래 상태를 적음', r.rc === 0 || !/STOP: these do not start.*nginx/.test(r.out) ? '안 멈춰요' : !has(d, 'was') || !/^nginx disabled /m.test(fs.readFileSync(stF(d, 'was'), 'utf8')) ? '안 적어서, 손으로 켜면 되돌리기가 몰라요' : '', r); });
  const db = conf('nginx', 'mariadb', []), [dbs, dg] = parts(db);
  const typed = (pw) => { const q = `'${pw.replace(/'/g, `'\\''`)}'`; return dg('dbuser').replace(/^(.*read -rsp .*)$/m, `{ $1; } <<< ${q}`); };
  for (const [name, pw] of [['앞 빈칸', ' pw1'], ['뒤 빈칸', 'pw1  '], ['앞뒤 탭', '\tpw1\t'], ['역슬래시', '\\pw\\\\1\\'], ['따옴표', `a'b"c$d\`e`], ['한글과 빈칸', ' 비밀 번호 ']]) add(async () => {
    const d = box('nginx'); fs.writeFileSync(d + '/realpw', pw); const r = await run(d, 'nginx', typed(pw), 'ok'), m = ((fs.existsSync(d + '/sql') ? fs.readFileSync(d + '/sql', 'utf8') : '').match(/IDENTIFIED BY '([\s\S]*?)'\n/) || [])[1];
    ok1(`비밀번호 ${name} → 그대로`, r.rc ? `종료 코드 ${r.rc}` : m === undefined || m.replace(/\\(.)/g, '$1') !== pw ? `다른 비밀번호로 만들어요: ${JSON.stringify(m)}` : '', r); });
  add(async () => { const d = box('nginx'); fs.writeFileSync(d + '/realpw', 'pw1'); fs.writeFileSync(d + '/stale', ''); const r = await run(d, 'nginx', typed('pw1'), 'ok'); ok1('전에 틀린 비밀번호로 만든 계정 → 바르게 넣으면 바뀜', r.rc || !/Logged in/.test(r.out) || fs.existsSync(d + '/stale') ? '안 바뀌어요' : '', r); });
  add(async () => { const d = box('nginx'); fs.writeFileSync(d + '/realpw', 'pw1'); fs.writeFileSync(d + '/stale', ''); const r = await run(d, 'nginx', typed('pw1'), 'ok'); ok1('비밀번호가 mysql의 명령 인자에 없음', fs.existsSync(d + '/argpw') ? 'ps로 볼 수 있어요' : !fs.existsSync(d + '/sql') ? '계정을 안 만들어요' : '', r); });
  add(async () => { const d = box('nginx'); fs.writeFileSync(d + '/realpw', 'x'); fs.writeFileSync(d + '/anypw', ''); const r = await run(d, 'nginx', typed('pw1'), 'ok'); ok1('아무 비밀번호나 되는 계정 → 됐다고 하지 않음', r.rc === 0 || /Logged in/.test(r.out) ? '됐다고 해요' : '', r); });
  // 3b를 빼먹음: 3b의 모든 단계가 적은 것을 더하면 3a 목록과 같고, 하나라도 달라지면 그 이름을 댄다
  add(async () => {
    const o = conf('nginx', 'mariadb', SVC), [steps] = parts(o), cmds = steps.map(x => (x.cmd || '').match(/^.*> \S*\/applied-\w+$/m)).filter(Boolean).map(m => m[0]).join('\n');
    const names = ['etc/nginx/nginx.conf', 'etc/letsencrypt/live/x', 'etc/php/8.3/fpm/php.ini', 'etc/mysql/my.cnf', 'etc/postgresql/16/x', 'etc/redis/redis.conf', 'etc/docker/daemon.json', 'etc/cron.d/x', 'etc/crontab', 'var/spool/cron/crontabs/bob', 'the password of database user shop_user', 'the Node.js version', 'the list of PM2 apps', 'srv/app/package.json'];
    const list = () => ['var/spool/cron/crontabs/root', 'etc/hosts', ...names].map(x => `a${'0'.repeat(63)}  ${x}`).sort().join('\n') + '\n';
    for (const id of ['fresh', 'startnew']) { const d = box('nginx'), look = steps.find(x => x.id === id).cmd.split('\n').filter(l => /^(names\(\)|A=\$\(|LATE=|if \[ -n "\$LATE")/.test(l)).join('\n'), sum = d + '/root/move/settings.sum';
      fs.writeFileSync(sum, list()); const same = await run(d, 'nginx', `(set -eo pipefail\n${cmds}\n${look}\necho same)`, 'ok'); let bad = !look.includes('LATE') ? '견주지 않아요' : same.rc || !/^same$/m.test(same.out) ? '같은데 멈춰요: ' + same.out.slice(0, 200) : '';
      if (!bad) { const all = list().replace(/^a(\S+  (?!var\/spool\/cron\/crontabs\/root$|etc\/hosts$))/gm, 'b$1'); fs.writeFileSync(sum, all); const r = await run(d, 'nginx', `( set -eo pipefail\n${look}\necho MISSED )`, 'ok'), miss = names.filter(x => !r.out.includes(`\n  ${x}\n`)); if (/MISSED|crontabs\/root|etc\/hosts/.test(r.out)) miss.push('(범위)'); const last = '3' + 'abcdefgh'[api.blocks(api.plan(o)[2]).findIndex(b => b.steps.some(y => y.id === 'boot'))]; if (!r.out.includes(` to ${last}, then `)) miss.push('(다시 할 블록)'); if (miss.length) bad = '안 멈춰요: ' + miss; }
      ok1(`3a만 하고 3b를 빼먹음(${id}) → 이름 ${names.length}가지를 대고 STOP`, bad); }
  });
  // 사본: 같은 초에 두 번 넣어도, 사본을 뜨다 끊겨도 undo3는 처음 것을 되살린다
  for (const [name, first] of [['같은 초에 두 번', 'ok'], ['첫 사본을 뜨다 끊김', 'cut']]) add(async () => { const d = box('nginx'), f = d + '/db', out = []; fs.writeFileSync(f, 'mine\n'); if (first === 'ok') fs.writeFileSync(d + '/clock', ''); fs.writeFileSync(d + '/root/move/db-mysql.sql', 'moved\n');
    for (const say of [first, 'ok', 'ok']) out.push(await run(d, 'nginx', dg('insql1'), say)); const mid = fs.readFileSync(f, 'utf8'); out.push(await run(d, 'nginx', dg('restore'), 'ok'));
    ok1(`${name} → undo3가 원래 자료를 되살림`, mid !== 'moved\n' ? '넣기가 안 됐어요' : fs.readFileSync(f, 'utf8') !== 'mine\n' ? `되살린 자료가 원래 것이 아니에요: ${JSON.stringify(fs.readFileSync(f, 'utf8'))}` : '', { out: out.map(x => x.out).join('\n') }); });
  // 마지막 복사를 두 번 보내려 하면 막히고, 새 서버의 상태는 그대로다
  add(async () => { const d = box('nginx'), old = dg('send2').replace(/new shop\.test/g, 'NEW').replace(/old shop\.test/g, 'new shop.test').replace(/NEW/g, 'new shop.test').replace('*" 203.0.113.20 "*', '*" none "*'); fs.writeFileSync(stF(d, 'last'), '4.6 x [stopnew]\n');
    const r = await run(d, 'nginx', old, 'ok'); ok1('4.5를 두 번 → 막히고 새 서버의 상태는 그대로', r.rc === 0 || !/STOP: the last copy is on the new server already/.test(r.out) ? '막지 않거나 이유가 달라요' : !has(d, 'last') ? '막히면서 state/last를 지웠어요' : '', r); });
}
// ── 8) PHP 코드가 든 파일 고르기: see.sh 안의 진짜 스크립트를 진짜 파일에
{
  const say = (name, bad, r) => { n++; if (bad) { fail(`${name}: ${bad}`); if (process.env.SHOW) console.log(r && r.out); } else console.log('  맞음 ' + name); };
  const raw = x => `( set -eo pipefail\n${x.cmd}\n)`, step = (o, id) => { const x = api.plan(o).flatMap(s => s.steps).find(x => x.id === id); return x ? raw(x) : 'echo "no such step"'; };
  add(async () => {
    const files = { 'a.php': ['<?php $a=1;\n', 'F'], 'short.php': ['<?\n$db="x";\n', 'S'], 'mix.html': ['<b><? if (1) { ?>x', 'S'], 'inc/db.inc': ['<?php $p=1;', 'F'], 'c.bak': ['\n<?= $a ?>', 'F'], 'q.php': ['<?php echo "<? no"; /* <? */ // <?\n$x = <<<T\n<? no\nT;\n', 'F'], 'asp.php': ['<% echo 1 %>', 'A'], 'old.php': ['<script language="php">echo 1</script>', 'R'],
      'feed.xml': ['<?xml version="1.0"?><a/>', ''], 'svg.svg': ['<?XML version="1.0"?>', ''], 'style.xml': ['<?xml-stylesheet href="a"?>', ''], 'xmp.jpg': ['<?xpacket begin=""?>', ''], 'word.xml': ['<?mso-application progid="x"?>', ''], 'asp.html': ['<% x %>', ''], 'plain.txt': ['a < b ? c', ''], 'bin.dat': ['\0<?php x', ''] };
    const d = box('nginx'), w = d + '/scan', pl = (SEE('nginx') || '').match(/<< 'PL'\n([\s\S]*?)\nPL\n/); fs.mkdirSync(w + '/up', { recursive: true }); fs.mkdirSync(w + '/site/inc', { recursive: true });
    for (const f in files) fs.writeFileSync(`${w}/site/${f}`, files[f][0]); fs.writeFileSync(w + '/see.pl', pl ? pl[1] : 'die "none"');
    const r = await run(d, 'nginx', `cd "$X/scan"; echo "$X/scan/site" | perl see.pl scan "$X/scan"; tr '\\0' '\\n' < files`, 'ok'), got = {}; for (const m of r.out.matchAll(/^\d+\t(\w+)\t.*\/site\/(.*)$/mg)) got[m[2]] = m[1];
    say(`PHP 코드가 든 파일 ${Object.keys(files).length}가지 고르기(<?xml은 아님)`, Object.keys(files).filter(f => (got[f] || '') !== files[f][1]).map(f => `${f}: ${got[f] || '없음'}`).join(', '), r); });
  // ── 9) 링크: 폴더면 멈추고, 파일이면 함께 옮기고, 로그인 계정의 .ssh만 뺀다
  const link = `export MSYS=winsymlinks:sys; mkdir -p "$X/out/media" "$X/var/www/site/acct/.ssh" "$X/var/www/site/git/.ssh"; echo a > "$X/out/one.txt"; echo k > "$X/var/www/site/acct/.ssh/k"; HOMES_AT="$X/var/www/site/acct"; export HOMES_AT; cd "$X/var/www/site"; ln -s "$X/out/media" media; ln -s "$X/out/one.txt" one; ln -s git inner; ln -s "$X/none" broken; cd /; dpkg() { return 1; }`;
  for (const [web, id, o] of [['nginx', 'links', conf('nginx', '', [])], ['apache', 'links', conf('apache', 'mariadb', [])], ['', 'links', conf('', '', ['docker'], 'root', false)]]) for (const [name, f, ok] of [['그대로', '', false], ['옮기기로 함', 'copy', true], ['빼기로 함', 'skip', true]]) add(async () => {
    const d = box('nginx'), docker = o.docker, text = docker ? link.replace(/var\/www\/site/g, 'srv/app') : link, mv = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); if (f) fs.writeFileSync(`${mv}${f}.txt`, posix(d) + '/out/media\n');
    const r = await run(d, 'nginx', step(o, id), 'ok', '', text), list = fs.readFileSync(mv + 'web-copy.txt', 'utf8'), keys = r.out.split(/NOTE: these hold the keys/)[1] || '';
    say(`${web || 'Docker만'} 폴더 밖을 가리키는 링크, ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : !ok && !/STOP: these are not in the plan[\s\S]*folder \S*\/out\/media   <- link \S*\/media/.test(r.out) ? '이름을 안 대요' : !/out\/one\.txt\n/.test(list) ? '파일을 함께 안 옮겨요' : f === 'copy' && !/out\/media\n/.test(list) ? '폴더를 안 옮겨요' : f === 'skip' && !/NOTE: you left these out[\s\S]*out\/media/.test(r.out) ? '뺀 것을 말하지 않아요' : /\/(inner|none|site\/broken|app\/broken)\b/.test(r.out) ? '엉뚱한 링크를 대요' : ok && (!/acct\/\.ssh/.test(keys) || /git\/\.ssh/.test(keys)) ? '.ssh 안내가 틀려요' : '', r); });
  // DEFINER 사용자가 없음: 새 서버에만 없으면 멈추고, 옛 서버에도 없었으면 알리기만
  for (const [name, now, was, ok, re] of [['새 서버에만 없음', 'view shop.v: rep@localhost\n', '', false, /STOP: [\s\S]*error 1449:\n  view shop\.v: rep@localhost\n/], ['옛 서버에도 없었음', 'view shop.v: rep@localhost\n', 'view shop.v: rep@localhost\n', true, /NOTE: these belong[\s\S]*view shop\.v/], ['모두 있음', '', '', true, null]]) add(async () => {
    const d = box('nginx'); fs.writeFileSync(d + '/nodef', now); fs.writeFileSync(d + '/root/move/definers-old.txt', was); fs.writeFileSync(d + '/root/move/db-mysql.sql', 'x\n'); const r = await run(d, 'nginx', step(conf('nginx', 'mysql', []), 'insql1'), 'ok');
    say(`DEFINER 사용자: ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : re && !re.test(r.out) ? '이름을 안 대요' : '', r); });
  // 옛 서버에서 돌던 컨테이너
  const dk = conf('', '', ['docker'], 'root', false), DK = (ps, extra = '') => `cd() { command cd "$@"; }; env() { while [ "$1" = -u ]; do shift 2; done; "$@"; }; docker() { case "$*" in "compose config --services") echo web;; "compose config --profiles") echo prod;; "compose config") echo "name: shop";; "ps -q") echo c1;; *oneoff*) printf '%s\\n' ${ps.map(x => `"${x}"`).join(' ')};; "volume ls"*|"ps -aq") :;; ${extra} esac; }`;
  const web1 = '/shop-web-1|False|shop|web|$X/srv/app/compose.yaml';
  for (const [name, ps, skip, ok, re] of [['그대로 켜지는 것', [web1], '', true, null], ['프로필로 켠 것', [web1, '/shop-mail-1|False|shop|mail|$X/srv/app/compose.yaml'], '', false, /STOP: these containers run here[\s\S]*  shop-mail-1 /], ['다른 Compose 파일로 켠 것', [web1.replace('compose.yaml', 'prod.yaml')], '', false, /  shop-web-1   \(started with other/], ['다른 프로젝트', [web1, '/lone||||'], '', false, /  lone   \(not from/], ['빼기로 함', [web1, '/lone||||'], 'lone\n', true, /NOTE: you left these containers out.*lone/], ['docker compose run으로 잠깐 켠 것', [web1, '/shop-x-run-1|True|shop|x|'], '', true, null]]) add(async () => {
    const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(d + '/srv/app/compose.yaml', ''); if (skip) fs.writeFileSync(m + 'containers-ok.txt', skip);
    const r = await run(d, 'nginx', step(dk, 'scan'), 'ok', '', DK(ps)), c = fs.existsSync(m + 'containers.txt') ? fs.readFileSync(m + 'containers.txt', 'utf8') : '';
    say(`옛 서버의 컨테이너: ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : re && !re.test(r.out) ? '이름을 안 대요' : ok && !/^1 web$/m.test(c) ? '목록을 안 적어요' : '', r); });
  for (const id of ['compose', 'startnew']) for (const [name, was, okf, ok] of [['다 있음', '1 web\n', '', true], ['하나가 없음', '1 web\n1 mail\n', '', false], ['--scale로 늘린 것이 모자람', '2 web\n', '', false], ['빼기로 함', '1 web\n1 mail\n', 'mail\n', true]]) add(async () => {
    const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(m + 'containers.txt', was); fs.writeFileSync(m + 'containers-ok.txt', okf); fs.writeFileSync(m + 'volumes-make.txt', '');
    const r = await run(d, 'nginx', step(dk, id), 'ok', '', `docker() { case "$*" in *working_dir*) :;; *compose.service*) echo "web true";; inspect*RestartCount*) echo "container:/shop-web-1 0 x";; inspect*) echo "/shop-web-1 running 0";; esac; }`);
    say(`새 서버의 컨테이너(${id}): ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : !ok && !/STOP: .*(mail\(1 on the old server, 0 here\)|web\(2 on the old server, 1 here\))/.test(r.out) ? '이름을 안 대요' : '', r); });
  for (const [name, now, was, ok, re] of [['옛 서버에서는 healthy', 'unhealthy', '', false, /STOP: .*container:web\(unhealthy\)/], ['옛 서버도 unhealthy', 'unhealthy', 'web\n', true, /NOTE: Docker says that web is unhealthy/], ['healthy', 'healthy', '', true, null], ['계속 starting', 'starting', '', true, /NOTE: after 3 minutes.*web/]]) add(async () => {
    const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(m + 'containers.txt', '1 web\n'); fs.writeFileSync(m + 'sick.txt', was);
    const r = await run(d, 'nginx', step(dk, 'startnew').replace('seq 60', 'seq 3'), 'ok', '', `docker() { case "$*" in *working_dir*) :;; *State.Health*) echo "web ${now}";; *compose.service*) echo "web true";; inspect*RestartCount*) echo "container:/shop-web-1 0 x";; inspect*) echo "/shop-web-1 running 0";; esac; }`);
    say(`컨테이너의 건강 검사: ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : re && !re.test(r.out) ? '이름을 안 대요' : '', r); });
  add(async () => { const d = box('nginx'), v = d + '/root/move/volumes/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.mkdirSync(v); fs.writeFileSync(v + 'a.tgz', 'xx\n'); fs.writeFileSync(v + 'list', '3 a.tgz\n');
    const r = await run(d, 'nginx', step(dk, 'unvol'), 'ok', '', `docker() { case "$*" in "update --restart=no"*) : > "$X/dk-no";; "run "*) [ -e "$X/dk-no" ] || : > "$X/early";; esac; }`); say('볼륨을 풀기 전에 재부팅해도 안 켜지게 함', r.rc ? `종료 코드 ${r.rc}` : !fs.existsSync(d + '/dk-no') || fs.existsSync(d + '/early') ? '재부팅하면 켜져요' : '', r); });
  for (const [name, after, ok] of [['다시 켜짐', 'true 0', true], ['안 켜짐', 'false 1', false], ['할 일을 마치고 끝남', 'false 0', true], ['그사이 지워짐', '', true]]) add(async () => {
    const d = box('nginx'); fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(d + '/root/move/running.txt', 'lone\n');
    const r = await run(d, 'nginx', step(dk, 'back'), 'ok', '', `docker() { case "$*" in "start lone") : > "$X/started";; inspect*) if [ -e "$X/started" ]; then echo "${after}"; else echo "false 137"; fi;; esac; }`);
    say(`undo2: 손으로 멈춘 컨테이너, ${name}`, !fs.existsSync(d + '/started') ? '켜지 않아요' : (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : !ok && !/STOP: these containers ran here.*lone/.test(r.out) ? '이름을 안 대요' : '', r); });
  // ── 11) 새 서버에 같은 프로젝트 이름·컨테이너 이름·포트를 쓰는 다른 앱이 있으면 아무것도 안 바꾸고 멈춘다. 되돌릴 때도 남의 앱은 안 건드린다
  const CF = 'echo "name: shop"; echo "services:"; echo "  web:"; echo "    container_name: shopweb"; echo "    ports:"; echo "      - mode: ingress"; echo "        target: 80"; echo "        published: \\"8090\\""; echo "        protocol: tcp"';
  const other = (dir, cn, port) => `ss() { ${port ? `echo 'LISTEN 0 511 ${port} 0.0.0.0:* users:(("caddy",pid=9,fd=6))'` : ':'}; }; docker() { case "$*" in "compose config") ${CF};; "compose create"*|"compose up"*|"compose stop"*|"volume create"*) : > "$X/touched";; "ps -aq -f label=com.docker.compose.project=shop") echo c9;; "ps -q -f publish="*) :;; "ps -f publish="*) :;; "container inspect"*) ${cn ? `echo "${cn}"` : 'return 1'};; *working_dir*) echo "/app-web-1|${dir}";; *compose.service*) echo "web true";; inspect*RestartCount*) echo "container:/shop-web-1 0 x";; inspect*) echo "/shop-web-1 running 0";; esac; }`;
  for (const id of ['clash', 'compose', 'unvol', 'startnew', 'backnew']) for (const [name, dir, cn, port, ok, re] of [['다른 폴더의 같은 이름 앱', '/opt/app', '', '', false, /same Docker Compose project name as yours, shop\.[\s\S]*\n  app-web-1   \(the app in \/opt\/app\)\n/], ['container_name이 겹침', '$X/srv/app', 'blog', '', false, /STOP: something else[\s\S]*\n  container name shopweb\n/], ['포트가 겹침', '$X/srv/app', '', '0.0.0.0:8090', false, /STOP: something else[\s\S]*\n  port 8090\/tcp   \(used by caddy\)\n/], ['비슷한 포트일 뿐', '$X/srv/app', '', '0.0.0.0:18090', true, null], ['우리 앱뿐', '$X/srv/app', 'shop', '', true, null]]) {
    if (id === 'backnew' && dir[0] !== '/' && !ok) continue;
    add(async () => { const d = box('nginx'), m = d + '/root/move/', back = id === 'backnew', good = ok || back; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(m + 'containers.txt', '1 web\n'); fs.writeFileSync(m + 'volumes-make.txt', 'v\n'); fs.mkdirSync(m + 'volumes'); fs.writeFileSync(m + 'volumes/list', '');
      const r = await run(d, 'nginx', step(dk, id), 'ok', '', other(dir, cn, port)), hit = fs.existsSync(d + '/touched');
      say(`새 서버의 다른 앱(${id}): ${name}`, (r.rc === 0) !== good ? `종료 코드 ${r.rc}` : !ok && hit ? '남의 컨테이너를 건드려요' : back && !ok ? (/NOTE: these have the same project name[\s\S]*app-web-1/.test(r.out) ? '' : '말하지 않아요') : re && !re.test(r.out) ? '이름을 안 대요' : ok && id !== 'clash' && !hit ? '할 일을 안 해요' : '', r); }); }
  // PM2: 옛 서버에서 꺼 둔 앱은 새 서버에서도, 되돌릴 때도 꺼 두고, 4a가 끈 뒤 다시 적어도 돌던 앱을 잊지 않는다. 켠 뒤에는 저장해서 재부팅 뒤에도 켜진다
  const nd = conf('', '', ['node'], 'root', false), PM = `pm2() { local n s; case "$1" in jlist) awk 'BEGIN {printf "["} {printf "%s{\\"name\\":\\"%s\\",\\"pm_id\\":%d,\\"pm2_env\\":{\\"status\\":\\"%s\\",\\"restart_time\\":0,\\"pm_uptime\\":1}}", (NR > 1 ? "," : ""), $1, NR, $2} END {print "]"}' "$X/pm";; stop) sed -i 's/ .*/ stopped/' "$X/pm";; restart) sed -i "s/^$2 .*/$2 online/" "$X/pm";; save) cp "$X/pm" "$X/pm-saved";; esac; }`;
  for (const id of ['startnew', 'back']) add(async () => { const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(d + '/pm', 'crm online\nmailer stopped\n'); fs.writeFileSync(m + 'pm2-run.txt', 'gone\n');
    const st = step(nd, 'stop'), r = await run(d, 'nginx', `${st}\n${st}\n${step(nd, id)}`, 'ok', '', PM), got = f => fs.existsSync(d + f) ? fs.readFileSync(d + f, 'utf8') : '';
    say(`PM2 앱(${id}): 꺼 둔 것은 그대로, 돌던 것만 켬`, r.rc ? `종료 코드 ${r.rc}` : got('/pm') !== 'crm online\nmailer stopped\n' ? '켜진 앱이 틀려요: ' + got('/pm').replace(/\n/g, ', ') : got('/pm-saved') !== got('/pm') ? '저장하지 않아 재부팅하면 꺼져요' : !/NOTE: these PM2 apps[^\n]*mailer/.test(r.out) ? '꺼 둔 앱을 말하지 않아요' : '', r); });
  // ── 11-2) 꺼진 옛 서버에서 첫 복사를 하면 꺼진 채로 옮겨진다: undo2부터 하라며 멈춘다. 일부러 꺼 둔 cron·서비스는 어디서도 안 켠다
  const allc = conf('nginx', '', ['node', 'cron']), web0 = conf('nginx', 'mysql', ['cron']);
  for (const [name, o, pre, files, off, re] of [
    ['4a가 끈 채', web0, '', { 'old-off': '' }, '', /STOP: block 4a or stopold switched this server off[\s\S]*Run undo2 here first/],
    ['PM2 앱이 모두 꺼짐', nd, PM, {}, 'pm', /STOP: every PM2 app is stopped on this server[^\n]*crm mailer/],
    ['컨테이너가 모두 꺼짐', dk, `docker() { case "$*" in "compose ps -q") :;; "compose ps -aq") echo c1;; esac; }`, {}, '', /STOP: every container of \S+ is stopped/],
    ['사이트가 답하지 않음', web0, `curl() { case "$*" in *redirect*) echo "000 ";; *) echo 000;; esac; }; export -f curl`, {}, '', /STOP: the site does not answer on this server[\s\S]*systemctl status nginx/]]) for (const okd of [false, true]) {
    if (okd && files['old-off'] === '') continue;
    add(async () => { const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); for (const f in files) fs.writeFileSync(m + f, files[f]); if (okd) fs.writeFileSync(m + 'off-ok', ''); if (off) fs.writeFileSync(d + '/pm', 'crm stopped\nmailer stopped\n');
      const st = parts(o)[0], cut = id => { const c = st.find(s => s.id === id).cmd, l = (Array.isArray(c) ? c.join('\n') : c).split('\n'); return l; };
      // 멈추는 줄과 그 앞의 함수만 돌린다(나머지는 다른 검사가 본다)
      const all = st.filter(s => s.no && s.no[0] === '3' && s.at === 'old').flatMap(s => cut(s.id)), want = re.source.slice(6, 24), i = all.findIndex(x => x.includes('STOP: ' + want)), pre2 = all.filter((x, n) => n < i && /^(pmapps|get|ask|leaks)\(\)|^W=\$\(mktemp|^ask$/.test(x));
      const r = await run(d, 'nginx', i < 0 ? 'echo none' : ['set -eo pipefail', ...pre2, all[i]].join('\n'), 'ok', '', pre); say(`첫 복사, ${name}${okd ? ', 일부러라고 적음' : ''}`, i < 0 ? '멈추는 줄이 없어요' : okd ? (r.rc ? '그래도 멈춰요' : '') : r.rc === 0 ? '멈추지 않아요' : !re.test(r.out) ? '무엇을 할지 말하지 않아요' : '', r); }); }
  add(async () => { const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/srv/app', { recursive: true }); fs.writeFileSync(m + 'services-off.txt', 'batch\n'); fs.writeFileSync(m + 'containers.txt', '1 web\n');
    const D = `docker() { case "$*" in *working_dir*) :;; "compose up"*|"compose start"*) echo "$*" >> "$X/dk";; *compose.service*) echo "web true";; inspect*RestartCount*) echo "container:/shop-web-1 0 x";; inspect*) echo "/shop-web-1 running 0";; esac; }`;
    const r = await run(d, 'nginx', step(dk, 'startnew') + '\n' + step(dk, 'back'), 'ok', '', D), g = fs.existsSync(d + '/dk') ? fs.readFileSync(d + '/dk', 'utf8') : '';
    say('Docker 서비스: 꺼 둔 것은 새 서버에서도 되돌릴 때도 안 켬', r.rc ? `종료 코드 ${r.rc}` : !/^compose up [^\n]*--scale batch=0/.test(g) || /compose start/.test(g) ? '꺼 둔 서비스를 켜요: ' + g : (r.out.match(/NOTE: these services[^\n]*batch/g) || []).length < 2 ? '말하지 않아요' : '', r); });
  for (const off of [true, false]) add(async () => { const d = box('nginx'), m = d + '/root/move/'; if (off) fs.writeFileSync(m + 'cron-off', '');
    const r = await run(d, 'nginx', step(web0, 'cron') + '\n' + step(web0, 'back'), 'ok', '', `eval "real_$(declare -f systemctl)"; systemctl() { case "$*" in *cron*) echo "$*" >> "$X/cr";; *) real_systemctl "$@";; esac; }`), g = fs.existsSync(d + '/cr') ? fs.readFileSync(d + '/cr', 'utf8') : '';
    say(`cron: ${off ? '꺼 둔 것은 안 켬' : '돌던 것은 켬'}`, r.rc ? `종료 코드 ${r.rc}` : off ? (/enable|start/.test(g) ? 'cron을 켜요' : (r.out.match(/NOTE: cron was off/g) || []).length < 2 ? '말하지 않아요' : '') : /enable --now cron[\s\S]*start cron/.test(g) ? '' : 'cron을 안 켜요: ' + g, r); });
  // ── 11-3) Redis: AOF가 살아나면 옮긴 자료를 건너뛴다. 넣기 전에 설정 파일까지 보고, 켠 뒤 DB마다 키 수(TTL 있는 키는 빼고)를 견준다
  const rds = conf('nginx', '', ['redis']);
  for (const [name, file, mem, after, dbsOld, ks, ok, re, kept] of [
    ['정상, TTL 키는 사라짐', 'no', 'no', 'no', 16, 'db0:keys=510,expires=0', true, null, false],
    ['설정 파일에만 남음', 'yes', 'no', 'no', 16, '', false, /STOP: appendonly is on here[\s\S]*write appendonly no/, true],
    ['지금만 켜짐', 'no', 'yes', 'no', 16, '', false, /STOP: appendonly is on here/, true],
    ['다시 켜니 살아남', 'no', 'no', 'yes', 16, 'db0:keys=510,expires=0', false, /STOP: appendonly came on again/, false],
    ['키가 모자람', 'no', 'no', 'no', 16, 'db0:keys=25,expires=0', false, /STOP: Redis here has fewer keys[\s\S]*\n  database 0: 25 of 510 keys\n/, false],
    ['DB 하나가 통째로 빠짐', 'no', 'no', 'no', 16, 'db1:keys=900,expires=0', false, /\n  database 0: 0 of 510 keys\n/, false],
    ['databases 수가 모자람', 'no', 'no', 'no', 32, '', false, /STOP: Redis has 32 databases on the old server and 16 here/, true]]) add(async () => {
    const d = box('nginx'), m = d + '/root/move/'; fs.mkdirSync(d + '/etc/redis', { recursive: true }); fs.mkdirSync(d + '/var/lib/redis', { recursive: true }); fs.writeFileSync(d + '/etc/redis/redis.conf', `appendonly yes\nappendonly ${file}\n`); fs.writeFileSync(m + 'db-redis.rdb', 'REDIS'); fs.writeFileSync(m + 'redis-dbs.txt', dbsOld + '\n');
    const R = (k, a) => `redis-cli() { case "$*" in "info server") printf 'config_file:%s\\r\\n' "$X/etc/redis/redis.conf";; "config get appendonly") echo appendonly; if [ -e "$X/restarted" ]; then echo ${a}; else echo ${mem}; fi;; "config get databases") echo databases; echo 16;; "info keyspace") printf '# Keyspace\\r\\n%s,avg_ttl=0\\r\\n' "${k}";; "info persistence") echo loading:0;; --rdb*) printf REDIS > "$2";; dbsize) echo 1;; esac; }`;
    const r = await run(d, 'nginx', step(rds, 'dumpredis2').replace(/\[ "\$\(id[\s\S]*?\n\n(?=# )/, '\n').replace(/> \S*redis-dbs\.txt/, '> /dev/null') + '\n' + `KSV=1; ` + step(rds, 'inredis2'), 'ok', '', R('', after).replace('"info keyspace") printf', `"info keyspace") if [ -z "$KSV" ]; then printf '# Keyspace\\r\\ndb0:keys=530,expires=20,avg_ttl=9\\r\\n'; return; fi; printf`).replace("\\r\\n' \"\"", `\\r\\n' "${ks}"`) + `; export KSV=; eval "real_$(declare -f systemctl)"; systemctl() { case "$*" in "stop redis-server") : > "$X/restarted";; esac; real_systemctl "$@"; }; eval "real_$(declare -f install)"; install() { case "$*" in *dump.rdb) :;; *) real_install "$@";; esac; }; export -f redis-cli`);
    say(`Redis ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : re && !re.test(r.out) ? '이유를 안 말해요' : kept && fs.existsSync(d + '/restarted') ? '멈추기 전에 Redis를 껐어요' : '', r); });
  // ── 12) 덤프가 끊기거나 명령이 실패하면 무엇이 안 됐고 무엇을 할지 말한다
  const lamp = conf('nginx', 'mysql', ['redis']), pgc = conf('nginx', '', ['pg']), G = (o, id) => { const [st, g] = parts(o); return st.some(x => x.id === id) ? g(id) : 'echo "그 단계가 없어요"; false'; };
  for (const [name, o, id, pre, re] of [
    ['mysqldump가 오류로 끝남', lamp, 'dumpsql1', 'mysqldump() { echo "-- half"; return 2; }', /STOP: the dump of \S+ did not finish[\s\S]*Nothing of it was sent\. Fix this, then run block 3a again/],
    ['mysqldump가 중간에 끊김', lamp, 'dumpsql2', 'mysqldump() { echo "-- half"; }', /STOP: the dump of \S+ did not finish[\s\S]*block 4a again[\s\S]*undo2 turns it on again/],
    ['pg_dump가 끊김', pgc, 'dumppg1', 'runuser() { case "$*" in *"pg_dump -Fc"*) return 1;; esac; }', /STOP: the dump of \S+ did not finish/],
    ['Redis 저장이 끊김', lamp, 'dumpredis1', 'redis-cli() { :; }', /STOP: the dump of Redis did not finish/],
    ['옮긴 파일이 온전하지 않음', lamp, 'sums1', 'sha256sum() { echo "db-mysql.sql: FAILED"; return 1; }', /FAILED[\s\S]*STOP: step 3\.\d+ did not finish\. The reason is in the lines above/]]) add(async () => {
    const d = box('nginx'), r = await run(d, 'nginx', /^dump/.test(id) ? G(o, id).replace(/\[ "\$\(id[\s\S]*?\n\n(?=# )/, '\n') : G(o, id), 'ok', '', pre); say(name, r.rc === 0 ? '멈추지 않아요' : !re.test(r.out) ? '무엇을 할지 말하지 않아요' : '', r); });
  // ── 13) 멈춘 뒤 새 서버가 지금 열려 있는지 사실대로 말하고, 첫 화면에 PHP 원문이 보이면 닫는다
  for (const web of ['nginx', 'apache']) { const w = web === 'apache' ? 'apache2' : 'nginx', o = conf(web, 'mysql', ['php']);
    for (const [name, id, SAY, down, pre, up, re] of [
      ['연 뒤 사이트가 502', 'startnew', 'ok', 'site-soon', '', true, new RegExp(`STOP: it all started[\\s\\S]*${w} is ON: this server can be opened by its IP now\\.\\nTo close it`)],
      ['열기 전에 멈춤', 'startnew', 'closed', '', '', false, new RegExp(`STOP: [\\s\\S]*${w} is closed, after a reboot too\\.`)],
      ...['web', 'startnew'].map(id => [`${id} 연 뒤 첫 화면에 PHP 원문`, id, 'ok', '', `eval "real_$(declare -f curl)"; export -f real_curl; curl() { local a=("$@") i; if [ -z "$INSIDE" ] && [ -e "$X/up" ]; then for i in "\${!a[@]}"; do if [ "\${a[i]}" = -o ]; then printf '<b>x</b>\\n<? $db="SECRET"; ?>\\n' > "\${a[i+1]}"; fi; done; echo "200 "; else real_curl "$@"; fi; }`, false, new RegExp(`shows PHP code as plain text, and the old server did not\\. ${w} was open for a moment and is closed again[\\s\\S]*${w} is closed, after a reboot too`)])]) add(async () => {
      const d = box(web), r = await run(d, web, G(o, id), SAY, down, pre); say(`${web} ${name}`, r.rc === 0 ? '멈추지 않아요' : r.up !== up || r.en !== up ? '열린 상태가 틀려요' : !re.test(r.out) ? '열려 있는지 말하지 않아요' : '', r); }); }
  // ── 14) 멈춘 뒤에도 DB를 쓰는 앱: 붙어 있는 접속과 늘어난 쓰기를 보고 이름을 댄다. 우리 명령과 읽기는 치지 않는다
  const cut14 = c => c.replace(/\[ "\$\(id[\s\S]*?\n\n(?=# )/, '\n'), dbc = { mysql: conf('', 'mysql', [], 'root', false), pg: conf('', '', ['pg'], 'root', false), redis: conf('', '', ['redis'], 'root', false) };
  for (const [k, o] of Object.entries(dbc)) { const all = parts(o)[0].filter(x => x.no && x.no[0] === '4').map(x => x.id.replace(/(sql|pg|redis)2$/, '')), at = x => all.indexOf(x);
    say(`DB만(${k}): 멈춤 → 확인 → 덤프 → 확인 → 보내기`, at('stop') < 0 || !(at('stop') < at('quiet') && at('quiet') < at('dump') && at('dump') < at('still') && at('still') < at('send2')) ? '순서가 틀려요: ' + all : '');
    say(`${k} 프로그램 이름만 말하고 인자는 안 보여 줌(비밀번호가 들어 있을 수 있음)`, /args=|cmdline/.test(G(o, 'quiet')) ? 'ps args를 찍어요' : '');
    const FK = `ps() { :; }; sleep() { [ "$WW" != grow ] || echo x >> "$X/n"; }; cnt() { cat "$X/n" 2>/dev/null | wc -l; }
mysql() { case "$*" in *processlist*3306*|*"'3306 "*) :;; *processlist*) if [ "$WW" = conn ]; then echo "  MySQL: user shop from 10.0.0.5:4100 (Sleep)"; fi;; *information_schema.tables*) printf 'table shop.orders\\t%s\\n' "$(cnt)";; esac; }
runuser() { case "$*" in *"'5432 "*) :;; *pg_stat_activity*) if [ "$WW" = conn ]; then echo "  PostgreSQL: user shop from 10.0.0.5 (psql)"; fi;; *pg_stat_user_tables*) printf 'table shop.orders\\t%s\\n' "$(cnt)";; esac; }
redis-cli() { case "$*" in "client list") echo "id=1 addr=127.0.0.1:1 laddr=127.0.0.1:6379 fd=8 name= cmd=client|list user=default"; if [ "$WW" = conn ]; then echo "id=2 addr=10.0.0.5:4100 laddr=1.1.1.1:6379 fd=9 name= cmd=rpush user=default"; fi;; "info commandstats") printf 'cmdstat_get:calls=%s,usec=1\\r\\ncmdstat_client|list:calls=%s,usec=1\\r\\ncmdstat_rpush:calls=%s,usec=1\\r\\n' "$RANDOM$RANDOM" "$RANDOM" "$(cnt)";; esac; }\n`;
    for (const [name, w, okd, re] of [['조용함', '', false, /Nobody uses the databases here now/], ['접속이 남음', 'conn', false, /STOP: something still uses[\s\S]*user shop from 10\.0\.0\.5|STOP: something still uses[\s\S]*Redis: from 10\.0\.0\.5:4100 \(last command: rpush\)/], ['잠깐씩 씀', 'grow', false, /STOP: something still uses[\s\S]*Changed within 10 seconds:\n  (table shop\.orders|Redis command rpush)/], ['일부러라고 적음', 'grow', true, /NOTE: something still uses/]]) add(async () => {
      const d = box('nginx'); if (okd) fs.writeFileSync(d + '/root/move/writers-ok', ''); const r = await run(d, 'nginx', cut14(G(o, 'quiet')), 'ok', '', `WW=${w}\n${FK}`), stop = w && !okd; say(`${k} 쓰는 앱: ${name}`, (r.rc !== 0) !== !!stop ? `종료 코드 ${r.rc}` : !re.test(r.out) ? '누구인지 말하지 않아요' : '', r); });
    add(async () => { const d = box('nginx'); const r = await run(d, 'nginx', cut14(G(o, 'quiet')) + '\necho x >> "$X/n"\n' + cut14(G(o, 'still')), 'ok', '', `WW=\n${FK}`); say(`${k} 덤프하는 동안 씀`, r.rc === 0 ? '멈추지 않아요' : !/STOP: something still uses[\s\S]*Changed while the last copy was made/.test(r.out) ? '말하지 않아요' : '', r); });
    // 다른 서버에서 붙던 DB: 새 서버가 받을 준비가 될 때까지 열렸다고 하지 않는다. 모두에게 열라고 하지 않는다
    const port = { mysql: 3306, pg: 5432, redis: 6379 }[k];
    for (const [name, row, bind, okd, ok, re] of [['준비 안 됨', '10.0.0.5 shop', '127.0.0.1', false, false, new RegExp(`STOP: these used a database[\\s\\S]*shop from 10\\.0\\.0\\.5, port ${port}:[\\s\\S]*ufw allow from 10\\.0\\.0\\.5 to any port ${port} proto tcp`)], ['준비됨', '10.0.0.5 shop', '203.0.113.20', false, true, /NOTE: these programs still call 203\.0\.113\.10/], ['일부러 뺌', '10.0.0.5 shop', '127.0.0.1', true, true, null], ['옛 서버 자신의 주소로 붙음', '203.0.113.10 shop self', '203.0.113.20', false, false, /called the database at 203\.0\.113\.10/]]) add(async () => {
      const d = box('nginx'), up = bind !== '127.0.0.1'; fs.writeFileSync(d + '/root/move/dbremote.txt', `${port} ${row}\n`); if (okd) fs.writeFileSync(d + '/root/.server-move.state/remote-ok', '');
      const r = await run(d, 'nginx', G(o, 'startnew'), 'ok', '', `ss() { echo "LISTEN 0 80 ${bind}:${port} 0.0.0.0:*"; }; ufw() { printf 'Status: active\\n22/tcp ALLOW Anywhere\\n${up ? port + '/tcp ALLOW 10.0.0.5\\n' : ''}'; }; eval "real_$(declare -f mysql)"; mysql() { case "$*" in *"COUNT(*) FROM mysql.user"*) echo 1;; *) real_mysql "$@";; esac; }`);
      say(`${k} 밖에서 붙던 DB: ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : re && !re.test(r.out) ? '할 일을 말하지 않아요' : /ufw allow (3306|5432|6379)/.test(r.out) ? '모두에게 열라고 해요' : '', r); }); }
  // 누가 어디서 붙었는지 적기: 이름은 주소로 바꾸고, 자기 주소는 따로 적고, 이 서버 안의 접속은 뺀다
  add(async () => { const d = box('nginx'), l = G(dbc.mysql, 'quiet').split('\n'), i = l.findIndex(x => x.startsWith('{ cat ') && x.includes('dbremote')); let j = i; while (j >= 0 && !/dbremote\.new \S*dbremote\.txt$/.test(l[j])) j++;
    const r = await run(d, 'nginx', i < 0 ? 'false' : l.slice(i, j + 1).join('\n') + '\ncat /root/move/dbremote.txt', 'ok', '', `mysql() { printf '3306 app1.lan shop\\n3306 10.0.0.7 shop\\n3306 oldname shop\\n3306 203.0.113.10 shop\\n3306 172.18.0.4 shop\\n'; }; hostname() { echo '203.0.113.10 172.18.0.1 '; }; getent() { case "$*" in *app1.lan) echo '10.0.0.5 STREAM app1.lan';; *oldname) echo '127.0.1.1 STREAM oldname';; *) return 2;; esac; }; ip() { case "$*" in *172.18.0.4) echo '172.18.0.4 dev br-1a2b src 172.18.0.1 uid 0';; *) echo "$3 via 10.0.0.1 dev eth0 src 203.0.113.10 uid 0";; esac; }`);
    say('밖에서 붙은 접속 적기', r.out.trim() !== '3306 10.0.0.5 shop\n3306 10.0.0.7 shop\n3306 172.18.0.4 shop 172.18.0.1\n3306 203.0.113.10 shop self' ? '다르게 적어요: ' + r.out : '', r); });
  // 비밀번호: 옛 서버의 해시와 맞는지 먼저 보고, 다르면 아무것도 바꾸지 않는다. 시험용 계정은 남기지 않는다
  for (const web of ['mariadb', 'mysql']) { const o = conf('nginx', web, []);
    for (const [name, hash, good, okd, ok, re] of [['맞음', 'localhost\\tp\\t2A41', 1, false, true, null], ['틀림', 'localhost\\tp\\t2A41', 0, false, false, /STOP: this is not the password that \S+ has on the old server\. Nothing was changed/], ['새 비밀번호를 일부러', 'localhost\\tp\\t2A41', 0, true, true, null], ['소켓 로그인', 'localhost\\tauth_socket\\t', 0, false, true, /NOTE: could not compare/]]) add(async () => {
      const d = box('nginx'); fs.writeFileSync(d + '/realpw', 'pw1'); fs.writeFileSync(d + '/root/move/dbauth.txt', hash.replace(/\\t/g, '\t') + '\n'); if (okd) fs.writeFileSync(d + '/root/.server-move.state/pw-ok', '');
      const r = await run(d, 'nginx', G(o, 'dbuser').replace(/^(.*read -rsp .*)$/m, `{ $1; } <<< 'pw1'`), 'ok', '', `eval "real_$(declare -f mysql)"; mysql() { case "$*" in *"-u sf_move_check"*) [ ${good} = 1 ];; *"DROP USER 'sf_move_check'"*) rm -f "$X/tmpuser";; *UNHEX*) echo HASHHASH;; "") local I; I=$(cat; echo .); case "$I" in *sf_move_check*) : > "$X/tmpuser"; echo "$I" >> "$X/made";; *) real_mysql <<< "\${I%.}";; esac;; *) real_mysql "$@";; esac; }`);
      const sql = fs.existsSync(d + '/sql') ? fs.readFileSync(d + '/sql', 'utf8') : ''; say(`${web} 비밀번호 견주기: ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : re && !re.test(r.out) ? '말하지 않아요' : fs.existsSync(d + '/tmpuser') ? '시험용 계정이 남아요' : !ok && sql ? '비밀번호를 바꿨어요' : /2A41|HASHHASH|pw1/.test(r.out) ? '비밀번호나 해시가 화면에 보여요' : '', r); }); }
  // 목록에 없는 데이터베이스: 이름을 대고 멈춘다. 보여 준 줄을 그대로 돌리면 지나가고, 뺐다고 다시 말한다
  for (const [name, o, pre, miss] of [['MySQL', dbc.mysql, `mysql() { case "$*" in *"SHOW DATABASES"*) printf 'mysql\\nsys\\nshop\\nSHOP\\nit'"'"'s b\\n';; esac; }`, ["mysql it's b", 'mysql SHOP']], ['PostgreSQL', dbc.pg, `runuser() { case "$*" in *pg_database*) printf 'postgres crm\\npostgres Stats\\n';; *COUNT*) echo 2;; esac; }`, ['postgres Stats', 'postgres postgres']]]) add(async () => {
    const d = box('nginx'), l = G(o, 'fresh').split('\n'), i = l.findIndex(x => x.startsWith('ALLDB=')), j = l.findIndex(x => /dbs-left\.txt \]; then echo "NOTE/.test(x)), part = l.slice(i, j + 1).join('\n'), a = i < 0 ? { rc: 0, out: '' } : await run(d, 'nginx', `( set -eo pipefail\n${part}\n)`, 'ok', '', pre);
    const lines = a.out.split('\n').filter(x => x.startsWith('  echo ')), b = await run(d, 'nginx', `( set -eo pipefail\n${lines.join('\n')}\n${part}\n)`, 'ok', '', pre), got = fs.existsSync(d + '/root/move/dbs-skip.txt') ? fs.readFileSync(d + '/root/move/dbs-skip.txt', 'utf8').trim().split('\n').sort().join('|') : '';
    say(`목록에 없는 ${name} → 멈추고, 일부러 빼면 지나감`, a.rc === 0 || !/STOP: this server has databases that are not in your list/.test(a.out) ? '안 멈춰요' : got !== [...miss].sort().join('|') ? '이름이 달라요: ' + got : b.rc || !/NOTE: you left these databases out/.test(b.out) ? '뺀 뒤에도 막혀요: ' + b.out.slice(0, 200) : '', a); });
  // 덤프가 없거나 깨졌으면 비밀번호를 묻지도 바꾸지도 않는다
  for (const [name, f] of [['없음', 'SHA256SUMS'], ['깨짐', '']]) add(async () => { const d = box('nginx'); if (f) fs.rmSync(d + '/root/move/' + f); else fs.writeFileSync(d + '/root/move/db-mysql.sql', 'half\n'); fs.writeFileSync(d + '/stale', '');
    const r = await run(d, 'nginx', G(dbc.mysql, 'dbuser').replace(/^(.*read -rsp .*)$/m, `{ $1; } <<< 'pw1'`), 'ok'); say(`덤프가 ${name} → 비밀번호를 안 바꿈`, r.rc === 0 || !/Run block 3a on the old server first/.test(r.out) ? '말하지 않아요: ' + r.out.slice(0, 200) : fs.existsSync(d + '/sql') || /database password/i.test(r.out) ? '비밀번호를 바꿔요' : '', r); });
  // 예약 이벤트: 옛 서버와 새 서버의 event_scheduler가 다를 때만 말한다
  for (const [was, now, re] of [['ON', 'OFF', /they do not run here[\s\S]*shop\.ev[\s\S]*event_scheduler = ON[\s\S]*systemctl restart/], ['ON', 'ON', null], ['OFF', 'OFF', null], ['OFF', 'ON', /did not run there, but they run here[\s\S]*shop\.ev/]]) add(async () => { const d = box('nginx'); fs.writeFileSync(d + '/root/move/events.txt', was + '\nshop.ev\n');
    const c = G(dbc.mysql, 'startnew'), i = c.indexOf('\nEV=$('), r = await run(d, 'nginx', i < 0 ? 'false' : `( set -eo pipefail${c.slice(i)}`, 'ok', '', `mysql() { echo ${now}; }`);
    say(`event_scheduler 옛 ${was}, 새 ${now}`, r.rc ? '멈춰요: ' + r.out.slice(0, 200) : re ? !re.test(r.out) && '말하지 않아요: ' + r.out.slice(0, 200) : /NOTE/.test(r.out) && '쓸데없이 말해요', r); });
  // 새 서버에 원래 있던 같은 이름의 PM2 앱
  for (const [name, cwd, ours, ok] of [['다른 폴더의 앱', '/opt/x', '', false], ['전에 옮긴 앱', '/opt/x', 'crm\n', true], ['옮기는 폴더의 앱', '/srv/app', '', true], ['이름이 다름', '/opt/y', '', true]]) add(async () => { const d = box('nginx'); fs.writeFileSync(d + '/root/move/dump.pm2', '[{"name":"crm"}]'); fs.writeFileSync(d + '/root/.server-move.state/pm2-ours', ours);
    const r = await run(d, 'nginx', G(nd, 'pmclash').replace(/ (\/root\/move\/dump\.pm2) (\/root\/\.server-move\.state\/pm2-ours) /, process.platform === 'win32' ? ` '${d}$1' '${d}$2' ` : ' $1 $2 '), 'ok', '', `pm2() { echo '[{"name":"${name === '이름이 다름' ? 'other' : 'crm'}","pm2_env":{"pm_cwd":"${cwd === '/srv/app' ? posix(d) + cwd : cwd}"}}]'; }`);
    say(`PM2 이름이 같은 앱: ${name}`, (r.rc === 0) !== ok ? `종료 코드 ${r.rc}` : !ok && !/STOP: these PM2 apps[\s\S]*\n  crm   \(the app in \/opt\/x\)/.test(r.out) ? '이름을 안 대요' : '', r); });
}
// ── 4) bash -i로 읽어 보기
const sh = (args, src) => new Promise(done => { const f = `${root}/${k++}.sh`; fs.writeFileSync(f, src); const p = spawn(BASH, ['--norc', '--noprofile', ...args, f], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, HISTFILE: '/dev/null' } }); let out = '', err = '';
  p.stdout.on('data', b => out += b); p.stderr.on('data', b => err += b); p.on('close', () => done({ out, err })); });
add(async () => {
  const T = [...texts], src = l => l.map((x, i) => `f${i}() {\n:\n${x}\n}\n`).join('') + 'declare -f\n', ways = [[], ['-i', '-o', 'history', '-o', 'histexpand']]; n++;
  const [s, i, s1, i1] = await Promise.all([T, ['echo "a !~ b"\necho c']].flatMap(l => ways.map(w => sh(w, src(l)))));
  if (s1.out === i1.out || !s1.out.includes('!~')) return fail('bash -i가 ! 를 바꿔 읽지 않아서 이 검사를 믿을 수 없어요'); // 일부러 넣은 틀린 줄
  const cut = x => x.out.split(/^(?=f\d+ \(\))/m), S = cut(s), I = new Set(cut(i));
  const diff = S.filter(x => !I.has(x));
  if (S.length !== T.length || diff.length) fail(`bash -i로 읽으면 바뀌는 단계 ${diff.length}개: ${(diff[0] || s.err).slice(0, 160)} … ${(i.err.match(/.*event not found/) || [''])[0]}`); else console.log(`  맞음 명령 ${T.length}개를 bash -i로 읽어도 그대로`);
});
(async () => {
  await Promise.all(Array.from({ length: Math.max(4, os.cpus().length) }, async () => { while (jobs.length) await jobs.shift()(); }));
  fs.rmSync(root, { recursive: true, force: true });
  console.log(bad ? `FAIL ${bad}개` : `PASS ${n}개 (${Math.round(process.uptime())}초)`); process.exit(bad ? 1 : 0);
})();
