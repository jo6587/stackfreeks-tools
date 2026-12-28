# Inner Clock Test

> Live: https://tools.stackfreeks.com/test/inner-clock/ (KO: /test/inner-clock/ko/)

A countdown starts at 10, the numbers vanish, and you launch a firework when you feel zero.
Five rounds: two with no bell, three with a bell that rings faster or slower than one second.
The result is two numbers: how far off your own clock is, and how many seconds the bell pulls it.

## Features

- First screen is the first countdown, no start button. One big launch button; Space or Enter works too
- Rounds: 1 no bell (10 9 8 shown), 2 and 3 fast and slow bell in a shuffled order (10 9 8), 4 no bell (10 9),
  5 fast bell and a mole who counts along with the bell (only 10). `?seed=N` fixes the order
- After every press the time line shows the real zero, your zero and, in bell rounds, an arrow from your round 1
- 6 types, a chart with all five fireworks, a table, seconds left to reach Clock Tower Heart, share text;
  lowest average miss and the last result are saved on the device
- Leaving the tab, opening the help window or not pressing for 15 seconds starts the round again from 10.
  A press while a number is still visible is not counted
- Mouse, touch, keyboard, screen reader click; reduced motion supported (the lantern still lights up with the bell)
- Soft test sounds from `/shared/sfx.js` (silent until the first input, mute button). Muted play still shows the bell and lantern
- Full EN / KO; times never leave the browser (only anonymous start/done/share counts are sent)

## How time is measured

- Zero is exactly 10,000 ms after the frame that shows "10". Bells ring every 800 ms (fast) or 1250 ms (slow),
  the first one when the numbers vanish
- The press time is the event's own `timeStamp` (finger or key going down), not the next screen frame
- The miss is rounded to 0.1 s, the same way for early and late. Averages use those rounded values and are rounded
  to 0.1 s again (halves go away from zero). Every number, sentence and type is made from them, so a text such as "0.0s early" cannot appear

| Value | Meaning |
|---|---|
| inner clock | average of rounds 1 and 4 (no bell). Early and late cancel out |
| pulled | average of three bell rounds, counted from the rounded inner clock: seconds moved from the inner clock toward the bell (earlier for fast, later for slow). Moving away counts as minus |
| biggest miss | largest miss of the five rounds |
| gap between matching rounds | difference between the two no-bell rounds (1 and 4), and between the two fast-bell rounds (2 or 3, and 5). The type uses the larger one. The slow bell comes once, so it has no match |

## Type boundaries

| Order | Rule | Type |
|---|---|---|
| 1 | larger gap between matching rounds >= 1.5 s | t6 Free-Range Sparks / 제멋대로 불꽃 |
| 2 | inner clock and pulled both 0.3 s or less, biggest miss 0.7 s or less | t1 Clock Tower Heart / 시계탑 심장 |
| 3 | both 0.3 s or less, but one round missed by more than 0.7 s | t6 Free-Range Sparks / 제멋대로 불꽃 |
| 4 | pulled is at least as big as the inner clock, toward the bell | t4 Bell Follower / 종소리 따라쟁이 |
| 5 | same, away from the bell | t5 Contrary Pendulum / 거꾸로 가는 괘종 |
| 6 | otherwise early | t2 Hasty Firework / 성급한 폭죽 |
| 7 | otherwise late | t3 Easygoing Campfire / 느긋한 모닥불 |

The lines are our own choice, not an average of real people. They were checked with a simulation
(2026-12-28, 10 made-up habits x 3000 plays; rate = length of the player's second, sd = random miss per round in seconds).
Share of each type in %:

| Habit | t1 | t2 | t3 | t4 | t5 | t6 |
|---|---|---|---|---|---|---|
| steady (rate 1, sd .15) | 100 | 0 | 0 | 0 | 0 | 0 |
| steady (rate 1, sd .3) | 79 | 6 | 6 | 3 | 3 | 3 |
| counts fast (rate .85, sd .3) | 0 | 100 | 0 | 0 | 0 | 0 |
| counts slow (rate 1.15, sd .3) | 0 | 0 | 99 | 0 | 0 | 1 |
| follows bells 40%, sd .3 | 3 | 2 | 0 | 94 | 0 | 1 |
| counts the bells, sd .2 | 0 | 0 | 0 | 100 | 0 | 0 |
| fast and follows 30%, sd .3 | 0 | 97 | 0 | 3 | 0 | 1 |
| resists bells 40%, sd .3 | 3 | 0 | 2 | 0 | 94 | 1 |
| ordinary mix | 6 | 27 | 23 | 30 | 1 | 12 |
| uneven, sd 1 | 3 | 10 | 11 | 9 | 9 | 57 |

The gap compares only rounds of the same kind, so someone the bells pull evenly is not called uneven, and anyone can
check it by subtracting two "My zero" values in the table. With a line of 1.2 s, 20% of the ordinary mix and 69% of the
uneven habit fell into t6; with 1.5 s 12% and 57%; with 2.0 s 6% and 40%. 1.5 s was kept: it still catches most uneven
plays, and a Clock Tower Heart (every miss 0.7 s or less) can never reach it.

The page mentions one study, checked by opening its abstract: Penton-Voak and others, 1996
([PubMed 8691161](https://pubmed.ncbi.nlm.nih.gov/8691161/)). Its sounds and tasks differ from this test, and the page says so.

## Tech Stack

- Pure HTML/CSS/JavaScript (inline SVG for the night camp, bell, mole, rockets and fireworks, colors from `/shared/tokens.css`)
- No build tools, no dependencies
- Deployed on Cloudflare Pages
- Result and thumbnail pictures: see `ART.md`

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
