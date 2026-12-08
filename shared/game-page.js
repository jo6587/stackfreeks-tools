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
