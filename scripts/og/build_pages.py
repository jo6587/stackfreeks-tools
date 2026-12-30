#!/usr/bin/env python3
"""쪽마다 다른 공유 그림(og.png, 1200x630)을 만들고 그 쪽의 og:image·twitter:image를 바꾼다.

그림은 쪽에 이미 있는 것만 쓴다: H1, 설명 첫 문장, 도구 아이콘(shared/icons.svg) 또는 테스트·게임 그림(thumb.webp).
기본 그림(shared/og-default.png)을 쓰는 쪽만 고른다. 홈과 닫힌 도구 한국어판은 뺀다.

Usage:  python scripts/og/build_pages.py            # 아직 기본 그림인 쪽 전부
        python scripts/og/build_pages.py tools/uuid-generator   # 고른 쪽만(이미 만든 쪽도 다시)
필요: playwright(설치된 크롬을 씀), Pillow, beautifulsoup4
"""
import html
import io
import re
import sys
from pathlib import Path

from bs4 import BeautifulSoup
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent.parent
SITE = 'https://tools.stackfreeks.com'
DEFAULT = f'{SITE}/shared/og-default.png'
SKIP = {'', 'ko'}
LIST_ICON = {'tools': 'i-wrench', 'blog': 'i-file-text', 'privacy': 'i-lock-keyhole', 'games': 'i-gamepad-2', 'test': 'i-timer', 'ranking': 'i-trophy', 'terms': 'i-file-text', 'contact': 'i-message-square-text'}
PAGE = '''<!DOCTYPE html><html lang="{lang}"><head><meta charset="utf-8">
<link rel="stylesheet" href="/shared/tokens.css"><link rel="stylesheet" href="/shared/fonts.css"><link rel="stylesheet" href="/scripts/og/base.css">
<style>
  .txt {{ position: absolute; left: 72px; top: 0; width: 610px; height: 500px; display: flex; flex-direction: column; justify-content: center; }}
  h1 {{ font-size: {size}px; line-height: 1.12; text-wrap: balance; word-break: keep-all; overflow-wrap: anywhere; }}
  .lead {{ margin-top: 24px; font-size: 29px; line-height: 1.45; color: #6b4a36; word-break: keep-all; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }}
  .poster {{ left: 750px; top: 100px; width: 370px; height: 400px; }}
  .poster .in {{ position: absolute; inset: 3px; display: grid; place-items: center; border-radius: 8px; overflow: hidden; }}
  .poster svg {{ width: 190px; height: 190px; color: #c1351d; stroke-width: 1.5; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }}
  .poster .pic {{ width: 100%; height: 100%; object-fit: cover; }}
  .poster .ren {{ width: 210px; }}
  .peek {{ position: absolute; right: 44px; bottom: 60px; width: 104px; z-index: 3; }}
</style></head><body>
  <div class="txt"><h1>{title}</h1><p class="lead">{lead}</p></div>
  <div class="poster"><div class="in">{art}</div></div>{peek}
  <div class="logo"><img src="/shared/scene/ren.webp" alt="">tools.stackfreeks.com</div>
</body></html>'''


def text(s):
    return html.unescape(re.sub(r'<[^>]+>', ' ', s)).strip()


def pick(argv):
    if argv:
        return [ROOT / a.strip('/') / 'index.html' for a in argv]
    out = []
    for f in sorted(ROOT.rglob('index.html')):
        d = f.parent.relative_to(ROOT).as_posix()
        if d in SKIP or d == '.' or re.fullmatch(r'tools/[^/]+/ko', d):
            continue
        if DEFAULT in f.read_text(encoding='utf-8-sig'):
            out.append(f)
    return out


def card(f):
    s, d = f.read_text(encoding='utf-8-sig'), f.parent.relative_to(ROOT).as_posix()
    ko = d.endswith('/ko') or d.startswith('ko/')
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
    title = re.sub(r'\s+', ' ', text(h1[1])) if h1 else text(re.search(r'<title>(.*?)</title>', s, re.S)[1]).split(' — ')[0]
    desc = BeautifulSoup(s, 'html.parser').find('meta', attrs={'name': 'description'})['content']
    lead = re.split(r'(?<=[.!?])\s', desc)[0]
    base = re.sub(r'/ko$', '', d)
    name = base.removeprefix('ko/')
    icon = re.search(r'class="tile tile-lg"[^>]*>.*?icons\.svg#([\w-]+)', s, re.S)
    if base.startswith(('test/', 'games/')) and (ROOT / base / 'thumb.webp').exists():
        art, peek = f'<img class="pic" src="/{base}/thumb.webp" alt="">', True
    elif icon or name in LIST_ICON:
        art, peek = f'<svg viewBox="0 0 24 24"><use href="/shared/icons.svg#{icon[1] if icon else LIST_ICON[name]}"/></svg>', True
    else:
        art, peek = '<img class="ren" src="/shared/scene/ren.webp" alt="">', False
    size = 76 if len(title) <= 18 else 64 if len(title) <= 30 else 54
    return PAGE.format(lang='ko' if ko else 'en', size=size, title=html.escape(title), lead=html.escape(lead), art=art,
                       peek='<img class="peek" src="/shared/scene/ren.webp" alt="">' if peek else '')


now = {}


def serve(route):
    if route.request.url.endswith('/card'):
        return route.fulfill(body=now['card'], content_type='text/html; charset=utf-8')
    p = ROOT / route.request.url.split('og.local/', 1)[1].split('?')[0].split('#')[0]
    route.fulfill(path=str(p)) if p.is_file() else route.fulfill(status=404)


def main():
    files = pick(sys.argv[1:])
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        pg = b.new_page(viewport={'width': 1200, 'height': 630})
        pg.route('**/*', serve)
        for f in files:
            now['card'] = card(f)
            pg.goto('http://og.local/card')
            pg.evaluate('document.fonts.ready')
            pg.wait_for_function('[...document.images].every(i => i.complete && i.naturalWidth)', timeout=10000)
            im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').quantize(128, dither=Image.Dither.NONE)
            im.save(f.parent / 'og.png', optimize=True)
            raw = f.read_bytes().decode('utf-8')
            url = f'{SITE}/{f.parent.relative_to(ROOT).as_posix()}/og.png'
            new = re.sub(r'<meta[^>]*(?:property="og:image"|name="twitter:image")[^>]*>', lambda m: re.sub(r'content="[^"]*', f'content="{url}', m[0]), raw)
            if new != raw:
                f.write_bytes(new.encode('utf-8'))
            print(url, (f.parent / 'og.png').stat().st_size // 1024, 'KB')
        b.close()


if __name__ == '__main__':
    main()
