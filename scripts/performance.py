#!/usr/bin/env python3
"""Pull Google Search Console results for tools.stackfreeks.com into output/performance.md,
so past tools feed back into planning (tool-picker) and lessons (retro).

  python scripts/performance.py
  python scripts/performance.py --selftest   (checks the fast-metric math, no network)

Fast metric (01_Ops auto-loop §6.5): per-tool 7-day impressions + avg position over the window's 4 weeks.
"vs prior 3w" = latest week against the mean of the 3 weeks before it. Noise = the same number for unchanged
tools (not in guides/experiments.md "## 진행 중", launched before the window, >= NOISE_MIN impr every week).

One-time setup:
  1. pip install google-auth google-auth-oauthlib
  2. Nothing else if the WordPress pipeline already has gsc-token.json — same Google account and
     scope, so its token is shared (refreshes are written back there). Otherwise run once with --login
     (opens a browser to consent). Without --login a missing/revoked token exits 2 instead of waiting
     on a browser, so unattended scheduled runs fail fast.
Same desktop OAuth app as 01_Ops and the WordPress pipeline (only client_secret.json is read).
Env overrides: GSC_CLIENT_SECRET, GSC_TOKEN (paths), GSC_SITE (default sc-domain:tools.stackfreeks.com)
"""
import os
import re
import statistics
import subprocess
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import quote

if "--selftest" not in sys.argv:  # selftest needs no Google libs
    from google.auth.transport.requests import AuthorizedSession, Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow

ROOT = Path(__file__).resolve().parent.parent
CLIENT_SECRET = Path(os.getenv("GSC_CLIENT_SECRET", r"F:\02_PipeLineWork\01_Ops\_config\client_secret.json"))
TOKEN_FILE = Path(os.getenv("GSC_TOKEN", ROOT.parent.parent / "02_Stackfreeks" / "pipeline" / "gsc-token.json"))
SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly"]
SITE = os.getenv("GSC_SITE", "sc-domain:tools.stackfreeks.com")
BASE = "https://tools.stackfreeks.com/tools/"
DAYS = 28
LAG = 3  # GSC data is ~2-3 days behind
WEEKS = DAYS // 7
NOISE_MIN = 10  # weekly impressions below this swing by 100%+ on a single query, so they are not noise samples


