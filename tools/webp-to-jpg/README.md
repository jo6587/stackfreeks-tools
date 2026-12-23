# WebP to JPG Converter

**Live:** https://tools.stackfreeks.com/tools/webp-to-jpg/

A free, browser-based tool that converts WebP images to JPG instantly — no upload, no account, no server required.

## Features

- Shows what the JPG loses before you download: see-through share, movement, camera and location data
- Fill colour for see-through parts (white, black or your own), with a warning when the picture melts into it
- Moving WebP: choose the scene to keep. Without `ImageDecoder` the first scene is saved and the page says so
- Quality 40% to 100% (default 92%), with the real file size
- Many files: one by one or all in one `.zip`. Same names get a number, like `photo (2).jpg`
- Empty, cut-off, damaged or non-WebP files are refused with the reason
- Three example files in `samples/`

## Tech

- Pure HTML / CSS / JavaScript: no build step, no library (the `.zip` writer is in the page), nothing is uploaded
- Shared parts: `/shared/img-kind.js`, `/shared/tool-ui.js`, `/shared/tool-ui.css`, `/shared/i18n.js`

## SEO targets

- `webp to jpg`
- `convert webp to jpg online free`
- `webp to jpeg`
