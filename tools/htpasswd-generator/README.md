# Htpasswd Generator

> Live: https://tools.stackfreeks.com/tools/htpasswd-generator/

Make login lines for Nginx or Apache basic auth. Everything runs in the browser.

## Features
- bcrypt (cost 8-13, default 10), MD5 apr1, SHA-1 and `{PLAIN}` (Nginx only), with weak ones called weak
- The line is drawn in parts: name, method, cost, salt, hash
- Random passwords, several people in one output
- Stops with a message instead of changing input: colon, spaces around a name, `#`, duplicates, bcrypt over 72 bytes
- A shell command that adds the lines without overwriting the file (backup, duplicate check, undo command)
- Nginx / Apache config, reload and curl test commands
- Check a password against a line you already have
- Password fields use system fonts only, so typing never fetches a web font file

## Tech Stack
- Pure HTML/CSS/JavaScript
- bcryptjs (CDN, client-side only)
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools
[tools.stackfreeks.com](https://tools.stackfreeks.com)
