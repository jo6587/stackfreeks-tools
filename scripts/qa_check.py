#!/usr/bin/env python3
"""Step 1.5 QA — deterministic checks for a tool page (what a script judges better than an LLM).
The judgment part (acceptance criteria, real usefulness vs competitors) is agents/tool-critic.md.

  python scripts/qa_check.py <slug> [<slug> ...]   # exit 1 on any FAIL
  python scripts/qa_check.py --all                 # every tool + every hand-written page (home, games, guides…)
  python scripts/qa_check.py ko/ games/ramen/ko/   # hand-written pages by folder (ends with /)
  python scripts/qa_check.py --push                # pre-push gate: tools changed since origin/main
  python scripts/qa_check.py --selftest            # the parser-backed rules check themselves

--push also requires output/<slug>/qa-report.md starting with "QA: PASS" and newer than
tools/<slug>/index.html for every tool *added* in the push. Installed as .git/hooks/pre-push.
"""
import hashlib
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup

from build_ko_pages import has_ko, has_noindex, set_noindex, work_pages

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://tools.stackfreeks.com"
VULTR_REF = "https://www.vultr.com/?ref=9907834-9J"
HANGUL = re.compile(r"[가-힣]")
# anchor on the ASSIGNMENT: pages also read window.SF_PAGE_I18N inside guards
PAGE_I18N_ASSIGN = re.compile(r"SF_PAGE_I18N\s*=\s*\{")
_post_urls = None
# "{n}은" / "${x}가" in a template — the particle can't be fixed text when the value varies
JOSA_AFTER_VAR = re.compile(r"\$?\{[\w.]+\}(?:은|는|이|가|을|를)(?![가-힣])")

# tokens that name a background/surface — never legal as a text colour (design-guide §2)
SURFACE_TOKENS = ("--success", "--danger-bg", "--warning-bg", "--accent-soft", "--accent-soft-2",
                  "--surface", "--surface-2", "--bg", "--border", "--border-2")
COLOR_DECL = re.compile(r"(?<![-\w])color\s*:\s*var\((--[\w-]+)\)")

# /shared/tokens.css is the one source of design values; sf.css and play.css @import it (design-guide §2)
TOKENS_IMPORT = re.compile(r'@import url\("/shared/tokens\.css\?v=(\w+)"\);')
RAW_COLOR = re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\([^)]*\)|(?<![-\w])(?:white|black)(?![-\w])")

# design-guide §8: no emoji / unicode-symbol icons.
# EMOJI_ANY — emoji presentation, banned anywhere in <body> (never body wording here).
# MARK_SCOPED — plain marks, banned only as an element's sole content or inside a button/label,
#   so "✓ Valid JSON — 3 keys" and "6 × 1024" in a sentence stay legal (see §8 for the limits).
EMOJI_ANY = re.compile(r"[\U0001F000-\U0001FAFFℹ⏰✅⚠⚡❌]")
MARK_SCOPED = re.compile(r"[✓✕✖✗✎▲▼★☆♥]")
CONTROLISH = re.compile(r"\b(btn|button|tab|label|chip|toggle|pill|remove|close)\b")


def blog_post_urls():
    """stackfreeks.com post URLs, or None if the sitemap can't be fetched."""
    global _post_urls
    if _post_urls is None:
        try:
            req = urllib.request.Request("https://stackfreeks.com/sitemap.xml", headers={"User-Agent": "sf-qa"})
            xml = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "replace")
            _post_urls = {u.rstrip("/") for u in re.findall(r"<loc>(.*?)</loc>", xml)}
        except Exception:
            _post_urls = set()
    return _post_urls or None


def read_sheet(path: Path) -> str:
    """A shared stylesheet as the browser sees it: the tokens.css @import replaced by its content."""
    css = path.read_text(encoding="utf-8")
    return TOKENS_IMPORT.sub(lambda _: (ROOT / "shared" / "tokens.css").read_text(encoding="utf-8"), css)


def token_source_fails(tokens: str, sheets: dict[str, str]) -> list[str]:
    """tokens.css stays the single source: equal dark blocks, current ?v= hash, no hex redefinition in sheets."""
    fails = []
    decls = lambda b: {k: " ".join(v.split()) for k, v in
                       re.findall(r"(--[\w-]+|color-scheme)\s*:\s*([^;]+);", re.sub(r"/\*.*?\*/", "", b, flags=re.S))}
    dark = [re.search(sel + r"\s*\{([^}]*)\}", tokens) for sel in
            (r':root:not\(\[data-theme="light"\]\)', r':root\[data-theme="dark"\]')]
    if not all(dark):
        fails.append("needs both dark blocks (@media prefers-color-scheme and [data-theme=dark])")
    else:
        system, picked = (set(decls(m.group(1)).items()) for m in dark)
        if system != picked:
            fails.append(f"the two dark blocks differ: {sorted({k for k, _ in system ^ picked})}")
    want = hashlib.sha1(tokens.encode("utf-8")).hexdigest()[:8]  # read_text already turned CRLF into LF
    names = set(decls(tokens))
    for name, css in sheets.items():
        if TOKENS_IMPORT.findall(css) != [want]:
            fails.append(f'{name}: first rule must be @import url("/shared/tokens.css?v={want}"); '
                         f"(then bump the {name} ?v= on every page, or browsers keep the old file for 4 hours)")
        for body in re.findall(r":root[^{},]*\{([^}]*)\}", css):
            again = sorted(k for k, v in decls(body).items() if k in names and v.startswith("#"))
            if again:
                fails.append(f"{name}: redefines {again} — change it in shared/tokens.css")
    return fails


def font_head_fails(html: str) -> list[str]:
    """Fonts come from /shared/fonts/, and the preloaded tokens.css / fonts.css carry the current hash (2026-12-23)."""
    fails = []
    if "fonts.googleapis.com" in html or "fonts.gstatic.com" in html:
        fails.append("loads fonts from Google — copy the font <link> block from another page (/shared/fonts/)")
    for name in ("tokens.css", "fonts.css"):
        want = hashlib.sha1((ROOT / "shared" / name).read_text(encoding="utf-8").encode("utf-8")).hexdigest()[:8]
        have = set(re.findall(r'href="/shared/' + re.escape(name) + r'(?:\?v=(\w+))?"', html))
        if have != {want}:
            fails.append(f'<head> must load /shared/{name}?v={want} (have {sorted(have)})')
    return fails


