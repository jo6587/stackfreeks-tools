# Unix Timestamp Converter

**Live tool:** [tools.stackfreeks.com/tools/timestamp-converter/](https://tools.stackfreeks.com/tools/timestamp-converter/)

A free, browser-based Unix timestamp converter. No server, no account, no dependencies.

## Features

- **Timestamp → date** in any time zone. Digits decide the unit: up to 11 = seconds, 12-14 = ms, 15-17 = µs, 18+ = ns. The page says which one it picked, and the Unit box overrides it
- **Unit picture**: the same number read as s, ms, µs and ns on one 1900-2100 line
- BigInt math, so nanoseconds keep every digit. Negative numbers and decimals work
- **Date → timestamp** in any time zone. Skipped times (clocks forward) are refused with two choices; repeated times (clocks back) ask first or second
- Notes for 2038 and signed 32-bit
- Code for JavaScript, Python, GNU date, PostgreSQL and SQLite
- Wrong input is explained under its box. Nothing is changed silently
- English / Korean via `/shared/i18n.js`

## Tech

- Vanilla JS, `BigInt`, `Intl.DateTimeFormat` for time zones. `RENAMED` maps old zone names that Chrome still returns (Asia/Calcutta) to the current ones
- No build step, no external libraries, Cloudflare Pages

## SEO targets

- unix timestamp converter
- epoch to date
- timestamp to date online
- epoch converter
