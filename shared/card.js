// /shared/card.js — 회원증을 페이지 대신 팝업으로(KEPIGAME처럼 헤더 오른쪽 버튼 → 팝업).
// - 헤더 a.p-card: 닉네임을 보여 주고, 누르면 회원증 팝업(#cardSheet)을 연다. href(/ko/#card)는 JS 없는 화면용.
// - 홈의 #homeCard: 오른쪽 칸 맨 위 작은 회원증.
// - 주소가 #card로 끝나면 열면서 바로 팝업을 띄운다(예전 /card/ 주소는 _redirects로 여기 온다).
// 기록은 이 기기 localStorage(sf-nick·sf-face·sf-device·sf-joined·sf-best-*)에서만 읽는다.
(function () {
  var ko = (document.documentElement.getAttribute('data-force-lang') || document.documentElement.lang) === 'ko';
  var T = ko ? {
    card: '회원증', title: 'STACKFREEKS CAMP', issued: '발급 ', recN: '기록 ', nick: '닉네임', none: '아직 없어요', count: '개',
    badgeList: '게임별 배지', notYet: '아직', nextGame: '다음 게임', foot: '이 카드는 이 브라우저에만 있어요. 브라우저 데이터를 지우면 함께 사라져요.',
    recs: '내 기록', noRec: '아직 기록이 없어요', best: '최고 기록 ', first: '첫 판 하기', again: '한 판 더',
    change: '닉네임 바꾸기', ph: '한글·영문·숫자 12자까지', save: '저장', saved: '저장했어요.', taken: '다른 사람이 쓰고 있는 닉네임이에요. 다른 걸로 해 주세요.',
    badNick: '닉네임은 한글·영문·숫자·밑줄로 12자까지예요.', blocked: '이 브라우저는 저장을 막고 있어요(시크릿 창일 수 있어요).',
    keep: '랭킹에 이미 올린 기록의 닉네임은 바뀌지 않아요. 다음에 올리는 기록부터 새 닉네임으로 올라가요.',
    wipe: '이 기기의 회원증과 기록 지우기', wipeAsk: '이 기기의 닉네임, 기록, 배지를 지울까요? 되돌릴 수 없어요. 랭킹에 이미 올린 기록은 남아요.',
    face: '아이콘', faceNone: '없음', faceNames: { ren: '불씨 렌', acorn: '도토리', drop: '물방울', mallow: '마시멜로', pinecone: '솔방울', mushroom: '버섯', raccoon: '너구리', fox: '여우', owl: '부엉이', bear: '곰', cloud: '구름', pebble: '조약돌', leaf: '단풍잎' },
    wiped: '지웠어요. 새 회원증이 만들어졌어요.', close: '닫기', mine: '내 회원증', open: '회원증 보기', badgeN: '배지 ', noNum: '첫 기록 뒤 발급'
  } : {
    card: 'My card', title: 'STACKFREEKS CAMP', issued: 'Issued ', recN: 'Records: ', nick: 'Nickname', none: 'Not set yet', count: '',
    badgeList: 'Badges by game', notYet: 'Not yet', nextGame: 'Next game', foot: 'This card lives only in this browser. Clearing your browser data deletes it too.',
    recs: 'My records', noRec: 'No record yet', best: 'Best ', first: 'Play first round', again: 'Play again',
    change: 'Change nickname', ph: 'Up to 12 letters or numbers', save: 'Save', saved: 'Saved.', taken: 'Someone else already uses this nickname. Please pick another.',
    badNick: 'Use up to 12 letters, numbers, spaces or underscores.', blocked: 'This browser blocks saving (it may be a private window).',
    keep: 'Scores already on the ranking keep the old nickname. New scores will use the new one.',
    wipe: 'Delete the card and records on this device', wipeAsk: 'Delete the nickname, records and badges on this device? This cannot be undone. Scores already on the ranking stay.',
    face: 'Icon', faceNone: 'None', faceNames: { ren: 'Ren the ember', acorn: 'Acorn', drop: 'Water drop', mallow: 'Marshmallow', pinecone: 'Pinecone', mushroom: 'Mushroom', raccoon: 'Raccoon', fox: 'Fox', owl: 'Owl', bear: 'Bear', cloud: 'Cloud', pebble: 'Pebble', leaf: 'Maple leaf' },
    wiped: 'Deleted. A new card was made.', close: 'Close', mine: 'My card', open: 'Open my card', badgeN: 'Badges: ', noNum: 'After 1st score'
  };
  // 게임이 늘면 한 줄씩 더한다. 기록은 작을수록 좋다(라면: 550ml에서 벗어난 ml).
  var GAMES = [ko ? {
    id: 'ramen', name: '라면 물', full: '라면 물 맞추기', url: '/games/ramen/ko/', unit: 'ml 차이',
    grade: function (e) { return e <= 5 ? ['눈대중 장인', 'gold'] : e <= 20 ? ['거의 정확', 'on'] : ['도전 완료', 'on']; },
    next: function (e) { return e === null ? '한 판 하면 첫 도장을 받아요' : e > 20 ? '20ml 이하면 거의 정확 도장' : e > 5 ? '5ml 이하면 눈대중 장인 도장' : ''; }
  } : {
    id: 'ramen', name: 'Ramen Water', full: 'Ramen Water', url: '/games/ramen/ko/', unit: ' ml off',
    grade: function (e) { return e <= 5 ? ['Eyeball Master', 'gold'] : e <= 20 ? ['Nearly Exact', 'on'] : ['Gave It a Go', 'on']; },
    next: function (e) { return e === null ? 'Play one round to get your first stamp' : e > 20 ? 'Within 20 ml earns the Nearly Exact stamp' : e > 5 ? 'Within 5 ml earns the Eyeball Master stamp' : ''; }
  }];
  var NICK = /^[가-힣A-Za-z0-9_ ]{1,12}$/;  // rank-api/server.py NICK과 같다
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  // 닉네임은 기기 하나가 쓴다: 저장 전에 랭킹 서버(rank-api /nick)에 내 것으로 해 둔다. 주소·기기 번호는 rank.js와 같은 규칙
  function claimNick(n) {
    var q = new URLSearchParams(location.search).get('api');
    var api = q && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q) ? q : 'https://rank.stackfreeks.com';
    var d = get('sf-device');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(d || '')) {
      d = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); });
      set('sf-device', d);
    }
    // 서버에 닿지 않으면 저장은 그대로 한다(랭킹에 올릴 때 서버가 다시 본다)
    return fetch(api + '/nick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nick: n, device: d }) })
      .then(function (r) { return r.status !== 409; }, function () { return true; });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var REN = '<img src="/shared/scene/ren.webp" alt="" width="436" height="604">';
  // 회원증 아이콘(sf-face). 기본은 없음: 닉네임 첫 글자를 보여 준다. 그림은 /shared/face/<id>.webp(출처 ART.md)
  var FACES = ['ren', 'acorn', 'drop', 'mallow', 'pinecone', 'mushroom', 'raccoon', 'fox', 'owl', 'bear', 'cloud', 'pebble', 'leaf'];
  function faceHTML(id, nick) {
    if (id === 'ren') return REN;
    if (FACES.indexOf(id) >= 0) return '<img class="mc-pic" src="/shared/face/' + id + '.webp" alt="" width="256" height="256">';
    var c = el('span', 'mc-init', nick ? Array.from(nick)[0].toUpperCase() : ''); return c.outerHTML;
  }

  if (!document.querySelector('link[href^="/shared/card.css"]')) {
    var css = el('link'); css.rel = 'stylesheet'; css.href = '/shared/card.css?v=20261209c'; document.head.append(css);
  }

  function state() {
    var joined = get('sf-joined');
    if (!joined) { var d = new Date(); joined = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); set('sf-joined', joined); }
    var dev = get('sf-device'), have = 0;
    var games = GAMES.map(function (g) {
      var raw = get('sf-best-' + g.id), best = raw === null ? null : +raw;
      if (best !== null) have++;
      return { g: g, best: best };
    });
    var no = dev ? (dev.slice(0, 4) + '-' + dev.slice(4, 8)).toUpperCase() : '';  // 번호(기기 id)는 랭킹에 첫 기록을 올릴 때 생긴다
    return { nick: get('sf-nick'), face: get('sf-face'), no: no ? 'No. ' + no : T.noNum, num: no, joined: joined.replace(/-/g, '.'), have: have, games: games };
  }

  // 헤더 버튼: 닉네임(없으면 "회원증"). i18n.js가 data-i18n으로 글자를 덮지 않게 속성을 뗀다
  function label() {
    var s = state();
    document.querySelectorAll('a.p-card').forEach(function (a) {
      a.removeAttribute('data-i18n');
      a.removeAttribute('aria-current');
      a.textContent = '';
      a.classList.add('mc-pill');
      a.append(el('span', null, s.nick || T.card));
      if (s.num) a.append(el('small', null, s.num.slice(0, 4)));  // 번호는 첫 기록을 올린 뒤에 생긴다
      a.setAttribute('aria-label', T.mine + (s.nick ? ': ' + s.nick : ''));
    });
  }

  var sheet;
  function build() {
    sheet = el('dialog', 'sheet'); sheet.id = 'cardSheet'; sheet.setAttribute('aria-label', T.mine);
    sheet.innerHTML = '<div class="sheet-head"><button class="sheet-x g-icon" type="button" aria-label="' + T.close + '">' +
      '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></button></div>' +
      '<div class="sheet-body">' +
      '<article class="mc-card"><div class="mc-main"><div class="mc-ttl"><b>' + T.title + '</b><span data-k="joined"></span></div>' +
      '<div class="mc-who"><div class="mc-face" data-k="face"></div><div><div data-k="nick"></div><div class="mc-sum" data-k="count"></div></div></div>' +
      '<ul class="mc-badges" data-k="badges" aria-label="' + T.badgeList + '"></ul></div>' +
      '<div class="mc-stub"><small>No.</small><span data-k="no"></span></div></article><p class="mc-foot">' + T.foot + '</p>' +
      '<section class="mc-sec"><h2 id="mc-face-h">' + T.face + '</h2><div class="mc-faces" role="radiogroup" aria-labelledby="mc-face-h" data-k="faces"></div></section>' +
      '<section class="mc-sec"><h2>' + T.recs + '</h2><div data-k="recs"></div></section>' +
      '<section class="mc-sec"><h2>' + T.change + '</h2><form class="mc-form" novalidate><label class="sr-only" for="mc-nick">' + T.nick + '</label>' +
      '<input id="mc-nick" maxlength="12" autocomplete="nickname" placeholder="' + T.ph + '"><button class="mc-btn" type="submit">' + T.save + '</button></form>' +
      '<p class="mc-msg" role="status"></p><p class="mc-note">' + T.keep + '</p><button class="mc-wipe" type="button">' + T.wipe + '</button></section></div>';
    var q = function (s) { return sheet.querySelector(s); };
    q('.sheet-x').addEventListener('click', function () { sheet.close(); });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });  // 바깥 어두운 곳을 누르면 닫힌다
    sheet.addEventListener('close', function () { if (location.hash === '#card') history.replaceState(null, '', location.pathname + location.search); });
    q('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = q('#mc-nick').value.trim(), msg = q('.mc-msg');
      if (!NICK.test(v)) { msg.className = 'mc-msg bad'; msg.textContent = T.badNick; return; }
      var btn = q('.mc-form button'); btn.disabled = true;
      claimNick(v).then(function (mine) {
        btn.disabled = false;
        if (!mine) { msg.className = 'mc-msg bad'; msg.textContent = T.taken; return; }
        if (!set('sf-nick', v)) { msg.className = 'mc-msg bad'; msg.textContent = T.blocked; return; }
        msg.className = 'mc-msg'; msg.textContent = T.saved; refresh();
      });
    });
    q('.mc-faces').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-face]');
      if (!b) return;
      var id = b.getAttribute('data-face');
      if (id ? !set('sf-face', id) : (function () { try { localStorage.removeItem('sf-face'); return true; } catch (er) { return false; } })()) {
        q('.mc-msg').className = 'mc-msg bad'; q('.mc-msg').textContent = T.blocked; return;
      }
      refresh();
      var now = q('.mc-faces [aria-checked="true"]'); if (now) now.focus();
    });
    q('.mc-wipe').addEventListener('click', function () {
      if (!confirm(T.wipeAsk)) return;
      ['sf-nick', 'sf-face', 'sf-device', 'sf-joined'].concat(GAMES.map(function (g) { return 'sf-best-' + g.id; }))
        .forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      q('.mc-msg').className = 'mc-msg'; q('.mc-msg').textContent = T.wiped; refresh();
    });
    document.body.append(sheet);
  }

  function fill() {
    if (!sheet) return;
    var s = state(), q = function (k) { return sheet.querySelector('[data-k="' + k + '"]'); };
    q('no').textContent = s.num || T.noNum; q('no').className = s.num ? '' : 'wait';
    q('nick').textContent = s.nick || T.none; q('nick').className = 'mc-nick' + (s.nick ? '' : ' none');
    q('joined').textContent = T.issued + s.joined;
    q('face').innerHTML = faceHTML(s.face, s.nick);
    var fs = q('faces'); fs.textContent = '';
    [''].concat(FACES).forEach(function (id) {
      var b = el('button', 'mc-face mc-pick'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('data-face', id);
      var on = id ? s.face === id : FACES.indexOf(s.face) < 0;
      b.setAttribute('aria-checked', on ? 'true' : 'false'); b.setAttribute('aria-label', id ? T.faceNames[id] : T.faceNone);
      b.innerHTML = id ? faceHTML(id) : '';
      fs.append(b);
    });
    q('count').textContent = T.badgeN + s.have + T.count + ' · ' + T.recN + s.games.filter(function (x) { return x.best !== null; }).length + T.count;
    sheet.querySelector('#mc-nick').value = s.nick || '';
    var ul = q('badges'), recs = q('recs');
    ul.textContent = ''; recs.textContent = '';
    s.games.forEach(function (x) {
      var li = el('li', 'mc-badge'), i = el('i');
      if (x.best === null) i.textContent = T.notYet;
      else { var gr = x.g.grade(x.best); i.className = gr[1]; i.textContent = gr[0]; }
      li.append(i, el('b', null, x.g.name)); ul.append(li);
      var row = el('div', 'mc-rec'), d = el('div'), a = el('a', 'mc-btn', x.best === null ? T.first : T.again);
      d.append(el('b', null, x.g.full), el('span', null, x.best === null ? T.noRec : T.best + x.best + x.g.unit));
      var nx = x.g.next(x.best); if (nx) d.append(el('em', null, nx));
      a.href = x.g.url; row.append(d, a); recs.append(row);
    });
    var soon = el('li', 'mc-badge'), si = el('i', null, '?'); si.setAttribute('aria-hidden', 'true');
    soon.append(si, el('b', null, T.nextGame)); ul.append(soon);
  }

  function home() {
    var box = document.getElementById('homeCard');
    if (!box) return;
    var s = state();
    box.textContent = '';
    box.classList.add('mc-mini');
    var ph = el('div', 'mc-face'); ph.innerHTML = faceHTML(s.face, s.nick);
    var who = el('div');
    who.append(el('b', null, s.nick || T.none), el('span', null, s.no + ' · ' + T.badgeN + s.have + T.count));
    var btn = el('button', 'mc-btn', T.open); btn.type = 'button'; btn.addEventListener('click', open);
    box.append(el('h2', null, T.mine), ph, who, btn);
  }

  function refresh() { label(); fill(); home(); }
  function open() { if (!sheet) build(); fill(); if (!sheet.open) sheet.showModal(); }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.p-card, a[href$="#card"]');  // 다른 곳의 회원증 링크도 팝업으로
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); open();
  });
  document.addEventListener('sfLangChanged', label);  // i18n.js가 메뉴 글자를 다시 쓴 뒤에도 닉네임이 남게
  window.addEventListener('storage', refresh);  // 다른 탭에서 게임을 하면 바로 반영
  function start() { refresh(); if (location.hash === '#card') open(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // 랭킹 올리기 칸에 붙이는 작은 회원증(아이콘·닉네임·번호). 닉네임이 없으면 null. rank.js useCard가 쓴다
  function ticket() {
    var s = state();
    if (!s.nick) return null;
    var t = el('div', 'mc-tk'), f = el('div', 'mc-face'), w = el('div');
    f.innerHTML = faceHTML(s.face, s.nick);
    w.append(el('small', null, T.mine), el('b', null, s.nick), el('span', null, s.no));
    t.append(f, w);
    return t;
  }
  window.SFCard = { open: open, refresh: refresh, ticket: ticket };
})();
