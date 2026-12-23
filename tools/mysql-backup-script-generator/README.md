# MySQL Backup Script Generator

> Live: https://tools.stackfreeks.com/tools/mysql-backup-script-generator/

Makes one paste-in setup command for MySQL/MariaDB on the same Linux server: a read-only account, a backup script, a cron job, and commands to test and restore.

## Features

- First screen shows how far back you can go, how much you can lose, and how many files you will have (worked out from the cron line)
- The script dumps to a hidden name, checks that the dump is whole, renames it, copies it to another server (optional), and only then deletes old files of that exact database
- `test` loads the newest backup into a throwaway database and compares tables, views, triggers, routines and events; `restore` loads next to the live database; `replace` saves the present state first and asks
- The password is made on the server and kept in a root-only file, never on a command line
- Setup looks first, stops on anything already there, and takes itself back if it fails halfway. A remove command is included

## Editing

The three bash texts are `<script type="text/plain">` templates (`tpl-script`, `tpl-install`, `tpl-undo`); `build()` fills in `@@NAME@@` marks. After changing them, run them again on real MySQL and MariaDB in containers: full disk, killed dump, wrong password, neighbour database names, restore checksums.

## Tech Stack

- Pure HTML/CSS/JavaScript, no build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
