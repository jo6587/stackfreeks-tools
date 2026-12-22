// /shared/i18n.js — StackFreeks Tools multilingual support (EN / KO)
// Usage:
//   1. Add <script src="/shared/i18n.js"></script> before </body>
//   2. Add data-i18n="key" to text elements you want translated
//   3. Add class="lang-en" or class="lang-ko" to block-level content sections
//   4. Add <button class="lang-toggle" onclick="sfLang.toggle()"> in navbar
//   5. Optionally define window.SF_PAGE_I18N = { en: {...}, ko: {...} } before this script
//      to add page-specific translation keys

const SF_I18N = {
  en: {
    // Navbar
    nav_back: '← All Tools', nav_back_test: '← Tests',
    menu_home: 'Home', menu_games: 'Games', menu_test: 'Tests', menu_ranking: 'Ranking', menu_blog: 'Blog', menu_tools: 'Tools', menu_about: 'About', menu_card: 'My card', logo_sub: "Ren's campfire", skip: 'Skip to content', lang_other: '한국어',
    // Vultr banner
    vultr_label: 'Sponsor',
    vultr_title: 'Get started on Vultr',
    vultr_sub: 'Get $300 free credit — valid for 30 days (limited-time offer)',
    vultr_cta: 'Claim your credit →',
    aff_note: 'Affiliate links. We may earn a commission if you sign up, at no extra cost to you.',
    // Cloudways banner
    cw_label: 'Sponsor',
    cw_title: 'Get started on Cloudways',
    cw_sub: '3-day free trial, no credit card required — plus 30% off your first 3 months',
    cw_cta: 'Start free trial →',
    // Related tools
    related_title: 'Related Tools',
    // Theme toggle (sr-only label; aria-pressed = dark is on)
    theme_dark: 'Dark mode',
    // Footer
    footer_copy: '© 2026 StackFreeks', foot_about: 'About', foot_privacy: 'Privacy', foot_contact: 'Contact', foot_terms: 'Terms',
    // Common tool-body chrome (reused across tools)
    x_clear: 'Clear',
    x_copied: 'Copied!',
    x_copied_s: 'Copied',
    x_copy: 'Copy',
    x_description: 'Description',
    x_group: 'Group',
    x_none: 'None',
    x_remove: 'Remove',
    x_words: 'Words',
  },
  ko: {
    // Navbar
    nav_back: '← 전체 툴', nav_back_test: '← 테스트',
    menu_home: '홈', menu_games: '게임', menu_test: '테스트', menu_ranking: '랭킹', menu_blog: '블로그', menu_tools: '툴', menu_about: '소개', menu_card: '회원증', logo_sub: 'Ren의 모닥불', skip: '본문 바로 가기', lang_other: 'English',
    // Vultr banner
    vultr_label: '스폰서',
    vultr_title: 'Vultr로 시작하세요',
    vultr_sub: '$300 무료 크레딧 — 가입 후 30일 유효 (한정 기간)',
    vultr_cta: '크레딧 받기 →',
    aff_note: '제휴 링크예요. 이 링크로 가입하면 저희가 수수료를 받을 수 있고, 따로 더 내는 돈은 없어요.',
    // Cloudways banner
    cw_label: '스폰서',
    cw_title: 'Cloudways로 시작하세요',
    cw_sub: '신용카드 없이 3일 무료 체험 — 첫 3개월 30% 할인',
    cw_cta: '무료 체험 시작 →',
    // Related tools
    related_title: '관련 툴',
    // Theme toggle
    theme_dark: '다크 모드',
    // Footer
    footer_copy: '© 2026 StackFreeks', foot_about: '소개', foot_privacy: '개인정보처리방침', foot_contact: '문의', foot_terms: '이용약관',
    // Common tool-body chrome (reused across tools)
    x_clear: '지우기',
    x_copied: '복사됨!',
    x_copied_s: '복사됨',
    x_copy: '복사',
    x_description: '설명',
    x_group: '그룹',
    x_none: '없음',
    x_remove: '삭제',
    x_words: '단어',
  }
};

