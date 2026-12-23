# SSH Config Generator

> Live: https://tools.stackfreeks.com/tools/ssh-config-generator/

Fill in a few boxes and get a `~/.ssh/config` that ssh reads the way you meant.

## Features

- Several servers, a `Host *` defaults block, jump hosts, and a picture of the path ssh takes
- A table of the values ssh will really use and where each comes from (the first value wins)
- Quotes names with spaces, `#` and quotes; checks aliases, ports and jump loops
- A command that adds to an existing config: backup, duplicate check, `ssh -G` test, 700/600
- EN/KO

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
