# Regex Tester — StackFreeks Tools

See what a pattern matches, and get code that finds the same matches in Python and PHP. Runs in the browser.

**Live:** [tools.stackfreeks.com/tools/regex-tester/](https://tools.stackfreeks.com/tools/regex-tester/)

## Features

- All eight flags: d g i m s u v y
- Matches and groups are painted inside the text; list with positions, named groups and unset groups
- Replace with `$1`, `$<name>`, `$&`, `$$`
- The match runs in a worker and stops after 1 second, so a slow pattern does not freeze the tab
- JavaScript, Python (`re`) and PHP (PCRE) code; when a language could match something else, it says why instead
- Pattern in plain words, errors with a fix, 8 common patterns
- EN / KO

## Tech

- Pure HTML / CSS / JS — zero dependencies, zero build step
- JavaScript `RegExp` engine (ES2018+)
- Shared i18n system: `/shared/i18n.js`
- Deployed via Cloudflare Pages on push to `main`

## Part of StackFreeks Tools

A collection of free developer utilities at [tools.stackfreeks.com](https://tools.stackfreeks.com).
