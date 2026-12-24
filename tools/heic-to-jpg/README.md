# HEIC to JPG Converter

**Live tool:** [tools.stackfreeks.com/tools/heic-to-jpg/](https://tools.stackfreeks.com/tools/heic-to-jpg/)

Convert iPhone HEIC photos to JPG in the browser. Free, no account, no upload.

## Features

- **Real size before you download**: the bars show the original HEIC and the real JPG at 60, 80, 92 and 100% quality. Press a bar to pick it (default 92%).
- **Photo info you can see**: one line says what the JPG carries. Date and camera are kept unless you untick the box. The location of a HEIC photo is never copied.
- **Batch**: choose or drop many files. One bad file does not stop the rest. Same names become `photo (2).jpg`. Two or more JPGs download as one ZIP.
- **Reads what is inside, not the name**: a JPG renamed to `.heic` is returned unchanged; PNG, WebP, AVIF, GIF and BMP inside `.heic` are converted. Empty, cut-off, video and unsupported files each get their own message. A file is called cut off only when bytes are known to be missing.
- **Several pictures in one HEIC**: the main picture comes first, the others with one button.
- English / Korean

## How it works

- Pure HTML / CSS / JS, no build step
- [libheif](https://github.com/strukturag/libheif) 1.23.7 with libde265 1.0.15, as built in the npm package [`libheif-js`](https://www.npmjs.com/package/libheif-js) 1.23.7 (LGPL-3.0). The files in `libheif-1.23.7/` are unchanged originals served from this site; `NOTICE.txt` lists their SHA-256 and source code. To update, add a new folder with its version in the name, so a cached copy is never mixed with a new one.
- The decoder (1.5 MB, about 0.5 MB compressed) loads when a photo is chosen, not when the page opens. The opening example uses `sample.webp`, the decoded pixels of `sample.heic`.
- libheif does range, matrix, rotation and crop. The page only converts the colour space (Display P3, BT.2020, HDR transfer to sRGB), so nothing is converted twice.
- The colour space comes from the ICC profile, else the `nclx` box, else the HEVC header of the picture or its first tile (`headerColours`, because libheif does not report that one). A header that cannot be read counts as sRGB.
- Exif comes from libheif. Only date, time zone, make and model are written to the JPG.
- A new worker for every file, so a broken file cannot affect the next one
- Other colour spaces (Adobe RGB, for example) are not converted and the page says so

## Limits

- 10-bit HDR is toned down to a normal 8-bit JPG
- HEVC only: AVC, VVC or JPEG 2000 inside HEIF is refused with a message
- A 48-megapixel photo needs about 350 MB for the decoder
- Transparency becomes white; HDR gain maps are dropped
- Needs the network once to load the decoder (1.5 MB)

## Files

```
tools/heic-to-jpg/
├── index.html   ← tool page
├── libheif-1.23.7/  ← decoder, licence, notice (do not edit)
├── sample.heic  ← opening example (drawn for this page)
├── sample.webp  ← the same picture, shown before the decoder is loaded
└── README.md    ← this file
```
