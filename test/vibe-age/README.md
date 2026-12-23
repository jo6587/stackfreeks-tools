# Vibe Age Test

> Live: https://tools.stackfreeks.com/test/vibe-age/ (KO: /test/vibe-age/ko/)

A light quiz that guesses the age of your heart: 12 everyday questions (weekend
mornings, new apps, group chats, late-night snacks, karaoke, trips, bedtime, slang,
gifts, rainy days, your room, old friends), 4 choices each, and one number with
one of 8 vibe types. It never asks your real age.

## Features

- The page opens on question 1: tap an answer to start. Each answer adds one candle to a birthday cake; every question has its own drawn scene, plus a one-step back button and number keys 1–4
- Every choice carries a fixed age (kid 6–11, young 17–22, grown-up 33–40, elder 70–76); the vibe age takes the average `m = sum / 12` and stretches it away from 33 with `33 + span * tanh(2.4 * (m - 33) / span)` (span 28 below, 49 above; over all 4^12 answer sets the result runs 6–80), rounded, so the same answers always give the same number
- The number picks one of 8 bands: ≤12, 13–19, 20–26, 27–34, 35–44, 45–54, 55–64, 65+
- Result: a cake whose 12 candles carry the age of each answer (tap one to read it), the answers that pulled the age down and up most, the single answer change that would move the number most, all 12 answers, plus band name, one-liner, description, prescription, best match and the band illustration
- Save the result as a 1080×1350 PNG, drawn in the browser
- Share button (`navigator.share`, falls back to copying the text + link)
- Full EN / KO bilingual UI; answers never leave the browser

## Every band can come up

Counted over all 4^12 answer combinations (sum distribution by script, not sampled):

| Band | Combinations | Example answers (option 1–4 for Q1–Q12) | Age |
|---|---|---|---|
| t0 ≤12 Playground Captain | 644,158 (3.8%) | 1 1 1 2 3 4 4 2 3 2 3 1 | 12 |
| t1 13–19 After-School Adventurer | 1,984,514 (11.8%) | 1 3 3 2 3 1 4 1 4 1 2 1 | 19 |
| t2 20–26 Freshman Energy | 2,494,398 (14.9%) | 4 1 2 1 1 3 4 4 3 1 3 2 | 22 |
| t3 27–34 Grown-Up in Training | 3,151,254 (18.8%) | 4 1 2 2 3 3 1 1 3 1 2 4 | 28 |
| t4 35–44 Dependable Organizer | 3,763,568 (22.4%) | 1 4 1 4 1 1 3 3 4 4 4 3 | 37 |
| t5 45–54 Easygoing Local Pro | 2,878,550 (17.2%) | 3 2 3 1 1 1 1 2 1 4 2 1 | 51 |
| t6 55–64 Garden House Keeper | 1,494,508 (8.9%) | 3 2 2 4 3 2 3 3 2 3 1 1 | 61 |
| t7 65+ Cloud-Top Sage | 366,266 (2.2%) | 3 2 3 4 3 3 4 4 1 4 1 1 | 68 |

Before 2026-12-14 the vibe age was the plain average, and the ends almost never came up
(t0 1,265 and t7 173 combinations out of 16.7 million). The stretch keeps the order of every
answer set but lets a clear lean reach the end bands.

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
