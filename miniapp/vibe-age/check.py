"""미니앱 검사: 웹과 결과 비교, 뒤로가기, 광고 성공/실패, 빌드 결과물에 남으면 안 되는 문자열.
먼저 npm run build. 그다음: py -3.10 check.py [캡처 폴더]
"""
import io, os, re, shutil, subprocess, sys, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
WEB, DEV, PROD = "http://localhost:5197", "http://localhost:5199", "http://localhost:5198"
CASES = {  # test/vibe-age/README.md의 검증용 답
    12: "111234423231", 19: "133231414121", 22: "412113443132", 28: "412233113124",
    37: "141411334443", 51: "323111121421", 61: "322432332311", 68: "323433441411",
}
FIELDS = ["resAge", "resName", "resLine", "resDesc", "resTip", "resMatch"]
BANNED = ["stackfreeks", "vultr", "googletagmanager", "adsbygoogle", "googlesyndication", "cloudflareinsights", "fonts.googleapis",
          "<iframe", "eval(", "new Function", "navigator.share", "@apps-in-toss/devtools", "forceNoFill", "/games/", "/tools/"]
fails = []


def ok(name, cond, info=""):
    print(("통과 " if cond else "실패 ") + name, info)
    if not cond:
        fails.append(name)


def play(page, picks):
    page.click("#startBtn")
    for i, n in enumerate(picks, 1):
        page.wait_for_function("t => document.querySelector('#qProgress').textContent.startsWith(t + ' /')", arg=str(i))
        page.locator("#qOpts button").nth(int(n) - 1).click()
    page.wait_for_selector("#result:not([hidden])")
    return {f: page.locator("#" + f).inner_text().strip() for f in FIELDS}


def shot(page, name, full=False):
    if SHOTS:
        page.wait_for_timeout(400)
        page.screenshot(path=str(SHOTS / name), full_page=full)


def check_bundle():
    text = "\n".join(p.read_text("utf8") for p in (HERE / "dist").rglob("*") if p.suffix in (".js", ".css", ".html"))
    for w in BANNED:
        ok(f"결과물에 '{w}' 없음", w.lower() not in text.lower())
    urls = sorted(set(re.findall(r"https?://[^\s\"'`)<>\\]+", text)))
    ok("결과물에 외부 주소 없음", not urls, urls)
    ait = next(HERE.glob("*.ait")).read_bytes()
    files = zipfile.ZipFile(io.BytesIO(ait[ait.find(b"PK\x03\x04"):]))
    # orig_filename: 파이썬이 역슬래시를 바꾸기 전의 이름
    ok(".ait 안 파일 경로에 역슬래시 없음", not any("\\" in f.orig_filename for f in files.infolist()))
    ok(".ait 안 파일이 dist와 같음", all(files.read("sources/" + p.relative_to(HERE / "dist").as_posix()) == p.read_bytes()
                                  for p in (HERE / "dist").rglob("*") if p.is_file()))
    size = sum(p.stat().st_size for p in (HERE / "dist").rglob("*") if p.is_file())
    ok("압축 푼 크기 100MB 이하", size < 100e6, f"{size / 1e6:.1f}MB")


def open_page(browser, url, init=None, stub=None):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.errors, page.hosts = [], set()
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.on("request", lambda r: page.hosts.add(r.url.split("/")[2]) if r.url.startswith("http") else None)
    if init:
        page.add_init_script(init)
    if stub:  # 앱 코드의 광고 호출만 바꿔 예외·무응답을 만든다
        def patch(route):
            body = route.fetch().text()
            assert stub[0] in body, stub[0]
            route.fulfill(body=body.replace(*stub), content_type="text/javascript")
        page.route(re.compile(r"/main\.js"), patch)
    page.goto(url)
    page.wait_for_selector("#startBtn")
    return page


def run(part):
    """묶음마다 브라우저를 따로 띄워 동시에 돌린다."""
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME)
        try:
            part(browser, lambda *a, **k: open_page(browser, *a, **k))
        finally:
            browser.close()


def same_as_web(browser, open_):
    # 1) 웹과 같은 답 → 같은 결과 (웹 원본을 직접 열어 비교)
    web, app = open_(WEB + "/test/vibe-age/ko/"), open_(PROD)
    for age, picks in CASES.items():
        a, b = play(web, picks), play(app, picks)
        ok(f"{age}살 결과가 웹과 같음", a == b and b["resAge"] == f"{age}살", b["resName"] if a == b else (a, b))
        web.reload(); app.reload()
    ok("빌드본: 토스 밖에서 광고 미지원이어도 오류 없음", not app.errors, app.errors)
    play(app, CASES[37])
    ok("빌드본: 광고 미지원 → 결과만 보이고 광고 자리 없음", app.locator("#ad").is_hidden())
    ok("빌드본: 다른 서버로 가는 요청 없음", app.hosts == {"localhost:5198"}, app.hosts)
    ok("빌드본: 링크(a)·iframe 없음", app.locator("a, iframe").count() == 0)
    bad = app.evaluate("""() => [...document.querySelectorAll('#result *')].filter(e => e.children.length === 0 && e.textContent.trim()
        && parseFloat(getComputedStyle(e).fontSize) < 12).length""")
    ok("12px보다 작은 글자 없음", bad == 0)
    ok("가로로 넘치지 않음", app.evaluate("document.documentElement.scrollWidth <= innerWidth"))


