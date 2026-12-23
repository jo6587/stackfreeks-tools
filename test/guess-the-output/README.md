# Guess the Output — JavaScript Quiz

> Live: https://tools.stackfreeks.com/test/guess-the-output/

A short JavaScript quiz built from 17 famous "guess the output" gotchas — type
coercion, hoisting, the temporal dead zone, `var`-in-loop closures, `this`
binding, `typeof` quirks, `parseInt` radix and microtask ordering. Pick an
answer, see which rule produced it.

## Features

- 17 snippets, one correct output out of four; every answer was checked by running the code in Node.js 22 and Chrome
- Instant feedback: correct answer green, wrong pick red, plus a 1–2 sentence explanation
- Live score, current streak and progress (Q n / 17)
- Result with score/17, a title, a map of your answers by rule, the list of misses, and a `localStorage` personal best (`gto-best`)
- Retry only the ones you missed (shuffled; does not change the score or the best)
- Full EN / KO bilingual UI (dynamic text re-renders on language toggle)
- Snippets are shown as text only and never `eval()`'d — expected outputs are constants

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
