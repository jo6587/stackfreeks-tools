# SLA Uptime Calculator

**Live tool:** [tools.stackfreeks.com/tools/sla-uptime-calculator/](https://tools.stackfreeks.com/tools/sla-uptime-calculator/)

See how long a service can be down before an uptime promise is broken.

## Features

- Allowed downtime per day, week, month, quarter and year, using the real calendar (28-31 day months, leap years)
- Picture of the budget as outages of one size; minutes already down are filled in
- What is left, and the best uptime the period can still reach
- Several parts together: in a row and with copies (copies assume independent failures)
- How AWS EC2 and Google Compute Engine count the month (read 2026-12-23)
- Copy the table as Markdown, or Prometheus burn-rate alert rules for blackbox exporter
- EN / KO

## Calculation

- downtime = (100 - uptime) / 100 x days x 86400
- in a row: product of the uptimes; copies: 1 - (1 - uptime)^copies
- uptime is shown rounded down, so 100% is printed only when it is exact
- alerts: 14.4x over 1h and 5m, 6x over 6h and 30m (Google SRE Workbook, 30-day target)

## Tech

- Pure HTML/CSS/JS — no build step, no dependencies
- Works entirely in the browser
- Hosted on Cloudflare Pages (auto-deploy from `main` branch)
