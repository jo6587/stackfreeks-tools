# IP Subnet Calculator — StackFreeks Tools

Works out an IPv4 network from an address and a prefix, in the browser. Nothing is sent anywhere.

**Live URL:** https://tools.stackfreeks.com/tools/subnet-calculator/

- Usable count and range, with a picture of every address: network, usable, broadcast, and the ones AWS, Azure or GCP keep.
- /31 (RFC 3021) and /32 have no broadcast address.
- Checks a list of IPs and ranges: inside, outside or overlapping.
- Splits the network by hosts needed (VLSM) or into equal parts.
- Copies iptables, ufw, nginx, Terraform or a table; downloads CSV.
- `?ip=10.0.0.0&prefix=16` opens with those values.

`index.html` is the whole tool. Shared parts: `/shared/sf.css`, `/shared/tool-ui.css`, `/shared/tool-ui.js`, `/shared/i18n.js`.
