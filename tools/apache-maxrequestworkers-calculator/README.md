# Apache MaxRequestWorkers Calculator

> Live: https://tools.stackfreeks.com/tools/apache-maxrequestworkers-calculator/

Size Apache `MaxRequestWorkers` and `ServerLimit` for the prefork, worker or event MPM from server RAM, per-service reservations and the measured Apache process size.

## Features

- MPM-aware math: prefork (one process per request) vs worker/event (processes × ThreadsPerChild, rounded down to a multiple of ThreadsPerChild, ServerLimit = ceil(MaxRequestWorkers ÷ ThreadsPerChild))
- Separate reservations for OS, MySQL/MariaDB, PHP-FPM and other services, with a safety headroom
- RAM drawn as a shelf: one square per process, for the value that fits and for your current value
- Warnings: prefork above 256, ThreadsPerChild above ThreadLimit, ServerLimit hard limits, old processes in event
- Copy-ready `<IfModule mpm_*_module>` block, plus scripts that write it with a backup and a config test, restart, and undo
- PSS command to measure one process
- Reverse mode: RAM needed for a target number of concurrent requests
- English / Korean

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
