# PX ↔ REM Converter

Convert one size or a whole CSS file between `px` and `rem`. Runs in the browser, nothing is uploaded.

**Live URL:** https://tools.stackfreeks.com/tools/px-rem-converter/

## Features

- Type px, rem or the root size (`16`, `14.5`, `62.5%`) and the rest follows; wrong input is explained next to its box
- Two bars show the same size in px and rem, and what happens when a reader's browser font is 20px or 24px
- One ready line (`font-size: 1.5rem; /* 24px */`), checked with `CSS.supports`
- Whole CSS: comments, strings, `url()`, class names, `@property` and the root `font-size` stay as written; borders, 1px values and media queries stay in px by default
- Every new value is put into a hidden page and its computed size is compared with the old px
- English / Korean via `/shared/i18n.js`

## How it works

```
rem = px / root      px = rem × root      @media rem = px / 16
```

One file, `index.html`. No build step, no libraries.
