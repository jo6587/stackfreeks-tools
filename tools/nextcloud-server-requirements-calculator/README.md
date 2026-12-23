# Nextcloud Server Requirements Calculator

> Live: https://tools.stackfreeks.com/tools/nextcloud-server-requirements-calculator/

Sizes a Nextcloud server by the PHP requests that run at the same moment, shows every MB it counts, and writes the settings for that server.

## Features

- Inputs: people, busy at once (empty = 10%), files per person, extra for versions and trash, sync devices, seconds per check, memory per worker, database here or elsewhere, PHP version, Redis, full-text search, ClamAV, Talk recording
- Picture of the server memory: one box per PHP worker, plus system, database, Redis, apps and spare
- Smallest Vultr plan that covers RAM and vCPU (`/shared/vultr-plans.js`); when no single plan is big enough it says so and gives the number of servers
- Disk with versions and trash, and how much block storage to add
- The setup script checks first, tests the PHP files in a temporary copy, backs up `config.php` and any file it replaces, writes `undo.sh`, and only fills in Nextcloud settings that are empty. An existing Redis or shared cache is never changed. It stops when the server has less than 90% of the plan's memory, prints the old and new PHP values, and keeps your own `opcache.jit`, `opcache.jit_buffer_size`, `slowlog`, `request_slowlog_timeout`, `pm.max_requests` and higher memory limits. Run for real on Debian 13, PHP 8.4, Nextcloud 35.0.4
- Copy: setup script, PHP-FPM pool, php.ini, config.php, and three commands to measure your own server

## Where the numbers come from

Nextcloud publishes no table by user count. From its docs: 128 MB minimum and 512 MB recommended per PHP process, sync every 30 seconds, `pm.max_children = RAM for PHP / worker RSS`, APCu 128 MB. From All-in-One: minimum sizes and 1 GB per extra app. The system, database and Redis allowances, 10% spare and 4 workers per vCPU are our own; the page labels them. Constants are in the `K` object.

## Tech Stack

- Pure HTML/CSS/JavaScript, no build tools
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
