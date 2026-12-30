"""StackFreeks 놀이 랭킹 API (표준 라이브러리만, sqlite 한 파일).

  POST /start   {"game":"ramen"}                         -> {"token": "..."}   일회용 시작 표
  POST /submit  {"token","game","nick","device","water_ml","noodle_ms"} -> {"rank","total","top_percent","best"}
  GET  /top?game=ramen                                   -> {"rows":[{"nick","err","noodle"}...]}
  점수 하나짜리 테스트(SCORES, 예: reaction·typing):
  POST /submit  {"token","game","nick","device","score"} -> {"score","rank","total","top_percent","best"}
  GET  /top?game=reaction                                -> {"rows":[{"nick","score"}...]}
  POST /event   {"game":"ramen","kind":"start|done|share"}  -> 204   게임별 하루 판 수(개인정보 없이 숫자만)
  GET  /stats?days=7                                     -> {"days":7,"rows":[{"game","start","done","share"}...]}
  POST /nick    {"nick","device"}                        -> {"ok":true} | 409 nick taken   닉네임 하나는 기기 하나가 쓴다
  POST /visit   {"path":"/test/aim-trainer/ko/"}         -> 204   페이지 접속(날마다 바뀌는 익명 번호, IP는 저장 안 함)
  GET  /visits?days=7                                    -> {"days":[{"day","visitors","views"}],"paths":[{"path","visitors","views"}]}
  GET  /health

점수는 서버가 계산한다(err = |water_ml - 550|). 표 없이·표 재사용·너무 빨리·범위 밖 값은 거절.
요청 수 제한은 nginx(deploy/nginx-rank.conf)가 한다.
"""
import hashlib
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
    # 눈사람 쌓기(/games/snow-stack/ko/): 30초 판에 쌓은 단 수. 규칙(R: 속도 230+12×단, 상한 600)으로 매번 '딱!'을 맞춰도
    # 30초에 99단이라 120에서 자른다. 한 단은 눈덩이가 160 넘게 움직여야 해서 속도 상한에서도 0.25초 넘게 걸린다
    "snow-stack": {"lo": 1, "hi": 120, "low": False, "min_sec": 1, "per": 0.2},
    # 캠프 고양이 쓰다듬기(/games/camp-cat/ko/): 30초 판의 점수. 1초에 얻는 점수는 10~20점(R: LIKE 10 + BONUS 10×골골 게이지)이고
    # 게이지가 다 차는 데 3초가 걸린다. 처음부터 끝까지 좋아하는 곳만 문질러도 3초×평균 15 + 27초×20 = 585점, 상한은 30초×20 = 600점.
    # 판은 늘 30초를 다 쓴다. 585점이면 5 + 585×0.035 = 25.5초라, 표가 4초 늦게 와도 정직한 판은 통과한다
    "camp-cat": {"lo": 1, "hi": 600, "low": False, "min_sec": 5, "per": 0.035},
    # 텐트 문 닫아!(/games/tent-door/ko/): 40초 판의 점수. 손님은 늘 친구 8 + 너구리 10이라(plan) 최고점은
    # 친구 8×10 + 코앞 10×15 + 이어서 덤(1+2+3+4+5×13 = 75) = 305점이고, 310에서 자른다.
    # 305점은 40초를 다 쓴 판이고 6 + 305×0.08 = 30.4초라, 표가 9초 늦게 와도 통과한다.
    # 간식 세 개를 다 잃고 가장 일찍 끝나는 판은 14.6초(셋째 너구리)이고, 그때까지 낼 수 있는 점수는 21점이라 6 + 1.7초만 넘으면 된다
    "tent-door": {"lo": 1, "hi": 310, "low": False, "min_sec": 6, "per": 0.08},
}
NICK = re.compile(r"^[가-힣A-Za-z0-9_ ]{1,12}$")
DEVICE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
MAX_BODY = 2048
MAX_TOKENS = 20000
GAME_ID = re.compile(r"^[a-z0-9-]{1,40}$")  # 새 게임은 서버 배포 없이 세도록 목록 대신 모양만 본다
KINDS = ("start", "done", "share")
MAX_EVENT_ROWS = 600  # 하루에 새로 생길 수 있는 (게임, 종류) 줄 수. 아무 이름이나 보내 DB를 불리는 것을 막는다

PATH = re.compile(r"^/[A-Za-z0-9/_.-]{0,200}$")
BOT = re.compile(r"bot|crawl|spider|slurp|curl|wget|python|httpclient|headless|lighthouse|preview|monitor|uptime|facebookexternalhit|embedly|go-http|java/|okhttp|axios|node-fetch", re.I)
MAX_VISIT_ROWS = 50000  # 하루 (방문자, 경로) 줄 수 상한. 아무 경로나 보내 DB를 불리는 것을 막는다

lock = threading.Lock()
tokens = {}  # token -> (game, issued_at). shortcut: 메모리라 컨테이너를 다시 띄우면 진행 중인 판의 표가 사라진다, 여러 컨테이너로 늘릴 때 DB로


def db():
    con = sqlite3.connect(DB, check_same_thread=False)
    con.execute("""CREATE TABLE IF NOT EXISTS best (
        game TEXT, device TEXT, nick TEXT, err INTEGER, noodle INTEGER, at INTEGER,
        PRIMARY KEY (game, device))""")
    con.execute("""CREATE TABLE IF NOT EXISTS events (
        day TEXT, game TEXT, kind TEXT, n INTEGER, PRIMARY KEY (day, game, kind))""")
    # key: 공백을 빼고 소문자로 바꾼 닉네임("Ren"과 "r e n"은 같은 닉네임)
    con.execute("CREATE TABLE IF NOT EXISTS nicks (key TEXT PRIMARY KEY, device TEXT UNIQUE, at INTEGER)")
    con.execute("""CREATE TABLE IF NOT EXISTS visits (
        day TEXT, visitor TEXT, path TEXT, views INTEGER, PRIMARY KEY (day, visitor, path))""")
    con.execute("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)")
    con.execute("INSERT OR IGNORE INTO meta VALUES ('salt', ?)", (secrets.token_hex(16),))
    con.commit()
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


