# Chmod Calculator

> Live: https://tools.stackfreeks.com/tools/chmod-calculator/

Turn 755 or rwxr-xr-x into a chmod command that is safe to paste.

## Features
- Number, letters and grid all edit the same mode, including setuid, setgid and sticky
- Whole trees: `find` for separate folder and file modes, or `X` to keep programs runnable
- Commands to save the old modes first, undo, and check the result
- Warnings with one-tap fixes for 777, `-R` and private keys; system folders are blocked for `-R`
- umask: modes of new files and folders
- No account, no data sent to server

## Tech Stack
- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools
[tools.stackfreeks.com](https://tools.stackfreeks.com)
