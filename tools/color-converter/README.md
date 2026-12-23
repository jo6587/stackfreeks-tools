# Color Converter

**Live URL:** https://tools.stackfreeks.com/tools/color-converter/

Paste any CSS color, get the other forms. Runs in the browser, no sign-up.

## Features

- One box reads HEX (3, 4, 6, 8 digits), the 148 CSS names, `rgb()`, `hsl()`, `hwb()`, `oklab()`, `oklch()`, with opacity
- The line you typed is shown and copied exactly as typed. Other lines use the shortest form that turns back into the same HEX
- Values CSS would clamp silently (`rgb(300 0 0)`) are an error here
- White and black text on the color with contrast numbers, WCAG 2.2 check against any background, closest shade that passes 4.5
- Sliders, color picker, `:root` CSS block with a matching text color
- English / Korean via `/shared/i18n.js`

## Conversion Math

- CSS Color 4 formulas. The browser's own computed value has the last word, because browsers can land one step apart on an exact half
- Outside sRGB: each channel is cut to 0-255, and the page says so
- Contrast is cut to two decimals, never rounded up

## Tech Stack

- Pure HTML / CSS / JS (no build step, no dependencies)
- Hosted on Cloudflare Pages (auto-deploy from `main` branch)
- Shared i18n: `/shared/i18n.js`

## Monetization

- Google AdSense slot reserved at top of page
- Vultr affiliate banner ($10/sign-up): `https://www.vultr.com/?ref=9907834-9J`