def nick_key(nick):
    return re.sub(r"\s+", "", nick).lower()


def nick_owner(nick):
    row = con.execute("SELECT device FROM nicks WHERE key=?", (nick_key(nick),)).fetchone()
    return row[0] if row else None


def claim(nick, device):
    """닉네임을 이 기기 것으로. 다른 기기가 쓰고 있으면 False. 기기마다 하나라 예전 닉네임은 놓는다. lock 안에서 부른다."""
    owner = nick_owner(nick)
    if owner and owner != device:
        return False
    con.execute("DELETE FROM nicks WHERE device=?", (device,))
    con.execute("INSERT INTO nicks VALUES (?,?,?)", (nick_key(nick), device, int(time.time())))
    con.commit()
    return True


def nick(body):
    n, device = body.get("nick"), body.get("device")
    n = n.strip() if isinstance(n, str) else ""
    if not NICK.match(n):
        return "bad nick"
    if not isinstance(device, str) or not DEVICE.match(device):
        return "bad device"
    with lock:
        return None if claim(n, device) else "nick taken"


def visit(body, ip, ua):
    path = body.get("path")
    if not isinstance(path, str) or not PATH.match(path) or not ua or BOT.search(ua):
        return False
    day = kst_day()
    with lock:
        salt = con.execute("SELECT v FROM meta WHERE k='salt'").fetchone()[0]
        # 날마다 바뀌는 해시라 IP로 되돌릴 수 없고, 어제와 오늘의 같은 사람도 이어 붙지 않는다(스택프릭스 visits.ts와 같은 방식)
        who = hashlib.sha256(f"{day}|{ip}|{ua}|{salt}".encode()).hexdigest()[:32]
        cur = con.execute("UPDATE visits SET views=views+1 WHERE day=? AND visitor=? AND path=?", (day, who, path))
        if not cur.rowcount:
            if con.execute("SELECT COUNT(*) FROM visits WHERE day=?", (day,)).fetchone()[0] >= MAX_VISIT_ROWS:
                return False
            con.execute("INSERT INTO visits VALUES (?,?,?,1)", (day, who, path))
        con.commit()
    return True


def visits(days):
    since = kst_day(time.time() - (days - 1) * 86400)
    with lock:
        by_day = con.execute("SELECT day, COUNT(DISTINCT visitor), SUM(views) FROM visits WHERE day>=? GROUP BY day ORDER BY day",
                             (since,)).fetchall()
        by_path = con.execute("SELECT path, COUNT(DISTINCT visitor), SUM(views) FROM visits WHERE day>=? GROUP BY path "
                              "ORDER BY 2 DESC, 3 DESC LIMIT 50", (since,)).fetchall()
    return {"days": [{"day": d, "visitors": v, "views": n} for d, v, n in by_day],
            "paths": [{"path": p, "visitors": v, "views": n} for p, v, n in by_path]}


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
    device = body.get("device")
    if not isinstance(device, str) or not DEVICE.match(device):
        return None, "bad device"
    with lock:
        if nick_owner(nick) not in (None, device):  # 남의 닉네임이면 판(토큰)은 남겨 두고 닉네임만 바꾸게 한다
            return None, "nick taken"
        got = tokens.pop(body.get("token") or "", None)  # pop: 한 번 쓰면 끝
    if not got or got[0] != game:
        return None, "bad token"
    age = time.monotonic() - got[1]
    cfg = SCORES.get(game, {})
    min_sec = min(MIN_SEC, cfg["min_sec"]) if cfg else MIN_SEC
    if age < min_sec or age > cfg.get("max_sec", MAX_SEC):
        return None, "bad timing"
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
        if not claim(nick, device):  # 위에서 본 뒤 그 사이에 남이 가져간 경우
            return None, "nick taken"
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
        if u.path == "/visits":
            d = parse_qs(u.query).get("days", ["7"])[0]
            days = int(d) if d.isdigit() else 0
            if not 1 <= days <= 90:
                return self.reply(400, {"error": "days 1-90"})
            return self.reply(200, visits(days), cache=True)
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
        if path == "/nick":
            why = nick(body)
            return self.reply(409 if why == "nick taken" else 422, {"error": why}) if why else self.reply(200, {"ok": True})
        if path == "/visit":
            # 다른 사이트가 보낸 신호는 세지 않는다. IP는 nginx가 X-Real-IP로 넘긴다(해시에만 쓰고 저장하지 않는다)
            if self.headers.get("Origin") in ORIGINS:
                visit(body, self.headers.get("X-Real-IP") or self.client_address[0], self.headers.get("User-Agent") or "")
            self.send_response(204)
            self.cors()
            return self.end_headers()
        if path == "/event":
            # 우리 시험이 판 수로 섞이지 않게 한다(2026-12-22 하루에 미니앱 시험 42판이 세어졌다). 로컬 서버(127.0.0.1)에서는 자동 시험도 센다
            o = self.headers.get("Origin") or ""
            real = o in ORIGINS and (o.startswith("http://127.0.0.1") or not BOT.search(self.headers.get("User-Agent") or ""))
            if real and not count(body):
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