def weekly(daily, start):
    """daily: (slug, 'YYYY-MM-DD', impr, clicks, pos) rows -> {slug: [[impr, clicks, pos*impr] per week]}."""
    weeks = defaultdict(lambda: [[0.0, 0.0, 0.0] for _ in range(WEEKS)])
    for slug, day, imp, clicks, pos in daily:
        w = weeks[slug][(date.fromisoformat(day) - start).days // 7]
        w[0] += imp; w[1] += clicks; w[2] += pos * imp
    return weeks


def change(ws):
    """Latest week vs mean of the earlier weeks: (impressions % change or None, avg-position delta or None)."""
    prior = ws[:-1]
    p_imp = sum(w[0] for w in prior) / len(prior)
    last = ws[-1]
    pct = (last[0] / p_imp - 1) * 100 if p_imp else None
    p_pos = sum(w[2] for w in prior) / sum(w[0] for w in prior) if p_imp else None
    dpos = last[2] / last[0] - p_pos if last[0] and p_pos is not None else None
    return pct, dpos


def spread(values):
    """'IQR a ~ b, min~max c ~ d (n=N)' — the noise band a target's change must leave to count."""
    v = sorted(x for x in values if x is not None)
    if len(v) < 4:
        return f"n={len(v)}, too few samples"
    q1, _, q3 = statistics.quantiles(v, n=4)
    return f"IQR {q1:+.1f} ~ {q3:+.1f}, min~max {v[0]:+.1f} ~ {v[-1]:+.1f} (n={len(v)})"


def targets():
    """Tool slugs under guides/experiments.md '## 진행 중' (local, gitignored file)."""
    f = ROOT / "guides" / "experiments.md"
    text = f.read_text(encoding="utf-8").split("## 진행 중", 1)[-1].split("\n## ", 1)[0] if f.exists() else ""
    return set(re.findall(r"tools/([a-z0-9-]+)", text))


def selftest():
    start = date(2026, 11, 1)
    rows = [("a", (start + timedelta(days=d)).isoformat(), 10, 1 if d == 27 else 0, 5.0 if d < 21 else 3.0)
            for d in range(DAYS)]
    ws = weekly(rows, start)["a"]
    assert [w[0] for w in ws] == [70] * 4 and ws[3][1] == 1, ws
    assert change(ws) == (0.0, -2.0), change(ws)  # flat impressions, position 5 -> 3
    assert change([[10, 0, 50], [10, 0, 50], [10, 0, 50], [20, 0, 100]]) == (100.0, 0.0)
    assert change([[0, 0, 0]] * 3 + [[5, 0, 5]]) == (None, None)
    assert spread([1, 2, 3]).startswith("n=3")
    assert spread([-10, 0, 10, 20]) == "IQR -7.5 ~ +17.5, min~max -10.0 ~ +20.0 (n=4)", spread([-10, 0, 10, 20])
    print("selftest OK")


def query(session, start, end, dims, limit):
    url = f"https://searchconsole.googleapis.com/webmasters/v3/sites/{quote(SITE, safe='')}/searchAnalytics/query"
    resp = session.post(url, json={"startDate": start.isoformat(), "endDate": end.isoformat(),
                                   "dimensions": dims, "rowLimit": limit})
    if resp.status_code != 200:
        sys.exit(f"[error] GSC {resp.status_code}: {resp.text[:300]}")
    return resp.json().get("rows", [])


def credentials():
    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES) if TOKEN_FILE.exists() else None
    if creds and not creds.valid and creds.refresh_token:
        try:
            creds.refresh(Request())
        except Exception:
            creds = None  # revoked refresh token → consent again
    if not creds or not creds.valid:
        if "--login" not in sys.argv:
            print("[auth] GSC token missing or revoked - Ren must run: py -3.10 scripts/performance.py --login", file=sys.stderr)
            sys.exit(2)
        if not CLIENT_SECRET.exists():
            sys.exit(f"[error] {CLIENT_SECRET} not found — set GSC_CLIENT_SECRET")
        creds = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET), SCOPES).run_local_server(port=0)
    TOKEN_FILE.write_text(creds.to_json(), encoding="utf-8")
    return creds


def launched(slug):
    out = subprocess.run(["git", "log", "--diff-filter=A", "--format=%as", "--", f"tools/{slug}/index.html"],
                         cwd=ROOT, capture_output=True, text=True).stdout.split()
    return out[-1] if out else str(date.today())


