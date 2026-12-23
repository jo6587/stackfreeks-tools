# Base64 Encoder / Decoder

**Live tool:** https://tools.stackfreeks.com/tools/base64-encoder/

Text or files to Base64 and back. Everything runs in the browser; nothing is uploaded.

## Features

- **To Base64** — UTF-8 text in four styles: standard, URL-safe (no `=`), 76 letters per line (LF), data URL
- **From Base64** — reads standard, base64url, data URLs, line breaks and missing `=`. Says which character is wrong (line and place too). Finds PNG, JPEG, GIF, WebP, PDF, ZIP and more, shows images, and saves with the right extension. EUC-KR, Shift_JIS, UTF-16 and Windows-1252 can be chosen
- **File** — read in 2 MB pieces with progress and Stop, so a big file does not freeze the page. A newer choice drops the older read
- Picture of 3 bytes → 24 bits → 4 letters, step by step
- Ready-to-paste lines: Linux, Python, JavaScript, `<img>`, CSS

## Checked against

RFC 4648 test values and Python `base64` (`b64encode`, `urlsafe_b64encode`, `encodebytes`).

## Tech Stack

- Pure HTML / CSS / JavaScript, no build step, no dependencies
- Bilingual (EN / KO) via `/shared/i18n.js`

## File Structure

```
tools/base64-encoder/
├── index.html   # The tool
└── README.md    # This file
```
