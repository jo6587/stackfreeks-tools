# Nginx Config Generator — StackFreeks Tools

Makes an nginx site file in the browser and shows where each request goes. Nothing is sent anywhere.

**Live URL:** https://tools.stackfreeks.com/tools/nginx-config-generator/

- For an app (reverse proxy, WebSocket), a folder of files, or PHP-FPM.
- Type any address to follow it: port 80, port 443, then the app, the file or the error.
- HTTPS with Let's Encrypt paths and Mozilla's Intermediate TLS list (6.0), www redirect, security headers, gzip, browser caching, upload limit.
- Certificate, Apply, Check and Undo commands. Apply saves `/etc/nginx`, asks before it replaces a file, runs `nginx -t`, and puts everything back if the test fails.

An app and PHP cannot share one `location /`; add the second block by hand.

`index.html` is the whole tool. Shared parts: `/shared/sf.css`, `/shared/tool-ui.css`, `/shared/tool-ui.js`, `/shared/i18n.js`.