// Ensure [hidden] beats any author display: rule (display: grid, block, flex, etc.)
(function () {
  var s = document.createElement('style');
  s.textContent = '[hidden] { display: none !important; }';
  document.head.appendChild(s);
})();

(function () {
  // Detect language: a page with a twin in the other language (a.p-lang link) speaks its own
  // <html lang>, so /tools/x/ stays English even in a Korean browser. Pages without a twin
  // (legal, contact, 404) fall back to localStorage > browser preference > default EN.
  const twin = document.querySelector('a.p-lang[href]');
  let lang = document.documentElement.getAttribute('data-force-lang') ||
    (twin && document.documentElement.lang === 'ko' ? 'ko' : twin ? 'en' : null) ||
    localStorage.getItem('sf-lang') ||
    (navigator.language.startsWith('ko') ? 'ko' : 'en');

  let applying = false;

  function applyLang() {
    if (applying) return;
    applying = true;
    // Merge shared + page-specific translations
    const t = Object.assign({}, SF_I18N[lang], (window.SF_PAGE_I18N || {})[lang]);

    // Update data-i18n text content
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      if (t[el.dataset.i18n] != null) el.textContent = t[el.dataset.i18n];
    });

    // Update data-i18n-placeholder / -aria / -title (attribute-only strings)
    [['i18nPlaceholder', 'placeholder'], ['i18nAria', 'aria-label'], ['i18nTitle', 'title']]
      .forEach(function (pair) {
        document.querySelectorAll('[data-' + pair[0].replace(/[A-Z]/g, function (c) {
          return '-' + c.toLowerCase();
        }) + ']').forEach(function (el) {
          var v = t[el.dataset[pair[0]]];
          if (v != null) el.setAttribute(pair[1], v);
        });
      });

    // Show/hide language blocks
    document.querySelectorAll('.lang-en').forEach(function (el) { el.hidden = lang !== 'en'; });
    document.querySelectorAll('.lang-ko').forEach(function (el) { el.hidden = lang !== 'ko'; });

    // Update toggle button label (shows the OTHER language)
    document.querySelectorAll('.lang-toggle').forEach(function (btn) {
      btn.textContent = lang === 'en' ? '한국어' : 'English';
    });

    // Update html[lang] attribute for accessibility / SEO
    document.documentElement.lang = lang === 'ko' ? 'ko' : 'en';

    applying = false;
  }

  // Some tools inject <span class="lang-en">…</span><span class="lang-ko">…</span>
  // (and [data-i18n] nodes) into the DOM via innerHTML AFTER applyLang() has run.
  // Re-apply the show/hide + text logic for nodes added later. Debounced with rAF,
  // and guarded by the `applying` flag so our own .hidden/.textContent writes
  // (which mutate the DOM) don't retrigger the observer into a loop.
  (function () {
    var scheduled = false;
    function schedule() {
      if (scheduled || applying) return;
      scheduled = true;
      requestAnimationFrame(function () { scheduled = false; applyLang(); });
    }
    function relevant(node) {
      // Only element nodes that carry (or contain) language markup. This skips the
      // text nodes our own textContent writes produce, so we never loop.
      if (node.nodeType !== 1) return false;
      var sel = '.lang-en, .lang-ko, [data-i18n], [data-i18n-placeholder], [data-i18n-aria], [data-i18n-title]';
      if (node.matches && node.matches(sel)) return true;
      return !!(node.querySelector && node.querySelector(sel));
    }
    var obs = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var added = mutations[i].addedNodes || [];
        for (var j = 0; j < added.length; j++) {
          if (relevant(added[j])) { schedule(); return; }
        }
      }
    });
    function start() { obs.observe(document.body, { childList: true, subtree: true }); }
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
  })();

  // Translation lookup for strings a tool's own JS writes into the DOM.
  // Falls back to the page's EN value, then the shared EN value, then the key.
  window.sfT = function (key) {
    var page = window.SF_PAGE_I18N || {};
    var v = (page[lang] || {})[key];
    if (v == null) v = SF_I18N[lang][key];
    if (v == null) v = (page.en || {})[key];
    if (v == null) v = SF_I18N.en[key];
    return v == null ? key : v;
  };

  window.sfLang = {
    get current() { return lang; },
    apply: applyLang,
    toggle: function () {
      if (twin) { location.href = twin.href; return; }  // the other language lives at its own URL
      lang = lang === 'en' ? 'ko' : 'en';
      localStorage.setItem('sf-lang', lang);
      applyLang();
      document.dispatchEvent(new CustomEvent('sfLangChanged', { detail: { lang: lang } }));
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    applyLang();
    // Tools whose game/result scripts run before this may have rendered dynamic
    // text in the default language. Fire one sfLangChanged so their listeners
    // re-render against the resolved language (localStorage / data-force-lang).
    document.dispatchEvent(new CustomEvent('sfLangChanged', { detail: { lang: lang } }));
  });
})();

