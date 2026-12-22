# Redis Memory Estimator

> Live: https://tools.stackfreeks.com/tools/redis-memory-estimator/

Estimate how much RAM Redis needs for your dataset based on key count, data type (String, Hash, List, Set, Sorted Set), and average value/element size — then get a matching Vultr VPS plan recommendation.

## Features

- Supports all 5 core Redis data types with type-specific per-key and per-element overhead
- Follows how Redis 7.4 stores each type (listpack, hash table, skiplist) and jemalloc size classes; within 8% of `INFO memory` on 31 measured datasets
- Instant MB/GB memory estimate with a full breakdown (raw bytes, overhead, encoding) and a `maxmemory` line to copy
- Suggested Vultr plan with twice the dataset, the worst case during a save
- EN/KO bilingual UI

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
