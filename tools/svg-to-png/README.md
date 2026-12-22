# SVG to PNG Converter

A free, browser-based tool that converts SVG files to PNG at the sizes you pick. No account, no upload — everything runs locally in the browser using the Canvas API.

**Live:** https://tools.stackfreeks.com/tools/svg-to-png/

## Features

- **Many sizes at once** — 1x to 4x, square icon sizes (16 to 1024 px), or your own width
- **Background** — transparent, white, or a color
- **Many files** — download everything as one ZIP, one size only, or copy the image
- **Warnings for this file** — missing fonts, outside pictures, page CSS, scripts, animation
- **HTML to paste** — `srcset`, favicon links, web app manifest
- **Bilingual** — English / Korean

## How It Works

1. The SVG text is parsed in a separate document to read its size (width/height, then viewBox)
2. It is drawn only through `<img>`, so scripts inside it never run
3. Each size is drawn on a canvas and saved with `toBlob`

## Tech Stack

- Pure vanilla JavaScript — no dependencies
- HTML5 Canvas API for raster rendering
- DOMParser for SVG dimension extraction
- Blob URL + `<a download>` for file downloads; the ZIP is written by hand (stored, no compression)

## SEO Keywords

- svg to png
- convert svg to png online
- svg to png free
- svg to png transparent background
- svg to png high resolution

## Part of StackFreeks Tools

This tool is part of the [StackFreeks Tools](https://tools.stackfreeks.com) collection — free developer utilities for server, VPS, and web workflows.
