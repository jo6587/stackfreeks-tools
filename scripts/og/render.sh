#!/bin/sh
# OG 이미지 다시 만들기: sh scripts/og/render.sh (저장소 루트에서). 크롬 경로는 CHROME으로 바꾼다.
CHROME="${CHROME:-C:/Program Files/Google/Chrome/Application/chrome.exe}"
here="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
shot() { "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=4000 --window-size=1200,630 --screenshot="$2" "file:///$here/$1"; }
root="$(cd "$here/../.." && pwd -W 2>/dev/null || pwd)"
shot default.html "$root/shared/og-default.png"
shot ramen.html "$root/games/ramen/og.png"
