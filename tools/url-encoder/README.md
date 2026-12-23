# URL Encoder / Decoder

> Live: https://tools.stackfreeks.com/tools/url-encoder/

Percent-encode or decode a link or a single value. The answer changes as you type; everything runs in the browser.

## Features
- Three ways in both directions: One value (`encodeURIComponent`), Whole link (`encodeURI`), Form (`URLSearchParams`, space as `+`)
- A picture that cuts the input into protocol, host, path, query and hash, with the code under every changed sign
- "Server reads" line: the text a server gets back, so a cut value shows at once
- encodeURI next to what the browser sends (Punycode host, codes kept, dots resolved)
- Points to the exact broken `%`, cut or non-UTF-8 bytes, and half an emoji; warns about double encoding
- Optional strict RFC 3986 mode, and the same call as JavaScript, Python or curl

## Checked against
Python `urllib.parse` (`quote`, `quote_plus`, `unquote`, `urlsplit`) and Node.js (2026-12-23).

## Tech
Plain HTML/CSS/JavaScript, no dependencies, Cloudflare Pages. Part of [tools.stackfreeks.com](https://tools.stackfreeks.com).
