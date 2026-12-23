# Password Generator

> Live: https://tools.stackfreeks.com/tools/password-generator/

Random passwords made in the browser, with an honest strength number and rules you can fit to a picky site.

## Features

- `crypto.getRandomValues()` with rejection sampling, so no character is favoured
- Length 4 to 128, four character types, your own symbol set, option to leave out look-alikes
- "At least one of each type": the whole password is drawn again until every type is in it, so all allowed passwords stay equally likely
- Exact number of possible passwords (BigInt, inclusion-exclusion), including what the rule above takes away
- Picture on a log time scale: average time for 1,000 RTX 4090 cards against MD5, WPA2 and bcrypt
- Presets: website, Wi-Fi, server secret, PIN, strict old site
- 1 to 100 passwords, written plain, for a shell, for a URL or as JSON; copy all or save as a file
- The same settings as a `tr` command for Linux and macOS
- Nothing is stored, sent or put in the address
- English / Korean

## Strength names

Average time for 1,000 RTX 4090 cards against an MD5 copy (164.1 GH/s each, hashcat 6.2.6).

| Time | Name |
|---|---|
| under 1 day | Weak |
| under 10 years | Fair |
| under 1 million years | Strong |
| more | Very strong |

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