def is_new_page(page: Path) -> bool:
    """True if the page is not on origin/main yet. False when origin/main is unknown (CI's shallow checkout)."""
    ok = lambda *a: subprocess.run(["git", *a], cwd=ROOT, capture_output=True).returncode == 0
    return (ok("rev-parse", "--verify", "-q", "origin/main")
            and not ok("cat-file", "-e", f"origin/main:{page.relative_to(ROOT).as_posix()}"))


def off_token_warns(html: str, tokens: str) -> list[str]:
    """Raw colours and off-scale font sizes in a page's own CSS (<style>, style=""). SVG attributes and canvas JS
    are not CSS, so game art passes; a line where the colour IS the content carries /* content-color */."""
    css = re.findall(r"<style[^>]*>(.*?)</style>", html, re.S)
    css += [m[1] for m in re.findall(r"""style\s*=\s*(\\?["'])(.*?)\1""", html, re.S)]
    scale = set(re.findall(r"--fs-[\w-]+:\s*(\d+)px", tokens)) | {"12"}  # 12px = the micro-label floor (§3)
    colors, sizes = set(), set()
    for line in "\n".join(css).splitlines():
        if "content-color" in line:
            continue
        line = re.sub(r"/\*.*?\*/", "", line)
        for value in re.findall(r"[-\w]+\s*:\s*([^;{}]+)", line):
            colors |= set(RAW_COLOR.findall(value))
        for value in re.findall(r"(?<![-\w])font(?:-size)?\s*:\s*([^;{}]+)", line):
            for n, unit in re.findall(r"(?<![\w.#-])([\d.]+)(px|rem)\b", value.split("/")[0]):
                if unit == "rem" or n not in scale:
                    sizes.add(n + unit)
    out = []
    if colors:
        out.append(f"new page writes colours directly {sorted(colors)[:5]} — use tokens (shared/tokens.css), "
                   f"or mark the line /* content-color */ if the colour itself is the content (design-guide §2)")
    if sizes:
        out.append(f"new page uses font sizes off the --fs-* scale {sorted(sizes)[:5]} (design-guide §3)")
    return out


def contrast(a: str, b: str) -> float:
    """WCAG contrast ratio of two #rrggbb colors."""
    def lum(h):
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def _scan_js(s: str, i: int):
    """Walk JS source from i, yielding (index, nesting depth) for chars OUTSIDE string
    literals only. Stops when nesting falls below the starting level (the closing brace)."""
    q, depth = None, 0
    while i < len(s):
        c = s[i]
        if q:
            if c == "\\":
                i += 2
                continue
            if c == q:
                q = None
            i += 1
            continue
        if c in "\"'`":
            q = c
            yield i, depth  # a quoted object key starts here
        elif c in "{[(":
            depth += 1
        elif c in "}])":
            depth -= 1
            if depth < 0:
                return
        else:
            yield i, depth
        i += 1


def _obj_keys(src: str, open_brace: int) -> list[str]:
    """Top-level keys of the object literal whose '{' is at open_brace."""
    keys = []
    for i, depth in _scan_js(src, open_brace + 1):
        if depth:
            continue
        # quoted keys are escape-aware: a value like "x\": y" must not read as key `x\`
        m = re.match(r"([A-Za-z_$][\w$]*|\"(?:[^\"\\]|\\.)*\"|'(?:[^'\\]|\\.)*')\s*:", src[i:])
        if m and (i == 0 or not re.match(r"[\w$.]", src[i - 1])):
            keys.append(m.group(1)[1:-1] if m.group(1)[0] in "\"'" else m.group(1))
    return keys


def page_i18n_halves(html: str):
    """{'en': [keys], 'ko': [keys]} from SF_PAGE_I18N, or None if the page has none."""
    m = PAGE_I18N_ASSIGN.search(html)
    if not m:
        return None
    outer = m.end() - 1
    out = {}
    for j, depth in _scan_js(html, outer + 1):
        if depth:
            continue
        m = re.match(r"(en|ko)\s*:\s*\{", html[j:])
        if m and not re.match(r"[\w$]", html[j - 1]):
            out[m.group(1)] = _obj_keys(html, html.index("{", j))
    return out


def glyph_fails(soup) -> list[str]:
    """design-guide §8: emoji anywhere, plain marks as an icon (sole content / in a control)."""
    body = soup.body
    out = []
    if not body:
        return out
    for el in body.find_all(True):
        own = "".join(c for c in el.children if isinstance(c, str))
        label = f"<{el.name}{'.' + '.'.join(el.get('class')) if el.get('class') else ''}>"
        for m in set(EMOJI_ANY.findall(own)):
            out.append(f"emoji {m!r} in {label} — use a /shared/icons.svg sprite icon (design-guide §8)")
        marks = set(MARK_SCOPED.findall(own))
        if not marks:
            continue
        sole = not MARK_SCOPED.sub("", el.get_text()).strip()
        control = el.name in ("button", "label") or CONTROLISH.search(" ".join(el.get("class") or []))
        if sole or control:
            where = "sole content of" if sole else "control"
            out.append(f"symbol icon {''.join(sorted(marks))!r} as {where} {label} — "
                       f"use a sprite icon (design-guide §8)")
    return out


# sf-touch-40 (sf.css, design-guide §5-5) gives every button ::before position:absolute + a centring
# transform on mobile. A page that hangs a visible badge on button::before (quiz option numbers) gets it
# floated over the label unless that ::before says position:static (qa-log 2026-12-09 dev-type, 2026-12-16 first-sight).
CSS_RULE = re.compile(r"([^{}]+)\{([^{}]*)\}")
BEFORE_SEL = re.compile(r"^(.*?)::?before\s*$")
EMPTY_CONTENT = re.compile(r"""content\s*:\s*(?:""|''|none|normal)\s*(?:;|$)""")


