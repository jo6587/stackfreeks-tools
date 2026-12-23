# Object Storage Cost Calculator

> Live: https://tools.stackfreeks.com/tools/object-storage-calculator/

Which object storage is cheapest for your use: AWS S3, Backblaze B2, Cloudflare R2, Vultr, Wasabi or DigitalOcean Spaces.

## Features

- Inputs: stored GB, downloaded GB, uploads, reads, and how long a file lives. Five examples.
- Stacked bars split each monthly cost into storage, downloads and requests
- Counts tiers, free allowances, minimum charges and Wasabi's 90-day minimum. Wasabi is not ranked when downloads exceed the stored amount.
- Cloudflare R2 price rise ($0.015 to $0.0185 a GB, 2027-01-01 new / 2027-03-15 existing): switch between both prices; the new one is the default from 2027-01-01
- Map of the cheapest provider from 10 GB to 1 PB stored and downloaded
- Copy the table (tab-separated) or download it as CSV
- English and Korean

## Updating prices

Prices were read from the official pages on 2026-12-23. Wasabi is $7.99 per TB of 1,024 GB with a 1 TB ($7.99) minimum: its invoice guide charges $7.99 for 0.5 TB. Check any change against an official worked example, not only the rate. They live in `P[]` in `index.html`. When you change one, also change the notes, FAQ (page text and JSON-LD), source box and the date (`h_tab`, `grid()`).

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
