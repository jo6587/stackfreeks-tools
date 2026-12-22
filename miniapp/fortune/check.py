"""미니앱 검사: 처음부터 끝까지 실제로 눌러 보고, 날짜·저장·입력·네트워크·결과물을 확인한다.
먼저 npm run build. 그다음: py -3.10 check.py [캡처 폴더]
"""
import datetime as dt
import io, json, os, re, shutil, subprocess, sys, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
DEV, PROD = "http://localhost:5199", "http://localhost:5198"
KST = dt.timezone(dt.timedelta(hours=9))
# 빌드 결과물에 있으면 안 되는 문자열: 광고·분석·다른 서버·옛 결제
BANNED = ["stackfreeks", "vultr", "googletagmanager", "adsbygoogle", "googlesyndication", "cloudflareinsights", "fonts.googleapis",
          "<iframe", "eval(", "new Function", "navigator.share", "@apps-in-toss/devtools", "sendBeacon", "XMLHttpRequest", "WebSocket",
          "공기밥", "사잣밥", "추천인", "열람불가", "봉한 칸", "유료", "사망 시기", "죽는 날", "죽을 나이", "수명은", "매수하세요", "종목 추천"]
BROKEN = re.compile(r"undefined|\bnull\b|NaN|\[object|\{\w+\}")
# SDK 묶음 파일에는 광고·결제 함수가 원래 들어 있어서, 우리 코드가 가져다 쓰는지로 확인한다
SDK_USED = {"graniteEvent", "Storage", "getTossShareLink", "share", "Analytics"}
EVENTS = ("fortune_first_result", "saju_finished", "share_done")
fails = []


def ok(name, cond, info=""):
    print(("통과 " if cond else "실패 ") + name, info, flush=True)
    if not cond:
        fails.append(name)


def ganji(d):
    """율리우스일로 따로 센 일진. 앱의 계산과 견주는 용도"""
    i = (d.toordinal() + 1721425 + 49) % 60
    return "甲乙丙丁戊己庚辛壬癸"[i % 10] + "子丑寅卯辰巳午未申酉戌亥"[i % 12]


GAN = dict(zip("甲乙丙丁戊己庚辛壬癸", "갑을병정무기경신임계"))
JI = dict(zip("子丑寅卯辰巳午未申酉戌亥", "자축인묘진사오미신유술해"))
ko = lambda g: GAN[g[0]] + JI[g[1]]


def check_bundle(browser=None):
    files = [p for p in (HERE / "dist").rglob("*") if p.is_file()]
    text = "\n".join(p.read_text("utf8") for p in files if p.suffix in (".js", ".css", ".html"))
    found = [w for w in BANNED if w.lower() in text.lower()]
    ok(f"결과물에 금지 문자열 {len(BANNED)}개 없음", not found, found)
    src = "\n".join(p.read_text("utf8") for p in (HERE / "src").rglob("*.js*") if p.suffix in (".js", ".jsx"))
    used = {n.strip() for g in re.findall(r"import \{([^}]+)\} from '@apps-in-toss/web-framework'", src) for n in g.split(",")}
    ok("SDK에서 쓰는 것은 뒤로가기·저장·공유·기록뿐(광고·결제·로그인 없음)", used == SDK_USED and src.count("@apps-in-toss/") == src.count("from '@apps-in-toss/web-framework'"), sorted(used))
    # Analytics는 가져오기 한 번, Analytics.log 부르기 한 번만. 자동으로 화면·클릭을 남기는 다른 기능은 막는다
    code = re.sub(r"//[^\n]*|/\*.*?\*/", "", src, flags=re.S)
    ok("Analytics에서는 log만, 한 곳에서만 부름", re.findall(r"\bAnalytics\b\s*(\W\s*\w*)", code) == ["} from", ".log"] and "eventLog" not in code, re.findall(r"\bAnalytics\b\s*(\W\s*\w*)", code))
    urls = sorted(set(re.findall(r"https?://[^\s\"'`)<>\\]+", text)))
    # 리액트의 오류 안내 주소와 SVG 이름공간은 글자일 뿐 요청하지 않는다(요청 0건은 아래에서 따로 잰다)
    urls = [u for u in urls if not re.match(r"https?://(www\.w3\.org|react\.dev)/", u)]
    ok("결과물에 외부 주소 없음", not urls, urls)
    ait = next(HERE.glob("*.ait")).read_bytes()
    z = zipfile.ZipFile(io.BytesIO(ait[ait.find(b"PK\x03\x04"):]))
    ok(".ait 안 파일 경로에 역슬래시 없음", not any("\\" in f.orig_filename for f in z.infolist()))
    ok(".ait 안 파일이 dist와 같음", all(z.read("sources/" + p.relative_to(HERE / "dist").as_posix()) == p.read_bytes() for p in files))
    packed = "\n".join(z.read(f).decode("utf8", "ignore") for f in z.infolist() if f.filename.endswith(".js"))
    want = [*EVENTS, "명부과 사람들", HELLO, SECRET, *[s[2] for s in STAFF]]
    ok(".ait 안에 등장인물 소개와 이벤트 3개가 모두 있음", all(w in packed for w in want) and any("boss-silhouette" in f.filename for f in z.infolist()), [w for w in want if w not in packed])
    size = sum(f.file_size for f in z.infolist())
    ok(".ait 압축 푼 크기 100MB 이하", size < 100e6, f"{size / 1e6:.2f}MB (.ait {len(ait) / 1e6:.2f}MB, 파일 {len(z.infolist())}개)")


def new_page(browser, url=PROD, tz="Asia/Seoul", now=None, init=None, seed=None, motion="reduce", wait="h1"):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, timezone_id=tz, reduced_motion=motion)
    page = ctx.new_page()
    page.set_default_timeout(8000)
    page.errors, page.reqs = [], []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    ctx.on("request", lambda r: page.reqs.append((r.method, r.url)))
    if now:
        page.clock.install(time=now)
    if seed:
        page.add_init_script(f"localStorage.setItem('fortune.me', {json.dumps(json.dumps(seed) if isinstance(seed, dict) else seed)})")
    if init:
        page.add_init_script(init)
    page.goto(url)
    if wait:
        page.wait_for_selector(wait)
    return page


def shot(page, name, full=False):
    if SHOTS:
        page.wait_for_timeout(450)
        page.screenshot(path=str(SHOTS / name), full_page=full)


