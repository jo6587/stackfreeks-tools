#!/usr/bin/env python3
"""catalog.json(게임·테스트 목록 하나)으로 목록 칸을 다시 쓴다. 최신(added)이 앞.

쓰는 곳은 페이지 안 `<!-- catalog:이름 -->` ~ `<!-- /catalog:이름 -->` 사이뿐이다.
  - 홈(index.html, ko/index.html): home-games(최대 6), home-tests(최대 6)
  - 게임 목록(games/, games/ko/): games
  - 테스트 목록(test/, test/ko/): test-groups(그룹 순서는 catalog.json groups 순서)
새 게임·테스트는 catalog.json items에 한 줄 더하고 이 스크립트를 돌린다.
catalog.json "noindex"는 검색에서 빼 둘 작품을 정한다(뜻과 푸는 법은 build_ko_pages.py 위쪽). 목록에는 영향이 없다.
'NEW' 표시는 날짜가 지나면 바뀌어야 해서 여기서 굽지 않고 play.js가 data-added로 붙인다.

Usage:  python scripts/build_catalog.py          # 다시 쓰기
        python scripts/build_catalog.py --check  # 바뀔 게 있으면 1로 끝남(CI)
"""
import datetime as dt
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME_MAX = 6
T = {
    'ko': {'play': '플레이', 'start': '시작'},
    'en': {'play': 'Play', 'start': 'Start'},
}


def load():
    cat = json.loads((ROOT / 'catalog.json').read_text(encoding='utf-8'))
    groups, items, seen = cat['groups'], cat['items'], set()
    for i, it in enumerate(items):
        where = f"items[{i}] {it.get('id')}"
        assert it.get('id') and it['id'] not in seen, f'{where}: id가 없거나 겹침'
        seen.add(it['id'])
        assert it.get('kind') in ('game', 'test'), f'{where}: kind는 game 또는 test'
        dt.date.fromisoformat(it['added'])
        for k in ('url', 'title', 'desc'):
            assert it.get(k, {}).get('ko') and it[k].get('en'), f'{where}: {k}.ko/en 필요'
        for lang in ('ko', 'en'):
            u = it['url'][lang]
            assert re.fullmatch(r'/[a-z0-9/-]*/', u) and (ROOT / u.strip('/') / 'index.html').exists(), f'{where}: {u} 페이지 없음'
        if it['kind'] == 'test':
            assert it.get('group') in groups, f'{where}: group은 {list(groups)} 중 하나'
            assert it.get('icon') or it.get('thumb'), f'{where}: icon 또는 thumb 필요'
        else:
            assert it.get('thumb', {}).get('day') and it.get('label') and it.get('meta'), f'{where}: 게임은 thumb.day·label·meta 필요'
    # 최신이 앞, 같은 날은 파일 순서
    order = sorted(range(len(items)), key=lambda i: (items[i]['added'], -i), reverse=True)
    return groups, [items[i] for i in order]


def e(s):
    return html.escape(s, quote=True)


def href(it, lang):
    u = it['url'][lang]
    ko_only = lang == 'en' and '/ko/' in u  # 한국어만 있는 게임: 영어 목록에서 한국어 페이지로
    return f'href="{e(u)}"' + (' hreflang="ko"' if ko_only else '')


