/* 도구 페이지 부품. <main class="tool … ui44"> 와 shared/tool-ui.css 를 같이 쓴다.
   SFTool.bar({ watch: '#headline', text: 'Copy config', copy: function () { return '…'; } })
     화면 아래에 붙는 답 줄. watch(진짜 답)가 화면에 보이는 동안은 숨는다. copy 대신 click 도 된다.
   SFTool.set('Server RAM', '2 GB', ok)  답이 바뀔 때마다 부른다. ok=false면 버튼을 끈다.
   SFTool.copy(button, text)             복사하고 버튼에 "Copied"를 잠깐 보여 준다. */
window.SFTool = (function () {
  var el, small, big, btn;
  function T(ko, en) { return document.documentElement.lang === 'ko' ? ko : en; }
  function flash(b, msg) {
    if (!b.dataset.t) b.dataset.t = b.textContent;
    b.textContent = msg;
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.textContent = b.dataset.t; delete b.dataset.t; }, 1600);
  }
  function copy(b, text) {
    if (!text) return Promise.resolve(false);
    function old() {  // http 주소나 권한이 없을 때
      var a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.append(a); a.select(); var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* 아래에서 알린다 */ }
      a.remove(); return ok;
    }
    var p = navigator.clipboard ? navigator.clipboard.writeText(text).then(function () { return true; }, old) : Promise.resolve(old());
    return p.then(function (ok) { flash(b, ok ? T('복사했어요', 'Copied') : T('복사하지 못했어요', 'Copy failed')); return ok; });
  }
  return {
    copy: copy,
    bar: function (o) {
      el = document.createElement('div'); el.className = 'ans-bar off';
      var d = document.createElement('div'); small = document.createElement('small'); big = document.createElement('b'); d.append(small, big);
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-primary'; btn.textContent = o.text;
      btn.addEventListener('click', function () { if (o.copy) copy(btn, o.copy()); else o.click(); });
      el.append(d, btn);
      document.querySelector('main.tool').append(el);
      new IntersectionObserver(function (es) { el.classList.toggle('off', es[es.length - 1].isIntersecting); }).observe(document.querySelector(o.watch));
    },
    set: function (label, value, ok) { if (!el) return; small.textContent = label; big.textContent = value; btn.disabled = ok === false; }
  };
})();