def index_rows(session, slugs):
    """URL Inspection for zero-impression and new tools, so 'not indexed' isn't misread as 'format failed' (tool-picker §2b)."""
    rows = []
    for s in slugs:
        for path in (f"{s}/", f"{s}/ko/"):
            r = session.post("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                             json={"inspectionUrl": BASE + path, "siteUrl": SITE})
            st = r.json()["inspectionResult"]["indexStatusResult"] if r.status_code == 200 else {}
            rows.append(f"| {path} | {st.get('coverageState', f'error {r.status_code}')} | {st.get('lastCrawlTime', '-')} |")
    return rows


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if "--selftest" in sys.argv:
        return selftest()
    session = AuthorizedSession(credentials())
    end = date.today() - timedelta(days=LAG)
    start = end - timedelta(days=DAYS - 1)

    # EN + /ko/ pages roll up into one row per tool
    agg = defaultdict(lambda: [0.0, 0.0, 0.0])  # impressions, clicks, impression-weighted position
    for r in query(session, start, end, ["page"], 1000):
        url = r["keys"][0].split("#")[0]
        if url.startswith(BASE):
            a = agg[url[len(BASE):].split("/")[0]]
            a[0] += r["impressions"]; a[1] += r["clicks"]; a[2] += r["position"] * r["impressions"]
    # API orders by clicks; with few clicks that is ~alphabetical, so rank by impressions ourselves
    queries = sorted(query(session, start, end, ["query"], 1000), key=lambda q: -q["impressions"])[:50]

    slugs = sorted(p.parent.name for p in (ROOT / "tools").glob("*/index.html"))
    rows, dead = [], []
    for s in slugs:
        imp, clicks, wpos = agg.get(s, (0, 0, 0))
        pub = launched(s)
        rows.append((imp, clicks, wpos / imp if imp else 0, s, pub))
        if imp == 0 and (date.today() - date.fromisoformat(pub)).days > 30:
            dead.append(f"- {s} ({pub})")
    rows.sort(reverse=True)

    out = ["# Performance — Google Search Console (tools)", "",
           f"Pulled: {date.today()} | Window: {start} → {end} ({DAYS} days) | Property: {SITE}",
           f"Tools: {len(slugs)} | With impressions: {sum(1 for r in rows if r[0])} | "
           f"Total clicks: {sum(r[1] for r in rows):.0f} | Total impressions: {sum(r[0] for r in rows):.0f}",
           "", "## Tools by impressions (EN + KO)", "",
           "| Impr | Clicks | Avg pos | Tool | Launched |", "|---:|---:|---:|---|---|"]
    out += [f"| {i:.0f} | {c:.0f} | {p:.1f} | {s} | {pub} |" for i, c, p, s, pub in rows]
    # Fast metric (auto-loop §6.5): 7-day impressions + position per tool, and the noise band of unchanged tools
    daily = []
    for r in query(session, start, end, ["page", "date"], 25000):
        url = r["keys"][0].split("#")[0]
        if url.startswith(BASE):
            daily.append((url[len(BASE):].split("/")[0], r["keys"][1], r["impressions"], r["clicks"], r["position"]))
    weeks, tgt = weekly(daily, start), targets()
    pub_of = {s: pub for *_, s, pub in rows}
    controls = [s for s, ws in weeks.items() if s not in tgt and pub_of.get(s, "9999") < start.isoformat()
                and all(w[0] >= NOISE_MIN for w in ws)]
    changes = {s: change(weeks[s]) for s in controls}
    wk = lambda k: f"W{k + 1} {start + timedelta(days=7 * k)}→{start + timedelta(days=7 * k + 6)}"
    out += ["", "## Fast metric — 7-day impressions / avg pos per tool (EN + KO)", "",
            " | ".join(wk(k) for k in range(WEEKS)) + " | vs prior 3w = W4 against mean of W1–W3", "",
            "Noise (unchanged tools, vs prior 3w): impressions % " + spread(c[0] for c in changes.values())
            + " | position Δ " + spread(c[1] for c in changes.values()), "",
            "| Tool | " + " | ".join(f"W{k + 1}" for k in range(WEEKS)) + " | W4 CTR | Impr vs prior 3w | Pos Δ |",
            "|---|" + "---:|" * (WEEKS + 3)]
    for s in sorted(set(weeks) | tgt, key=lambda s: (s not in tgt, -weeks[s][-1][0])):
        ws = weeks[s]; pct, dpos = change(ws); last = ws[-1]
        cells = [f"{w[0]:.0f} / {w[2] / w[0]:.1f}" if w[0] else "0 / -" for w in ws]
        ctr = f"{last[1] / last[0] * 100:.1f}%" if last[0] else "-"
        name = f"{s} **(experiment)**" if s in tgt else s
        out.append(f"| {name} | {' | '.join(cells)} | {ctr} | {'-' if pct is None else f'{pct:+.1f}%'} | "
                   f"{'-' if dpos is None else f'{dpos:+.1f}'} |")
    out += ["", f"## Zero impressions after 30+ days ({len(dead)})", ""] + (dead or ["- none"])
    out += ["", "## Top search queries (what Google already shows us for)", "",
            "| Query | Impr | Clicks | Avg pos |", "|---|---:|---:|---:|"]
    out += [f"| {q['keys'][0]} | {q['impressions']:.0f} | {q['clicks']:.0f} | {q['position']:.1f} |" for q in queries]
    out += ["", "## Index status (zero-impression or launched ≤30 days, URL Inspection)", "",
            "| Page | coverageState | lastCrawlTime |", "|---|---|---|"]
    fresh = lambda pub: (date.today() - date.fromisoformat(pub)).days <= 30
    out += index_rows(session, [s for i, _, _, s, pub in rows if i == 0 or fresh(pub)]) or ["| - | none | - |"]

    target = ROOT / "output" / "performance.md"
    target.parent.mkdir(exist_ok=True)
    target.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"Saved {target} ({len(slugs)} tools, {len(agg)} with data)")
    print("\n".join(l for l in out if l.startswith("Noise") or "(experiment)" in l))


if __name__ == "__main__":
    main()
