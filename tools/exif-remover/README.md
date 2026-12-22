# EXIF Data Remover

**URL:** https://tools.stackfreeks.com/tools/exif-remover/

Shows what a photo tells about you, cuts it out, then reads the new file again to show what is left. Nothing is uploaded. No libraries.

## How it works

1. `jpgBlocks` / `pngBlocks` / `webpBlocks` list every block of the file and mark it keep or cut (allow list).
2. `read` turns the cut blocks into rows: EXIF, GPS, thumbnail, XMP, IPTC, comments, PNG text, data after the end of the picture. A block it cannot read still gives one row.
3. `clean` joins the kept blocks. The picture data is not compressed again. If Orientation is 2-8, a new EXIF block with only that tag is written (JPG, PNG and WebP).
4. The clean file is parsed again, its picture bytes are compared with the original, and it must decode. If not, no file is given.

Many files: one row each, single download or one stored `.zip` (dates fixed to 1980-01-01).

The sample pictures are drawn on a canvas and their metadata is made up. The dot map is a 120 x 60 bitmap made from Natural Earth 110m land (public domain), so no map service is called.

## Limits

- What is visible in the picture stays. Invisible watermarks stay.
- HDR gain maps and motion photo clips are cut, because they sit after the main picture.
- HEIC, TIFF, RAW and video are refused with a reason.
