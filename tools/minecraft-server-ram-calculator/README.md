# Minecraft Server RAM Calculator

> Live: https://tools.stackfreeks.com/tools/minecraft-server-ram-calculator/

How much RAM a self-hosted Minecraft server needs, split into the Java heap and the rest of the
machine, with a start command, a systemd unit and spark commands to check it.

## How it works

- Server RAM = Java heap + 1.5 GB (PaperMC: keep 1000 to 1500 MB outside the heap)
- Heap = the larger of the pack number and the player step

| Players | Vanilla heap | Paper heap |
| --- | --- | --- |
| up to 10 | 4 GB | 6 GB |
| up to 20 | 8 GB | 8 GB |
| up to 50 | 10 GB | 10 GB |
| up to 100 | 12 GB | 12 GB |

- Pack numbers: Fabric 6, NeoForge 9, Forge 11, All the Mods 10 12 (ZAP-Hosting's rules of thumb); FTB StoneBlock 4 and
  Skies 2 8, Direwolf20 1.21 and StoneBlock 3 6 (FTB pack data). A number from the pack's own page overrides them.
- View distance above 10 counts as more players: players x (2v + 1)^2 / 441
- No per-mod or per-plugin number, because no source gives one
- Java version per Minecraft version: Mojang version manifest, and PaperMC's own table for Paper
- `STEPS` must match the Minecraft tiers in `game-server-ram-calculator`
- Sources were read on 2026-12-23. EN / KO.

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