def fill(page, name="테스트", gender="여자예요", year="1995", month="5", day="5", cal=None, leap=False, sijin="모름"):
    page.fill("input[aria-label='이름 또는 별명']", name)
    page.click("button:text-is('다음')")
    page.click(f"button:text-is('{gender}')")
    if cal:
        page.click(f"label:has-text('{cal}')")
    if leap:
        page.click("label:has-text('윤달')")
    page.fill("input[aria-label='태어난 해']", year)
    page.select_option("select[aria-label='월']", month)
    page.select_option("select[aria-label='일']", day)
    page.click("button:text-is('다음')")
    if sijin:
        page.click(f"button:text-is('{sijin}')" if sijin == "모름" else f"button:has-text('{sijin}')")


def small_text(page):
    return page.evaluate("""() => [...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
        && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.slice(0, 20))""")


def wide(page):
    return page.evaluate("document.documentElement.scrollWidth > innerWidth")


ME = {"name": "테스트", "input": {"year": 1995, "month": 5, "day": 5, "hour": None, "minute": 0, "calendar": "solar", "leap": False, "gender": "F"}}
OPEN = dt.datetime(2026, 12, 22, 21, 0, tzinfo=KST)


def journey(browser):
    """1) 빌드본: 첫 입력 → 오늘 → 다음 날 재방문 → 대화형 끝까지. 요청도 모두 적는다"""
    page = new_page(browser, now=OPEN, motion="no-preference")
    page.wait_for_function("[...document.images].every(i => i.complete)")
    shot(page, "1-first.png")
    shot(page, "1-first-full.png", True)
    ok("첫 화면: 넣기 전에도 띠별 운세를 고를 수 있음", page.locator("[data-today]").count() == 0 and page.locator("button:text-is('쥐')").count() == 1)
    page.click("text=내 오늘의 운세 보기")
    fill(page, name="홍두깨")
    page.click("button:text-is('오늘의 운세 보기')")
    page.clock.run_for(2500)
    page.wait_for_selector("[data-today]")
    first = page.inner_text("[data-today]")
    ok("오늘 운세가 나옴", len(first) > 60 and "병신일주" in page.content())
    shot(page, "2-today.png")
    shot(page, "2-today-full.png", True)
    saved = page.evaluate("Object.entries(localStorage)")
    # 다음 날 다시 열기: 같은 저장소, 하루 뒤 시각
    nxt = page.context.new_page()
    nxt.clock.install(time=OPEN + dt.timedelta(days=1))
    nxt.goto(PROD)
    nxt.wait_for_selector("[data-today]")
    ok("다음 날 재방문: 입력 없이 새 운세", nxt.get_attribute("[data-day]", "data-day") == "2026-12-23" and nxt.inner_text("[data-today]") != first and nxt.locator("[data-step]").count() == 0)
    ok("저장은 이 기기의 한 칸뿐", [k for k, _ in saved] == ["fortune.me"], [k for k, _ in saved])
    nxt.close()
    # 대화형 풀이: 건너뛰지 않고 한 줄씩 끝까지 누른다
    page.click("[data-menu=saju]")
    titles, lines, bad = [], 0, []
    while True:
        title = page.get_attribute("[data-page]", "data-page")
        titles.append(title)
        while page.locator("[data-talk]").count():
            page.clock.run_for(4000)
            if title == "타고난 성격" and page.locator("[data-tap] >> text=차사 이승재").count():
                shot(page, "3-saju-talk.png")
            page.click("[data-tap]")
            page.clock.run_for(50)
            lines += 1
        if len(page.inner_text("[data-body]")) < 60:
            bad.append(title)
        bad += small_text(page)
        if wide(page):
            bad.append(title + " 가로 넘침")
        if title == "타고난 성격":
            shot(page, "4-saju-middle.png")
        if not page.locator("button:text-is('다음 장')").count():
            break
        page.click("button:text-is('다음 장')")
    shot(page, "5-saju-last.png")
    ok("전체 사주: 대사를 한 줄씩 넘겨 마지막 장까지", titles[-1] == "마지막 장" and len(titles) >= 16 and not bad, f"{len(titles)}장, 대사 {lines}줄 {bad}")
    card = page.inner_text("[data-body] section >> nth=0")
    ok("결과 카드에 이름·생년월일·여덟 글자 없음", "홍두깨" not in card and "1995" not in card and not re.search("[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]", card))
    page.click("button:text-is('오늘의 운세로')")
    page.wait_for_selector("[data-menu]")
    ok("끝에서 첫 화면으로", True)
    page.clock.run_for(5000)
    hosts = {u.split("/")[2] for _, u in page.reqs if u.startswith("http")}
    ok("네트워크: 앱 파일만 받고 다른 서버 요청 0건", hosts == {"localhost:5198"} and all(m == "GET" for m, _ in page.reqs), f"요청 {len(page.reqs)}건 {hosts}")
    ok("네트워크: 주소에 쿼리·이름·생년 없음", not any("?" in u or "1995" in u or "%ED" in u for _, u in page.reqs) and page.url == PROD + "/")
    ok("오류 없음, 링크·iframe 없음", not page.errors and page.locator("a, iframe").count() == 0, page.errors)


def midnight(browser):
    """2) 자정과 해 바뀜. 기기 시간대가 달라도 한국 날짜로"""
    d1, d2 = dt.date(2026, 12, 31), dt.date(2027, 1, 1)
    seen = {}
    for tz in ("Asia/Seoul", "America/Los_Angeles", "Pacific/Kiritimati"):
        page = new_page(browser, tz=tz, now=dt.datetime(2026, 12, 31, 23, 59, 30, tzinfo=KST), seed=ME)
        a = (page.get_attribute("[data-day]", "data-day"), page.inner_text("[data-today]"), page.inner_text("header"), page.inner_text("[data-menu=newyear]"))
        page.clock.run_for(25000)
        still = page.get_attribute("[data-day]", "data-day")
        page.clock.run_for(8000)
        b = (page.get_attribute("[data-day]", "data-day"), page.inner_text("[data-today]"), page.inner_text("header"), page.inner_text("[data-menu=newyear]"))
        ok(f"{tz}: 켜 둔 채 한국 자정을 넘기면 바뀜", a[0] == still == "2026-12-31" and b[0] == "2027-01-01" and a[1] != b[1], f"{a[0]} → {b[0]}")
        ok(f"{tz}: 일진이 따로 센 값과 같음", ganji(d1) in a[2] and ganji(d2) in b[2], f"{ganji(d1)} → {ganji(d2)}")
        ok(f"{tz}: 해가 바뀌면 '내년' → '올해'", "내년" in a[3] and "올해" in b[3] and "1월 1일 금요일" in b[2])
        seen[tz] = (a, b)
        page.click("[data-menu=newyear]")
        ok(f"{tz}: 2027년에는 연도 안내가 사라짐", "2027년 풀이예요" not in page.inner_text("main") and "올해" not in page.inner_text("h1"))
        page.context.close()
    ok("세 시간대의 운세가 모두 같음", len({str(v) for v in seen.values()}) == 1)
    # 다른 화면에서 자정을 넘겨도 멈추지 않는다
    page = new_page(browser, now=dt.datetime(2026, 12, 31, 23, 59, 50, tzinfo=KST), seed=ME)
    page.click("[data-menu=money]")
    page.clock.run_for(15000)
    ok("돈 달력을 켜 둔 채 해를 넘기면 2027년 1월", "2027년 1월" in page.inner_text("main") and "다음 달 · 2월" in page.inner_text("main") and not page.errors)
    # 휴대폰이 잠들어 타이머가 안 돌았을 때: 돌아오는 순간 다시 센다
    page = new_page(browser, now=OPEN, seed=ME)
    page.clock.set_fixed_time(OPEN + dt.timedelta(days=3))
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    page.wait_for_selector("[data-day='2026-12-25']")
    ok("며칠 뒤 앱으로 돌아오면 그날 운세", True)
    page = new_page(browser, now=dt.datetime(2028, 3, 1, 9, 0, tzinfo=KST), seed=ME)
    ok("2028년에도 화면이 뜸", ganji(dt.date(2028, 3, 1)) in page.inner_text("header") and not re.search("내년|올해", page.inner_text("[data-menu=newyear]")) and not page.errors)


