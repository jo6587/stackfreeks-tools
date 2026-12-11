# Vibe Age Test

> Live: https://tools.stackfreeks.com/test/vibe-age/ (KO: /test/vibe-age/ko/)

A light quiz that guesses the age of your heart: 12 everyday questions (weekend
mornings, new apps, group chats, late-night snacks, karaoke, trips, bedtime, slang,
gifts, rainy days, your room, old friends), 4 choices each, and one number with
one of 8 vibe types. It never asks your real age.

## Features

- One question per screen with a progress bar and a one-step back button
- Every choice carries a fixed age (kid 6–11, young 17–22, grown-up 33–40, elder 70–76); the vibe age is `Math.round(sum / 12)`, so the same answers always give the same number
- The number picks one of 8 bands: ≤12, 13–19, 20–26, 27–34, 35–44, 45–54, 55–64, 65+
- Result: the number, band name, one-liner, description, today's prescription, best-match band, one illustration per band
- Share button (`navigator.share`, falls back to copying the text + link)
- Full EN / KO bilingual UI; answers never leave the browser

## Every band can come up

Counted over all 4^12 answer combinations (sum distribution by script, not sampled):

| Band | Combinations | Example answers (option 1–4 for Q1–Q12) | Age |
|---|---|---|---|
| t0 ≤12 Playground Captain | 1,265 | 2 3 1 3 1 2 4 2 4 1 3 3 | 8 |
| t1 13–19 After-School Adventurer | 210,915 | 2 3 1 3 1 2 1 3 1 3 2 1 | 13 |
| t2 20–26 Freshman Energy | 2,166,574 | 1 4 2 2 4 4 1 3 1 3 4 2 | 22 |
| t3 27–34 Grown-Up in Training | 6,681,011 | 1 4 2 2 4 4 2 1 3 2 4 2 | 28 |
| t4 35–44 Dependable Organizer | 6,527,111 | 4 1 4 1 3 3 2 1 3 2 4 2 | 36 |
| t5 45–54 Easygoing Local Pro | 1,149,785 | 4 1 4 1 3 3 2 1 2 4 1 4 | 48 |
| t6 55–64 Garden House Keeper | 40,382 | 4 1 4 1 2 1 3 4 2 4 1 4 | 60 |
| t7 65+ Cloud-Top Sage | 173 | 3 2 3 4 2 1 3 4 2 4 1 4 | 72 |

The ends are rare on purpose: an average of 12 answers lands in the middle unless
you lean the same way almost every time.

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
