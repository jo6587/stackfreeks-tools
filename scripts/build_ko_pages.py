#!/usr/bin/env python3
"""Prerender standalone Korean (/ko/) sibling pages for every tool + the tool list.

For each tools/<slug>/index.html -> tools/<slug>/ko/index.html
and tools/index.html (tool list) -> ko/tools/index.html

Hand-written pages (home /, /ko/, games, guides, ranking, blog) carry
<meta name="sf-source" content="handwritten"> and are never written here; they
are only listed in sitemap.xml.

Also patches the English originals' hreflang alternate block to be reciprocal,
and regenerates the Tools section of sitemap.xml with EN + KO entries.

Search visibility of games and tests is decided in one place, catalog.json "noindex" (2027-01-01):
  from  works whose `added` is this date or later are noindex and left out of sitemap.xml; null = no such works
  also  ids of older works that were already noindex
This script writes or removes the robots tag to match, and qa_check.py fails on any mismatch.
To open every new work to search at once (Ren decides): set "from" to null and re-run this script.

Usage:  python scripts/build_ko_pages.py
Re-run this whenever a new tool is added.
"""
import json
import re
import sys
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://tools.stackfreeks.com"
# False (2026-12-23): tools/<slug>/ko/ is closed. _redirects sends it to the English page with a 302, and this
# script writes no Korean tool page, sitemap entry, hreflang or language button. Tests, games and /ko/tools/ stay.
# To reopen: set True, delete the two "/tools/:slug/ko" lines in _redirects, re-run this script.
TOOLS_KO_OPEN = False
NOINDEX = '<meta name="robots" content="noindex'
KO_TITLE_SUFFIX = " — 무료 온라인 도구 | StackFreeks"
EN_TITLE_SUFFIX = " — Free Online Tool | StackFreeks"

HANDWRITTEN = '<meta name="sf-source" content="handwritten">'
warnings = []


def make_soup(html):
    return BeautifulSoup(html, "lxml")


def serialize(soup):
    out = soup.decode(formatter="html5")
    if not out.lstrip().lower().startswith("<!doctype"):
        out = "<!DOCTYPE html>\n" + out
    return out


def write_page(path, text):
    """Skip unchanged pages (keeps mtime, which qa_check --push compares) and keep the file's line endings."""
    newline = None
    if path.exists():
        if HANDWRITTEN in path.read_text(encoding="utf-8"):  # Korean originals are written by hand (2026-12-07)
            warnings.append(f"{path.relative_to(ROOT)} is hand-written; not overwritten")
            return
        if path.read_text(encoding="utf-8") == text:
            return
        newline = "\r\n" if b"\r\n" in path.read_bytes() else "\n"
    path.write_text(text, encoding="utf-8", newline=newline)


def hreflang_links(soup, en_url, ko_url):
    """Return list of new <link rel=alternate> tags (en, ko, x-default)."""
    tags = []
    for hl, href in (("en", en_url), ("ko", ko_url), ("x-default", en_url)):
        t = soup.new_tag("link", rel="alternate", href=href)
        t["hreflang"] = hl
        tags.append(t)
    return tags


def replace_hreflang(soup, en_url, ko_url):
    existing = soup.find_all("link", rel="alternate")
    existing = [t for t in existing if t.get("hreflang")]
    new_tags = hreflang_links(soup, en_url, ko_url)
    if existing:
        first = existing[0]
        for nt in new_tags:
            first.insert_before(nt)
            first.insert_before("\n  ")
        for t in existing:
            t.decompose()
    else:
        ref = soup.find("link", rel="canonical") or soup.find("title")
        if ref is None:
            head = soup.find("head")
            for nt in new_tags:
                head.append(nt)
                head.append("\n")
        else:
            for nt in new_tags:
                ref.insert_after(nt)
                ref.insert_after("\n  ")
                ref = nt


SECTIONS = ("tools", "test")