def inputs(browser):
    """3) 음력·윤달·시간 모름·잘못된 날짜"""
    # 음력 → 양력은 한국천문연구원 음양력 표의 값
    for name, args, solar in [
        ("음력", dict(year="1995", month="8", day="1", cal="음력"), dt.date(1995, 8, 26)),
        ("윤달", dict(year="1995", month="8", day="1", cal="음력", leap=True), dt.date(1995, 9, 25)),
        ("양력", dict(year="2000", month="2", day="29"), dt.date(2000, 2, 29)),
    ]:
        page = new_page(browser, now=OPEN)
        page.click("text=내 오늘의 운세 보기")
        fill(page, **args)
        page.click("button:text-is('오늘의 운세 보기')")
        page.clock.run_for(2500)
        page.wait_for_selector("[data-today]")
        ok(f"{name} 입력: 일주가 따로 센 값과 같음", ko(ganji(solar)) + "일주" in page.inner_text("main"), f"{solar} {ko(ganji(solar))}일주")
        page.reload()
        page.wait_for_selector("[data-today]")
        info = page.inner_text("section[aria-label='내 정보']")
        ok(f"{name} 입력: 다시 열어도 그대로, 시간 모름", "태어난 시 모름" in info and ("윤달" in info) == bool(args.get("leap")), info.split("\n")[2 if "\n\n" in info else 1])
        page.context.close()
    for name, args, msg in [
        ("없는 윤달", dict(year="1995", month="5", day="1", cal="음력", leap=True), "달력에 없는"), ("양력 2월 30일", dict(month="2", day="30"), "달력에 없는"),
        ("앞날", dict(year="2026", month="12", day="23"), "아직 오지 않은"), ("1899년", dict(year="1899"), "1900년부터"), ("빈칸", dict(year=""), "1900년부터"),
    ]:
        page = new_page(browser, now=OPEN)
        page.click("text=내 오늘의 운세 보기")
        fill(page, sijin=None, **args)
        ok(f"{name}: 넘어가지 않고 이유를 알려 줌", msg in page.inner_text("[role=alert]") and page.get_attribute("[data-step]", "data-step") == "2")
        page.context.close()


def storage(browser):
    """4) 저장: 고치기·지우기·저장 안 하기·깨진 값·저장소 고장"""
    page = new_page(browser, now=OPEN, wait="h1")
    page.click("text=내 오늘의 운세 보기")
    fill(page)
    page.click("button[aria-label='성별 고치기']")
    page.click("button:text-is('남자예요')")
    ok("확인 화면에서 한 칸만 고치기", "남자" in page.inner_text("dl") and page.get_attribute("[data-step]", "data-step") == "4")
    page.click("button:text-is('오늘의 운세 보기')")
    page.clock.run_for(2500)
    page.click("section[aria-label='내 정보'] >> button:text-is('고치기')")
    page.click("button[aria-label='생년월일 고치기']")
    page.select_option("select[aria-label='일']", "6")
    page.click("button:text-is('다음')")
    page.click("button:text-is('이대로 저장하기')")
    page.clock.run_for(2500)
    page.wait_for_selector("[data-today]")
    page.reload()
    page.wait_for_selector("[data-today]")
    ok("고친 생년월일이 다시 열어도 남음", ko(ganji(dt.date(1995, 5, 6))) + "일주" in page.inner_text("main"))
    page.click("text=내 정보 지우기")
    page.click("button:text-is('지우기')")
    page.wait_for_selector("text=내 오늘의 운세 보기")
    page.reload()
    page.wait_for_selector("text=내 오늘의 운세 보기")
    ok("지우면 기기에 아무것도 안 남음", page.evaluate("localStorage.length") == 0)
    page.click("text=내 오늘의 운세 보기")
    fill(page)
    page.click("text=이 기기에 저장하고")
    page.click("button:text-is('오늘의 운세 보기')")
    page.clock.run_for(2500)
    page.wait_for_selector("[data-today]")
    ok("저장 안 하기: 운세는 나오고 저장은 안 됨", page.evaluate("localStorage.length") == 0 and "저장하지 않았어요" in page.inner_text("main"))
    broken = ["", "{", "null", "[]", "123", '{"name":"가"}', '{"name":"가","input":{}}', json.dumps({**ME, "input": {**ME["input"], "month": 13}}),
              json.dumps({**ME, "input": {**ME["input"], "year": "1995"}}), json.dumps({**ME, "name": {"a": 1}}), json.dumps({**ME, "input": {**ME["input"], "hour": 99}})]
    bad = []
    for v in broken:
        page = new_page(browser, seed=v)
        if page.locator("text=내 오늘의 운세 보기").count() != 1 or page.errors:
            bad.append(v)
        page.context.close()
    ok(f"깨진 저장값 {len(broken)}가지: 첫 화면이 뜸", not bad, bad)
    for name, init in [
        ("예외", "for (const k of ['getItem','setItem','removeItem']) Storage.prototype[k] = () => { throw new Error('시험') }"),
        ("접근 금지", "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('시험', 'SecurityError') } })"),
    ]:
        page = new_page(browser, init=init)
        page.click("text=내 오늘의 운세 보기")
        fill(page)
        page.click("button:text-is('오늘의 운세 보기')")
        page.wait_for_selector("[data-today]")
        page.wait_for_selector("text=저장하지 않았어요")
        page.click("[data-menu=saju]")
        page.wait_for_selector("[data-page]")
        ok(f"저장소 {name}: 운세와 전체 사주가 열리고 저장 안 됐다고 알림", not page.errors, page.errors)
        page.context.close()
    # 토스 저장소가 대답하지 않을 때(목 SDK를 멈추게 바꿈)
    page = new_page(browser, DEV, wait=None, init="window.stuck = 0")
    page.evaluate("""async () => { const src = await (await fetch('/src/lib/store.js')).text();
        const url = src.match(/from "([^"]*(?:devtools|web-framework)[^"]*)"/)[1], { Storage } = await import(url);
        Storage.getItem = Storage.setItem = Storage.removeItem = () => { window.stuck++; return new Promise(() => {}) };
        const m = await import('/src/lib/store.js'), t = performance.now();
        window.r = [await m.saveMe({ name: '가', input: { year: 1995, month: 5, day: 5, hour: null, minute: 0, calendar: 'solar', leap: false, gender: 'F' } }), (await m.loadMe())?.name, performance.now() - t] }""")
    r, n = page.evaluate("window.r"), page.evaluate("window.stuck")
    ok("토스 저장소 무응답: 기다리다 브라우저 저장소로 넘어감", r[:2] == [True, "가"] and n == 2 and 2900 < r[2] < 4500, f"{r} 멈춘 호출 {n}번")


