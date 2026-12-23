# Linux Swap Size Calculator

> Live: https://tools.stackfreeks.com/tools/linux-swap-calculator/

Type the RAM of a server or laptop and get the swap size, plus one command that sets it up safely.

## Features

- Size from the Red Hat Enterprise Linux 9 table, rounded up to 256 MB, with and without hibernation
- RAM and swap drawn to scale, next to what the Ubuntu installer, the Red Hat installer and the Debian guide give
- Setup command that looks first (existing swap, disk space, file system, containers, used partitions), takes itself back if a step fails, and survives a restart
- Swap file (ext4, XFS, Btrfs) or an empty partition; prints the `resume=` line for hibernation
- Check and remove commands
- EN / KO

## Editing

The bash texts are `<script type="text/plain">` templates (`tpl-setup`, `tpl-undo`); `build()` fills in the `@@NAME@@` marks. After changing them, run them again in a throwaway virtual machine: swap and swappiness belong to the kernel, so a container is not enough.

## Tech Stack

- Pure HTML/CSS/JavaScript, no build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