def _uses_on_button(cls: str, html: str, soup) -> bool:
    """class `cls` sits on a <button>/[role=button] in the markup, a JS-built '<button class=…>' string,
    or a createElement('button') whose next few statements set it."""
    if soup.select(f"button.{cls}, [role=button].{cls}"):
        return True
    word = rf"(?<![\w-]){re.escape(cls)}(?![\w-])"
    if re.search(r"<button\b[^>]*\bclass\s*=\s*\\?[\"'][^\"'>]*" + word, html):
        return True
    return any(re.search(word, html[m.end():m.end() + 300])
               for m in re.finditer(r"createElement\(\s*['\"]button['\"]\s*\)", html))


def touch_badge_fails(html: str) -> list[str]:
    """A visible button::before (non-empty content) without position:static — sf-touch-40 moves it."""
    soup = BeautifulSoup(html, "lxml")
    css = re.sub(r"/\*.*?\*/", "", "\n".join(st.get_text() for st in soup.find_all("style")), flags=re.S)
    rules: dict[str, list[str]] = {}
    for sels, body in CSS_RULE.findall(css):
        for sel in sels.split(","):
            m = BEFORE_SEL.match(sel.strip())
            if m:
                rules.setdefault(" ".join(m.group(1).split()), []).append(body)
    out = []
    for base, bodies in rules.items():
        shown = any(re.search(r"content\s*:", b) and not EMPTY_CONTENT.search(b) for b in bodies)
        if not shown or any(re.search(r"position\s*:\s*static", b) for b in bodies):
            continue
        last = re.split(r"[\s>+~]+", base)[-1]
        classes = re.findall(r"\.([\w-]+)", last)
        on_button = re.match(r"button\b", last) or any(_uses_on_button(c, html, soup) for c in classes)
        if on_button:
            out.append(f"{base}::before shows content on a button but has no position:static — sf-touch-40 "
                       f"(design-guide §5-5) makes button::before absolute + translate(-50%,-50%) on mobile and "
                       f"floats it over the label; add 'position: static; transform: none;' to {base}::before")
    return out


