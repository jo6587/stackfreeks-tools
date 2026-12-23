# ZFS ARC Size Calculator

> Live: https://tools.stackfreeks.com/tools/zfs-arc-size-calculator/

Work out `zfs_arc_max` from RAM, pool size and server role (Proxmox / VM host, dedicated NAS, mixed), with the exact byte value and copy-ready commands.

## Features

- Answer, copy button and picture on the first screen; four example servers
- Proxmox wiki storage rule (2 GiB + 1 GiB per TiB) for VM hosts, 75% of RAM for a NAS, half for both, never above RAM minus what you keep
- Picture in one scale: this answer, the Proxmox VE 8.1+ installer value and the OpenZFS 2.2 and 2.3+ defaults, with the part that eats into what you keep marked
- Adds `zfs_arc_min` when ZFS would ignore the maximum
- Script that backs up `zfs.conf`, changes only the ARC limits and applies them without a restart; check and undo commands
- Command that shows RAM, pools, ARC size and hit rate
- GiB ↔ bytes converter with share of RAM
- English / Korean text, light and dark mode

## Sources

- Proxmox VE wiki, ZFS on Linux: https://pve.proxmox.com/wiki/ZFS_on_Linux
- OpenZFS zfs(4) man pages: https://openzfs.github.io/openzfs-docs/man/v2.2/4/zfs.4.html, https://openzfs.github.io/openzfs-docs/man/v2.3/4/zfs.4.html

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
