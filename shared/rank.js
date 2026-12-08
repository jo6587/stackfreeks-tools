// /shared/rank.js — 랭킹 API 클라이언트. 로그인 없이 닉네임 + 이 기기에만 저장되는 무작위 번호(sf-device).
// 서버: rank-api/server.py (rank.stackfreeks.com). 로컬 확인은 ?api=http://127.0.0.1:포트 (localhost 주소만 받는다).
window.SFRank = (function () {
  var q = new URLSearchParams(location.search).get('api');
  var API = q && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q) ? q : 'https://rank.stackfreeks.com';
  var EN = document.documentElement.lang === 'en';
  function T(ko, en) { return EN ? en : ko; }
  var WHY = {
    'bad nick': T('닉네임은 한글·영문·숫자·밑줄로 12자까지예요.', 'Nicknames are up to 12 letters, numbers or underscores.'),
    'bad token': T('이 판은 이미 올렸거나 너무 오래됐어요. 한 판 더 해요.', 'This round was already sent or is too old. Play one more.'),
    'bad score': T('이 기록은 받을 수 있는 범위를 벗어났어요. 한 판 더 해요.', 'This score is outside the range we accept. Play one more.'),
    'bad timing': T('판이 너무 빨리 끝났거나 너무 오래됐어요. 한 판 더 해요.', 'That round ended too fast or took too long. Play one more.'),
    'nick taken': T('다른 사람이 쓰고 있는 닉네임이에요. 닉네임을 바꿔서 다시 올려 주세요.', 'Someone else already uses this nickname. Change it and send again.')
  };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function device() {
    var d = get('sf-device');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(d || '')) {  // 깨진 값이면 새로 만든다(서버가 거절한다)
      d = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); });
      set('sf-device', d);
    }
    return d;
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  function digits(n, unit) {  // 세 칸 이상, 숫자가 길면 칸을 늘린다(반응속도 1200ms)
    unit = unit || 'ml';
    var s = String(n).padStart(3, '0');
    return '<span class="digits" aria-label="' + n + unit + '"><b>' + s.split('').join('</b><b>') + '</b><small>' + unit + '</small></span>';
  }
  // 기록이 없거나 서버가 멀어도 다섯 줄 자리는 그대로 둔다
  function ghost(ol, msg, unit) {
    var h = '';
    for (var i = 1; i <= 5; i++) h += '<li class="ghost" aria-hidden="true"><span class="rank-no">' + i + '</span><span class="rank-nick">—</span><span class="digits"><b>–</b><b>–</b><b>–</b><small>' + (unit || 'ml') + '</small></span></li>';
    ol.innerHTML = h + '<li class="empty">' + msg + '</li>';
  }
  return {
    api: API,
    nick: function () { return get('sf-nick') || ''; },
    // 회원증 닉네임이 있으면 닉네임 칸을 숨기고 '회원증 닉네임 OOO · 바꾸기'로 보여 준다(올리기 버튼은 그대로)
    useCard: function (form, input) {
      var n = this.nick(), who = form.querySelector('.rb-who');
      if (!document.getElementById('rb-who-css')) {
        var st = document.createElement('style'); st.id = 'rb-who-css';
        st.textContent = '.rb-who{flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 10px;color:var(--ink-2)}.rb-who>b{color:var(--ink);font-family:var(--font-d);font-weight:400;font-size:1.1em}' +
          '.rb-change{margin-left:6px;min-height:32px;padding:0 6px;border:0;background:none;font:inherit;color:var(--ink-2);text-decoration:underline;cursor:pointer}';
        document.head.append(st);
      }
      if (!who) { who = document.createElement('div'); who.className = 'rb-who'; form.prepend(who); }
      input.value = n;
      var lab = form.querySelector('label[for="' + input.id + '"]:not(.sr-only)');  // 보이는 '닉네임으로 올리기' 안내는 칸과 함께 숨긴다
      input.hidden = !!n; who.hidden = !n; if (lab) lab.hidden = !!n;
      if (!n) return;
      who.textContent = '';
      var c = document.createElement('button'), tk = window.SFCard && SFCard.ticket && SFCard.ticket();
      c.type = 'button'; c.className = 'rb-change'; c.textContent = T('닉네임 바꾸기', 'Change nickname');
      c.addEventListener('click', function () { who.hidden = true; input.hidden = false; if (lab) lab.hidden = false; input.focus(); input.select(); });
      if (tk) who.append(tk, c);  // 회원증 팝업이 있는 페이지: 아이콘·닉네임·번호가 든 작은 회원증
      else { var b = document.createElement('b'); b.textContent = n; who.append(T('회원증 닉네임 ', 'Card nickname '), b, c); }
    },
    best: function (game, err) {  // 이 기기 최고 기록(작을수록 좋다)을 갱신하고 돌려준다
      var k = 'sf-best-' + game, b = get(k);
      b = b === null ? err : Math.min(+b, err);
      set(k, b); return b;
    },
    start: function (game) {
      return post('/start', { game: game }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return j && j.token; }).catch(function () { return null; });
    },
    submit: function (game, token, nick, data) {
      nick = (nick || '').trim();
      var body = Object.assign({ token: token, game: game, nick: nick, device: device() }, data);
      return post('/submit', body).then(function (r) {
        if (r.status === 429) return { ok: false, message: T('잠깐 쉬었다가 다시 올려 주세요.', 'Take a short break, then send it again.') };
        if (r.ok) set('sf-nick', nick);  // 서버가 받은 닉네임만 이 기기 닉네임으로(남의 닉네임은 남기지 않는다)
        return r.json().then(function (j) { return r.ok ? { ok: true, data: j } : { ok: false, message: WHY[j.error] || T('기록이 올라가지 않았어요(', 'Your record was not saved (') + j.error + ').' }; });
      }).catch(function () { return { ok: false, message: T('랭킹 서버에 닿지 않아요. 잠시 뒤에 다시 해 주세요.', 'Can’t reach the ranking server. Please try again in a bit.') }; });
    },
    // unit이 있으면 점수 하나짜리 테스트(행의 score), 없으면 라면(행의 err ml)
    renderTop: function (game, ol, n, unit, fresh) {  // fresh: 방금 올린 기록이 보이게 15초 캐시를 건너뛴다
      return fetch(API + '/top?game=' + encodeURIComponent(game), fresh ? { cache: 'no-cache' } : undefined).then(function (r) { return r.json(); }).then(function (j) {
        var rows = (j.rows || []).slice(0, n || 20);
        ol.textContent = '';
        if (!rows.length) { ghost(ol, T('아직 기록이 없어요. 첫 기록의 주인공이 돼요.', 'No records yet. Yours could be the first.'), unit); return; }
        rows.forEach(function (r, i) {
          var li = document.createElement('li');
          li.innerHTML = '<span class="rank-no">' + (i + 1) + '</span><span class="rank-nick"></span>' + (unit ? digits(r.score, unit) : digits(r.err));
          li.querySelector('.rank-nick').textContent = r.nick;
          ol.append(li);
        });
      }).catch(function () { ghost(ol, T('랭킹 서버에 닿지 않아요. 게임은 그대로 할 수 있어요.', 'Can’t reach the ranking server. The game still works.'), unit); });
    },
    // 툴 모양 테스트(/test/)용 랭킹 칸: 상위 5명 + 끝난 판을 올리는 닉네임 칸.
    // 페이지는 판이 시작될 때 start(), 끝나면 show(점수), 다시 할 때 hide()만 부른다.
    // note=[한국어, 영어]: 랭킹에 들어가는 모드만 따로 있을 때 제목 아래 한 줄(예: 5초 모드만).
    attach: function (box, game, unit, note) {
      var self = this, token = null, score = null, id = 'rb-nick-' + game;
      var bi = function (ko, en) { return '<span class="lang-en">' + en + '</span><span class="lang-ko">' + ko + '</span>'; };
      box.innerHTML = '<h2 class="rb-title">' + bi('랭킹', 'Ranking') + '</h2>' +
        (note ? '<p class="rb-label">' + bi(note[0], note[1]) + '</p>' : '') +
        '<p class="rb-score" hidden></p>' +
        '<form class="rb-form" hidden><label class="rb-label" for="' + id + '">' + bi('닉네임으로 이번 기록 올리기', 'Post this score with a nickname') + '</label>' +
        '<div class="rb-row"><input id="' + id + '" maxlength="12" autocomplete="nickname" spellcheck="false">' +
        '<button class="btn btn-primary" type="submit">' + bi('올리기', 'Post') + '</button></div></form>' +
        '<p class="rb-msg" aria-live="polite"></p><ol class="rank-list"></ol>' +
        '<p class="rb-more"><a href="' + (EN ? '/ranking/' : '/ranking/ko/') + '">' + bi('전체 랭킹', 'Full ranking') + '</a></p>';
      var form = box.querySelector('form'), input = box.querySelector('input'), msg = box.querySelector('.rb-msg'), ol = box.querySelector('ol'), now = box.querySelector('.rb-score');
      var load = function (fresh) { self.renderTop(game, ol, 5, unit, fresh); };
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!token) { msg.textContent = T('랭킹 서버에 닿지 않아 이번 판은 올릴 수 없어요.', 'Can’t reach the ranking server, so this round can’t be posted.'); return; }
        var btn = form.querySelector('button'); btn.disabled = true;
        self.submit(game, token, input.value, { score: score }).then(function (r) {
          btn.disabled = false;
          if (!r.ok) { msg.textContent = r.message; return; }
          token = null; form.hidden = true;
          var d = r.data;
          msg.textContent = d.total === 1 ? T('첫 기록이에요 · 1등', 'First record · #1')
            : T(d.total + '명 중 ' + d.rank + '등 · 상위 ' + d.top_percent + '%', '#' + d.rank + ' of ' + d.total + ' · top ' + d.top_percent + '%');
          load(true);
        });
      });
      load();
      return {
        start: function () { token = null; self.start(game).then(function (t) { token = t; }); },
        show: function (s) {
          if (window.SFCount) SFCount('done');  // shortcut: 랭킹에 들어가는 모드의 판만 센다(에임 10개·클릭 5초), 모드별로 세야 하면 페이지에서 부르기
          score = s; self.useCard(form, input); msg.textContent = ''; form.hidden = false;
          now.textContent = T('이번 기록 ', 'This round ') + s + ' ' + unit; now.hidden = false;
          // 게임 화면(game-page.js)이면 끝난 화면을 잠깐 보여 준 뒤 랭킹 시트를 띄운다
          if (window.SFSheet) setTimeout(function () { SFSheet.open('rankSheet'); }, 700);
        },
        hide: function () { form.hidden = true; msg.textContent = ''; now.hidden = true; }
      };
    }
  };
})();