# 화면 안에서 버튼을 직접 눌러 모든 글을 모은다. 사람 수가 많아 빠르게 돈다
CRAWL = """async (other) => {
  const tick = () => new Promise(r => setTimeout(r, 0)), out = {};
  const $ = s => document.querySelector(s), until = async (s) => { for (let i = 0; i < 400; i++) { if ($(s)) return $(s); await tick(); } throw new Error('없음: ' + s); };
  const btn = t => [...document.querySelectorAll('button')].find(b => b.textContent === t);
  const book = async (id) => { await until('[data-page]');
    for (;;) { const p = $('[data-page]').dataset.page; let talk = '';
      while ($('[data-talk]')) { const s = $('[data-tap] .sr-only').textContent; if (s.trim().length < 2) talk += ' NaN '; talk += s + '\\n'; $('[data-tap]').click(); await tick(); }
      out[id + '/' + p] = talk + $('[data-body]').innerText;
      if (p === '10년 대운') for (const b of document.querySelectorAll('[data-body] button[aria-label*="대운"]')) { b.click(); await tick(); out[id + '/' + p] += $('[data-body]').innerText; }
      if (p === '재물운과 돈 달력') { btn([...document.querySelectorAll('button')].find(b => b.textContent.startsWith('다음 달')).textContent).click(); await tick(); out[id + '/' + p] += $('[data-body]').innerText; }
      const n = btn('다음 장'); if (!n) break; n.click(); await tick(); }
    btn('오늘의 운세로').click(); await until('[data-menu]'); };
  await until('[data-today]'); out['오늘'] = $('[data-today]').innerText + $('[data-ddi]').innerText;
  $('[data-menu=saju]').click(); await book('사주');
  $('[data-menu=gunghap]').click(); await until('form');
  const set = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  for (const [l, v] of Object.entries(other)) { set($(`[aria-label="${l}"]`), v); await tick(); }
  $('form button[type=submit]').click(); await book('궁합');
  return out;
}"""
SINGLE = """async (name) => { const tick = () => new Promise(r => setTimeout(r, 0)); const btn = t => [...document.querySelectorAll('button')].find(b => b.textContent === t);
  while (!document.querySelector('[data-menu=' + name + ']')) await tick();
  document.querySelector('[data-menu=' + name + ']').click(); await tick(); await tick(); let out = '';
  if (name === 'tojeong') { btn('내 괘 뽑기').click(); await tick(); }
  out = document.querySelector('main').innerText;
  if (name === 'newyear') { btn('띠별 운세').click(); await tick(); out += document.querySelector('main').innerText; }
  return out; }"""


def everyone(part):
    """5) 60일주를 모두 덮는 60명으로 모든 메뉴를 끝까지"""
    def run(browser):
        bad, seen, n = [], set(), 0
        page = new_page(browser, now=OPEN)
        for i in range(part, 60, 4):
            d = dt.date(1946, 1, 10) + dt.timedelta(days=397 * i)
            seen.add(ganji(d))
            me = {"name": "가나다", "input": {**ME["input"], "year": d.year, "month": d.month, "day": d.day, "hour": None if i % 5 == 0 else (i * 7) % 24, "minute": 30, "gender": "FM"[i % 2]}}
            o = d + dt.timedelta(days=1234 + i * 11)
            page.evaluate("v => localStorage.setItem('fortune.me', v)", json.dumps(me))
            page.reload()
            texts = page.evaluate(CRAWL, {"상대 이름": "라마바", "상대 태어난 해": str(min(o.year, 2015)), "상대 월": str(o.month), "상대 일": str(min(o.day, 28)), "상대 태어난 시": str(i % 13 - 1)})
            for m, least in (("newyear", 2500), ("tojeong", 900), ("money", 500)):
                page.reload()
                texts[m] = page.evaluate(SINGLE, m)
                if len(texts[m]) < least:
                    bad.append((str(d), m, "짧음", len(texts[m])))
            for k, t in texts.items():
                n += 1
                if BROKEN.search(t) or len(t) < 60 or any(w in t for w in ("공기밥", "사잣밥", "추천인", "봉한", "열람불가", "결제하면")):
                    bad.append((str(d), k, t[:80]))
        ok(f"여러 사람 {part + 1}/4: 일주 {len(seen)}개, 화면 {n}장 모두 내용이 있고 깨진 글자·잠금 문구 없음", len(seen) == 15 and not bad and not page.errors, (bad[:5], page.errors[:3]) if bad or page.errors else "")
    return run


