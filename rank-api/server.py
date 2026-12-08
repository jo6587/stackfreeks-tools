"""StackFreeks 놀이 랭킹 API (표준 라이브러리만, sqlite 한 파일).

  POST /start   {"game":"ramen"}                         -> {"token": "..."}   일회용 시작 표
  POST /submit  {"token","game","nick","device","water_ml","noodle_ms"} -> {"rank","total","top_percent","best"}
  GET  /top?game=ramen                                   -> {"rows":[{"nick","err","noodle"}...]}
  점수 하나짜리 테스트(SCORES, 예: reaction·typing):
  POST /submit  {"token","game","nick","device","score"} -> {"score","rank","total","top_percent","best"}
  GET  /top?game=reaction                                -> {"rows":[{"nick","score"}...]}
  POST /event   {"game":"ramen","kind":"start|done|share"}  -> 204   게임별 하루 판 수(개인정보 없이 숫자만)
  GET  /stats?days=7                                     -> {"days":7,"rows":[{"game","start","done","share"}...]}
  GET  /health

점수는 서버가 계산한다(err = |water_ml - 550|). 표 없이·표 재사용·너무 빨리·범위 밖 값은 거절.
요청 수 제한은 nginx(deploy/nginx-rank.conf)가 한다.
"""
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

DB = os.environ.get("RANK_DB", "/data/rank.db")
ORIGINS = set(os.environ.get("RANK_ORIGINS", "https://tools.stackfreeks.com").split(","))
MIN_SEC = float(os.environ.get("RANK_MIN_SEC", "6"))  # 이보다 빨리 끝난 판은 사람이 한 판이 아니다
MAX_SEC = 600
GAMES = {"ramen": 550}  # 게임 -> 목표 물 양(ml). 게임 코드(games/ramen/ko/)와 같은 값
# 점수 하나짜리 테스트(/test/): 받는 범위(사람이 낼 수 없는 값은 거절), 작은 값이 이기는지, 한 판 최소 시간(초),
# per: 점수 1점마다 더 걸려야 하는 최소 초(레벨이 오를수록 판이 길어지는 기억 테스트), max_sec: 긴 판을 허락할 때
SCORES = {
    "reaction": {"lo": 100, "hi": 5000, "low": True, "min_sec": 6},   # 5번 평균 ms, 초록까지 최소 1.2초×5
    "typing": {"lo": 1, "hi": 250, "low": False, "min_sec": 5},       # 순 WPM, 코드 한 조각
    "click": {"lo": 1, "hi": 150, "low": False, "min_sec": 5},        # 5초 모드 클릭 수(초당 30번까지)
    "aim": {"lo": 150, "hi": 5000, "low": True, "min_sec": 1.5},      # 10개 모드 과녁당 평균 ms
    "number": {"lo": 1, "hi": 40, "low": False, "min_sec": 3, "per": 3, "max_sec": 3600},  # 기억한 자릿수, 레벨마다 3초+ 보여 준다
    "sequence": {"lo": 1, "hi": 80, "low": False, "min_sec": 0.5, "per": 0.8, "max_sec": 3600},  # 레벨, 레벨마다 깜빡임(0.6초+0.63초×레벨)을 다시 본다
    "verbal": {"lo": 1, "hi": 3000, "low": False, "min_sec": 1, "per": 0.3, "max_sec": 3600},  # 점수, 단어 하나에 한 번 누름
    "chimp": {"lo": 1, "hi": 40, "low": False, "min_sec": 1, "per": 1, "max_sec": 3600},  # 라운드, 숫자를 차례로 누름
}
NICK = re.compile(r"^[가-힣A-Za-z0-9_ ]{1,12}$")
DEVICE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
MAX_BODY = 2048
MAX_TOKENS = 20000
GAME_ID = re.compile(r"^[a-z0-9-]{1,40}$")  # 새 게임은 서버 배포 없이 세도록 목록 대신 모양만 본다
KINDS = ("start", "done", "share")
MAX_EVENT_ROWS = 600  # 하루에 새로 생길 수 있는 (게임, 종류) 줄 수. 아무 이름이나 보내 DB를 불리는 것을 막는다

