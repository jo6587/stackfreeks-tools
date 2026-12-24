# Redis Memory Estimator

> Live: https://tools.stackfreeks.com/tools/redis-memory-estimator/

Estimate how much RAM Redis needs for your dataset based on key count, data type (String, Hash, List, Set, Sorted Set), average value/element size, share of keys with a TTL and Redis version (7.4, 8.2, 8.8/8.10, 8.12) — then get a matching Vultr VPS plan recommendation.

## Features

- Supports all 5 core Redis data types with type-specific per-key and per-element overhead
- Follows how each Redis version stores a key (listpack, hash table, skiplist, B-tree, TTL) and jemalloc size classes; checked against `used_memory` of real servers
- Hashes take the field name and the value separately, because a single one over 64 bytes changes how the whole key is stored. A box under the answer covers averages below 64 with some longer items
- A bar for one key: your data, key name, Redis itself, TTL, next to the same data on another version
- Official limits as errors: 2^32 keys, 512 MB per string and key name, 2^32 - 1 items per key
- Sorted sets that 8.12 keeps as a B-tree get a range, because the way of filling (one `ZADD`, one by one, score order, changed scores, restart) changes their size. `BT_LOW`, `BT_MID` and `BT_HIGH` hold the measured bytes per byte of content. A set that fits one 4 KB page gets a narrow range or one number. `maxmemory` and the plan use the high end
- `maxmemory` lines to copy, for a cache (`allkeys-lru`) or for data that must stay (`noeviction`)
- Suggested Vultr plan with twice the dataset, the worst case during a save, plus 256 MB for the system
- EN/KO bilingual UI

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
