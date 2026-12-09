# Developer Satire Type Test

> Live: https://tools.stackfreeks.com/test/dev-type/ (KO: /test/dev-type/ko/)

A tongue-in-cheek developer quiz: 12 questions about deploys, debugging, reading
code, side projects, meetings and after-hours outages, 4 choices each, and one of
8 satirical developer types with a prescription for today.

## Features

- One question per screen with a progress bar and a one-step back button
- Each choice scores 1–2 of the 8 types; ties go to the earlier type in a fixed order, so the same answers always give the same result
- Every type can win (checked over all 4^12 answer combinations)
- Result: nickname, one-liner, description, today's prescription, best-match coworker type, one illustration per type
- Share button (`navigator.share`, falls back to copying the text + link)
- Full EN / KO bilingual UI; answers never leave the browser

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
