# QR Code Generator

**URL:** https://tools.stackfreeks.com/tools/qr-code-generator/

Makes a QR code in the browser as you type, and checks if it will print well.

## What it does

- **Four kinds** — link or text, Wi-Fi (ZXing format, `\ ; , : "` escaped), contact (vCard 3.0), phone (`tel:`)
- **Verdict** — margin under 4 dots, contrast under 30% / 50%, under 4 printer dots per dot, light on dark, red dots. Each has a button that fixes it
- **On paper** — width in mm, printer dpi, a ruler picture and one dot shown in printer dots
- **PNG** — whole pixels per dot, width in mm saved in the `pHYs` chunk
- **SVG** — one path, width and height in mm
- **No silent changes** — spaces at the ends stay (with a notice), and text that is too long clears the old code

## How it works

- `qrcode@1.4.4` from jsDelivr (with an integrity hash) makes the dots with `QRCode.create()`. The page draws the PNG and SVG itself
- Contrast is the difference of linear luminance. The shop scanner number uses the red channel only
- Sources: DENSO WAVE (margin, 4 printer dots), GS1 2D colour guide (contrast, 0.396 mm), ZXing wiki, RFC 2426, RFC 3966
- No reading distance rule: no official source was found

## Checking it

Download PNG and SVG files and read them with a separate decoder (zxing-cpp and OpenCV), then compare with the input.

## Files

```
tools/qr-code-generator/
├── index.html   # Tool page (all CSS/JS inline)
└── README.md    # This file
```
