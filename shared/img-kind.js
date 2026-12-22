// What an image file really is, read from its first bytes (a file name can lie). Used by the image tools.
(function () {
  var T = {
    en: {
      not: 'not an image this tool can read. Use {want}.',
      other: 'this is a {kind} file. This tool takes {want}.',
      broken: 'the {kind} data is damaged, so the browser cannot open it.'
    },
    ko: {
      not: '이 도구가 읽을 수 있는 그림이 아니에요. {want} 파일을 넣어 주세요.',
      other: '속이 {kind}인 파일이에요. 이 도구는 {want}만 받아요.',
      broken: '{kind} 내용이 깨져서 브라우저가 열 수 없어요.'
    }
  };
  function kindOf(b) {
    var s = String.fromCharCode.apply(null, b.subarray(0, 512));
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'JPG';
    if (s.slice(1, 4) === 'PNG') return 'PNG';
    if (s.slice(0, 4) === 'RIFF' && s.slice(8, 12) === 'WEBP') return 'WebP';
    if (s.slice(0, 3) === 'GIF') return 'GIF';
    if (s.slice(0, 2) === 'BM') return 'BMP';
    if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return 'ICO';
    if (s.slice(0, 4) === 'II*\0' || s.slice(0, 4) === 'MM\0*') return 'TIFF';
    if (s.slice(4, 8) === 'ftyp') {
      if (/avi[fs]/.test(s.slice(8, 40))) return 'AVIF';
      if (/hei[cxms]|hev[cxms]|mif1|msf1/.test(s.slice(8, 40))) return 'HEIC';
    }
    if (/<svg[\s>]/i.test(s) || /^\s*(<\?xml|<!DOCTYPE svg)/i.test(s.replace(/^\xEF\xBB\xBF/, ''))) return 'SVG';
    return '';
  }
  function text(key, kind, want) {
    var t = T[(window.sfLang && sfLang.current) === 'ko' ? 'ko' : 'en'][key];
    return t.replace('{kind}', kind).replace('{want}', want);
  }
  window.SF_IMG = {
    kindOf: kindOf,
    kind: function (file) {
      return file.slice(0, 512).arrayBuffer().then(function (a) { return kindOf(new Uint8Array(a)); });
    },
    // Why a file was refused, in the page language
    why: function (kind, want) { return kind ? text('other', kind, want) : text('not', '', want); },
    broken: function (kind) { return text('broken', kind, ''); },
    // List refused files in one box: SF_IMG.list(el) empties it, SF_IMG.list(el, name, why) adds a line
    list: function (el, name, why) {
      if (name === undefined) { el.textContent = ''; el.hidden = true; return; }
      var d = document.createElement('div');
      d.textContent = name + ': ' + why;
      el.appendChild(d);
      el.hidden = false;
    }
  };
})();