def check(slug: str) -> tuple[list[str], list[str]]:
    d = ROOT / (slug if "/" in slug else f"tools/{slug}")  # "test/chimp" lives under test/
    page = d / "index.html"
    if not page.exists():
        return [f"{page} missing"], []
    html = page.read_text(encoding="utf-8")
    soup = BeautifulSoup(html, "lxml")
    own = html
    # design checks below also cover linked local stylesheets (/shared/sf.css), read as if inline
    for link in soup.find_all("link", rel="stylesheet", href=True):
        sheet = ROOT / link["href"].split("?")[0].lstrip("/")
        if link["href"].startswith("/") and sheet.is_file():
            html += f"\n<style>{read_sheet(sheet)}</style>"
    url = f"{BASE}/{d.relative_to(ROOT).as_posix()}/"
    fails, warns = [], []
    fails += font_head_fails(own)
    if d.relative_to(ROOT).parts[0] in ("test", "games"):  # EN page and its generated KO copy
        fails += touch_badge_fails(own)
        ko_page = d / "ko" / "index.html"
        if ko_page.exists():
            fails += [f"ko/: {m}" for m in touch_badge_fails(ko_page.read_text(encoding="utf-8"))]
    if is_new_page(page):
        warns += off_token_warns(own, (ROOT / "shared" / "tokens.css").read_text(encoding="utf-8"))

    def need(ok, msg):
        if not ok:
            fails.append(msg)

    # structure
    need(soup.select_one('a[data-i18n="nav_back"], a[data-i18n="nav_back_test"]'), 'no <a data-i18n="nav_back">')
    need(not re.search(r"\.nav-back\s*\{[^}]*var\(--text-3\)", html), ".nav-back uses var(--text-3) (unreadable)")
    need("<!-- ADSENSE_SLOT_TOP -->" in html, "no <!-- ADSENSE_SLOT_TOP --> comment")
    need(soup.select_one(".lang-en") and soup.select_one(".lang-ko"), "hero missing .lang-en / .lang-ko block")
    im = re.search(r'<script src="/shared/i18n\.js(\?v=\w+)?"></script>', html)
    i18n = im.start() if im else -1
    need(i18n != -1, 'no <script src="/shared/i18n.js?v=..."></script>')
    pm = PAGE_I18N_ASSIGN.search(html)
    page_i18n = pm.start() if pm else -1
    need(page_i18n == -1 or page_i18n < i18n, "SF_PAGE_I18N defined after i18n.js loads")

    # SF_PAGE_I18N EN/KO parity — a key missing from one half leaves that language untranslated
    halves = page_i18n_halves(html)
    if halves is not None:
        need("en" in halves and "ko" in halves,
             f"SF_PAGE_I18N needs both en: and ko: halves (have {sorted(halves)})")
        if {"en", "ko"} <= set(halves):
            for a, b in (("en", "ko"), ("ko", "en")):
                gone = sorted(set(halves[a]) - set(halves[b]))
                need(not gone, f"SF_PAGE_I18N {b}: missing keys present in {a}: {gone}")
            for lang in ("en", "ko"):
                dup = sorted({k for k in halves[lang] if halves[lang].count(k) > 1})
                need(not dup, f"SF_PAGE_I18N {lang}: duplicate keys {dup}")

    # KO particle hardcoded after a runtime value ("{n}은", "${x}가") — wrong for half the values
    for m in sorted(set(JOSA_AFTER_VAR.findall(html))):
        warns.append(f"Korean particle hardcoded after a variable: {m!r} — pick 은/는·이/가·을/를 "
                     f"from the value's last sound or rephrase (design-guide §6)")

    # SEO
    title = soup.title.string.strip() if soup.title and soup.title.string else ""
    need(" — " in title and title.endswith(" | StackFreeks"), f"title format: {title!r}")
    desc = soup.find("meta", attrs={"name": "description"})
    desc = desc.get("content", "") if desc else ""
    need(0 < len(desc) <= 160, f"meta description length {len(desc)} (Google truncates past ~160)")
    if len(desc) > 140:
        warns.append(f"meta description length {len(desc)} (target ≤140)")
    for attrs in ({"property": "og:description"}, {"name": "twitter:description"}):
        m = soup.find("meta", attrs=attrs)
        n = len(m.get("content", "")) if m else 0
        need(n <= 160, f"{next(iter(attrs.values()))} length {n} (>160)")
        if n > 140:
            warns.append(f"{next(iter(attrs.values()))} length {n} (target ≤140)")
    og_img = soup.find("meta", attrs={"property": "og:image"})
    need(og_img and og_img.get("content", "").startswith("https://"), "og:image missing (share preview image)")
    canon = soup.find("link", rel="canonical")
    need(canon and canon.get("href") == url, f"canonical != {url}")
    langs = {l.get("hreflang") for l in soup.find_all("link", rel="alternate") if l.get("hreflang")}
    ko_open = has_ko(d.relative_to(ROOT).parts[0])
    if ko_open:
        need({"en", "ko", "x-default"} <= langs, f"hreflang en/ko/x-default missing (have {sorted(langs)})")
    else:  # Korean tool pages are closed (TOOLS_KO_OPEN in build_ko_pages.py)
        need(not langs and not soup.select_one(".p-lang, .lang-toggle") and soup.html.get("data-force-lang") == "en"
             and f"<loc>{url}ko/</loc>" not in (ROOT / "sitemap.xml").read_text(encoding="utf-8"),
             "Korean tool pages are closed but hreflang, language button or sitemap entry is back (run scripts/build_ko_pages.py)")
    types = set()
    for s in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(s.string or "")
        except ValueError:
            fails.append("JSON-LD does not parse")
            continue
        for item in data if isinstance(data, list) else [data]:
            types.add(item.get("@type"))
            if item.get("@type") == "FAQPage" and HANGUL.search(json.dumps(item, ensure_ascii=False)):
                fails.append("FAQPage JSON-LD contains Korean")
    need({"WebApplication", "FAQPage"} <= types, f"JSON-LD needs WebApplication + FAQPage (have {sorted(t for t in types if t)})")
    need("cloudflareinsights.com/beacon" in str(soup.head), "no Cloudflare Web Analytics beacon in <head>")
    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    robots = soup.find("meta", attrs={"name": "robots"})
    if robots and "noindex" in robots.get("content", ""):  # kept live, out of the index (2026-12-05)
        need(f"<loc>{url}" not in sitemap, "noindex page still in sitemap.xml (run scripts/build_ko_pages.py)")
        need(not ko_open or (d / "ko" / "index.html").exists() and "noindex" in (d / "ko" / "index.html").read_text(encoding="utf-8"),
             "noindex page's /ko/ page is missing or indexable (run scripts/build_ko_pages.py)")
    else:
        need(f"<loc>{url}</loc>" in sitemap, "not in sitemap.xml (run scripts/build_ko_pages.py)")
        need(not ko_open or f"<loc>{url}ko/</loc>" in sitemap and (d / "ko" / "index.html").exists(),
             "no /ko/ page or sitemap entry (run scripts/build_ko_pages.py)")

    # Vultr affiliate
    # plain vultr.com links (pricing citations) are fine; anything carrying a ref must be ours + sponsored
    vultr = [a for a in soup.find_all("a", href=True) if "vultr.com" in a["href"] and "ref=" in a["href"]]
    need(vultr, "no Vultr affiliate link")
    for a in vultr:
        need(a["href"] == VULTR_REF, f"Vultr link {a['href']} != {VULTR_REF}")
        need({"nofollow", "sponsored"} <= set(a.get("rel") or []), "Vultr link missing rel=\"nofollow sponsored\"")
    note = html.find('data-i18n="aff_note"')
    need(0 < note < html.find('rel="nofollow sponsored'),
         'no affiliate note before the first sponsored link (<p class="aff-note" data-i18n="aff_note">, copy from another page)')
    need(len(soup.find_all("h1")) == 1, 'exactly one <h1>: the Korean title is <div class="h1" role="heading" aria-level="1">')
    for key in ("vultr_label", "vultr_title", "vultr_sub", "vultr_cta"):
        need(f'data-i18n="{key}"' in html, f'missing data-i18n="{key}"')

    # design (guides/design-guide.md §2, §5-4)
    t3, bg = re.search(r"--text-3:\s*(#[0-9a-fA-F]{6})", html), re.search(r"--bg:\s*(#[0-9a-fA-F]{6})", html)
    if t3 and bg:
        cr = contrast(t3.group(1), bg.group(1))
        need(cr >= 4.5, f"--text-3 {t3.group(1)} contrast {cr:.2f}:1 on --bg (needs >= 4.5; design-guide §2)")
    fields = [e for e in soup.find_all(["input", "select", "textarea"])
              if (e.get("type") or "text").lower() not in {"checkbox", "radio", "range", "file", "color", "hidden"}]
    need(not fields or re.search(r"@media\s*\(max-width:\s*768px\)\s*\{\s*input,\s*select,\s*textarea\s*\{\s*font-size:\s*max\(16px",
                                 html), "text inputs but no mobile 16px input rule (iOS zoom; design-guide §5-4)")
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", html, re.S))
    for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        sel = " ".join(sel.split())
        col = re.search(r"(?<![-\w])color\s*:\s*([^;}]+)", body)
        col = col.group(1).strip().lower() if col else ""
        white = re.fullmatch(r"#fff(fff)?|white|var\(--accent-fg\)", col)
        if white and re.search(r"background(-color)?\s*:\s*(var\(--success\)|#22c55e)", body, re.I):
            fails.append(f"white text on green {sel!r} (2.28:1) — use var(--success-fg) (design-guide §5-5)")
        if white and re.search(r"background(-color)?\s*:\s*(var\(--accent\)|#6366f1)", body, re.I):
            fails.append(f"white text on --accent {sel!r} (4.47:1) — use var(--accent-strong) (design-guide §2)")
    need(not re.search(r"(?<![-\w])color\s*:\s*(var\(--accent\)|#6366f1)", html),
         "color: var(--accent) as text (4.22:1 on surface) — use var(--accent-text) (design-guide §2)")
    for tok, against, low in (("--accent-text", "--surface-2", 4.5), ("--success-fg", "--success", 7.0)):
        m, b = re.search(tok + r":\s*(#[0-9a-fA-F]{6})", html), re.search(against + r":\s*(#[0-9a-fA-F]{6})", html)
        if f"var({tok})" in html:
            need(m, f"uses var({tok}) but never defines it")
        if m and b:
            need(contrast(m.group(1), b.group(1)) >= low, f"{tok} {m.group(1)} < {low}:1 on {against}")
    need(re.search(r"width:\s*max\(100%,\s*40px\);\s*height:\s*max\(100%,\s*40px\)", html),
         "no 40px touch-target rule (sf-touch-40; .lang-toggle/nav/buttons; design-guide §5-5)")
    need(re.search(r"@media\s*\(max-width:\s*480px\)\s*\{[^{}]*\{[^}]*\}[^{}]*\{[^}]*\}\s*nav\s*:is\(a,\s*button\)\s*\{\s*white-space:\s*nowrap", html),
         "no sf-nav-compact block (nav must stay one row at 375/320; design-guide §5-1)")
    need(not re.search(r"\.(nav-back|back-link)\s*\{\s*display:\s*none", html),
         ".nav-back/.back-link hidden — the back link must stay visible at every width (design-guide §5-1)")
    need(not re.search(r"(?<![-\w])color\s*:\s*#818cf8", html),
         "hardcoded #818cf8 — use var(--accent-text) (design-guide §2)")

    # surface/background token used as a text colour — invisible or near-invisible in one theme.
    # CSS blocks, plus every style="" attribute in the file (so JS template literals count too).
    for sel, body in re.findall(r"([^{}@]+)\{([^{}]*)\}", css):
        for m in COLOR_DECL.finditer(body):
            if m.group(1) in SURFACE_TOKENS:
                fails.append(f"color: var({m.group(1)}) is a surface token, not a text colour, "
                             f"in {' '.join(sel.split())[:60]!r} (design-guide §2)")
    for m in re.finditer(r"""style\s*=\s*(\\?["'])(.*?)\1""", html, re.S):
        for mm in COLOR_DECL.finditer(m.group(2)):
            if mm.group(1) in SURFACE_TOKENS:
                fails.append(f"color: var({mm.group(1)}) is a surface token, not a text colour, "
                             f"in inline style {m.group(2)[:70]!r} (design-guide §2)")

    # emoji / unicode-symbol icons (design-guide §8)
    fails += glyph_fails(soup)

    # mobile + content
    need(re.search(r"@media\s*\(max-width:\s*768px\)", html), "no @media (max-width: 768px)")
    need(soup.select_one(".guide-grid"), "no How-to section (.guide-grid)")
    need(len(soup.select(".faq-item")) >= 3, "FAQ (.faq-item) needs 3+ items")
    related = soup.select_one(".sf-related")
    rel_links = {a["href"] for a in related.find_all("a", href=True)
                 if re.fullmatch(r"/(tools|test)/[a-z0-9-]+/", a["href"]) and a["href"] != f"/{d.relative_to(ROOT).as_posix()}/"} if related else set()
    need(len(rel_links) >= 3, f".sf-related needs 3+ internal tool links (have {len(rel_links)})")
    for href in rel_links:
        need((ROOT / href.strip("/") / "index.html").exists(), f"related link {href} points to a missing tool")
    footer = soup.find("footer")
    fhrefs = " ".join(a["href"] for a in footer.find_all("a", href=True)) if footer else ""
    need("/about" in fhrefs and "/privacy" in fhrefs, "footer missing About / Privacy links")
    need((d / "README.md").exists(), "tools/<slug>/README.md missing")

    blog = {a["href"].split("#")[0].rstrip("/") for a in soup.find_all("a", href=True)
            if re.match(r"https://stackfreeks\.com/[^?#]+", a["href"])}
    posts = blog_post_urls()
    if posts is None:
        warns.append("could not fetch stackfreeks.com/sitemap.xml — blog links unchecked")
    else:
        need(not blog - posts, f"blog links not in stackfreeks.com/sitemap.xml: {sorted(blog - posts)}")
    return fails, warns