def slow_network(browser, open_):
    # 2) 느린 망(1.6Mbps, 지연 150ms) + 느린 CPU(4배)에서 첫 화면
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
    slow = ctx.new_page()
    cdp = ctx.new_cdp_session(slow)
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 200_000, "uploadThroughput": 90_000})
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    t = time.time()
    slow.goto(PROD, wait_until="commit")
    slow.wait_for_function("document.querySelector('#startBtn')?.textContent && document.querySelector('#ren').complete")
    ok("느린 망에서 첫 화면 10초 안", time.time() - t < 10, f"{time.time() - t:.1f}초")


def back_button(browser, open_):
    # 3) 뒤로가기 (목 SDK)
    page = open_(DEV)
    back = "window.__ait.trigger('backEvent')"
    page.click("#startBtn")
    page.locator("#qOpts button").first.click()
    page.locator("#qOpts button").first.click()
    page.evaluate(back)
    ok("뒤로가기: 3번 → 2번 문항", page.inner_text("#qProgress") == "2 / 12", page.inner_text("#qProgress"))
    page.evaluate(back); page.evaluate(back)
    ok("뒤로가기: 1번 문항 → 첫 화면", page.is_visible("#intro"))
    ok("뒤로가기 뒤 다시 풀어도 결과가 맞음", play(page, CASES[28])["resAge"] == "28살")
    page.evaluate(back)
    ok("뒤로가기: 결과 → 첫 화면, 광고 치움", page.is_visible("#intro") and page.locator("#ad > *").count() == 0)


def ad_success(browser, open_):
    # 4) 광고 성공
    page = open_(DEV)
    shot(page, "1-first.png")
    page.click("#startBtn"); shot(page, "2-question.png"); page.reload()
    r = play(page, CASES[37])
    page.wait_for_timeout(500)
    ok("광고 성공: 결과와 배너 1개", r["resAge"] == "37살" and page.locator("#ad > *").count() == 1)
    gap = page.evaluate("document.querySelector('#ad').getBoundingClientRect().top - document.querySelector('#againBtn').getBoundingClientRect().bottom")
    ok("광고가 버튼과 떨어져 있음", gap >= 24, f"{gap:.0f}px")
    shot(page, "3-result-ad-ok.png", True)
    page.click("#againBtn")
    ok("다시 하기: 광고 치움", page.locator("#ad > *").count() == 0)


def ad_failures(browser, open_):
    # 5) 광고 실패들
    def failed(name, page, file=None):
        r = play(page, CASES[37])
        page.wait_for_timeout(500)
        ok(f"광고 {name}: 결과 전부 보임, 자리 없음", all(r.values()) and r["resAge"] == "37살" and page.locator("#ad").is_hidden() and page.is_visible("#againBtn"))
        ok(f"광고 {name}: 처리 안 된 오류 없음", not page.errors, page.errors)
        if file:
            shot(page, file, True)

    page = open_(DEV)
    page.evaluate("window.__ait.patch('ads', { forceNoFill: true })")
    failed("물량 없음(onNoFill)", page, "4-result-ad-fail.png")
    failed("준비 실패(onInitializationFailed)", open_(DEV, stub=("Ads.initializeBanner({", "((o) => o.callbacks.onInitializationFailed(new Error('시험')))({")))
    failed("표시 실패(onAdFailedToRender)", open_(DEV, stub=("Ads.attachBanner(", "((i, el, o) => { el.textContent = 'x'; setTimeout(() => o.callbacks.onAdFailedToRender({}), 100); return { destroy() {} }; })(")))
    failed("붙일 때 예외", open_(DEV, stub=("Ads.attachBanner(", "(() => { throw new Error('시험'); })(")))
    failed("무응답", open_(DEV, stub=("Ads.initializeBanner({", "(() => {})({")))
    failed("지원 확인에서 예외", open_(DEV, stub=("Ads.initializeBanner.isSupported()", "(() => { throw new Error('시험'); })()")))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
    check_bundle()
    os.environ["AIT_NO_PANEL"] = "1"  # 캡처에 개발용 버튼이 안 나오게
    vite = [shutil.which("node"), str(HERE / "node_modules/vite/bin/vite.js")]
    servers = [
        subprocess.Popen([sys.executable, "-m", "http.server", "5197", "-d", str(ROOT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL),
        subprocess.Popen(vite + ["preview", "--port", "5198", "--strictPort"], cwd=HERE, stdout=subprocess.DEVNULL),
        subprocess.Popen(vite + ["--port", "5199", "--strictPort"], cwd=HERE, stdout=subprocess.DEVNULL),
    ]
    try:
        for u in (WEB, DEV, PROD):
            for _ in range(50):
                try:
                    urllib.request.urlopen(u); break
                except OSError:
                    time.sleep(0.2)
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(run, [same_as_web, back_button, ad_success, ad_failures]))
        run(slow_network)  # 시간을 재는 검사는 혼자 돌린다
    finally:
        for s in servers:
            s.kill()
    print("실패:", fails) if fails else print("모두 통과")
    sys.exit(bool(fails))