def has_ko(section):
    return section != "tools" or TOOLS_KO_OPEN


def rewrite_internal_links(soup):
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if href == "/":
            a["href"] = "/ko/"
        elif href == "/#card":  # 회원증 팝업(shared/card.js)
            a["href"] = "/ko/#card"
        elif href in ("/about/", "/games/", "/test/", "/ranking/", "/blog/", "/guide/ramen/"):
            a["href"] = href + "ko/"
        elif href.startswith("/tools/#") or href == "/tools/":
            a["href"] = "/ko" + href
        elif (m := re.match(r"^/(tools|test)/[^/]+/$", href)) and href != "/test/ko/":
            if has_ko(m.group(1)):
                a["href"] = href + "ko/"
            else:
                a["hreflang"] = "en"


def set_meta(soup, selector_attr, value):
    tag = soup.find("meta", attrs=selector_attr)
    if tag is not None and value:
        tag["content"] = value


def build_faq_mainentity(soup):
    items = soup.select(".lang-ko .faq-item")
    entities = []
    for it in items:
        q_btn = it.select_one(".faq-q")
        a_el = it.select_one(".faq-a")
        if not q_btn or not a_el:
            continue
        # question = first span text, excluding .faq-icon
        q_text = None
        for span in q_btn.find_all("span"):
            if "faq-icon" in (span.get("class") or []):
                continue
            q_text = span.get_text(" ", strip=True)
            break
        if q_text is None:
            q_text = q_btn.get_text(" ", strip=True).rstrip("+").strip()
        a_text = a_el.get_text(" ", strip=True)
        if q_text and a_text:
            entities.append({
                "@type": "Question",
                "name": q_text,
                "acceptedAnswer": {"@type": "Answer", "text": a_text},
            })
    return entities


def process_jsonld(soup, ko_url, slug):
    for sc in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw = sc.string or sc.get_text()
        if not raw or not raw.strip():
            continue
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            warnings.append(f"{slug}: could not parse a JSON-LD block, left unchanged")
            continue

        def fix(obj):
            if isinstance(obj, list):
                for x in obj:
                    fix(x)
                return
            if not isinstance(obj, dict):
                return
            if obj.get("@type") == "FAQPage":
                ents = build_faq_mainentity(soup)
                if ents:
                    obj["mainEntity"] = ents
                else:
                    warnings.append(f"{slug}: no Korean FAQ items found; kept English FAQPage")
            else:
                if "url" in obj:
                    obj["url"] = ko_url
                if "@id" in obj:
                    obj["@id"] = ko_url
            for v in obj.values():
                if isinstance(v, (dict, list)):
                    fix(v)

        fix(data)
        sc.string = json.dumps(data, ensure_ascii=False)


def replace_lang_toggle(soup, en_url):
    lang = soup.select_one("a.p-lang")  # header globe: the Korean copy points back to English
    if lang is not None:
        lang["href"], lang["hreflang"], lang["lang"], lang["aria-label"] = en_url, "en", "en", "Language: English"
        lang.span.string = "English"
    btn = soup.find(class_="lang-toggle")
    if btn is None:
        return
    a = soup.new_tag("a", href=en_url)
    a["class"] = "lang-toggle"
    a.string = "English"
    btn.replace_with(a)


KO_MENU = {"menu_home": "홈", "menu_games": "게임", "menu_ranking": "랭킹", "menu_blog": "블로그",
           "menu_tools": "툴", "menu_about": "소개", "nav_back": "← 전체 툴", "menu_card": "회원증",
           "menu_test": "테스트", "nav_back_test": "← 테스트",
           "foot_about": "소개", "logo_sub": "Ren의 모닥불", "skip": "본문 바로 가기", "foot_privacy": "개인정보처리방침", "foot_contact": "문의", "foot_terms": "이용약관"}


