# What Did You See First? Test

> Live: https://tools.stackfreeks.com/test/first-sight/ (KO: /test/first-sight/ko/)

A short picture test: six winter camp scenes drawn in SVG, and in each one you pick
what caught your eye first (a warm light, a path or track, a small detail, or the
wide sky). Your picks add up to one of 4 first-sight types.

## Features

- One picture per screen with a progress bar and a one-step back button
- Every picture has one pick per type (1 point each); ties go to the type picked most recently, so the same picks always give the same result
- Result poster: type picture, name, one-liner, description, small tip, best-match type
- Share button (`navigator.share`, falls back to copying the text + Korean page link)
- Soft test sounds from `/shared/sfx.js` (silent until the first input, mute button)
- Full EN / KO bilingual UI; picks never leave the browser

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
