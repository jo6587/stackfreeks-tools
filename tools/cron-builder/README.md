# Cron Expression Builder

> Live: https://tools.stackfreeks.com/tools/cron-builder/

Shows when a cron schedule really runs, warns about the usual traps, and writes the crontab line or systemd timer.

## Features

- Type five fields, paste a whole crontab line, use `@daily` and friends, or build it field by field
- Plain description, 24-hour bar and 4-week calendar; next 10 runs in server time and your time
- Time zone of the server, with clock changes handled the way cron(8) describes
- Warnings: date and weekday together means "or", `* 9 * * *` runs 60 times, uneven steps, short months, clock changes
- "Run only when both match" adds a weekday test that covers the whole command, also with `;`, `||`, `|` or `&`
- Refuses `fri-sun` and `6-0`: Debian's cron saves them but never runs them
- Copy: crontab line (flock, log file, `%` escaped), a test command with cron's small environment, a log check, and a systemd service + timer
- The systemd script names its units `cronjob-<name>` (you can change the name), stops if a unit it did not make has that name, tests the files before installing them, on a second run replaces only `ExecStart` and `OnCalendar` in its own units (your `User=` stays), and prints how to undo and remove. Run for real on Debian 13, systemd 257
- The wrong field is marked, and copying is off until it is fixed

## Syntax

`*`, `n`, `n-m`, `n,m`, `*/s`, `n-m/s`, names (`MON`, `JAN`), 0 and 7 for Sunday. `5/15`, `?`, `L`, `W`, `#` are refused, because Linux cron does not know them.

## Tech Stack

- Pure HTML, CSS and JavaScript; time zones from the browser's `Intl`
- Deployed on Cloudflare Pages
