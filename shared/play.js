// /shared/play.js — 게임 사이트 공용: 테마 버튼(localStorage sf-theme, 툴 페이지와 같은 키).
(function () {
  var root = document.documentElement;
  function sys() { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  function cur() { return root.dataset.theme || sys(); }
  function paint() {
    var dark = cur() === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelectorAll('.theme-toggle').forEach(function (b) { b.setAttribute('aria-pressed', String(dark)); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.theme-toggle');
    if (!b) return;
    var next = cur() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('sf-theme', next); } catch (err) {}
    paint();
    document.dispatchEvent(new CustomEvent('sf-theme', { detail: next }));
  });
  paint();
})();