// Light/dark theme toggle: <button class="theme-toggle" onclick="sfTheme.toggle()" aria-pressed="false">.
// No stored choice = follow the system (CSS media query). A click stores 'light'/'dark' in localStorage('sf-theme');
// the <head> one-liner re-applies it as html[data-theme] before first paint.
(function () {
  var root = document.documentElement;
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function current() { return root.dataset.theme || (mq.matches ? 'dark' : 'light'); }
  function sync() {
    var dark = current() === 'dark';
    document.querySelectorAll('.theme-toggle').forEach(function (b) { b.setAttribute('aria-pressed', dark); });
  }
  window.sfTheme = {
    get current() { return current(); },
    toggle: function () {
      var t = current() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = t;
      try { localStorage.setItem('sf-theme', t); } catch (e) {}
      sync();
    }
  };
  if (mq.addEventListener) mq.addEventListener('change', sync);
  document.addEventListener('DOMContentLoaded', sync);
})();

// Inject Cloudways banner after .vultr-banner on every page
(function () {
  var CW_URL = 'https://www.cloudways.com/en/?id=2181503';

  function injectCloudwaysBanner() {
    var vultrBanner = document.querySelector('.vultr-banner');
    if (!vultrBanner) return;

    var lang = window.sfLang ? window.sfLang.current : 'en';
    var t = Object.assign({}, SF_I18N[lang], (window.SF_PAGE_I18N || {})[lang]);

    // Clone Vultr banner exactly — keep vultr-banner class so page CSS (padding/margin) applies
    var banner = vultrBanner.cloneNode(true);
    banner.className = 'vultr-banner cw-banner';
    var note = banner.querySelector('.aff-note'); // the note above covers both banners
    if (note) note.remove();

    // Remap data-i18n keys vultr_* → cw_* and update text
    banner.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.dataset.i18n.replace('vultr_', 'cw_');
      el.dataset.i18n = key;
      if (t[key]) el.textContent = t[key];
    });

    // Point affiliate link to Cloudways
    var link = banner.querySelector('a[rel*="sponsored"]');
    if (link) link.href = CW_URL;

    vultrBanner.insertAdjacentElement('afterend', banner);

    // Override green → blue for Cloudways
    var style = document.createElement('style');
    style.textContent = [
      '.cw-banner .vultr-inner{border-color:rgba(37,99,235,0.25);background:rgba(37,99,235,0.05)}',
      '.cw-banner .vultr-label,.cw-banner .eyebrow{color:#60a5fa}',
      '.cw-banner .vultr-cta,.cw-banner .btn-vultr{background:#2563eb;color:#fff}',
      '.cw-banner .vultr-cta:hover,.cw-banner .btn-vultr:hover{background:#2563eb;opacity:0.85;color:#fff}'
    ].join('');
    document.head.appendChild(style);
  }

  document.addEventListener('DOMContentLoaded', injectCloudwaysBanner);
})();

// 접속 세기: 실제 사이트에서만, 페이지 경로 하나를 랭킹 서버(rank-api /visit)로. 쿠키 없음, 서버는 IP 대신 날마다 바뀌는 익명 번호만 남긴다.
(function () {
  if (location.hostname !== 'tools.stackfreeks.com' || !navigator.sendBeacon) return;
  try { navigator.sendBeacon('https://rank.stackfreeks.com/visit', JSON.stringify({ path: location.pathname })); } catch (e) {}
})();
