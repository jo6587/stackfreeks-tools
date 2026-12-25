# Flappy Ears Test

> Live: https://tools.stackfreeks.com/test/flappy-ears/ (KO: /test/flappy-ears/ko/)

Guess how many things are in five jars (marshmallows, acorns, buttons, star candies, yarn balls).
After each guess a made-up forest friend names a different number, and you keep or change your answer.
The result is how many percent of the way you moved toward the friends.

## Features

- First screen is the first jar, no start button: drag the eared handle and the number follows
- 5 jars, 24-34 things in the first and 70-94 in the last. From jar 2 a cloth covers the jar after 6, 5, 4 and 3 seconds,
  and sizes get more mixed (`?seed=N` replays one round; same seed and same input give the same result)
- The real count is the number of things drawn: they are packed as circles that never overlap and never leave the glass
- Five friends drawn as inline SVG (squirrel, owl, bear, three bunnies, raccoon), order shuffled every round
- 6 ear types, a poster with all five answers, closer/further count, share text;
  smallest first-guess error and last swayed % are saved on the device
- Mouse, touch and keyboard (arrows 1, Shift+arrows or PageUp/PageDown 10, Home/End, Enter); reduced motion supported
- Soft test sounds from `/shared/sfx.js` (silent until the first input, mute button, no wrong-answer sound)
- Full EN / KO; answers never leave the browser (only anonymous start/done/share counts are sent)

## How the friend's number is made

Nobody's real answer is used. The number is 25-45% away from your first guess and at least 8 away.
In 2 or 3 of the 5 jars it is on the real count's side, in the rest on the other side. If it would fall off the
1-150 line it is pulled in to 25%, and if that does not fit either it goes to the other side. When the first guess is exactly right
the side is a coin toss. Which friend is right is shuffled too. The page says all of this under the result.

## Type boundaries

- **swayed** = (final - first) / (friend - first), cut to 0-100%, averaged over the five jars
- **opposite** = jars where the final answer moved away from the friend (each counts as 0%)

| Order | Rule | Type |
|---|---|---|
| 1 | opposite >= 2 jars | t5 Contrary Ears / 청개구리 귀 |
| 2 | 2+ jars at >= 70% and 2+ jars at <= 10% | t6 Picky Ears / 골라 듣는 귀 |
| 3 | average < 10% | t1 Stone Ears / 돌부처 귀 |
| 4 | average < 35% | t2 Breezy Ears / 살랑 귀 |
| 5 | average < 65% | t3 Halfway Ears / 반반 귀 |
| 6 | otherwise | t4 Flappy Ears / 팔랑귀 |

The lines are our own choice, not an average of real people. They were checked with a simulation
(2026-12-25, 9 made-up answering habits x 3000 rounds, first guesses 60-140% of the real count), share of each type in %:

| Habit | t1 | t2 | t3 | t4 | t5 | t6 |
|---|---|---|---|---|---|---|
| never changes | 100 | 0 | 0 | 0 | 0 | 0 |
| moves 0-30% each time | 9 | 91 | 0 | 0 | 0 | 0 |
| moves 30-70% | 0 | 0 | 100 | 0 | 0 | 0 |
| moves 70-100% | 0 | 0 | 0 | 100 | 0 | 0 |
| moves the other way 0-40% | 0 | 0 | 0 | 0 | 100 | 0 |
| trusts two of the friends (90%), ignores three | 0 | 0 | 0 | 0 | 0 | 100 |
| follows fully 1 time in 5 | 33 | 40 | 0 | 1 | 0 | 26 |
| anything from 0 to 100% | 0 | 12 | 73 | 13 | 0 | 2 |
| 0%, 50% or 100% at random | 1 | 20 | 37 | 20 | 0 | 22 |

The same run packed 300 rounds (1500 jars): 0 overlaps, 0 things outside the glass, 0 count mismatches, and
in 67,060 first guesses the friend's number was always on the line and at least 8 away from the guess.

## Tech Stack

- Pure HTML/CSS/JavaScript (inline SVG for the jar, things and friends, colors from `/shared/tokens.css`)
- No build tools, no dependencies
- Deployed on Cloudflare Pages
- Result and thumbnail pictures: see `ART.md`

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
