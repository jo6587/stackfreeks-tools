# UUID Generator

**Live tool:** [tools.stackfreeks.com/tools/uuid-generator/](https://tools.stackfreeks.com/tools/uuid-generator/)

Makes v4, v7 and v5 UUIDs and reads the ones you paste. Everything runs in the browser.

## What it does

- **v4** — 122 random bits from `crypto.getRandomValues()`
- **v7** — 48-bit time in ms, a 12-bit counter, 62 random bits. RFC 9562 section 6.2, Method 1: the counter starts below 2048, a full counter moves the time on by 1 ms, and the last time is kept if the clock goes back. Every v7 made in one open page is larger than the one before
- **v5** — SHA-1 of a namespace and a name (`crypto.subtle`, so https or localhost only)
- **Reader** — v1 to v8, Nil, Max and old variants. Accepts capitals, braces, `urn:uuid:` and no dashes. Shows time, clock sequence and node where the version has them
- **Picture** — all 128 bits, coloured by field
- **Many at once** — 1 to 1,000 as lines, SQL, JSON or CSV. A wrong number gives a message and an empty list, never a different count
- **Code** — PostgreSQL, MySQL, MariaDB, JavaScript, Python, Go, Java, C#
- **Chance of a match** — `1 - exp(-n(n-1) / (2 * 2^bits))`, 122 bits for v4 and 74 for v7 in one millisecond

## Standard

[RFC 9562](https://www.rfc-editor.org/rfc/rfc9562) (May 2024). It replaced RFC 4122.

## Checking it

Read the RFC 9562 Appendix A and B values, compare v5 with Python `uuid.uuid5`, and check that a list of 1,000 v7 values is already sorted, also with a stopped clock.

## Files

```
tools/uuid-generator/
├── index.html   # Tool page (all CSS/JS inline)
└── README.md    # This file
```
