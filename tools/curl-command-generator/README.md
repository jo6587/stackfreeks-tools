# curl Command Generator

> Live: https://tools.stackfreeks.com/tools/curl-command-generator/

Fill in a request and copy a curl command quoted for your own terminal, next to a picture of what the server gets.

## Features

- Commands for bash/zsh, Windows CMD and PowerShell (5.1 and 7)
- "What the server gets": method, path, headers and body, updated as you type
- JSON (checked), form fields, file upload, plain text; Bearer, user and password, API key; extra headers
- Follow redirects, show headers, verbose, silent, compressed, skip certificate check, time limit
- Bad input is named under its own field and the copy button is turned off
- EN / KO

## Editing

`build(request, shell)` writes the command, `wire(request)` writes the picture. After changing either, run the commands in all the terminals against a local server and compare the raw request; quoting that looks right often is not. In PowerShell the body goes through a UTF-8 pipe because arguments lose double quotes (before 7.3) and non-English letters.

## Tech Stack

- Pure HTML/CSS/JavaScript, no build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
