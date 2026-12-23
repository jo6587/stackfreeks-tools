# Game Server RAM Calculator

> Live: https://tools.stackfreeks.com/tools/game-server-ram-calculator/

How much RAM a dedicated game server needs, the smallest Vultr plan that is never too small, and
commands to check it on your own server. Palworld, Valheim, ARK (Ascended and Evolved), Rust,
Counter-Strike 2, Project Zomboid, Satisfactory, Minecraft, or a number you measured.

## How it works

- RAM = (game + players + room for mods and growth) x copies + 1 GB for Linux, or 4 GB for Windows (Minecraft adds 0.5 GB per copy for Java)
- Each game has its own source (official docs, or a measured table where there are none). The page links every one
  and says which numbers are our own estimate.
- Minecraft uses the same steps as `minecraft-server-ram-calculator`. Change `STEPS` there and the tiers here together.
- ARK: Survival Ascended runs on Windows only (ARK wiki, Steam depots), so it gets 4 GB and 32 GB of disk for Windows,
  PowerShell commands, and a note that the Windows licence costs extra. All other games have a Linux server.
- Rust goes up to 400 players and is never below the Pine Hosting calculator (80 plugins) that Facepunch links to.
  ARK: Survival Evolved needs 22 GB of disk (seen in our own download).
- If no single plan is big enough, copies are split over the cheapest set of equal servers.
- Copy blocks: measure real use, systemd memory limit, swap. Windows: measure, install and start.
- Sources were read on 2026-12-23. EN / KO.

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
