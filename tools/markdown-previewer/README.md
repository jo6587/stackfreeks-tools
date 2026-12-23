# Markdown Previewer

A live, split-pane Markdown previewer that runs entirely in the browser. No install, no server, no dependencies beyond two pinned CDN scripts.

**Live tool:** [tools.stackfreeks.com/tools/markdown-previewer/](https://tools.stackfreeks.com/tools/markdown-previewer/)

## Features

- **GitHub check** — dead heading links, skipped heading levels, images without a description, broken tables and tags GitHub blocks, each with its line number
- **Page map** — one bar per block, with a pin where something needs fixing
- **Safe preview** — scripts, handlers and unsafe links are removed (DOMPurify)
- **Files** — open a .md file, download .md or a stand-alone .html
- **Live preview** — rendered output updates on every keystroke
- **Split-pane layout** — editor on the left, preview on the right (stacked on mobile)
- **Quick-insert toolbar** — one-click buttons for Bold, Italic, Code, H1–H3, Link, Image, Blockquote, UL, OL, HR
- **Copy HTML** — copies the rendered HTML output to clipboard
- **Clear** — resets editor and preview in one click
- **Stats bar** — live word count and character count
- **EN / KO toggle** — full bilingual UI (English + Korean)
- **Dark theme** — matches the StackFreeks design system
- **GFM support** — GitHub Flavored Markdown via [marked.js](https://marked.js.org/)

## Tech Stack

- Pure HTML / CSS / JavaScript — zero build step
- marked 18.4.4 and DOMPurify 3.5.2 via jsDelivr, pinned with SRI hashes
- `/shared/i18n.js` for EN/KO language toggle

## File Structure

```
tools/markdown-previewer/
├── index.html   # Tool page (self-contained)
└── README.md    # This file
```

## Local Development

Open `index.html` directly in a browser, or serve from the repo root:

```bash
npx serve .
# then visit http://localhost:3000/tools/markdown-previewer/
```

## License

Part of the [StackFreeks Tools](https://tools.stackfreeks.com) open portfolio.
