# Image to Base64 Encoder

**Live tool:** [tools.stackfreeks.com/tools/image-to-base64/](https://tools.stackfreeks.com/tools/image-to-base64/)

Convert images to Base64 strings for use in HTML, CSS, or JSON — instantly, in your browser.

## Features

- JPG, PNG, GIF, WebP, SVG, ICO, BMP, AVIF up to 20 MB. The type is read from the content, not the name
- Bars for the file, the Base64 text and its gzipped size, next to the 4 KB (Vite) and 8 KB (webpack) embed limits
- Data URL, HTML `<img>` with width and height, CSS rule, Raw Base64. SVG also as plain text
- Copy or download the full text
- Empty, cut-off, damaged or non-image files are refused with the reason, and the result stays empty
- Three example pictures drawn in the browser

## Tech

- Pure HTML / CSS / JavaScript: no build step, nothing is uploaded
- Shared parts: `/shared/img-kind.js`, `/shared/tool-ui.js`, `/shared/tool-ui.css`, `/shared/i18n.js`

## Part of

[StackFreeks Tools](https://tools.stackfreeks.com) — free developer tools for server & VPS workflows.