def toss(browser):
    """6) 목 SDK: 뒤로가기와 공유"""
    page = new_page(browser, DEV, init="window.sent = []; navigator.share = async (m) => { sent.push(m) }")
    back = lambda: (page.evaluate("window.__ait.trigger('backEvent')"), page.wait_for_timeout(80))
    page.click("text=내 오늘의 운세 보기")
    fill(page, name="홍두깨", sijin=None)
    back()
    ok("뒤로가기: 태어난 시 → 생년월일", page.get_attribute("[data-step]", "data-step") == "2")
    back(); back()
    ok("뒤로가기: 성함까지 한 칸씩", page.get_attribute("[data-step]", "data-step") == "0")
    back()
    ok("뒤로가기: 신청서 → 첫 화면", page.locator("[data-menu]").count() == 5)
    page.click("[data-menu=gunghap]")
    ok("정보 없이 메뉴를 누르면 신청서부터", page.locator("[data-step]").count() == 1)
    fill(page, name="홍두깨")
    page.click("button:text-is('명부 펼치기')")
    page.wait_for_selector("h1:text-is('궁합')")
    ok("신청서를 쓰면 누른 메뉴로 이어짐", True)
    shot(page, "6-gunghap-form.png")
    page.fill("input[aria-label='상대 이름']", "콩쥐")
    page.fill("input[aria-label='상대 태어난 해']", "1993")
    page.click("text=두 사람 명부 맞대 보기")
    page.click("text=건너뛰기")
    shot(page, "6-gunghap.png")
    page.click("text=궁합 점수 공유하기")
    page.wait_for_timeout(300)
    page.click("button:text-is('다음 장')")
    back()
    ok("뒤로가기: 궁합 결과 → 상대 입력", page.locator("form").count() == 1)
    back()
    stored = page.evaluate("JSON.stringify(Object.entries(localStorage))")
    ok("상대 정보는 저장하지 않음", "콩쥐" not in stored and "1993" not in stored)
    for m, png in (("newyear", "7-newyear.png"), ("tojeong", "8-tojeong.png"), ("money", "9-money.png")):
        page.click(f"[data-menu={m}]")
        if m == "tojeong":
            page.click("text=내 괘 뽑기")
        ok(f"{m}: 12px보다 작은 글자·가로 넘침 없음", not small_text(page) and not wide(page))
        shot(page, png)
        shot(page, png.replace(".png", "-full.png"), True)
        for b in page.locator("button:has-text('공유하기')").all():
            b.click(); page.wait_for_timeout(200)
        if m == "newyear":
            page.click("text=띠별 운세"); shot(page, "7-newyear-ddi.png")
        back()
    page.click("text=오늘 운세 공유하기"); page.wait_for_timeout(200)
    page.click("[data-menu=saju]")
    for t in ("내 안의 신과 살", "10년 대운", "마지막 장"):
        page.click("button:text-is('목차')")
        page.click(f"li button:has-text('{t}')")
        page.click("text=건너뛰기")
        page.click("[data-body] button:has-text('공유하기')"); page.wait_for_timeout(200)
    back()
    ok("뒤로가기: 전체 사주 → 다른 화면으로 한 단계", page.locator("[data-menu], [data-page]").count() > 0)
    sent = [json.dumps(m, ensure_ascii=False) for m in page.evaluate("sent")]
    ok("공유 7곳: 이름·생년월일 없이 앱 주소만", len(sent) == 7 and not any(w in s for s in sent for w in ("홍두깨", "콩쥐", "1995", "1993", "병신일")), f"{len(sent)}건")
    print("  공유 글:", *sent, sep="\n    ")
    ok("목 SDK 화면에서 오류 없음", not page.errors, page.errors)


HELLO, SECRET = "인사가 늦었습니다", "과장님껜 비밀입니다"
STAFF = [
    ("이승재", "명부과 9급 임시직 차사", "동명이인 대신 잘못 끌려왔다. 이승 복귀 서류가 처리될 때까지 근무 중. 명부 한 줄에 인생 꼬여본 당사자라, 산 사람 편을 든다."),
    ("먹물", "서고지기 검은 고양이", "명부 먹물을 엎질러 까매졌다는 소문. 차사들보다 연차가 높다. 승재를 한심하게 보지만 결국 챙겨준다."),
    ("과장님", "명부과 과장", "얼굴도 이름도 본 사람이 없다. 승재가 늘 눈치 보는 그분."),
]


