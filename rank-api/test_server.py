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
            return r.status, json.loads(r.read()), r.headers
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


if __name__ == "__main__":
    unittest.main(verbosity=2)
