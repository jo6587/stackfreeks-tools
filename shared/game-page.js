// /shared/game-page.js — 게임·테스트 화면을 KEPIGAME처럼: 첫 화면은 게임만 두고,
// 설명·사용법·FAQ는 위 줄의 ? 시트로, 랭킹(#rankBox)은 트로피 시트로 옮긴다.
// 글은 HTML에 그대로 있고(검색·JS 없는 화면용) 불러온 뒤에 시트로 옮기기만 한다.
(function () {
  var bar = document.querySelector('.g-bar');
  if (!bar) return;
  var bi = function (ko, en) { return '<span class="lang-en">' + en + '</span><span class="lang-ko">' + ko + '</span>'; };
  var icon = function (id) { return '<svg class="ico" aria-hidden="true"><use href="/shared/icons.svg#' + id + '"/></svg>'; };

  function sheet(id, label) {
    var d = document.createElement('dialog');
    d.className = 'sheet';
    d.id = id;
    d.setAttribute('aria-label', label);
    d.innerHTML = '<div class="sheet-head"><button class="sheet-x g-icon" type="button">' + icon('i-x') +
      '<span class="sr-only">' + bi('닫기', 'Close') + '</span></button></div><div class="sheet-body"></div>';
    d.querySelector('.sheet-x').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });  // 바깥 어두운 곳을 누르면 닫힌다
    document.body.append(d);
    return d;
  }
  function open(d) { if (d && !d.open) d.showModal(); }

  var ko = document.documentElement.lang === 'ko';
  var trophy = bar.querySelector('.g-icon[href*="/ranking/"]');

  // ? : 소개·사용법·FAQ·관련 글
  var parts = document.querySelectorAll('body > .hero, body > section.guide, body > section.faq, body > section.sf-related, body > section.related');
  if (parts.length) {
    var help = sheet('helpSheet', ko ? '설명' : 'About');
    var hb = help.querySelector('.sheet-body');
    var theme = bar.querySelector('.theme-toggle');  // 좁은 화면에선 위 줄에서 빠지고(sf.css) 이 시트 머리에 남는다
    if (theme) help.querySelector('.sheet-head').prepend(theme.cloneNode(true));
    parts.forEach(function (el) { hb.append(el); });
    var q = document.createElement('button');
    q.type = 'button';
    q.className = 'g-icon';
    q.innerHTML = icon('i-circle-help') + '<span class="sr-only">' + bi('설명', 'About') + '</span>';
    q.addEventListener('click', function () { open(help); });
    bar.querySelector('.g-title').after(q);
  }

  // 트로피: 이 테스트의 랭킹. 랭킹이 없는 테스트는 그대로 전체 랭킹 페이지로 간다
  var box = document.getElementById('rankBox');
  if (box && trophy) {
    var rank = sheet('rankSheet', ko ? '랭킹' : 'Ranking');
    rank.querySelector('.sheet-body').append(box);
    trophy.addEventListener('click', function (e) { e.preventDefault(); open(rank); });
  }

  window.SFSheet = { open: function (id) { open(document.getElementById(id)); } };
})();

// 게임별 하루 판 수(rank-api /event): 처음 만진 판 start, 끝난 판 done, 공유 버튼 share. 숫자만 보내고 기기·닉네임은 안 보낸다.
// 게임 id = 주소의 /games/<id>/ 나 /test/<id>/ (catalog.json id와 같다). 끝난 판은 페이지가 결과를 여는 함수 첫 줄에서 SFCount('done')을 부른다(점수와 모드 상관없이 한 판에 한 번).
// 공유 버튼은 data-share만 붙이면 센다.
(function () {
  var m = location.pathname.match(/^\/(?:games|test)\/([a-z0-9-]+)\//);
  if (!m) { window.SFCount = function () {}; return; }
  var q = new URLSearchParams(location.search).get('api');
  var api = q && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q) ? q : 'https://rank.stackfreeks.com';
  window.SFCount = function (kind) {
    var body = JSON.stringify({ game: m[1], kind: kind });
    try { if (navigator.sendBeacon && navigator.sendBeacon(api + '/event', body)) return; } catch (e) {}
    fetch(api + '/event', { method: 'POST', body: body, keepalive: true }).catch(function () {});
  };
  var started = false;
  function first(e) {
    if (started || (e.key && /^(Tab|Shift|Alt|Control|Meta|Escape)$/.test(e.key)) || (e.target.closest && e.target.closest('.g-bar, dialog, a'))) return;  // 위 줄·시트·링크는 판이 아니다
    started = true;
    SFCount('start');
  }
  document.addEventListener('pointerdown', first, true);
  document.addEventListener('keydown', first, true);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-share]')) SFCount('share');
  }, true);
})();

// 결과 공유(2026-12-14): "<점수 한 줄> — <이름>" 글과 보고 있는 언어의 페이지 주소를 공유 창으로 보낸다.
// 공유 창이 없거나 실패하면 복사하고 note에 알린다. 버튼에 data-share를 붙이면 share 판 수는 위에서 센다.
window.SFShare = function (line, name, note) {
  var root = document.documentElement;  // i18n.js가 없는 한국어 페이지는 <html lang>을 본다
  var ko = (root.getAttribute('data-force-lang') || (window.sfLang && window.sfLang.current) || root.lang) === 'ko';
  var m = location.pathname.match(/^\/(games|test|tools)\/([a-z0-9-]+)\//);
  var url = 'https://tools.stackfreeks.com/' + (m ? m[1] + '/' + m[2] + '/' : '') + (ko ? 'ko/' : '');
  var text = line + ' — ' + name;
  function say(s) { if (note) note.textContent = s; }
  function copy() {
    if (!navigator.clipboard) { say(text + ' ' + url); return; }
    navigator.clipboard.writeText(text + ' ' + url).then(
      function () { say(ko ? '결과 문구를 복사했어요. 붙여 넣어 공유해요.' : 'Copied the result. Paste it anywhere to share.'); },
      function () { say(text + ' ' + url); });
  }
  if (navigator.share) {
    navigator.share({ title: name, text: text, url: url }).catch(function (err) { if (!err || err.name !== 'AbortError') copy(); });
  } else copy();
};
