#!/usr/bin/env python3
"""채점표 점수 계산. 항목·무게는 guides/scorecard.md 표에서 읽는다(기준을 두 벌 두지 않는다).

  py -3.10 scripts/score.py                 최신 점수표(낮은 순)와 고칠 후보
  py -3.10 scripts/score.py --gate <slug>   그 작품의 마지막 채점이 새 제작 관문을 넘는지 (아니면 exit 1)
  py -3.10 scripts/score.py --diff <slug>   고치기 전후: 5점 넘게 오르고 내려간 항목이 없는지 (아니면 exit 1)
  py -3.10 scripts/score.py --selftest
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CARD, LOG = ROOT / "guides/scorecard.md", ROOT / "output/scores/scores.jsonl"
KIND = {"tool": "T", "test": "Q", "game": "G"}


def card(text):
    """-> (판 번호, {항목: (무게, 핵심인지)})"""
    ver = int(re.search(r"\(v(\d+)\)", text).group(1))
    items = {}
    for bold, code, weight in re.findall(r"^\| (\*\*)?([CTQG]\d) [^|]*\| (\d+) \|", text, re.M):
        items[code] = (int(weight), bool(bold))
    return ver, items


def check(row, items):
    want = {c for c in items if c[0] in "C" + KIND[row["kind"]]}
    if set(row["s"]) != want:
        raise ValueError(f"{row['id']}: 항목이 다름 {sorted(set(row['s']) ^ want)}")
    for c, v in row["s"].items():
        if v is not None and v not in (0, 1, 2, 3, 4):
            raise ValueError(f"{row['id']} {c}: 0~4나 null이 아님 {v!r}")
        if v is not None and not row["why"].get(c):
            raise ValueError(f"{row['id']} {c}: 근거가 없음")


def total(row, items):
    got = {c: v for c, v in row["s"].items() if v is not None}
    if any(items[c][1] and c not in got for c in row["s"]):
        return None  # 핵심 항목을 못 봤으면 총점을 내지 않는다
    return round(100 * sum(v * items[c][0] for c, v in got.items()) / sum(4 * items[c][0] for c in got), 1)


def gate(row, items):
    bad = [] if (total(row, items) or 0) >= 70 else [f"총점 {total(row, items)}"]
    for c, v in row["s"].items():
        need = 4 if c == "T1" else 3 if items[c][1] else 2
        if v is None or v < need:
            bad.append(f"{c}={v}(최소 {need})")
    return bad


def diff(old, new, items):
    if old["v"] != new["v"]:
        return ["채점표 판이 달라 견줄 수 없음"]
    a, b = total(old, items), total(new, items)
    bad = [] if a is not None and b is not None and b - a > 5 else [f"총점 {a} -> {b}"]
    for c, v in old["s"].items():
        w = new["s"][c]
        if v is not None and (w is None or w < v):
            bad.append(f"{c} {v} -> {w}")
    return bad


def selftest():
    ver, it = card("# x (v3)\n| 항목 | 무게 |\n| **C1 a** | 2 | b |\n| C2 a | 2 | b |\n| **T1 a** | 6 | b |\n")
    assert ver == 3 and it == {"C1": (2, True), "C2": (2, False), "T1": (6, True)}
    r = lambda **s: {"id": "x", "kind": "tool", "v": 3, "s": s, "why": {c: "z" for c in s}}
    assert total(r(C1=4, C2=4, T1=4), it) == 100 and total(r(C1=4, C2=None, T1=4), it) == 100
    assert total(r(C1=4, C2=4, T1=None), it) is None
    assert gate(r(C1=3, C2=2, T1=4), it) == [] and gate(r(C1=4, C2=4, T1=3), it) == ["T1=3(최소 4)"]
    assert gate(r(C1=4, C2=1, T1=4), it) == ["C2=1(최소 2)"]
    assert diff(r(C1=2, C2=2, T1=3), r(C1=3, C2=2, T1=4), it) == []
    assert diff(r(C1=2, C2=2, T1=3), r(C1=4, C2=1, T1=4), it) == ["C2 2 -> 1"]
    assert diff(r(C1=2, C2=2, T1=3), r(C1=2, C2=2, T1=3), it)
    assert diff({**r(C1=2, C2=2, T1=3), "v": 2}, r(C1=4, C2=4, T1=4), it)
    try:
        check(r(C1=4), it)
        raise SystemExit("빠진 항목을 못 잡음")
    except ValueError:
        pass
    print("selftest OK")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if "--selftest" in sys.argv:
        return selftest()
    ver, items = card(CARD.read_text(encoding="utf-8"))
    hist = {}
    for line in LOG.read_text(encoding="utf-8").splitlines():
        if line.strip():
            row = json.loads(line)
            if row["v"] == ver:  # 다른 판의 점수는 섞지 않는다
                check(row, items)
                hist.setdefault(row["id"], []).append(row)
    if len(sys.argv) == 3:
        rows = hist.get(sys.argv[2], [])
        if sys.argv[1] == "--diff":
            bad = diff(rows[-2], rows[-1], items) if len(rows) > 1 else ["같은 판의 채점이 두 번 없음"]
        else:
            bad = gate(rows[-1], items) if rows else ["채점 기록 없음"]
        print("FAIL: " + ", ".join(bad) if bad else "PASS")
        return bool(bad)
    now = sorted((r[-1] for r in hist.values()), key=lambda r: total(r, items) or 0)
    print(f"채점표 v{ver}\n| 총점 | 작품 | 종류 | 항목 | 가장 큰 약점 | 고장 |\n|---:|---|---|---|---|---|")
    for r in now:
        s = " ".join(f"{c}{'·' if v is None else v}" for c, v in r["s"].items())
        t = total(r, items)
        print(f"| {'빈칸' if t is None else t} | {r['id']} | {r['kind']} | {s} | {r['weak']} | {r.get('broken') or ''} |")


if __name__ == "__main__":
    sys.exit(main())
