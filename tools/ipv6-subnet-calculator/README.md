# IPv6 Subnet Calculator

> Live: https://tools.stackfreeks.com/tools/ipv6-subnet-calculator/

Split any IPv6 block into smaller subnets and see which hex digits are fixed, which are yours to number, and which belong to devices.

## Features

- Exact subnet and address counts (BigInt, never rounded)
- Picture of all 32 hex digits, coloured per bit: network, subnet, devices
- Look at one subnet by number; paged list, copy, CSV (up to 65,536 rows per file)
- Block type from the IANA special-purpose registry (2025-10-09) with the prefix length taken into account, "works on the internet?", and the special blocks inside a larger one
- RFC 5952 short form, written-out form, mask, ip6.arpa zones (several when the prefix is not a multiple of 4)
- Lines for `ip`, ufw, nginx, radvd and BIND for the chosen subnet
- Messages that say what to fix (IPv4 address, zone name, brackets, group count)
- English / Korean

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
