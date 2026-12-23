# Fair Share Test

> Live: https://tools.stackfreeks.com/test/fair-share/ (KO: /test/fair-share/ko/)

Drag to cut five foods into equal shares (hotteok, roasted sweet potato, pizza slice, bitten cookie,
log cake for three), pick your own piece before any number shows, then see the real percentages with
the even cut drawn over your cut at the same angle.

## Features

- First screen is the first problem: a knife demo plays until you touch the board, no start button
- 5 foods, 6 cuts; angle, direction and shape change every round (`?seed=N` replays one round)
- Exact areas: the drawn shape and the measured shape are the same polygon (half-plane clip + shoelace).
  Percentages are rounded to 0.1 so that they always add up to 100
- 6 sharing types, a poster with the five foods exactly as you cut them, share text, smallest error saved on the device
- Mouse, touch and keyboard (arrows move and turn the line, Enter cuts); reduced motion supported
- Soft test sounds from `/shared/sfx.js` (silent until the first input, mute button)
- Full EN / KO; cuts and results never leave the browser

## Type boundaries

Two averages over the five foods, in percentage points:

- **error** = biggest piece - equal share
- **take** = my piece - equal share

| Order | Rule | Type |
|---|---|---|
| 1 | error <= 1.5 | t1 Human Scale / 저울 눈 |
| 2 | take >= 4.0 | t3 The Lion's Share / 통 큰 내 몫 |
| 3 | take >= 1.0 | t2 Slightly Bigger Slice / 슬쩍 큰 조각 |
| 4 | take <= -4.0 | t5 Here, Have It All / 다 퍼 주는 손 |
| 5 | take <= -1.0 | t4 Quiet Giver / 은근한 양보 |
| 6 | otherwise | t6 Cuts by Feel / 감으로 써는 칼 |

The lines are our own choice, not an average of real people. They were set with a simulation
(6 skill levels x 4 picking habits, 300 rounds each, 2026-12-23): every type appears, careful cutters
get t1, and people who always pick big or small land on t2/t3 or t4/t5 depending on how far off they cut.
Cutting through the middle is off by about 0.8 points on the first food and 5 to 7 points on the other four.

## Tech Stack

- Pure HTML/CSS/JavaScript (canvas for the foods, colors mixed from `/shared/tokens.css`)
- No build tools, no dependencies
- Deployed on Cloudflare Pages
- Result and thumbnail pictures: see `ART.md`

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