def bake_ko_menu(soup):
    """Write the Korean menu into the HTML so it reads right before i18n.js runs."""
    nav = soup.select_one("nav.p-nav")
    if nav:
        nav["aria-label"] = "주 메뉴"
    for el in soup.select("nav.p-nav [data-i18n], a.skip, .tool-bar [data-i18n], .site-footer [data-i18n]"):
        if el["data-i18n"] in KO_MENU:
            el.string = KO_MENU[el["data-i18n"]]


def build_ko_page(src_path, en_url, ko_url, slug, out_path):
    soup = make_soup(src_path.read_text(encoding="utf-8"))

    html_tag = soup.find("html")
    html_tag["lang"] = "ko"
    html_tag["data-force-lang"] = "ko"

    # Remove English prose
    for el in soup.select(".lang-en"):
        el.decompose()

    # Korean title. The English page keeps one <h1>, so its hidden Korean title is a div.h1; here it is the <h1>.
    ko_h1 = soup.select_one(".lang-ko .h1, .lang-ko h1")
    if ko_h1 and ko_h1.name != "h1":
        ko_h1.name = "h1"
        for attr in ("class", "role", "aria-level"):
            ko_h1.attrs.pop(attr, None)
    if ko_h1 and ko_h1.get_text(strip=True):
        ko_name = ko_h1.get_text(strip=True)
    else:
        t = soup.find("title")
        ko_name = (t.get_text() if t else slug)
        for suf in (EN_TITLE_SUFFIX, " — Free Online Tools, No Account Required"):
            if ko_name.endswith(suf):
                ko_name = ko_name[: -len(suf)]
        ko_name = ko_name.strip()

    ko_title = ko_name + KO_TITLE_SUFFIX
    if soup.find("title"):
        soup.find("title").string = ko_title

    # Korean description from KO hero <p>
    hero = soup.select_one(".hero .lang-ko p") or soup.select_one(".lang-ko p")
    ko_desc = hero.get_text(" ", strip=True) if hero else ko_name

    set_meta(soup, {"name": "description"}, ko_desc)
    set_meta(soup, {"property": "og:title"}, ko_title)
    set_meta(soup, {"property": "og:description"}, ko_desc)
    set_meta(soup, {"name": "twitter:title"}, ko_title)
    set_meta(soup, {"name": "twitter:description"}, ko_desc)
    set_meta(soup, {"property": "og:url"}, ko_url)
    if (out_path.parent / "og.png").exists():  # scripts/og/build_pages.py가 만든 한국어 공유 그림
        set_meta(soup, {"property": "og:image"}, ko_url + "og.png")
        set_meta(soup, {"name": "twitter:image"}, ko_url + "og.png")

    can = soup.find("link", rel="canonical")
    if can:
        can["href"] = ko_url

    replace_hreflang(soup, en_url, ko_url)
    rewrite_internal_links(soup)
    replace_lang_toggle(soup, en_url)
    bake_ko_menu(soup)
    process_jsonld(soup, ko_url, slug)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    write_page(out_path, serialize(soup))
    return out_path


P_LANG = ('<a class="p-lang" href="{path}" hreflang="ko" lang="ko" aria-label="언어: 한국어"><svg viewBox="0 0 24 24" '
          'aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>'
          '</svg><span>한국어</span></a>')
LANG_TOGGLE = '<button class="lang-toggle" onclick="sfLang.toggle()">한국어</button>'
FORCE_EN = ' data-force-lang="en"'  # without the p-lang twin, i18n.js would follow the browser language


