# Hash Generator

> Live: https://tools.stackfreeks.com/tools/hash-generator/

MD5, SHA-1, SHA-256, SHA-384, SHA-512 and HMAC for text or files, in the browser.

## Features
- Five hashes at once, as hex, uppercase hex or Base64
- Bit map: which bits change when one letter changes
- Check against a given hash or a SHA256SUMS list. For text, tries the usual reasons for a mismatch (line break, CRLF, UTF-16, case)
- Files of any size, read in 2 MB pieces with progress and Stop
- The same answer as a Linux, macOS or PowerShell command; saves a `.sha256` file

## Tech
- Pure HTML/CSS/JavaScript, hash-wasm 4.12.0 (CDN, with integrity)
- HMAC is built on the plain hashes (RFC 2104) so the state can be saved for the one-bit test
