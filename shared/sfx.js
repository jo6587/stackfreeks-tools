// /shared/sfx.js — 게임·테스트 효과음 (agents/sfx-artist.md §5). Web Audio로 합성하고 음원 파일은 없다.
// 페이지: SFX.init({ kind: 'game' | 'test' }) 한 번, 그 뒤 SFX.play('tap') 처럼 부르기만 한다.
//   game: tap·ok·perfect·miss·purr·result (최대 gain 0.22)   test: pick·next·reveal (sine, 260~1050Hz, 최대 gain 0.10)
// 첫 pointerdown·keydown 전에는 AudioContext를 만들지 않는다(첫 입력 전 무음).
// 켜기/끄기는 [data-sfx-toggle] 버튼, 사이트 공통 localStorage 'sf-sound' ('1' 켜짐 · '0' 꺼짐, 없으면 켜짐).
(function () {
  // 음 하나: f 시작 Hz, f2 끝 Hz(없으면 f), t 길이(초), g 최대 gain, d 시작 지연(초), w 파형
  var PRESET = {
    game: {
      tap: [{ f: 660, f2: 520, t: 0.07, g: 0.20, w: 'triangle' }],
      ok: [{ f: 523, t: 0.12, g: 0.20 }, { f: 784, t: 0.16, g: 0.20, d: 0.08 }],
      perfect: [{ f: 659, t: 0.10, g: 0.22 }, { f: 880, t: 0.10, g: 0.22, d: 0.07 }, { f: 1175, t: 0.18, g: 0.22, d: 0.14 }],
      miss: [{ f: 330, f2: 180, t: 0.25, g: 0.18, w: 'triangle' }],
      // 골골: 낮은 음 다섯 번을 60ms마다 떨어 0.3초. 이어서 부르면 계속 골골거린다(camp-cat)
      purr: [0, 0.06, 0.12, 0.18, 0.24].map(function (d) { return { f: 170, f2: 120, t: 0.06, g: 0.16, d: d, w: 'triangle' }; }),
      result: [{ f: 523, t: 0.15, g: 0.20 }, { f: 659, t: 0.15, g: 0.20, d: 0.10 }, { f: 784, t: 0.35, g: 0.20, d: 0.20 }]
    },
    test: {
      pick: [{ f: 880, t: 0.06, g: 0.08 }],
      next: [{ f: 392, t: 0.16, g: 0.06 }],
      reveal: [{ f: 523, t: 0.20, g: 0.10 }, { f: 659, t: 0.20, g: 0.10, d: 0.15 }, { f: 784, t: 0.30, g: 0.10, d: 0.30 }]
    }
  };
  var KEY = 'sf-sound';
  var kind = 'test', ctx = null, master = null, last = {}, ready = false;

  function readOn() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  var on = readOn();

  function makeCtx() {
    if (ctx || !on) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(comp);
      comp.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }
  // 브라우저가 소리를 허락했는지. 터치의 pointerdown은 허락이 아니라서(pointerup·touchend·click부터)
  // 그때 만들면 멈춘 채로 시작하고 콘솔 경고가 난다. userActivation이 없는 브라우저는 그냥 시도한다
  function allowed() {
    var u = navigator.userActivation;
    return !u || u.hasBeenActive;
  }
  function firstInput() {
    ready = true;
    if (!on || !allowed()) return;
    makeCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
  }

  function tone(n, t0) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    var s = t0 + (n.d || 0), end = s + n.t;
    o.type = n.w || 'sine';
    o.frequency.setValueAtTime(n.f, s);
    if (n.f2) o.frequency.exponentialRampToValueAtTime(n.f2, end);
    g.gain.setValueAtTime(0.0001, s);
    g.gain.linearRampToValueAtTime(n.g, s + 0.006);        // 어택 6ms
    g.gain.exponentialRampToValueAtTime(0.0001, end);      // 지수 감쇠로 0까지
    o.connect(g); g.connect(master);
    o.start(s); o.stop(end + 0.02);
  }

  function play(name) {
    if (!on || !ready) return;
    var notes = (PRESET[kind] || {})[name];
    if (!notes) return;
    if (!allowed()) return;
    makeCtx();
    if (!ctx) return;
    try {
      var ms = performance.now();  // ctx.currentTime은 멈춘 동안 그대로라 막이 시계로 쓰지 않는다
      if (last[name] != null && ms - last[name] < 50) return;  // 50ms 안의 같은 소리는 건너뛴다
      last[name] = ms;
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      var now = ctx.currentTime;
      notes.forEach(function (n) { tone(n, now + 0.005); });
    } catch (e) { /* 소리가 안 나도 판은 돈다 */ }
  }

  // 버튼: 켜짐이면 volume-2, 꺼짐이면 volume-x 아이콘만 보인다. aria-pressed = 소리 켜짐
  function sync() {
    document.querySelectorAll('[data-sfx-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var a = b.querySelector('.i-vol-on'), z = b.querySelector('.i-vol-off');
      if (a) a.style.display = on ? '' : 'none';
      if (z) z.style.display = on ? 'none' : '';
    });
  }
  // 위 줄 버튼 크기: 누르는 칸 44px (다른 위 줄 아이콘은 40px)
  function style() {
    if (document.getElementById('sfx-style')) return;
    var s = document.createElement('style');
    s.id = 'sfx-style';
    s.textContent = '.g-bar .sfx-toggle{width:44px;height:44px;flex:none;cursor:pointer;padding:0}';
    document.head.appendChild(s);
  }
  function set(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (ctx) { if (on) ctx.resume().catch(function () {}); else ctx.suspend().catch(function () {}); }
    else if (on && ready) makeCtx();
    sync();
  }

  function init(opt) {
    kind = (opt && opt.kind) === 'game' ? 'game' : 'test';
    // 첫 입력 전에는 AudioContext를 만들지 않는다. 터치는 손을 뗄 때 허락되니 pointerup·touchend·click도 듣는다
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        if (ctx && ctx.state === 'running') return;
        firstInput();
      }, { capture: true, passive: true });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-sfx-toggle]');
      if (b) set(!on);
    });
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(function () {});
      else if (on) ctx.resume().catch(function () {});
    });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { on = readOn(); sync(); } });
    style();
    sync();
  }

  window.SFX = {
    init: init,
    play: play,
    toggle: function () { set(!on); },
    get on() { return on; },
    get state() { return ctx ? ctx.state : 'none'; }
  };
})();