lock = threading.Lock()
tokens = {}  # token -> (game, issued_at). shortcut: 메모리라 컨테이너를 다시 띄우면 진행 중인 판의 표가 사라진다, 여러 컨테이너로 늘릴 때 DB로


def db():
    con = sqlite3.connect(DB, check_same_thread=False)
    con.execute("""CREATE TABLE IF NOT EXISTS best (
        game TEXT, device TEXT, nick TEXT, err INTEGER, noodle INTEGER, at INTEGER,
        PRIMARY KEY (game, device))""")
    con.execute("""CREATE TABLE IF NOT EXISTS events (
        day TEXT, game TEXT, kind TEXT, n INTEGER, PRIMARY KEY (day, game, kind))""")
    return con


def kst_day(t=None):
    return time.strftime("%Y-%m-%d", time.gmtime((t or time.time()) + 9 * 3600))


def count(body):
    game, kind = body.get("game"), body.get("kind")
    if not isinstance(game, str) or not GAME_ID.match(game) or kind not in KINDS:
        return False
    day = kst_day()
    with lock:
        cur = con.execute("UPDATE events SET n=n+1 WHERE day=? AND game=? AND kind=?", (day, game, kind))
        if not cur.rowcount:
            if con.execute("SELECT COUNT(*) FROM events WHERE day=?", (day,)).fetchone()[0] >= MAX_EVENT_ROWS:
                return False
            con.execute("INSERT INTO events VALUES (?,?,?,1)", (day, game, kind))
        con.commit()
    return True


def stats(days):
    since = kst_day(time.time() - (days - 1) * 86400)
    with lock:
        got = con.execute("SELECT game, kind, SUM(n) FROM events WHERE day>=? GROUP BY game, kind", (since,)).fetchall()
    rows = {}
    for game, kind, n in got:
        rows.setdefault(game, {"game": game, "start": 0, "done": 0, "share": 0})[kind] = n
    return sorted(rows.values(), key=lambda r: -r["done"])


con = None


