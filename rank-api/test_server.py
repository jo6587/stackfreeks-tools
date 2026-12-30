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


def call(path, body=None, origin="https://tools.stackfreeks.com", ua="Mozilla/5.0"):
    req = Request(URL + path, data=json.dumps(body).encode() if body is not None else None,
                  headers={"Content-Type": "application/json", "Origin": origin, "User-Agent": ua})
    try:
        with urlopen(req) as r:
            raw = r.read()
            return r.status, json.loads(raw) if raw else None, r.headers
    except HTTPError as e:
        return e.code, json.loads(e.read()), e.headers


def nk():  # 닉네임은 기기마다 하나라, 테스트마다 겹치지 않는 닉네임을 쓴다
    return "t" + uuid.uuid4().hex[:8]


def play(**over):
    tok = call("/start", {"game": "ramen"})[1]["token"]
    time.sleep(0.35)
    body = {"token": tok, "game": "ramen", "nick": nk(), "device": str(uuid.uuid4()), "water_ml": 560, "noodle_ms": 1200}
    body.update(over)
    return call("/submit", body)


class T(unittest.TestCase):
    def test_honest_game(self):
        code, res, h = play()
        self.assertEqual(code, 200, res)
        self.assertEqual(res["err"], 10)
        self.assertEqual(h["Access-Control-Allow-Origin"], "https://tools.stackfreeks.com")

    def test_no_token(self):
        self.assertEqual(call("/submit", {"game": "ramen", "nick": nk(), "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0})[0], 422)

    def test_reused_token(self):
        tok = call("/start", {"game": "ramen"})[1]["token"]
        time.sleep(0.35)
        b = {"token": tok, "game": "ramen", "nick": nk(), "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0}
        self.assertEqual(call("/submit", b)[0], 200)
        self.assertEqual(call("/submit", b)[1]["error"], "bad token")

    def test_too_fast(self):
        tok = call("/start", {"game": "ramen"})[1]["token"]
        r = call("/submit", {"token": tok, "game": "ramen", "nick": nk(), "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0})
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
        b["nick"] = nk()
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
        names = {}

        def run(game, score, dev=None):
            tok = call("/start", {"game": game})[1]["token"]
            time.sleep(0.35)
            dev = dev or str(uuid.uuid4())
            return call("/submit", {"token": tok, "game": game, "nick": names.setdefault(dev, nk()), "device": dev, "score": score})
        self.assertEqual(run("reaction", 240)[1]["score"], 240)
        for game, bad in (("reaction", 60), ("reaction", 240.5), ("reaction", "240"), ("typing", 400), ("typing", 0)):
            self.assertEqual(run(game, bad)[1]["error"], "bad score", (game, bad))
        dev = str(uuid.uuid4())
        run("typing", 50, dev)
        code, res, _ = run("typing", 70, dev)  # 타이핑은 큰 값이 이긴다
        self.assertTrue(res["best"])
        self.assertFalse(run("typing", 60, dev)[1]["best"])
        rows = call("/top?game=typing")[1]["rows"]
        self.assertIn({"nick": names[dev], "score": 70}, rows)
        self.assertEqual(rows, sorted(rows, key=lambda r: -r["score"]))
        fast = str(uuid.uuid4())
        run("reaction", 180, fast)
        rows = call("/top?game=reaction")[1]["rows"]
        self.assertEqual(rows[0], {"nick": names[fast], "score": 180})  # 반응속도는 작은 값이 이긴다

    def test_memory_needs_time(self):
        def run(score):
            tok = call("/start", {"game": "chimp"})[1]["token"]
            time.sleep(0.35)
            return call("/submit", {"token": tok, "game": "chimp", "nick": nk(), "device": str(uuid.uuid4()), "score": score})[1]
        self.assertEqual(run(30)["error"], "bad timing")  # 30라운드를 0.35초에 끝낼 수 없다
        self.assertEqual(run(41)["error"], "bad score")
        server.SCORES["chimp"]["per"] = 0.001
        try:
            self.assertEqual(run(30)["score"], 30)
        finally:
            server.SCORES["chimp"]["per"] = 1

    def test_snow_stack(self):
        def run(score):
            tok = call("/start", {"game": "snow-stack"})[1]["token"]
            time.sleep(0.35)
            return call("/submit", {"token": tok, "game": "snow-stack", "nick": nk(), "device": str(uuid.uuid4()), "score": score})[1]
        self.assertEqual(run(20)["error"], "bad timing")  # 20단을 0.35초에 쌓을 수 없다
        self.assertEqual(run(0)["error"], "bad score")
        self.assertEqual(run(121)["error"], "bad score")
        server.SCORES["snow-stack"]["per"] = 0.001
        try:
            self.assertEqual(run(20)["score"], 20)
        finally:
            server.SCORES["snow-stack"]["per"] = 0.2
        rows = call("/top?game=snow-stack")[1]["rows"]
        self.assertEqual(rows[0]["score"], 20)  # 단 수는 큰 값이 이긴다

    def test_camp_cat(self):
        def run(score):
            tok = call("/start", {"game": "camp-cat"})[1]["token"]
            time.sleep(0.45)  # 585점에 0.3 + 585×0.0001 = 0.3585초가 필요하다
            return call("/submit", {"token": tok, "game": "camp-cat", "nick": nk(), "device": str(uuid.uuid4()), "score": score})[1]
        self.assertEqual(run(0)["error"], "bad score")
        self.assertEqual(run(601)["error"], "bad score")  # 1초 20점 × 30초를 넘을 수 없다
        self.assertEqual(run(300)["error"], "bad timing")  # 300점을 0.45초에 얻을 수 없다
        cfg = server.SCORES["camp-cat"]
        self.assertLess(cfg["min_sec"] + cfg["per"] * 585, 30)  # 가장 잘한 정직한 판(585점, 30초)은 시간 검사에 안 걸린다
        server.SCORES["camp-cat"] = {**cfg, "per": 0.0001}
        try:
            self.assertEqual(run(300)["score"], 300)
            self.assertEqual(run(585)["rank"], 1)
        finally:
            server.SCORES["camp-cat"] = cfg
        rows = call("/top?game=camp-cat")[1]["rows"]
        self.assertEqual([r["score"] for r in rows], [585, 300])  # 큰 점수가 이긴다

    def test_tent_door(self):
        def run(score):
            tok = call("/start", {"game": "tent-door"})[1]["token"]
            time.sleep(0.35)
            return call("/submit", {"token": tok, "game": "tent-door", "nick": nk(), "device": str(uuid.uuid4()), "score": score})[1]
        self.assertEqual(run(0)["error"], "bad score")
        self.assertEqual(run(311)["error"], "bad score")  # 최고점은 305점
        self.assertEqual(run(200)["error"], "bad timing")  # 200점을 0.35초에 얻을 수 없다
        cfg = server.SCORES["tent-door"]
        self.assertLess(cfg["min_sec"] + cfg["per"] * 305, 40)  # 가장 잘한 정직한 판(305점, 40초)
        self.assertLess(cfg["min_sec"] + cfg["per"] * 21, 14.6)  # 간식을 가장 빨리 다 잃은 정직한 판(많아야 21점, 14.6초)
        server.SCORES["tent-door"] = {**cfg, "min_sec": 0.1, "per": 0.0001}
        try:
            self.assertEqual(run(21)["score"], 21)
            self.assertEqual(run(305)["rank"], 1)
        finally:
            server.SCORES["tent-door"] = cfg
        rows = call("/top?game=tent-door")[1]["rows"]
        self.assertEqual([r["score"] for r in rows], [305, 21])  # 큰 점수가 이긴다

    def test_events(self):
        for kind in ("start", "start", "done", "share"):
            self.assertEqual(call("/event", {"game": "age-guess", "kind": kind})[0], 204)
        for bad in ({"game": "Age Guess", "kind": "start"}, {"game": "ramen", "kind": "view"}, {"game": 1, "kind": "done"}):
            self.assertEqual(call("/event", bad)[0], 422, bad)
        rows = call("/stats?days=7")[1]["rows"]
        self.assertIn({"game": "age-guess", "start": 2, "done": 1, "share": 1}, rows)
        self.assertEqual(call("/stats?days=0")[0], 400)
        self.assertEqual(call("/stats?days=x")[0], 400)

    def test_events_skip_our_tests(self):
        ev = {"game": "own-test", "kind": "done"}
        self.assertEqual(call("/event", ev, origin="http://localhost:5197")[0], 204)  # 미니앱 개발 서버
        for ua in ("Mozilla/5.0 HeadlessChrome/158.0.0.0 Safari/537.36", "Mozilla/5.0 Chrome-Lighthouse"):
            self.assertEqual(call("/event", ev, ua=ua)[0], 204)
        self.assertNotIn("own-test", [r["game"] for r in call("/stats?days=7")[1]["rows"]])
        server.ORIGINS.add("http://127.0.0.1:8801")
        try:
            call("/event", ev, origin="http://127.0.0.1:8801", ua="HeadlessChrome")  # serve_local.py의 자동 시험은 센다
        finally:
            server.ORIGINS.discard("http://127.0.0.1:8801")
        self.assertIn({"game": "own-test", "start": 0, "done": 1, "share": 0}, call("/stats?days=7")[1]["rows"])

    def test_event_rows_capped(self):
        old = server.MAX_EVENT_ROWS
        server.MAX_EVENT_ROWS = 0
        try:
            self.assertEqual(call("/event", {"game": "spam-name", "kind": "start"})[0], 422)
        finally:
            server.MAX_EVENT_ROWS = old

    def test_nick_claim(self):
        a, b, name = str(uuid.uuid4()), str(uuid.uuid4()), nk()
        self.assertEqual(call("/nick", {"nick": name, "device": a})[0], 200)
        self.assertEqual(call("/nick", {"nick": name, "device": a})[0], 200)  # 내 닉네임은 다시 저장해도 된다
        self.assertEqual(call("/nick", {"nick": name.upper(), "device": b})[:2], (409, {"error": "nick taken"}))  # 대소문자만 다른 것도 같다
        self.assertEqual(call("/nick", {"nick": "<x>", "device": b})[0], 422)
        self.assertEqual(play(nick=" " + name, device=b)[1]["error"], "nick taken")  # 랭킹에 올릴 때도 막는다
        self.assertEqual(play(nick=name, device=a)[0], 200)
        self.assertEqual(call("/nick", {"nick": nk(), "device": a})[0], 200)  # a가 다른 닉네임으로 바꾸면
        self.assertEqual(call("/nick", {"nick": name, "device": b})[0], 200)  # 예전 닉네임은 풀린다

    def test_nick_taken_keeps_token(self):
        name = nk()
        call("/nick", {"nick": name, "device": str(uuid.uuid4())})
        tok = call("/start", {"game": "ramen"})[1]["token"]
        time.sleep(0.35)
        b = {"token": tok, "game": "ramen", "nick": name, "device": str(uuid.uuid4()), "water_ml": 550, "noodle_ms": 0}
        self.assertEqual(call("/submit", b)[1]["error"], "nick taken")
        b["nick"] = nk()
        self.assertEqual(call("/submit", b)[0], 200)

    def test_visits(self):
        def hit(path, ua="Mozilla/5.0", ip="1.2.3.4", origin="https://tools.stackfreeks.com"):
            req = Request(URL + "/visit", data=json.dumps({"path": path}).encode(),
                          headers={"Content-Type": "text/plain", "Origin": origin, "User-Agent": ua, "X-Real-IP": ip})
            with urlopen(req) as r:
                return r.status
        p = "/test/v" + uuid.uuid4().hex[:6] + "/"
        for args in ((p,), (p,), (p, "Mozilla/5.0", "5.6.7.8"), (p, "Googlebot/2.1"), (p, "Mozilla/5.0", "9.9.9.9", "https://evil.example"),
                     ("/<script>",), ("nope",)):
            self.assertEqual(hit(*args), 204, args)
        rows = {r["path"]: r for r in call("/visits?days=7")[1]["paths"]}
        self.assertEqual(rows[p], {"path": p, "visitors": 2, "views": 3})  # 봇·남의 사이트·이상한 경로는 안 센다
        self.assertNotIn("/<script>", rows)
        with server.lock:
            self.assertNotIn("1.2.3.4", repr(server.con.execute("SELECT * FROM visits").fetchall()))  # IP는 저장하지 않는다
        self.assertEqual(call("/visits?days=0")[0], 400)


if __name__ == "__main__":
    unittest.main(verbosity=2)
