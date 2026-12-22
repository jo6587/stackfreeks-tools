# JSON Formatter & Validator

**URL:** https://tools.stackfreeks.com/tools/json-formatter/

Formats, checks and explains JSON in the browser. Nothing is uploaded. No libraries.

## What it does

- Own parser (`jsonCore`, RFC 8259, no recursion). It moves only spaces and line breaks, so `9007199254740993`, `1.10` and `\u00e9` stay as written.
- Tree view with the share of size of each part. Press a row to get its path for JavaScript, Python, jq or JSON Pointer (RFC 6901).
- Errors show line, column, the reason and a button that fixes that one spot.
- Warns about numbers that JavaScript would change and about repeated keys.
- 2 spaces, 4 spaces, Tab or one line, optional key sort, copy, `.json` download, file open and drop (UTF-8, UTF-16).
- Text over 300,000 characters is parsed in a Worker.

## Limits

- Grammar only. It does not check a JSON Schema. JSON5 and JSONC show as errors.
