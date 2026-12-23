# Illusion Check

> Live: https://tools.stackfreeks.com/test/illusion-check/ (KO: /test/illusion-check/ko/)

A short optical illusion quiz: ten winter camp pictures drawn in SVG (Ebbinghaus campfires,
Müller-Lyer tent poles, contrast snowballs, Ponzo sleds, cafe-wall cabin, Jastrow sled boards,
vertical-horizontal pole, Delboeuf cookies). For each pair you pick which one is bigger, longer or
darker, or Same, and the picture reveals the truth with guide lines or a sliding copy.

## Features

- The first picture is ready on load: tap the shape itself or one of the answer buttons
- 10 pictures; 6 are truly the same (drawn from one constant in the code) and 4 are truly different
- Three steps (classic tricks first, look-alikes last); the order inside a step is mixed each round, the score is not affected
- Answer reveal right after each pick: guide lines drop in or one shape slides over the other
- Score 0-10 -> 4 eye titles (0-3, 4-5, 6-7, 8-10); same answers always give the same result
- Result: ten-picture film strip, tap one to see a fooled pair with its proof, how you were fooled, and what the next title needs
- Save image (PNG made on the device) and share button with an invite line
- Last and best score stay on this device (`illusion-check-log`); the answers themselves are not stored
- Soft test sounds from `/shared/sfx.js` (silent until the first input, mute button)
- Full EN / KO bilingual UI

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