def patch_language_switch(text, ko_url, open_):
    """Add or remove the two language buttons of an English tool page."""
    if not open_:
        text = re.sub(r'[ \t]*<a class="p-lang".*?</a>[ \t]*\n?', "", text, flags=re.S)
        text = re.sub(r'<button class="lang-toggle"[^>]*>.*?</button>', "", text, flags=re.S)
        return text if FORCE_EN in text else text.replace('<html lang="en"', '<html lang="en"' + FORCE_EN, 1)
    text = text.replace(FORCE_EN, "", 1)
    if 'class="p-lang"' not in text:
        text = text.replace('<button class="theme-toggle"', P_LANG.format(path=ko_url[len(BASE):]) + '\n      <button class="theme-toggle"', 1)
    if 'class="lang-toggle"' not in text:
        text = re.sub(r'(<a [^>]*data-i18n="nav_back"[^>]*>.*?</a>)', lambda m: m.group(1) + LANG_TOGGLE, text, count=1, flags=re.S)
    return text


def patch_english_original(src_path, en_url, ko_url, ko_open=True):
    """Targeted text edit: the hreflang alternate block and, for tools, the language buttons. Nothing else."""
    text = src_path.read_text(encoding="utf-8")
    if src_path.parent.parent.name == "tools":
        text = patch_language_switch(text, ko_url, ko_open)
    triple = (
        f'  <link rel="alternate" hreflang="en" href="{en_url}" />\n'
        f'  <link rel="alternate" hreflang="ko" href="{ko_url}" />\n'
        f'  <link rel="alternate" hreflang="x-default" href="{en_url}" />\n'
    )
    # Drop any existing alternate hreflang links (and the leading indentation/newline).
    new_text, n = re.subn(r'[ \t]*<link[^>]*rel="alternate"[^>]*>[ \t]*\n?', '', text)
    if n == 0:
        new_text, n = re.subn(r'[ \t]*<link[^>]*hreflang="[^"]*"[^>]*>[ \t]*\n?', '', text)

    m = re.search(r'<link rel="canonical"[^>]*>[ \t]*\n', new_text)
    if m:
        pos = m.end()
    else:
        m = re.search(r'</title>[ \t]*\n', new_text)
        pos = m.end()
    if ko_open:  # a page with no twin needs no hreflang at all
        new_text = new_text[:pos] + triple + new_text[pos:]
    write_page(src_path, new_text)


def work_pages(cat):
    """{"test/chimp/ko": should it be noindex} for every game and test page in the catalog (see the top of this file)."""
    rule, out = cat["noindex"], {}
    for it in cat["items"]:
        hidden = it["id"] in rule["also"] or bool(rule["from"] and it["added"] >= rule["from"])
        for url in it["url"].values():
            out[url.strip("/")] = hidden
    return out


def has_noindex(html):
    return any("noindex" in m.get("content", "").lower() for m in make_soup(html).find_all("meta", attrs={"name": re.compile("^(robots|googlebot)$", re.I)}))


def set_noindex(html, hidden):
    """Same page with the robots tag added or removed; untouched when it already matches."""
    if has_noindex(html) == hidden:
        return html
    if hidden:
        new, n = re.subn(r'([ \t]*)<link\b[^>]*rel="canonical"[^>]*>', lambda m: m.group(0) + f'\n{m.group(1)}{NOINDEX}, follow" />', html, count=1)
        assert n, "no canonical link to put the robots tag after"
        return new
    return re.sub(r'[ \t]*<meta\b(?=[^>]*name="(?:robots|googlebot)")(?=[^>]*noindex)[^>]*>[ \t]*\n?', "", html, flags=re.I)


def handwritten_urls():
    """Canonical URLs of every hand-written page (home, games, guides, ranking, blog), sorted."""
    urls = []
    for f in sorted(ROOT.rglob("index.html")):
        if any(part.startswith(".") for part in f.relative_to(ROOT).parts):
            continue
        html = f.read_text(encoding="utf-8")
        if HANDWRITTEN in html and NOINDEX not in html:  # /card/ko/ is per-device, kept out of search
            m = re.search(r'<link rel="canonical" href="([^"]+)"', html)
            if m:
                urls.append(m.group(1))
            else:
                warnings.append(f"{f.relative_to(ROOT)}: hand-written page has no canonical, left out of sitemap")
    return sorted(set(urls), key=lambda u: (u.count("/"), u))


