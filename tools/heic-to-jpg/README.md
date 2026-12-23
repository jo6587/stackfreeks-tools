# HEIC to JPG Converter

**Live tool:** [tools.stackfreeks.com/tools/heic-to-jpg/](https://tools.stackfreeks.com/tools/heic-to-jpg/)

Convert iPhone HEIC photos to JPG in the browser. Free, no account, no upload.

## Features

- **Real size before you download**: the bars show the original HEIC and the real JPG at 60, 80, 92 and 100% quality. Press a bar to pick it (default 92%).
- **Photo info you can see**: one line says what the JPG carries. Date and camera are kept unless you untick the box. The location of a HEIC photo is never copied.
- **Batch**: choose or drop many files. One bad file does not stop the rest. Same names become `photo (2).jpg`. Two or more JPGs download as one ZIP.
- **Reads what is inside, not the name**: a JPG renamed to `.heic` is returned unchanged; PNG, WebP, AVIF, GIF and BMP inside `.heic` are converted. Empty, cut-off, video and 10-bit files each get their own message.
- **Several pictures in one HEIC**: the main picture comes first, the others with one button.
- English / Korean

## How it works

- Pure HTML / CSS / JS, no build step
- [`heic2any`](https://github.com/alexcorvi/heic2any) v0.0.4 from cdn.jsdelivr.net (with an integrity hash) for its bundled [libheif](https://github.com/strukturag/libheif). The page starts its own worker from that bundle and does the YCbCr → RGB step itself, because the bundled one ignores the colour range and matrix of phone photos (wrong colours).
- A new worker for every file, so a broken file cannot affect the next one
- Display P3 photos are converted to sRGB

## Limits

- 10-bit HEIF is refused
- Transparency becomes white; HDR gain maps are dropped
- Needs the network once to load the decoder (1.3 MB)

## Files

```
tools/heic-to-jpg/
├── index.html   ← tool page
├── sample.heic  ← opening example (drawn for this page)
└── README.md    ← this file
```
