# InnoDB Buffer Pool Size Calculator

> Live: https://tools.stackfreeks.com/tools/innodb-buffer-pool-size-calculator/

Work out `innodb_buffer_pool_size` from server RAM after the system, PHP-FPM, Redis, the web server and busy connections take their share, for MySQL 8.4, MySQL 8.0 or MariaDB.

## Features

- Answer, picture and copy button on the first screen; examples from 1 GB to 64 GB
- Picture in one scale: this answer, the "80% of RAM" rule and the pool you have now, with the end of the RAM marked
- `pool = min((RAM − other programs − connections − log buffer) ÷ 1.1, RAM × 0.8)`, rounded down to chunk × instances
- Instances by pool size (2 from 2 GB, 4 from 4 GB, 8 from 8 GB, always 1 GB or more each); no instances line for MariaDB
- Says when no pool fits, and which `max_connections` would make it fit
- Script that writes one new config file, checks that it wins, validates it and goes back on failure; restart, check and undo commands
- Queries for data size and disk reads, and the RAM needed to hold your data
- English / Korean text, light and dark mode

## Tested

- 2026-12-24, two Ubuntu 24.04 containers with systemd: MySQL 8.0.46 and MariaDB 10.11.14
- Worked: write, restart, size check (MySQL 128 to 2048 MB with 2 instances, MariaDB 128 to 1792 MB), undo (back to 128 MB); goes back when a later file wins and, on MySQL, when an option is wrong; changes nothing when the other database is picked
- Undo goes back one step: after running the script twice, undo twice
- Not run: MySQL 8.4, the RHEL family, a real VPS, memory use under load

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