HANDWRITTEN = '<meta name="sf-source" content="handwritten">'
MENU = ("/ko/", "/games/ko/", "/test/ko/", "/ranking/ko/", "/blog/ko/", "/ko/tools/", "/about/ko/")
MENU_EN = ("/", "/games/", "/test/", "/ranking/", "/blog/", "/tools/", "/about/")
# (글씨, 바탕, 최소 대비) — play.css가 쓰는 tokens.css 라이트 :root와 다크 블록 둘 다 (design-guide §2)
PLAY_PAIRS = (("--ink", "--bg", 7), ("--ink-2", "--bg", 4.5), ("--ink-2", "--paper", 4.5), ("--link", "--bg", 4.5),
              ("--link", "--paper", 4.5), ("--btn-fg", "--btn", 4.5), ("--ink", "--paper", 7), ("--ink", "--paper-2", 4.5),
              ("--good-fg", "--good", 4.5), ("--bad-fg", "--bad", 4.5))


def handwritten_pages():
    """Folders (relative, ending in /) of every hand-written page."""
    out = []
    for f in sorted(ROOT.rglob("index.html")):
        rel = f.relative_to(ROOT)
        if any(part.startswith(".") for part in rel.parts):
            continue
        if HANDWRITTEN in f.read_text(encoding="utf-8"):
            out.append("" if rel.parent == Path(".") else rel.parent.as_posix() + "/")
    return out


