# Half a Drawing Test

> Live: https://tools.stackfreeks.com/test/half-draw/ (KO: /test/half-draw/ko/)

Half of a picture is already drawn and folded away. Only a few line ends poke out of the fold.
Carry on from them, unfold the paper and meet something like a cat with a squiggly bottom. Three sheets, then one of six types.

## Features

- First screen is the first sheet, no start button. A crayon shows one example stroke until the first touch
- Line ends go 2, 3, 4 and get shorter (16, 11, 7 units on a 360x240 sheet)
- 20 seconds per sheet, counted from the first stroke. Unfold any time; when time runs out the paper unfolds by itself.
  A hidden tab and the help window pause the clock. Undoing every stroke gives the 20 seconds back
- A blank sheet does not unfold. Strokes outside the paper are cut off at the edge
- Areas closed off by lines are colored in with the friend's color when the paper unfolds
- "The real half" lays the original back half over the drawing
- 9 friends in three groups (cat, kettle, whale / turtle, duck, camper / bear, snail, hot dog). Unmet friends come first.
  `?seed=N` fixes the friends
- Result: type, three unfolded sheets (tap a small one to enlarge it), nickname, seams joined, table, friends met, best seams and last result (saved on the device)
- Share: a phone that can share files sends a picture made on the device, otherwise text and link. "Save the picture" downloads the same picture
- Mouse, touch, pen, keyboard (arrows move the crayon, Space puts it down or lifts it); reduced motion supported
- Soft test sounds from `/shared/sfx.js` (pick; next for a joined seam, an unfolded sheet and the next sheet; reveal once, for the result; silent until the first input)
- Full EN / KO; drawings never leave the browser (only anonymous start/done/share counts are sent)

## What is counted

The page does not know what the drawing shows and never rates it. It counts lines. Every number, nickname, type and share text
comes from one record per sheet, made by `measure()` between `geo:start` and `geo:end` in `index.html`.

| Value | How |
|---|---|
| seams | line ends your line comes within 12 units of (6.7% of your side's width) |
| strokes | times the crayon was put down on the paper |
| line length | total length divided by the width of your side, rounded to 0.1. The total adds the rounded values |
| squares | your side is 6 x 8 = 48 squares; squares a line passed through |
| corners | direction changes by 50 degrees or more within 12 units, unless the line keeps curving just before and after |
| bends | smooth turns of 50 degrees or more one way; turning back is a new bend, each extra full circle adds one |
| ran off | times a stroke crossed an outer edge (crossing the fold does not count) |

Shape check with drawn lines (2027-01-01): straight 0 corners 0 bends, circle 0/1, three-turn spiral 0/3, square 3/0, zigzag with seven points 7/0,
wave of three periods 0/6. Angles with hand shake, 300 each: 60 degrees counted as a bend in 97%, 75 degrees as a corner in 89%, 90 degrees as a corner in 100%.

### Nicknames (first match wins)

no length: one dot / only dots · 24+ squares: jam-packed · 4+ corners and more corners than bends: spiky · 4+ bends: squiggly · ran off: runaway ·
length 8.0+: very long · under 0.8: stubby · 2+ corners: cornered · any bend: curvy · 1 corner: once-bent · otherwise: dead-straight

## Type boundaries

| Order | Rule (three sheets added up) | Type |
|---|---|---|
| 1 | 96 or more of 144 squares | t3 Blank-Space Filler / 빈칸 없애기파 |
| 2 | 4 strokes or fewer | t2 One-Line Finisher / 한 줄 마감 |
| 3 | 11 or more corners, and at least as many corners as bends | t5 Spiky Sider / 뾰족파 |
| 4 | 11 or more bends | t6 Squiggler / 꼬불파 |
| 5 | 7 or more of 9 seams | t1 Seam Master / 이음새 장인 |
| 6 | otherwise | t4 Loose-End Leaver / 선 끝 모른 척파 |

The lines are our own choice, not an average of real people. They were checked with made-up drawing habits
(2027-01-01, 300 plays each, random friends, 0.5 unit hand shake). Share of each type in %:

| Habit | t1 | t2 | t3 | t4 | t5 | t6 |
|---|---|---|---|---|---|---|
| traces the original back | 100 | 0 | 0 | 0 | 0 | 0 |
| closes each part with an arc | 100 | 0 | 0 | 0 | 0 | 0 |
| closes each part with a box | 33 | 0 | 0 | 0 | 67 | 0 |
| arcs, two square legs and a tail | 0 | 0 | 0 | 0 | 100 | 0 |
| traces and adds 3 to 6 small details | 37 | 0 | 0 | 0 | 0 | 63 |
| zigzag back | 0 | 0 | 0 | 0 | 100 | 0 |
| waves and a spiral | 0 | 0 | 32 | 0 | 0 | 68 |
| zigzag over the whole sheet | 0 | 0 | 100 | 0 | 0 | 0 |
| one stroke per sheet | 0 | 100 | 0 | 0 | 0 | 0 |
| ignores the line ends | 0 | 0 | 0 | 100 | 0 | 0 |

With the first lines (72 squares, 18 corners or bends) almost every ordinary drawing became a Seam Master: 100% of the arcs and boxes,
99% of the legs and 93% of the details. That is why both lines were moved.

## Tech Stack

- Pure HTML/CSS/JavaScript (inline SVG for the nine friends, paper, table and crayon; Canvas only for the share picture)
- No build tools, no dependencies
- Deployed on Cloudflare Pages
- Result and thumbnail pictures: see `ART.md`

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
