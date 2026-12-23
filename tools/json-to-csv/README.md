# JSON to CSV Converter

A free, browser-based tool to convert JSON arrays to CSV and CSV back to JSON — instantly, with no server or account required.

**Live:** https://tools.stackfreeks.com/tools/json-to-csv/

## Features

- **JSON → CSV** and **CSV → JSON**, converted as you type, with the result shown as a table.
- Reads lists of objects, lists of lists, JSON Lines and rows inside an object. Nested keys become `user.name`; lists are joined, split into columns or split into rows.
- Marks cells Excel would change (leading zeros, 16+ digits, dates, formulas, missing BOM) and can fix them.
- Comma, semicolon, tab or bar. Copy, or download `.csv`, `.tsv`, `.json`.
- Runs in a Web Worker, so large files do not freeze the page.
- Bilingual UI: English + Korean (EN/KO toggle).

## Tech

Pure vanilla HTML/CSS/JavaScript — no dependencies, no build step, no server.

## Part of

[StackFreeks Tools](https://tools.stackfreeks.com) — a collection of free developer tools.
