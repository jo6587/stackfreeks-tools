# Systemd Service Generator

> Live: https://tools.stackfreeks.com/tools/systemd-service-generator/

Makes a systemd `.service` file and the command that installs it safely.

## Features
- Examples for Node.js, Python, Go, Java and a task that runs once; the file is ready when the page opens
- Picture of the start order and of what happens after a crash
- Type, restart, start limit, start order, environment, safety levels (with measured `systemd-analyze security` scores)
- Install command looks first: stops if the name exists, or if the user, folder or program is missing, or `systemd-analyze verify` fails
- Change and Remove only touch files that carry this page's mark; Change keeps a dated copy
- Problems are shown at their own field (names of common packages, relative paths, shell signs, oneshot with always, unknown % codes)

## Tech
- Pure HTML/CSS/JavaScript, no dependencies