def cast(browser):
    """7) 명부과 사람들 카드와 이승재의 첫 자기소개"""
    line = lambda page: page.inner_text("[data-tap] .sr-only")
    stored = lambda page: page.evaluate("Object.fromEntries(Object.entries(localStorage))")

    def talk(page):
        """이 장의 대사를 끝까지 넘기며 모은다"""
        out = []
        while page.locator("[data-talk]").count():
            out.append(line(page))
            page.click("[data-tap]")
        return out

    def leave(page):
        page.click("button:text-is('목차')")
        page.click("li button:has-text('마지막 장')")
        page.click("text=건너뛰기")
        page.click("button:text-is('오늘의 운세로')")
        page.wait_for_selector("[data-menu]")

    # 카드: 처음 온 사람과 쓰던 사람 모두
    for who, seed in (("처음 온 사람", None), ("쓰던 사람", ME)):
        page = new_page(browser, now=OPEN, seed=seed)
        cards = page.locator("[data-staff]")
        got = [tuple(x for x in c.split("\n") if x and x != "AI로 만든 그림") for c in cards.all_inner_texts()]
        ok(f"인물 카드({who}): 3장, 이름·직함·글이 원본대로", got == STAFF, "" if got == STAFF else got)
        box = lambda s, i=0: page.locator(s).nth(i).bounding_box()
        menu, first = box("[data-menu=money]"), box("[data-staff]")
        ok(f"인물 카드({who}): 운세 메뉴보다 아래", first["y"] >= menu["y"] + menu["height"])
        bad = page.evaluate("""() => [...document.querySelectorAll('[data-staff]')].filter(c => {
            const r = c.getBoundingClientRect(), chip = c.querySelector('.ai-chip'), k = chip.getBoundingClientRect(), s = c.querySelector('.scene').getBoundingClientRect();
            return [...c.querySelectorAll('img')].some(i => !i.complete || !i.naturalWidth) || chip.textContent !== 'AI로 만든 그림' || k.left < s.left || k.right > s.right || k.bottom > s.bottom
              || k.height > 24 || [...c.querySelectorAll('h3, p')].some(e => { const b = e.getBoundingClientRect(); return b.right > r.right || b.bottom > r.bottom || e.scrollWidth > e.clientWidth }) }).map(c => c.dataset.staff)""")
        ok(f"인물 카드({who}): 그림이 뜨고 AI 표시가 그림 안에, 잘린 글자 없음", not bad and not small_text(page) and not wide(page) and not page.errors, bad)
        if not seed:
            page.locator("section[aria-labelledby=staff]").scroll_into_view_if_needed()
            if SHOTS:
                page.locator("section[aria-labelledby=staff]").screenshot(path=str(SHOTS / "10-staff.png"))
        page.context.close()

    # 이전 버전이 저장한 값(이름과 생일 한 칸)으로 여는 사람
    page = new_page(browser, now=OPEN)
    old = json.dumps(ME, ensure_ascii=False, separators=(",", ":"))
    page.evaluate("v => localStorage.setItem('fortune.me', v)", old)
    page.reload()
    page.wait_for_selector("[data-today]")
    ok("이전 버전 저장값: 다시 묻지 않고 바로 운세", "병신일주" in page.inner_text("main") and stored(page) == {"fortune.me": old})
    page.click("[data-menu=saju]")
    shot(page, "11-intro-1.png")
    hello = line(page)
    page.click("[data-tap]")
    shot(page, "11-intro-2.png")
    rest = talk(page)
    ok("자기소개: 전체 사주를 처음 열면 표지 대사 앞에 두 마디", HELLO in hello and SECRET in rest[0] and "찾았습니다" in rest[1] and len(rest) == 4, [hello, *rest[:2]])
    page.click("text=대사 다시")
    again = talk(page)
    ok("자기소개: '대사 다시'에는 안 나옴", again == rest[1:], again[:1])
    ok("자기소개: 봤다는 표시는 따로, 저장된 생일은 한 글자도 안 바뀜", stored(page) == {"fortune.me": old, "fortune.met": "1"}, sorted(stored(page)))
    leave(page)
    page.click("[data-menu=saju]")
    ok("자기소개: 같은 자리에서 두 번째는 안 나옴", "찾았습니다" in line(page))
    page.reload()
    page.click("[data-menu=saju]")
    ok("자기소개: 앱을 껐다 켜도 안 나옴", "찾았습니다" in line(page) and stored(page)["fortune.me"] == old)
    page.reload()
    page.click("text=내 정보 지우기")
    page.click("button:text-is('지우기')")
    page.wait_for_selector("text=내 오늘의 운세 보기")
    left = stored(page)
    page.click("[data-menu=saju]")
    fill(page)
    page.click("button:text-is('명부 펼치기')")
    page.clock.run_for(2500)
    page.wait_for_selector("[data-talk]")
    ok("내 정보 지우기: 표시까지 지워져 소개가 다시 나옴", left == {} and HELLO in line(page) and not page.errors, left)
    page.context.close()

    # 소개 도중에 다른 장으로 갔다 와도 되풀이하지 않는다. 중간에 끄면 다음에도 안 나온다
    page = new_page(browser, now=OPEN, seed=ME)
    page.click("[data-menu=saju]")
    first = line(page)
    page.click("button:text-is('다음 장')")
    page.click("button:text-is('앞 장')")
    back = line(page)
    page.reload()
    page.click("[data-menu=saju]")
    ok("자기소개: 도중에 넘기거나 꺼도 되풀이 안 함", HELLO in first and "찾았습니다" in back and "찾았습니다" in line(page))
    page.context.close()

    # 저장소를 못 쓰는 기기. 무응답은 토스 다리(bridge)가 대답하지 않는 상황을 흉내 낸다
    for name, init in [
        ("예외", "for (const k of ['getItem','setItem','removeItem']) Storage.prototype[k] = () => { throw new Error('시험') }"),
        ("접근 금지", "Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('시험', 'SecurityError') } })"),
        ("무응답", "window.asked = 0; window.ReactNativeWebView = { postMessage() { window.asked++ } };"
                 "for (const k of ['getItem','setItem','removeItem']) Storage.prototype[k] = () => { throw new Error('시험') }"),
    ]:
        page = new_page(browser, init=init)
        page.click("[data-menu=saju]")
        fill(page)
        page.click("button:text-is('명부 펼치기')")
        page.wait_for_selector("[data-talk]")
        one, pages = line(page), 1
        while page.locator("button:text-is('다음 장')").count():
            page.click("text=건너뛰기")
            page.click("button:text-is('다음 장')")
            pages += 1
        page.click("text=건너뛰기")
        page.click("button:text-is('오늘의 운세로')")
        page.click("[data-menu=saju]")
        asked = page.evaluate("window.asked ?? null")
        ok(f"저장소 {name}: 소개가 한 번 나오고 마지막 장까지 열림", HELLO in one and "찾았습니다" in line(page) and pages >= 16 and asked != 0 and not page.errors, f"{pages}장, 대답 없는 호출 {asked} {page.errors}")
        page.context.close()


# 토스앱 흉내: 빌드본의 진짜 SDK가 앱 밖으로 내보내는 값을 그대로 받아 적는다. window.mode로 기록·공유의 고장을 고른다
HOST = """window.__appsInTossConstants = { operationalEnvironment: 'toss', tossAppVersion: '5.300.0', platformOS: 'android' }; window.logs = []; window.late = []; window.mode = Object.assign({ log: 'ok', share: 'ok' }, window.mode);
addEventListener('unhandledrejection', e => late.push(String(e.reason)));
window.ReactNativeWebView = { postMessage(raw) {
  const m = JSON.parse(raw); if (m.type !== 'bridge') return;
  const { method, eventId, args } = m.body, send = (...a) => setTimeout(() => nativeEmitterMap[m.bridgeId].emit(...a), 0);
  const reply = (...a) => send(method + '-' + eventId, ...a), fail = () => reply({ __instanceof: 'Error', name: 'Error', message: '시험' });
  if (method === 'eventLog') { logs.push(args); if (mode.log === 'throw') throw new Error('시험'); if (mode.log === 'hang') return; if (mode.log === 'missing') return reply(undefined, true); return mode.log === 'reject' ? fail() : reply(null); }
  if (method === 'share') return mode.share === 'ok' ? reply(null) : fail();
  if (method === 'getTossShareLink') return reply({ shareLink: 'https://toss.im/x' });
  if (method === 'getStorageItem') return reply(localStorage.getItem(args[0].key));
  if (method === 'setStorageItem') { localStorage.setItem(args[0].key, args[0].value); return reply(null); }
  if (method === 'removeStorageItem') { localStorage.removeItem(args[0].key); return reply(null); }
  if (method === '__subscribeAppEvent') { window.goBack = () => send('postMessage/appsInTossEvent', { subscriptionId: args[0].subscriptionId, kind: 'event' }); return reply(null); }
  reply(null);
} };"""
MENUS = {"home", "saju", "newyear", "gunghap", "tojeong", "money"}


