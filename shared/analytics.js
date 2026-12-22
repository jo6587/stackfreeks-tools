// 방문 통계(GA4). 구글 스크립트(185KB)는 화면이 다 뜬 뒤에 받는다. 먼저 받으면 첫 그림과 글자가 늦게 뜬다.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'G-PEC9N890GR');
(function () {
  // 아직 <head>에서 직접 부르는 페이지는 두 번 받지 않는다.
  if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
  function load() {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-PEC9N890GR';
    document.head.appendChild(s);
  }
  function soon() { window.requestIdleCallback ? requestIdleCallback(load, { timeout: 2000 }) : setTimeout(load, 200); }
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon);
})();