def frame(it, lang, h, pad, groups=None):
    """게임 카드. 테스트도 홈에서는 이 카드를 쓴다: 그림이 없으면 아이콘 포스터, 꼬리표는 그룹 이름."""
    th = it.get('thumb')
    if th:
        night = th.get('night')
        # 밤 그림이 없으면 class="day"를 달지 않는다(다크 모드가 .day를 숨김)
        imgs = (f'<div class="thumb"><img class="day" src="{e(th["day"])}" alt="" loading="lazy"><img class="night" src="{e(night)}" alt="" loading="lazy"></div>' if night
                else f'<div class="thumb"><img src="{e(th["day"])}" alt="" loading="lazy"></div>')
    else:
        imgs = f'<div class="thumb poster"><svg><use href="/shared/icons.svg#{e(it["icon"])}"/></svg></div>'
    test = it['kind'] == 'test'
    label = groups[it['group']][lang] if test else it['label'][lang]
    meta = ''.join(f'<span>{e(m)}</span>' for m in it.get('meta', {}).get(lang, []))
    return (f'{pad}<li class="frame" data-added="{it["added"]}">\n'
            f'{pad}  <a class="cover" {href(it, lang)} tabindex="-1" aria-hidden="true"></a>\n'
            f'{pad}  {imgs}\n'
            f'{pad}  <span class="badge" aria-hidden="true">{T[lang]["start" if test else "play"]}</span>\n'
            f'{pad}  <div class="info"><{h}><a {href(it, lang)}>{e(it["title"][lang])}</a></{h}><p class="kind">{e(label)}</p>\n'
            f'{pad}    <p class="desc">{e(it["desc"][lang])}</p>' + (f'\n{pad}    <p class="meta">{meta}</p>' if meta else '') + '</div>\n'
            f'{pad}</li>\n')


def test_li(it, lang, pad):
    if it.get('thumb'):
        ic = f'<span class="ic th" aria-hidden="true"><img src="{e(it["thumb"]["day"])}" alt="" loading="lazy"></span>'
    else:
        ic = f'<span class="ic" aria-hidden="true"><svg><use href="/shared/icons.svg#{e(it["icon"])}"/></svg></span>'
    return (f'{pad}<li data-added="{it["added"]}"><a {href(it, lang)}>{ic}'
            f'<div><b>{e(it["title"][lang])}</b><span>{e(it["desc"][lang])}</span></div></a></li>\n')


def regions(groups, items, lang):
    games = [i for i in items if i['kind'] == 'game']
    tests = [i for i in items if i['kind'] == 'test']
    out = {
        'home-games': ''.join(frame(i, lang, 'h3', '        ') for i in games[:HOME_MAX]),
        'home-tests': ''.join(frame(i, lang, 'h3', '        ', groups) for i in tests[:HOME_MAX]),
        'games': ''.join(frame(i, lang, 'h2', '      ') for i in games),
    }
    secs = []
    for g, names in groups.items():
        mine = [i for i in tests if i['group'] == g]
        if not mine:
            continue
        lis = ''.join(test_li(i, lang, '        ') for i in mine)
        secs.append(f'    <section class="group" aria-labelledby="g-{g}">\n      <h2 id="g-{g}">{e(names[lang])}</h2>\n'
                    f'      <ul class="tests">\n{lis}      </ul>\n    </section>\n')
    out['test-groups'] = ''.join(secs)
    return out


PAGES = {
    'index.html': ('en', ['home-games', 'home-tests']),
    'ko/index.html': ('ko', ['home-games', 'home-tests']),
    'games/index.html': ('en', ['games']),
    'games/ko/index.html': ('ko', ['games']),
    'test/index.html': ('en', ['test-groups']),
    'test/ko/index.html': ('ko', ['test-groups']),
}


def main():
    check = '--check' in sys.argv
    groups, items = load()
    stale = []
    for path, (lang, names) in PAGES.items():
        p = ROOT / path
        src = p.read_text(encoding='utf-8')
        reg = regions(groups, items, lang)
        new = src
        for n in names:
            pat = re.compile(rf'(<!-- catalog:{n} -->\n)(.*?)([ \t]*<!-- /catalog:{n} -->)', re.S)
            assert len(pat.findall(new)) == 1, f'{path}: catalog:{n} 표시가 하나 있어야 함'
            new = pat.sub(lambda m: m.group(1) + reg[n] + m.group(3), new)
        if new != src:
            stale.append(path)
            if not check:
                p.write_text(new, encoding='utf-8')
    if check and stale:
        print('catalog.json과 다른 목록:', ', '.join(stale), '→ python scripts/build_catalog.py')
        sys.exit(1)
    print(('확인' if check else '다시 씀') + f': 항목 {len(items)}개, 바뀐 페이지 {len(stale)}개')


if __name__ == '__main__':
    main()