def play_tokens(css: str):
    """{'light': {token: hex}, 'dark': {token: hex}}: first :root = light, [data-theme=dark] laid over it, aliases resolved."""
    light = re.search(r":root\s*\{([^}]*)\}", css)
    dark = re.search(r':root\[data-theme="dark"\]\s*\{([^}]*)\}', css)
    grab = lambda b: dict(re.findall(r"(--[\w-]+):\s*(#[0-9a-fA-F]{6}|var\(--[\w-]+\))", b.group(1))) if b else {}

    def solve(t):
        for k, v in t.items():
            while v and v.startswith("var("):
                v = t.get(v[4:-1])
            if v:
                yield k, v
    return {"light": dict(solve(grab(light))), "dark": dict(solve({**grab(light), **grab(dark)}))}


def check_page(rel: str) -> tuple[list[str], list[str]]:
    """Hand-written page (home, games, guides, ranking, blog) — design-guide §9."""
    page = ROOT / rel / "index.html"
    if not page.exists():
        return [f"{page} missing"], []
    html = page.read_text(encoding="utf-8")
    soup = BeautifulSoup(html, "lxml")
    fails, warns = [], []
    if is_new_page(page):
        warns += off_token_warns(html, (ROOT / "shared" / "tokens.css").read_text(encoding="utf-8"))
    if rel.startswith(("test/", "games/")):
        fails += touch_badge_fails(html)
    fails += font_head_fails(html)

    def need(ok, msg):
        if not ok:
            fails.append(msg)

    url = f"{BASE}/{rel}"
    ko = rel.endswith("ko/")
    need(HANDWRITTEN in html, "no sf-source=handwritten meta (build_ko_pages.py would treat it as generated)")
    need(soup.html.get("lang") == ("ko" if ko else "en"), f"<html lang> should be {'ko' if ko else 'en'}")
    title = soup.title.string.strip() if soup.title and soup.title.string else ""
    need(title.endswith(" | StackFreeks"), f"title should end with ' | StackFreeks': {title!r}")
    need(len(soup.find_all("h1")) == 1, f"exactly one <h1> (have {len(soup.find_all('h1'))})")
    desc = soup.find("meta", attrs={"name": "description"})
    desc = desc.get("content", "") if desc else ""
    need(0 < len(desc) <= 160, f"meta description length {len(desc)}")
    canon = soup.find("link", rel="canonical")
    need(canon and canon.get("href") == url, f"canonical != {url}")
    og_img = soup.find("meta", attrs={"property": "og:image"})
    need(og_img and og_img.get("content", "").startswith("https://"), "og:image missing")
    need(soup.head and "cloudflareinsights.com/beacon" in str(soup.head), "no Cloudflare beacon in <head>")
    in_map = f"<loc>{url}</loc>" in (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    if 'name="robots" content="noindex' in html:  # per-device pages (/card/ko/) stay out of search
        need(not in_map, "noindex page still in sitemap.xml (run scripts/build_ko_pages.py)")
    else:
        need(in_map, "not in sitemap.xml (run scripts/build_ko_pages.py)")
    nav = soup.find("nav")
    hrefs = {a["href"] for a in nav.find_all("a", href=True)} if nav else set()
    menu = MENU if ko else MENU_EN
    if nav and "g-bar" in nav.get("class", []):  # 게임 화면: 한 줄 게임 바(돌아가기 · 이름 · 랭킹)
        back = "/games/ko/" if ko else "/games/"
        rank = "/ranking/ko/" if ko else "/ranking/"
        need({back, rank} <= hrefs, f"game bar missing links {sorted({back, rank} - hrefs)} (돌아가기·랭킹)")
    else:
        need(set(menu) <= hrefs, f"nav missing menu links {sorted(set(menu) - hrefs)} (홈·게임·랭킹·블로그·툴·소개)")
    need("localStorage.getItem('sf-theme')" in str(soup.head), "no theme preload script in <head> (dark mode flashes)")
    need(soup.select_one("button.theme-toggle"), "no .theme-toggle button")
    need(soup.find("link", rel="stylesheet", href=re.compile(r"^/shared/play\.css(\?v=[\w.-]+)?$")), "not linked to /shared/play.css")
    need(soup.find("meta", attrs={"name": "viewport"}), "no viewport meta")
    for st in soup.find_all("style"):
        hexes = re.findall(r"#[0-9a-fA-F]{3,6}\b", st.get_text())
        need(not hexes, f"hex colour in page <style> {hexes[:3]} — tokens only, so dark mode follows (design-guide §9)")
    fails += glyph_fails(soup)
    for a in soup.find_all("a", href=True):
        h = a["href"]
        if h.startswith("/") and not h.startswith("//"):
            target = ROOT / h.split("#")[0].split("?")[0].lstrip("/")
            need(target.is_file() or (target / "index.html").is_file(), f"internal link {h} points to nothing")
    toks = play_tokens(read_sheet(ROOT / "shared" / "play.css"))
    for theme, t in toks.items():
        for fg, bg, low in PLAY_PAIRS:
            if fg in t and bg in t:
                cr = contrast(t[fg], t[bg])
                need(cr >= low, f"play.css {theme}: {fg} {t[fg]} on {bg} {t[bg]} = {cr:.2f}:1 (needs {low})")
            else:
                fails.append(f"play.css {theme}: {fg} or {bg} not defined as #rrggbb")
    if rel.startswith("guide/"):
        types = set()
        for sc in soup.find_all("script", type="application/ld+json"):
            try:
                d = json.loads(sc.string or "")
                types |= {i.get("@type") for i in (d if isinstance(d, list) else [d])}
            except ValueError:
                fails.append("JSON-LD does not parse")
        need({"Article", "FAQPage"} <= types, f"guide JSON-LD needs Article + FAQPage (have {sorted(t for t in types if t)})")
        need(len(soup.select(".faq-item")) >= 3, "guide FAQ needs 3+ .faq-item")
        need(soup.find("table"), "guide needs at least one <table> of the game's numbers")
    return fails, warns


def search_fails(cat, pages, sitemap):
    """Games and tests: noindex and sitemap.xml must match catalog.json "noindex". pages = {"test/chimp/ko": html}."""
    fails, want = [], work_pages(cat)
    fails += [f"/{p}/ is in catalog.json but the page is missing" for p in want if p not in pages]
    for p, html in sorted(pages.items()):
        hidden, in_map = want.get(p), f"<loc>{BASE}/{p}/</loc>" in sitemap
        if hidden is None:
            fails.append(f"/{p}/ is not in catalog.json, so nothing says whether search may show it")
        elif hidden:
            if not has_noindex(html):
                fails.append(f"/{p}/ is a new work (catalog.json noindex) but has no noindex (run scripts/build_ko_pages.py)")
            if in_map:
                fails.append(f"/{p}/ is a new work (catalog.json noindex) but is in sitemap.xml (run scripts/build_ko_pages.py)")
        else:
            if has_noindex(html):
                fails.append(f"/{p}/ is already public but has noindex (run scripts/build_ko_pages.py)")
            if not in_map:
                fails.append(f"/{p}/ is already public but is not in sitemap.xml (run scripts/build_ko_pages.py)")
    return fails


def work_html():
    """Every page under games/<id>/ and test/<id>/ (the two list pages are not works)."""
    return {f.parent.relative_to(ROOT).as_posix(): f.read_text(encoding="utf-8")
            for sec in ("games", "test") for f in (ROOT / sec).rglob("index.html") if f.parent not in (ROOT / sec, ROOT / sec / "ko")}


def changed_slugs():
    def git(*a):
        return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True).stdout.split()
    slug = lambda p: p.split("/")[1] if p.startswith("tools/") else "/".join(p.split("/")[:2])
    tool_files = lambda files: [p for p in files if re.match(r"(tools|test)/[a-z0-9-]+/", p) and not p.startswith("test/ko/")]
    changed = {slug(p) for p in tool_files(git("diff", "--name-only", "origin/main..HEAD"))}
    added = {slug(p) for p in tool_files(git("diff", "--name-only", "--diff-filter=A", "origin/main..HEAD"))
             if p.endswith("/index.html") and p.count("/") == 2}
    where = lambda s: ROOT / (s if "/" in s else f"tools/{s}")
    return sorted(s for s in changed if (where(s) / "index.html").exists()), added


