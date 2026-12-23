# Keyboard Tester

> Live: https://tools.stackfreeks.com/tools/keyboard-tester/

Press every key, see which ones the browser hears, and copy a text report for a
repair, a return or a sale post.

## Features

- 10 layouts: full (104), TKL (87), 75%, 65%, 60%, ISO (105), Korean 104
  (한/영 = `AltRight`), Korean 106 (`Lang1` / `Lang2`), MacBook, Mac with number pad
- Keys are matched on `event.code` (W3C UI Events code values). When Chrome on
  Windows leaves `code` empty (한/영, 한자), `event.key` is used
- Placed in key units, so every layout fits from 375px to the full page width
- Report: keys with no press, most keys at once, double presses (up → down again
  in under 30 ms), keys held over 10 s, keys not on the board. Copy or save .txt
- "Remove missing keys" turns picking on: click a key to leave it out of the count.
  A plain click on the keyboard only starts or goes on; "Put back all" undoes it
- Samples are marked as samples on screen and in the copied text
- Press Esc three times to leave the test area with the keyboard
- Nothing is sent or saved. EN/KO via `/shared/i18n.js`

## Limits

- Fn, Touch ID and keys the system takes first never reach a page
- Phones need a USB or Bluetooth keyboard

## Tech Stack

- Pure HTML/CSS/JavaScript, no build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