def update_sitemap(slugs):
    """slugs are section paths like "tools/word-counter" or "test/chimp"."""
    sm_path = ROOT / "sitemap.xml"
    text = sm_path.read_text(encoding="utf-8")

    # Replace everything from the generated sections to just before </urlset>
    # (idempotent across re-runs).
    for marker in ("  <!-- Hand-written pages -->", "  <!-- Homepage KO -->"):
        if marker in text:
            start = text.index(marker)
            break
    else:
        start = text.index("  <!-- Tools -->")
    end = text.index("</urlset>")
    # URLs already listed in the fixed top part (home, Static pages) are not repeated
    # in the generated block (2026-12-21: /about/ was listed twice).
    fixed_locs = set(re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", text[:start]))

    lines = ["", "  <!-- Hand-written pages -->"]
    for u in handwritten_urls():
        if u == f"{BASE}/" or u in fixed_locs:  # the EN home and Static pages keep their own entries at the top
            continue
        lines += ["  <url>", f"    <loc>{u}</loc>", "    <changefreq>weekly</changefreq>", "    <priority>0.9</priority>", "  </url>"]
    lines += ["", "  <!-- Tool list -->"]
    for u in (f"{BASE}/tools/", f"{BASE}/ko/tools/"):
        lines += ["  <url>", f"    <loc>{u}</loc>", "    <changefreq>weekly</changefreq>", "    <priority>0.8</priority>", "  </url>"]
    lines += ["", "  <!-- Tools -->"]
    for s in slugs:
        lines.append("  <url>")
        lines.append(f"    <loc>{BASE}/{s}/</loc>")
        lines.append("    <changefreq>monthly</changefreq>")
        lines.append("    <priority>0.8</priority>")
        lines.append("  </url>")
        if not has_ko(s.split("/")[0]):
            continue
        lines.append("  <url>")
        lines.append(f"    <loc>{BASE}/{s}/ko/</loc>")
        lines.append("    <changefreq>monthly</changefreq>")
        lines.append("    <priority>0.7</priority>")
        lines.append("  </url>")
    block = "\n".join(lines) + "\n\n"
    new_text = text[:start] + block.lstrip("\n") + text[end:]
    write_page(sm_path, new_text)


def write_llms_txt(tool_dirs):
    """llms.txt (llmstxt.org) — site summary + every tool's name, URL and meta description."""
    lines = ["# StackFreeks Tools", "",
             "> Free browser-based tools for developers and server admins: VPS and server sizing calculators, "
             "config generators, converters and quick tests. Everything runs in the browser — no account, no upload.",
             "", "Each tool page is in English with a Korean version at the same URL plus `ko/`." if TOOLS_KO_OPEN else
             "Tool pages are in English. Tests (`/test/`) also have a Korean version at the same URL plus `ko/`.", "", "## Tools", ""]
    for d in tool_dirs:
        soup = make_soup((d / "index.html").read_text(encoding="utf-8"))
        name = soup.title.get_text().split(" — ")[0].split(" | ")[0].strip()
        desc = soup.find("meta", attrs={"name": "description"})
        lines.append(f"- [{name}]({BASE}/{d.parent.name}/{d.name}/): {desc.get('content', '').strip() if desc else ''}")
    lines += ["", "## Games (Korean)", "", f"- [라면 물 맞추기]({BASE}/games/ramen/ko/): 눈대중으로 물 550ml를 붓고 불과 면 넣는 때를 맞추는 가벼운 한 판 게임",
              f"- [라면 물 맞추기 공략]({BASE}/guide/ramen/ko/): 게임 속 숫자(목표 550ml, 점수 계산)를 표와 FAQ로 풀어 쓴 글",
              f"- [눈사람 쌓기]({BASE}/games/snow-stack/ko/): 좌우로 움직이는 눈덩이를 한 번 눌러 떨어뜨려 30초 동안 눈사람을 높이 쌓는 타이밍 게임",
              f"- [캠프 고양이 쓰다듬기]({BASE}/games/camp-cat/ko/): 캠핑장 고양이의 표정을 보고 좋아하는 곳을 찾아 30초 동안 쓰다듬는 게임",
              f"- [텐트 문 닫아!]({BASE}/games/tent-door/ko/): 텐트 지퍼를 끌어 친구는 들이고 변장한 너구리는 코앞에서 막는 40초 게임"]
    lines += ["", "## Optional", "", f"- [About]({BASE}/about/)", "- [StackFreeks blog](https://stackfreeks.com/)", ""]
    write_page(ROOT / "llms.txt", "\n".join(lines))


def main():
    # tools/<slug>/ and, since 2026-12-08, the fun tests under test/<slug>/ (same page recipe)
    tool_dirs = sorted(p for sec in SECTIONS for p in (ROOT / sec).iterdir() if (p / "index.html").exists() and p.name != "ko")
    slugs = [f"{p.parent.name}/{p.name}" for p in tool_dirs]

    for page, hidden in work_pages(json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))).items():
        f = ROOT / page / "index.html"
        if f.exists():  # a new test's ko/ page is made below, from the English one
            html = f.read_text(encoding="utf-8")
            if set_noindex(html, hidden) != html:
                # not write_page: it refuses hand-written pages, and this one tag is ours to change there too
                f.write_text(set_noindex(html, hidden), encoding="utf-8", newline="\r\n" if b"\r\n" in f.read_bytes() else "\n")
                print(f"  {page}: noindex {'added' if hidden else 'removed'}")

    generated = 0

    # Tool list (the old home, moved to /tools/ on 2026-12-07). The home pages are hand-written.
    tlist = ROOT / "tools" / "index.html"
    build_ko_page(tlist, f"{BASE}/tools/", f"{BASE}/ko/tools/", "tools/index.html", ROOT / "ko" / "tools" / "index.html")
    patch_english_original(tlist, f"{BASE}/tools/", f"{BASE}/ko/tools/")
    generated += 1
    print("  tools/index.html -> ko/tools/index.html")

    for d in tool_dirs:
        slug = d.name
        en_url = f"{BASE}/{d.parent.name}/{slug}/"
        ko_url = f"{BASE}/{d.parent.name}/{slug}/ko/"
        src = d / "index.html"
        ko_open = has_ko(d.parent.name)
        patch_english_original(src, en_url, ko_url, ko_open)  # first: the Korean copy is made from its language buttons
        if ko_open:
            build_ko_page(src, en_url, ko_url, slug, d / "ko" / "index.html")
            generated += 1

    # noindex pages stay live but leave the sitemap (2026-12-05: generic tools pulled while the site recovers indexing)
    indexed = [f"{d.parent.name}/{d.name}" for d in tool_dirs if NOINDEX not in (d / "index.html").read_text(encoding="utf-8")]
    update_sitemap(indexed)
    write_llms_txt(tool_dirs)

    ko_indexed = sum(has_ko(s.split("/")[0]) for s in indexed)
    print(f"\nGenerated {generated} KO pages (tool list included; Korean tool pages {'open' if TOOLS_KO_OPEN else 'closed'}).")
    print(f"Patched {len(slugs) + 1} English originals' hreflang blocks.")
    print(f"Updated sitemap.xml ({len(indexed)} EN tools + {ko_indexed} KO tools + tool lists + {len(handwritten_urls())} hand-written pages, {len(slugs) - len(indexed)} noindex tools left out).")
    if warnings:
        print(f"\n{len(warnings)} WARNING(s):")
        for w in warnings:
            print(f"  WARNING: {w}")
    else:
        print("\nNo warnings.")


if __name__ == "__main__":
    sys.exit(main())