def tapper(page):
    """누르고, 그 사이에 나간 기록만 (이름, 메뉴)로 돌려준다. 모양이 정해진 것과 다르면 그대로 드러난다"""
    seen = [0]

    def sent():
        page.wait_for_timeout(120)
        logs = page.evaluate("window.logs")
        new, seen[0] = logs[seen[0]:], len(logs)
        out = []
        for args in new:
            a = args[0] if len(args) == 1 else None
            good = isinstance(a, dict) and set(a) == {"log_name", "log_type", "params"} and a["log_type"] == "event" and a["log_name"] in EVENTS and set(a["params"]) == {"menu"} and a["params"]["menu"] in MENUS
            out.append((a["log_name"], a["params"]["menu"]) if good else ("모양 틀림", args))
        return out

    def reload():
        page.reload()
        page.wait_for_selector("[data-menu]")
        seen[0] = 0
    return sent, reload


def enter(page, button, **args):
    fill(page, **args)
    page.click(f"button:text-is('{button}')")
    page.wait_for_selector("[data-step]", state="detached")


def jump(page, title):
    page.click("button:text-is('목차')")
    page.click(f"li button:has-text('{title}')")


def goback(page):
    page.evaluate("goBack()")
    page.wait_for_timeout(120)


FIRST, DONE, SHARED = EVENTS


def events_first(browser):
    """8) 기록: 생일을 새로 넣고 처음 본 결과"""
    got = {}

    def expect(name, sent, want):
        got[name] = sent
        ok(f"기록: {name}", sent == want, "" if sent == want else sent)

    page = new_page(browser, init=HOST)
    sent, reload = tapper(page)
    page.click("button:text-is('쥐')")
    page.click("text=내 오늘의 운세 보기")
    expect("생일을 넣기 전에는 없음(띠별 운세 포함)", sent(), [])
    enter(page, "오늘의 운세 보기", name="홍두깨")
    expect("새로 넣고 오늘의 운세가 보이면 한 번", sent(), [(FIRST, "home")])
    page.click("section[aria-label='내 정보'] >> button:text-is('고치기')")
    page.click("button[aria-label='성별 고치기']")
    page.click("button:text-is('남자예요')")
    page.click("button:text-is('이대로 저장하기')")
    page.wait_for_selector("[data-today]")
    expect("생일을 고치면 없음", sent(), [])
    reload()
    page.wait_for_selector("[data-today]")
    for m in ("saju", "newyear", "tojeong", "money", "gunghap"):
        page.click(f"[data-menu={m}]")
        if m == "saju":
            page.click("text=건너뛰기")
        if m == "tojeong":
            page.click("text=내 괘 뽑기")
        goback(page)
    expect("저장된 생일로 다시 열어 모든 메뉴를 봐도 없음", sent(), [])
    page.click("text=내 정보 지우기")
    page.click("button:text-is('지우기')")
    page.click("text=내 오늘의 운세 보기")
    fill(page)
    page.click("text=이 기기에 저장하고")
    page.click("button:text-is('오늘의 운세 보기')")
    page.wait_for_selector("[data-today]")
    expect("지우고 다시 넣으면 새로 한 번", sent(), [(FIRST, "home")])
    reload()
    page.click("text=내 오늘의 운세 보기")
    enter(page, "오늘의 운세 보기")
    expect("저장 안 한 사람이 다시 넣으면 새로 한 번", sent(), [(FIRST, "home")])
    ok("기록: 기기에 새로 저장하는 값 없음", set(page.evaluate("Object.keys(localStorage)")) <= {"fortune.me", "fortune.met"})
    ok("기록: 첫 결과 검사에서 오류 없음", not page.errors and not page.evaluate("late"), page.errors)


def events_menus(browser):
    """9) 기록: 다른 메뉴에서 처음 넣을 때와 공유"""
    def expect(name, sent, want):
        ok(f"기록: {name}", sent == want, "" if sent == want else sent)

    def share(page, label):
        page.click(f"button:has-text('{label}')")
        page.wait_for_function("!document.querySelector('[role=status]')")

    for menu in ("saju", "newyear", "tojeong", "money", "gunghap"):
        page = new_page(browser, init=HOST)
        sent, _ = tapper(page)
        page.click(f"[data-menu={menu}]")
        if menu == "newyear":
            page.click("text=내 신년운세")
            page.click("button:text-is('생년월일 넣기')")
        enter(page, "명부 펼치기", name="홍두깨")
        first = [(FIRST, menu)]
        if menu == "saju":
            expect("saju: 대사 중에는 아직 없음", sent(), [])
            page.click("text=건너뛰기")
            expect("saju: 표지 풀이가 보이면 한 번", sent(), first)
            page.click("button:text-is('다음 장')")
            page.click("text=건너뛰기")
            page.click("text=대사 다시")
            page.click("text=건너뛰기")
            expect("saju: 장을 넘기거나 대사를 다시 봐도 없음", sent(), [])
            jump(page, "내 안의 신과 살")
            page.click("text=건너뛰기")
            share(page, "내 신살 공유하기")
            expect("saju: 공유하면 한 번", sent(), [(SHARED, "saju")])
        elif menu == "newyear":
            expect("newyear: 풀이가 보이면 한 번", sent(), first)
            page.click("text=띠별 운세"); page.click("text=내 신년운세")
            expect("newyear: 탭을 오가도 없음", sent(), [])
        elif menu == "tojeong":
            expect("tojeong: 뽑기 전에는 없음", sent(), [])
            page.click("text=내 괘 뽑기")
            expect("tojeong: 괘가 보이면 한 번", sent(), first)
            share(page, "토정비결 공유하기")
            expect("tojeong: 공유하면 한 번", sent(), [(SHARED, "tojeong")])
        elif menu == "money":
            expect("money: 풀이가 보이면 한 번", sent(), first)
            page.evaluate("mode.share = 'reject'")
            page.click("text=내 돈그릇 공유하기")
            page.wait_for_selector("text=지금은 공유 창을 열 수 없어요")
            expect("money: 공유 창이 안 열리면 없음", sent(), [])
            page.evaluate("mode.share = 'ok'")
            share(page, "내 돈그릇 공유하기")
            expect("money: 다시 눌러 열리면 한 번", sent(), [(SHARED, "money")])
        else:
            expect("gunghap: 상대를 넣기 전에는 없음", sent(), [])
            page.fill("input[aria-label='상대 이름']", "콩쥐")
            page.fill("input[aria-label='상대 태어난 해']", "1993")
            page.click("text=두 사람 명부 맞대 보기")
            page.click("text=건너뛰기")
            expect("gunghap: 점수가 보이면 한 번", sent(), first)
            share(page, "궁합 점수 공유하기")
            expect("gunghap: 공유하면 한 번", sent(), [(SHARED, "gunghap")])
        raw = page.evaluate("JSON.stringify(logs)")
        ok(f"기록: {menu}에서 나간 값에 이름·생일·풀이 없음, 오류 없음", not re.search("[가-힣一-龥]|1995|1993", raw) and not page.errors and not page.evaluate("late"), raw if re.search("[가-힣]", raw) else page.errors)
        page.context.close()
    page = new_page(browser, init=HOST)
    sent, _ = tapper(page)
    page.click("[data-menu=gunghap]")
    enter(page, "명부 펼치기")
    goback(page)
    page.wait_for_selector("[data-today]")
    expect("궁합에서 넣고 그냥 나오면 첫 화면 결과로 한 번", sent(), [(FIRST, "home")])
    share(page, "오늘 운세 공유하기")
    expect("home: 공유하면 한 번", sent(), [(SHARED, "home")])