def issue(game):
    if game not in GAMES and game not in SCORES:
        return None
    t = secrets.token_urlsafe(18)
    with lock:
        if len(tokens) >= MAX_TOKENS:  # 가장 오래된 표부터 버린다
            for k in sorted(tokens, key=lambda k: tokens[k][1])[: MAX_TOKENS // 10]:
                del tokens[k]
        tokens[t] = (game, time.monotonic())
    return t


def submit(body):
    """검사 통과면 (결과 dict, None), 아니면 (None, 거절 이유)."""
    game = body.get("game")
    if game not in GAMES and game not in SCORES:
        return None, "unknown game"
    nick = body.get("nick")  # 사람이 친 칸이라 토큰을 쓰기 전에 본다(다시 고쳐서 올릴 수 있게)
    nick = nick.strip() if isinstance(nick, str) else ""
    if not NICK.match(nick):
        return None, "bad nick"
    with lock:
        got = tokens.pop(body.get("token") or "", None)  # pop: 한 번 쓰면 끝
    if not got or got[0] != game:
        return None, "bad token"
    age = time.monotonic() - got[1]
    cfg = SCORES.get(game, {})
    min_sec = min(MIN_SEC, cfg["min_sec"]) if cfg else MIN_SEC
    if age < min_sec or age > cfg.get("max_sec", MAX_SEC):
        return None, "bad timing"
    device = body.get("device")
    if not isinstance(device, str) or not DEVICE.match(device):
        return None, "bad device"
    if game in SCORES:
        cfg, score = SCORES[game], body.get("score")
        if type(score) is not int or not cfg["lo"] <= score <= cfg["hi"]:
            return None, "bad score"
        if age < min_sec + cfg.get("per", 0) * score:  # 높은 레벨은 그만큼 오래 걸린다
            return None, "bad timing"
        # 정렬 키 err는 작을수록 앞: 큰 값이 이기는 테스트는 음수로 넣는다
        return save(game, device, nick, score if cfg["low"] else -score, 0, {"score": score})
    water, noodle = body.get("water_ml"), body.get("noodle_ms")
    if type(water) is not int or not 0 <= water <= 1500:
        return None, "bad water"
    if type(noodle) is not int or not -60000 <= noodle <= 60000:
        return None, "bad noodle"
    err, noodle = abs(water - GAMES[game]), abs(noodle)
    return save(game, device, nick, err, noodle, {"err": err})


def save(game, device, nick, err, noodle, shown):
    with lock:
        row = con.execute("SELECT err, noodle FROM best WHERE game=? AND device=?", (game, device)).fetchone()
        best = row is None or (err, noodle) < tuple(row)
        if best:
            con.execute("INSERT OR REPLACE INTO best VALUES (?,?,?,?,?,?)", (game, device, nick, err, noodle, int(time.time())))
        else:
            con.execute("UPDATE best SET nick=? WHERE game=? AND device=?", (nick, game, device))
        con.commit()
        total = con.execute("SELECT COUNT(*) FROM best WHERE game=?", (game,)).fetchone()[0]
        # 이번 판 기록 기준 순위(내 최고 기록이 아니어도 이번 판이 몇 등인지)
        better = con.execute("SELECT COUNT(*) FROM best WHERE game=? AND device<>? AND (err<? OR (err=? AND noodle<?))",
                             (game, device, err, err, noodle)).fetchone()[0]
    rank = better + 1
    return {**shown, "rank": rank, "total": total, "top_percent": max(1, -(-rank * 100 // total)), "best": best}, None


def top(game, limit=20):
    with lock:
        rows = con.execute("SELECT nick, err, noodle FROM best WHERE game=? ORDER BY err, noodle, at LIMIT ?",
                           (game, limit)).fetchall()
    if game in SCORES:
        return [{"nick": n, "score": abs(e)} for n, e, _ in rows]
    return [{"nick": n, "err": e, "noodle": d} for n, e, d in rows]


class H(BaseHTTPRequestHandler):
    server_version = "sf-rank"

    def log_message(self, *a):  # nginx가 접근 로그를 남긴다
        pass

    def cors(self):
        o = self.headers.get("Origin")
        if o in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")

    def reply(self, code, obj, cache=False):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "public, max-age=15" if cache else "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "86400")
        self.end_headers()

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/health":
            return self.reply(200, {"ok": True})
        if u.path == "/top":
            game = parse_qs(u.query).get("game", [""])[0]
            if game not in GAMES and game not in SCORES:
                return self.reply(400, {"error": "unknown game"})
            return self.reply(200, {"rows": top(game)}, cache=True)
        if u.path == "/stats":
            d = parse_qs(u.query).get("days", ["7"])[0]
            days = int(d) if d.isdigit() else 0
            if not 1 <= days <= 90:
                return self.reply(400, {"error": "days 1-90"})
            return self.reply(200, {"days": days, "since": kst_day(time.time() - (days - 1) * 86400), "rows": stats(days)}, cache=True)
        self.reply(404, {"error": "not found"})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BODY:
            return self.reply(413, {"error": "body size"})
        try:
            body = json.loads(self.rfile.read(n))
            assert isinstance(body, dict)
        except Exception:
            return self.reply(400, {"error": "bad json"})
        path = urlparse(self.path).path
        if path == "/start":
            t = issue(body.get("game"))
            return self.reply(200, {"token": t}) if t else self.reply(400, {"error": "unknown game"})
        if path == "/submit":
            res, why = submit(body)
            return self.reply(200, res) if res else self.reply(422, {"error": why})
        if path == "/event":
            if not count(body):
                return self.reply(422, {"error": "bad event"})
            self.send_response(204)
            self.cors()
            return self.end_headers()
        self.reply(404, {"error": "not found"})


def main(port=8080):
    global con
    con = db()
    ThreadingHTTPServer(("0.0.0.0", port), H).serve_forever()


if __name__ == "__main__":
    main(int(os.environ.get("PORT", "8080")))
