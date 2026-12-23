# CSS Filter Previewer

**Live URL:** https://tools.stackfreeks.com/tools/css-filter-previewer/

Build a CSS `filter` rule while the picture and the code stay in view, then copy it.

## Features

- 9 filters: `blur`, `brightness`, `contrast`, `saturate`, `grayscale`, `hue-rotate`, `sepia`, `invert`, `opacity`. Each has a slider and a box for an exact number.
- **Steps**: a small picture after every filter. Tap a step to run it earlier, because the order changes the result.
- Five example looks, and Reset (`filter: none;`)
- Your own photo: button or drag and drop. It is opened in the browser and never uploaded.
- Only values that change something are written. A number out of range gets a message under its row and Copy is off until it is fixed.
- Picture, steps and CSS are sticky on phone and desktop
- English / Korean

## Tech

- Pure HTML/CSS/JS, no build step, no dependencies
- The preview uses the same text that is copied, as `style.filter`
- `blur` is scaled down in the small step pictures, because it is a length
- Sample picture: inline SVG in `<template id="scene">`

## Not included

`drop-shadow()`, `url()` SVG filters and `backdrop-filter`.
