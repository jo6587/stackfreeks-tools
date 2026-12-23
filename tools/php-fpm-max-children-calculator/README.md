# PHP-FPM pm.max_children Calculator

> Live: https://tools.stackfreeks.com/tools/php-fpm-max-children-calculator/

Work out PHP-FPM `pm.max_children` and the spare-server values from server RAM, what other programs need, and the measured size of one worker.

## Features

- `floor((RAM − other programs) × (100 − keep free) ÷ 100 ÷ one worker)`, calculated with whole numbers (BigInt), so the formula on the page and the answer never differ
- `dynamic`, `static` and `ondemand`. Spare values (25% / 25% / 75%) that pass the checks PHP-FPM makes at start for every max_children from 1 up
- Picture: RAM as a bar and every worker as a square, with a slider for busy requests (running, waiting, not started, waiting in line)
- Command to measure the PSS of the workers only (average and largest)
- Scripts that write `zz-pm-size.conf` with a backup and a config test, reload, and undo
- Reverse mode: RAM needed for a wanted `pm.max_children`
- English / Korean

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
