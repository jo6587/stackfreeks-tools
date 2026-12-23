# Elasticsearch Heap Size Calculator

> Live: https://tools.stackfreeks.com/tools/elasticsearch-heap-size-calculator/

Work out `-Xms` / `-Xmx` for Elasticsearch or OpenSearch from server RAM, a Docker memory limit, the node role and the other services on the same server.

## Features

- Recommended heap: min(50% of the memory available to the node, 26 GB compressed-oops safe limit), with the formula shown using your numbers
- Elasticsearch automatic heap (7.11+) per node role (data / default, master-only, ML-only), from `MachineDependentHeap.java` (main / 8.19 and 7.17)
- Container memory limit used instead of host RAM, as in Elastic's Docker rule
- Reservations for OS extras, web/PHP, database and other services; memory breakdown with heap, off-heap + filesystem cache and services
- Warnings: heap over 50%, heap + services over total, above the compressed-oops threshold, low-RAM (≤ 2 GB) off-heap note, auto sizing that ignores co-located services
- OpenSearch mode: fixed 1 GB default heap, `jvm.options` edit and `OPENSEARCH_JAVA_OPTS`
- Example chips; heap, flags and a copy button on the first screen; a picture of the RAM filled with heap, file cache and other programs
- One line on whether you need to set the heap at all, by comparing our value with the automatic one
- Curve of heap against RAM, drawn with the same formulas (the heap stops at 26 GB)
- Input is never rewritten: blank, text, negative or too large values show a message under the field, and copying is off until it is fixed
- Copyable `jvm.options.d/heap.options`, Docker env lines and a `_cat/nodes` verify command
- English / Korean

## Sources

- Elastic, JVM settings: https://www.elastic.co/docs/reference/elasticsearch/jvm-settings
- Elasticsearch `MachineDependentHeap.java`: https://github.com/elastic/elasticsearch/blob/main/distribution/tools/server-cli/src/main/java/org/elasticsearch/server/cli/MachineDependentHeap.java
- OpenSearch, Java heap size: https://docs.opensearch.org/latest/install-and-configure/install-opensearch/index/#java-heap-size

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
