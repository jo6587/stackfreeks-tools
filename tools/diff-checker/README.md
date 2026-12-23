# Diff Checker

> Live: https://tools.stackfreeks.com/tools/diff-checker/

Compare two texts or files, see the changed lines and letters, and take a patch that `git apply` accepts. Runs in the browser, no upload.

## Features
- Compares as you type, in a Web Worker, so big files do not freeze the page
- Myers diff (linear space). Lines found on one side only are left out of the search. Past a cost limit it stops early and says so
- Edited lines are paired by likeness (at least half the text) and the changed letters are marked
- Map of the changes: original on top, changed below. Click to jump
- Side by side or one column, folded unchanged lines, 400 rows at a time
- Ignore spaces, case or line endings. The page says when a setting hides something
- Open or drop UTF-8 files: CRLF, BOM and a missing last newline are kept
- Copy or download a unified patch. It is always strict, whatever is ignored on screen

## Tech Stack
- Plain HTML/CSS/JavaScript, no build tools, no dependencies. `diffCore()` runs in the worker, built from a Blob
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools
[tools.stackfreeks.com](https://tools.stackfreeks.com)