def selftest():
    """The rules that need a parser or a tricky regex — keep them honest."""
    src = """<script>window.SF_PAGE_I18N = {
      en: { a: 'x: not a key', b: "}", c: { nested: 1 }, "d": 2, only_en: 3 },
      ko: { a: '1', b: '2', c: { nested: 1 }, "d": 2 }
    };</script>"""
    h = page_i18n_halves(src)
    assert h["en"] == ["a", "b", "c", "d", "only_en"], h
    assert h["ko"] == ["a", "b", "c", "d"], h
    assert set(h["en"]) - set(h["ko"]) == {"only_en"}
    assert page_i18n_halves("<p>no i18n here</p>") is None
    # escaped quotes (ipv6-subnet-calculator false FAIL): value "x\": y" is not a key; "k\"q" is one
    esc = page_i18n_halves(r"""<script>window.SF_PAGE_I18N = {
      en: { a: "x\": y", "k\"q": 1, b: 'it\'s: ok' }, ko: { a: "x", "k\"q": 1, b: 'y' } };</script>""")
    assert esc["en"] == esc["ko"] == ["a", 'k\\"q', "b"], esc

    ok = BeautifulSoup("<body><p>Result: 6 × 1024 ✓ done, 50 ÷ 2 → fine</p>"
                       "<a href='/'>All tools →</a></body>", "lxml")
    assert glyph_fails(ok) == [], glyph_fails(ok)
    bad = BeautifulSoup("<body><button class='btn'>📋</button><span>✕</span>"
                        "<p>fine ✓ here too</p></body>", "lxml")
    assert len(glyph_fails(bad)) == 2, glyph_fails(bad)

    assert JOSA_AFTER_VAR.findall('"#{to}가 들어", `${val}는 `') == ["{to}가", "${val}는"]
    assert JOSA_AFTER_VAR.findall('"/{p}{eun} 니블", "{n}개가", "{n}이상", "{kind}이다"') == []

    assert COLOR_DECL.search("color: var(--surface-2)").group(1) in SURFACE_TOKENS
    assert COLOR_DECL.search("background-color: var(--surface-2)") is None
    tk = play_tokens(':root { --bg: #ffffff; --text-1: #000000; --ink: var(--text-1); } '
                     ':root[data-theme="dark"] { --bg: #000000; --text-1: #eeeeee; }')
    assert tk == {"light": {"--bg": "#ffffff", "--text-1": "#000000", "--ink": "#000000"},
                  "dark": {"--bg": "#000000", "--text-1": "#eeeeee", "--ink": "#eeeeee"}}, tk

    tokens = (':root { --bg: #ffffff; --fs-s: 14px; } @media (prefers-color-scheme: dark) { '
              ':root:not([data-theme="light"]) { --bg: #000000; } } :root[data-theme="dark"] { --bg: #000000; /* x */ }')
    good = f'@import url("/shared/tokens.css?v={hashlib.sha1(tokens.encode()).hexdigest()[:8]}");\n:root {{ --wrap: 9px; }}'
    assert token_source_fails(tokens, {"a.css": good}) == []
    assert len(token_source_fails(tokens, {"a.css": good + ":root { --bg: #111111; }"})) == 1
    assert len(token_source_fails(tokens + " ", {"a.css": good})) == 1  # edited tokens, stale ?v=
    assert "['--bg']" in token_source_fails(tokens.replace("#000000; }", "#000001; }", 1), {})[0]

    fine = ('<style>a#fade { color: var(--ink); font-size: 14px; font: 700 12px/18px x; font-size: 1.2em; white-space: pre }\n'
            '.sw { background: #ff0000; } /* content-color */</style><svg fill="#f00"></svg><script>c.fillStyle = "#abc"</script>')
    assert off_token_warns(fine, tokens) == [], off_token_warns(fine, tokens)
    assert len(off_token_warns('<style>p { color: white; font-size: 1rem }</style>', tokens)) == 2
    assert len(off_token_warns("<b style='border: 1px solid rgb(0 0 0 / .1)'></b><i style=\"font-size:15px\"></i>", tokens)) == 2
    # sf-touch-40 badge (qa-log 2026-12-09 dev-type, 2026-12-16 first-sight)
    badge = ("<style>.q-opt { display: flex }\n@media (max-width: 480px) { .q-opt::before { content: attr(data-n); "
             "width: 28px } }</style><div id=o></div><script>const b = document.createElement('button');"
             " b.className = 'q-opt'; o.append(b);</script>")
    assert len(touch_badge_fails(badge)) == 1, touch_badge_fails(badge)
    assert touch_badge_fails(badge.replace("width: 28px }", "width: 28px } .q-opt::before { position: static; transform: none; }")) == []
    assert touch_badge_fails("<style>.q-opt::before { content: attr(data-n) }</style><div class='q-opt'></div>") == []  # not a button
    assert touch_badge_fails("<style>.q-opt::before { content: '' }</style><button class='q-opt'></button>") == []  # nothing shown
    assert len(touch_badge_fails("<style>.q-opt::before { content: '1' }</style><script>h += `<button class=\"q-opt\">`</script>")) == 1
    # new works stay out of search, public ones stay in (2027-01-01)
    item = lambda i, sec, added, en: {"id": i, "added": added, "url": {"ko": f"/{sec}/{i}/ko/", "en": f"/{sec}/{i}/{en}"}}
    cat = {"noindex": {"from": "2027-01-01", "also": ["off"]},
           "items": [item("old", "test", "2026-12-31", ""), item("new", "test", "2027-01-01", ""), item("off", "test", "2026-09-10", ""),
                     item("oldg", "games", "2026-12-30", "ko/"), item("newg", "games", "2027-01-08", "ko/")]}
    plain = '<head>\n  <link rel="canonical" href="x" />\n</head>'
    hid = set_noindex(plain, True)
    assert has_noindex(hid) and not has_noindex(plain) and set_noindex(hid, False) == plain and set_noindex(hid, True) == hid
    assert has_noindex(set_noindex('<head><link href="x" rel="canonical"/></head>', True))  # generated /ko/ pages put href first
    assert not has_noindex(set_noindex('<meta content="noindex, follow" name="robots">\n', False))
    want = work_pages(cat)
    html = {p: hid if h else plain for p, h in want.items()}
    smap = "".join(f"<loc>{BASE}/{p}/</loc>" for p, h in want.items() if not h)
    assert len(want) == 8 and search_fails(cat, html, smap) == [], search_fails(cat, html, smap)
    for p, h in want.items():
        loc = f"<loc>{BASE}/{p}/</loc>"
        assert len(search_fails(cat, {**html, p: plain if h else hid}, smap)) == 1, p
        assert len(search_fails(cat, html, smap + loc if h else smap.replace(loc, ""))) == 1, p
    assert len(search_fails(cat, {**html, "games/lost/ko": hid}, smap)) == 1  # not in the catalog
    opened = work_pages({**cat, "noindex": {"from": None, "also": ["off"]}})
    assert [p for p, h in opened.items() if h] == ["test/off/ko", "test/off"]
    print("selftest OK")
    return 0


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    if args == ["--selftest"]:
        return selftest()
    added = set()
    pages = [a for a in args if a == "" or a.endswith("/")]
    args = [a for a in args if a not in pages] or (args if not pages else [])
    if args == ["--all"]:
        slugs = sorted(p.parent.name for p in (ROOT / "tools").glob("*/index.html")) + sorted(f"test/{p.parent.name}" for p in (ROOT / "test").glob("*/index.html") if p.parent.name != "ko")
        pages = handwritten_pages()
    elif args == ["--push"]:
        slugs, added = changed_slugs()
    else:
        slugs = args
    if args == ["--push"]:
        pages = handwritten_pages()
    if not slugs and not pages:
        print("qa_check: no tools to check")
        return 0
    bad = 0
    read = lambda n: (ROOT / "shared" / n).read_text(encoding="utf-8")
    src = token_source_fails(read("tokens.css"), {n: read(n) for n in ("sf.css", "play.css")})
    print(f"{'FAIL' if src else 'PASS'}  shared/tokens.css")
    for m in src:
        print(f"   FAIL {m}")
    bad += bool(src)
    vis = search_fails(json.loads((ROOT / "catalog.json").read_text(encoding="utf-8")), work_html(), (ROOT / "sitemap.xml").read_text(encoding="utf-8"))
    print(f"{'FAIL' if vis else 'PASS'}  games and tests: noindex and sitemap.xml match catalog.json")
    for m in vis:
        print(f"   FAIL {m}")
    bad += bool(vis)
    for rel in pages:
        fails, warns = check_page(rel)
        print(f"{'FAIL' if fails else 'PASS'}  /{rel}")
        for m in fails:
            print(f"   FAIL {m}")
        for m in warns:
            print(f"   WARN {m}")
        bad += bool(fails)
    for s in slugs:
        fails, warns = check(s)
        if s in added:  # new tool: also needs the critic's verdict (Step 1.5), fresher than the page
            rep = ROOT / "output" / s / "qa-report.md"
            if not rep.exists() or not rep.read_text(encoding="utf-8").startswith("QA: PASS"):
                fails.append(f"{rep.relative_to(ROOT)} missing or not 'QA: PASS' — run Step 1.5 (agents/tool-critic.md)")
            elif rep.stat().st_mtime < (ROOT / (s if "/" in s else f"tools/{s}") / "index.html").stat().st_mtime:
                fails.append("qa-report.md is older than index.html — re-run Step 1.5")
        print(f"{'FAIL' if fails else 'PASS'}  {s}")
        for m in fails:
            print(f"   FAIL {m}")
        for m in warns:
            print(f"   WARN {m}")
        bad += bool(fails)
    if args == ["--push"] and bad:
        print("[blocked] push refused — fix the FAILs above (no override)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
