"""가짜 점수가 막히는지 확인: py -3.10 rank-api/test_server.py"""
import json, os, tempfile, threading, time, unittest, uuid
from urllib.request import Request, urlopen
from urllib.error import HTTPError

os.environ["RANK_DB"] = os.path.join(tempfile.mkdtemp(), "t.db")
os.environ["RANK_MIN_SEC"] = "0.3"
import server  # noqa: E402

server.con = server.db()
srv = server.ThreadingHTTPServer(("127.0.0.1", 0), server.H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}"


def call(path, body=None):
    req = Request(URL + path, data=json.dumps(body).encode() if body is not None else None,
                  headers={"Content-Type": "application/json", "Origin": "https://tools.stackfreeks.com"})
    try:
        with urlopen(req) as r:
            raw = r.read()
            return r.status, json.loads(raw) if raw else None, r.headers
    except HTTPError as e:
        return e.code, json.loads(e.read()), e.headers


def play(**over):
    tok = call("/start", {"game": "ramen"})[1]["token"]
    time.sleep(0.35)
    body = {"token": tok, "game": "ramen", "nick": "렌", "device": str(uuid.uuid4()), "water_ml": 560, "noodle_ms": 1200}
    body.update(over)
    return call("/submit", body)


class T(unittest.TestCase):
    def test_honest_game(self):
        code, res, h = play()
        self.assertEqual(code, 200, res)
        self.assertEqual(res["err"], 10)
        self.assertEqual(h["Access-Control-Allow-Origin"], "https://tools.stackfreeks.com")

    def test_no_token(self):
        self.assertEqual(call("/submit", {"game": "ramen", "nick": "a", "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0})[0], 422)

    def test_reused_token(self):
        tok = call("/start", {"game": "ramen"})[1]["token"]
        time.sleep(0.35)
        b = {"token": tok, "game": "ramen", "nick": "a", "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0}
        self.assertEqual(call("/submit", b)[0], 200)
        self.assertEqual(call("/submit", b)[1]["error"], "bad token")

    def test_too_fast(self):
        tok = call("/start", {"game": "ramen"})[1]["token"]
        r = call("/submit", {"token": tok, "game": "ramen", "nick": "a", "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0})
        self.assertEqual(r[1]["error"], "bad timing")

    def test_bad_values(self):
        for over, why in (({"water_ml": 99999}, "bad water"), ({"water_ml": 550.0}, "bad water"), ({"water_ml": "550"}, "bad water"),
                          ({"noodle_ms": 10**9}, "bad noodle"), ({"nick": "<script>"}, "bad nick"), ({"nick": ""}, "bad nick"),
                          ({"device": "x"}, "bad device"), ({"game": "tetris"}, "unknown game")):
            code, res, _ = play(**over)
            self.assertEqual((code, res["error"]), (422, why), over)

    def test_bad_nick_keeps_token(self):
        tok = call("/start", {"game": "ramen"})[1]["token"]
        time.sleep(0.35)
        b = {"token": tok, "game": "ramen", "nick": "렌😀", "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0}
        self.assertEqual(call("/submit", b)[1]["error"], "bad nick")
        b["nick"] = "렌"
        self.assertEqual(call("/submit", b)[0], 200)  # 닉네임만 고쳐서 같은 판을 올릴 수 있다

    def test_big_body(self):
        self.assertEqual(call("/submit", {"pad": "x" * 5000})[0], 413)

    def test_top_and_best(self):
        dev = str(uuid.uuid4())
        play(device=dev, nick="첫판", water_ml=600)
        code, res, _ = play(device=dev, nick="둘째판", water_ml=551)
        self.assertTrue(res["best"])
        rows = call("/top?game=ramen")[1]["rows"]
        self.assertIn({"nick": "둘째판", "err": 1, "noodle": 1200}, rows)
        self.assertFalse(any(r["nick"] == "첫판" for r in rows))

    def test_score_tests(self):
        def run(game, score, dev=None):
            tok = call("/start", {"game": game})[1]["token"]
            time.sleep(0.35)
            return call("/submit", {"token": tok, "game": game, "nick": "렌", "device": dev or str(uuid.uuid4()), "score": score})
        self.assertEqual(run("reaction", 240)[1]["score"], 240)
        for game, bad in (("reaction", 60), ("reaction", 240.5), ("reaction", "240"), ("typing", 400), ("typing", 0)):
            self.assertEqual(run(game, bad)[1]["error"], "bad score", (game, bad))
        dev = str(uuid.uuid4())
        run("typing", 50, dev)
        code, res, _ = run("typing", 70, dev)  # 타이핑은 큰 값이 이긴다
        self.assertTrue(res["best"])
        self.assertFalse(run("typing", 60, dev)[1]["best"])
        rows = call("/top?game=typing")[1]["rows"]
        self.assertIn({"nick": "렌", "score": 70}, rows)
        self.assertEqual(rows, sorted(rows, key=lambda r: -r["score"]))
        fast = str(uuid.uuid4())
        run("reaction", 180, fast)
        rows = call("/top?game=reaction")[1]["rows"]
        self.assertEqual(rows[0], {"nick": "렌", "score": 180})  # 반응속도는 작은 값이 이긴다

    def test_memory_needs_time(self):
        def run(score):
            tok = call("/start", {"game": "chimp"})[1]["token"]
            time.sleep(0.35)
            return call("/submit", {"token": tok, "game": "chimp", "nick": "렌", "device": str(uuid.uuid4()), "score": score})[1]
        self.assertEqual(run(30)["error"], "bad timing")  # 30라운드를 0.35초에 끝낼 수 없다
        self.assertEqual(run(41)["error"], "bad score")
        server.SCORES["chimp"]["per"] = 0.001
        try:
            self.assertEqual(run(30)["score"], 30)
        finally:
            server.SCORES["chimp"]["per"] = 1

    def test_events(self):
        for kind in ("start", "start", "done", "share"):
            self.assertEqual(call("/event", {"game": "age-guess", "kind": kind})[0], 204)
        for bad in ({"game": "Age Guess", "kind": "start"}, {"game": "ramen", "kind": "view"}, {"game": 1, "kind": "done"}):
            self.assertEqual(call("/event", bad)[0], 422, bad)
        rows = call("/stats?days=7")[1]["rows"]
        self.assertIn({"game": "age-guess", "start": 2, "done": 1, "share": 1}, rows)
        self.assertEqual(call("/stats?days=0")[0], 400)
        self.assertEqual(call("/stats?days=x")[0], 400)

    def test_event_rows_capped(self):
        old = server.MAX_EVENT_ROWS
        server.MAX_EVENT_ROWS = 0
        try:
            self.assertEqual(call("/event", {"game": "spam-name", "kind": "start"})[0], 422)
        finally:
            server.MAX_EVENT_ROWS = old


if __name__ == "__main__":
    unittest.main(verbosity=2)