def events_finish(browser):
    """10) 기록: 전체 사주의 마지막 장"""
    page = new_page(browser, init=HOST, seed=ME)
    sent, reload = tapper(page)

    def expect(name, got, want):
        ok(f"기록: {name}", got == want, "" if got == want else got)

    page.click("[data-menu=saju]")
    n = 1
    while page.get_attribute("[data-page]", "data-page") != "2027 열두 달":
        page.click("button:text-is('다음 장')")
        n += 1
    expect(f"마지막 바로 앞 장({n}장째)까지는 없음", sent(), [])
    page.click("button:text-is('다음 장')")
    expect("마지막 장에 닿으면 한 번", sent(), [(DONE, "saju")])
    page.click("text=건너뛰기")
    page.click("button:text-is('앞 장')")
    page.click("button:text-is('다음 장')")
    jump(page, "명부 표지")
    jump(page, "마지막 장")
    expect("앞 장이나 목차로 갔다 와도 없음", sent(), [])
    goback(page)
    page.click("[data-menu=saju]")
    ok("기록: 첫 화면에 다녀오면 읽던 마지막 장", page.get_attribute("[data-page]", "data-page") == "마지막 장")
    expect("읽던 자리로 돌아온 것은 없음", sent(), [])
    page.click("button:text-is('오늘의 운세로')")
    page.click("[data-menu=saju]")
    expect("다 읽고 처음부터 다시 열면 아직 없음", sent(), [])
    jump(page, "마지막 장")
    expect("새로 펼쳐 목차로 바로 닿아도 한 번", sent(), [(DONE, "saju")])
    ok("기록: 마지막 장 검사에서 오류 없음", not page.errors and not page.evaluate("late"), page.errors)


def events_broken(part):
    """11) 기록이 고장 나도 앱은 그대로"""
    return lambda browser: broken_cases(browser, part)


def broken_cases(browser, part):
    cases = [("보내는 순간 예외", PROD, HOST + "mode.log = 'throw'"), ("나중에 오류", PROD, HOST + "mode.log = 'reject'"), ("지원 안 하는 앱", PROD, HOST + "mode.log = 'missing'"),
             ("응답 없음", PROD, HOST + "mode.log = 'hang'"), ("토스앱이 아님", PROD, None), ("Analytics.log가 없음", DEV, "navigator.share = async () => {}")]
    for name, url, init in cases[part::2]:
        page = new_page(browser, url, init=init)
        if url == DEV:
            page.evaluate("""async () => { const src = await (await fetch('/src/lib/events.js')).text();
                const { Analytics } = await import(src.match(/from "([^"]*(?:devtools|web-framework)[^"]*)"/)[1]); Analytics.log = undefined; window.gone = Analytics.log === undefined }""")
        page.click("text=내 오늘의 운세 보기")
        enter(page, "오늘의 운세 보기")
        page.wait_for_selector("[data-today]")
        page.click("text=오늘 운세 공유하기")
        page.wait_for_timeout(200)
        fail = page.locator("text=지금은 공유 창을 열 수 없어요").count()
        page.click("[data-menu=saju]")
        pages, slow = 1, 0
        while page.locator("button:text-is('다음 장')").count():
            page.click("text=건너뛰기")
            slow = max(slow, page.evaluate("""async () => { const p = () => document.querySelector('[data-page]').dataset.page, a = p(), t = performance.now();
                [...document.querySelectorAll('button')].find(b => b.textContent === '다음 장').click(); while (p() === a) await new Promise(r => setTimeout(r, 0)); return performance.now() - t }"""))
            pages += 1
        page.click("text=건너뛰기")
        page.click("button:text-is('오늘의 운세로')")
        page.wait_for_selector("[data-today]")
        tried = page.evaluate("window.logs ? logs.map(a => a[0].log_name) : null")
        right = tried == [FIRST, SHARED, DONE] if init and url == PROD else True
        ok(f"기록 고장({name}): 끝까지 열리고 공유도 그대로", pages >= 16 and right and slow < 300 and fail == (1 if init is None else 0) and (url == PROD or page.evaluate("gone")) and not page.errors and not page.evaluate("window.late ?? []"),
           f"{pages}장, 가장 느린 넘김 {slow:.0f}ms, 시도 {tried} {page.errors}")
        page.context.close()


def run(part):
    """묶음마다 브라우저를 따로 띄워 동시에 돌린다"""
    try:
        if part is check_bundle:
            return part()
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME)
            try:
                part(browser)
            finally:
                browser.close()
    except Exception as e:
        ok(f"{part.__name__} 묶음이 끝까지 돎", False, str(e)[:600])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
    os.environ["AIT_NO_PANEL"] = "1"  # 캡처에 개발용 버튼이 안 나오게
    vite = [shutil.which("node"), str(HERE / "node_modules/vite/bin/vite.js")]
    servers = [
        subprocess.Popen(vite + ["preview", "--port", "5198", "--strictPort"], cwd=HERE, stdout=subprocess.DEVNULL),
        subprocess.Popen(vite + ["--port", "5199", "--strictPort"], cwd=HERE, stdout=subprocess.DEVNULL),
    ]
    t0 = time.time()
    try:
        for u in (DEV, PROD):
            for _ in range(50):
                try:
                    urllib.request.urlopen(u); break
                except OSError:
                    time.sleep(0.2)
        with ThreadPoolExecutor(min(10, os.cpu_count() or 4)) as pool:
            list(pool.map(run, [check_bundle, *[everyone(i) for i in range(4)], journey, midnight, inputs, storage, toss, cast, events_first, events_menus, events_finish, events_broken(0), events_broken(1)]))
    finally:
        for s in servers:
            s.kill()
    print(f"{time.time() - t0:.0f}초.", f"실패: {fails}" if fails else "모두 통과")
    sys.exit(bool(fails))
