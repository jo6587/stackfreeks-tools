import test from "node:test";
import assert from "node:assert/strict";
import { calcSaju, todayIljin } from "./saju.js";

test("오늘 일진은 KST 날짜 기준: 2024-01-01 = 갑자", () => {
  assert.equal(todayIljin(new Date("2024-01-01T00:30:00+09:00")), "甲子"); // UTC로는 12/31
  assert.equal(todayIljin(new Date("2024-01-01T23:50:00+09:00")), "甲子");
  assert.equal(todayIljin(new Date("2024-01-02T00:10:00+09:00")), "乙丑");
});

const ko = (r) => Object.values(r.pillars).map((p) => p?.ko ?? null);

test("입춘 경계: 2024 입춘 = 2/4 17:27 KST", () => {
  const before = calcSaju({ year: 2024, month: 2, day: 4, hour: 17, minute: 20 });
  assert.equal(before.pillars.year.ko, "계묘");
  assert.equal(before.pillars.month.ko, "을축");
  const after = calcSaju({ year: 2024, month: 2, day: 4, hour: 17, minute: 40 });
  assert.equal(after.pillars.year.ko, "갑진");
  assert.equal(after.pillars.month.ko, "병인");
});

test("2024-01-01 정오 = 갑자일", () => {
  assert.equal(calcSaju({ year: 2024, month: 1, day: 1, hour: 12 }).pillars.day.ko, "갑자");
});

test("자시 경계: 23:30 KST부터 다음 날 일주", () => {
  const late = calcSaju({ year: 2024, month: 1, day: 1, hour: 23, minute: 40 });
  assert.equal(late.pillars.day.ko, "을축");
  assert.equal(late.pillars.hour.ji, "子");
  const early = calcSaju({ year: 2024, month: 1, day: 1, hour: 23, minute: 20 });
  assert.equal(early.pillars.day.ko, "갑자");
  assert.equal(early.pillars.hour.ji, "亥");
});

test("음력 윤달: 2023 윤2월 1일 = 양력 2023-03-22", () => {
  const r = calcSaju({ year: 2023, month: 2, day: 1, hour: 12, calendar: "lunar", leap: true });
  assert.equal(r.solarDate, "2023-03-22");
  assert.equal(r.pillars.day.ko, "기묘");
});

test("시간 모름 → 시주 없음, 오행 6글자", () => {
  const r = calcSaju({ year: 1990, month: 5, day: 12 });
  assert.equal(r.pillars.hour, null);
  assert.equal(Object.values(r.ohaeng).reduce((a, b) => a + b), 6);
  assert.equal(ko(r).length, 4);
});

test("시간 앎 → 오행 8글자, 띠는 년지", () => {
  const r = calcSaju({ year: 2024, month: 6, day: 1, hour: 9 });
  assert.equal(Object.values(r.ohaeng).reduce((a, b) => a + b), 8);
  assert.equal(r.ddi, "용");
});

test("십신: 일간 기준 천간·지지(본기)", async () => {
  const { sipsin } = await import("./saju.js");
  assert.equal(sipsin("甲", "辛"), "정관");
  assert.equal(sipsin("甲", "寅"), "비견");
  assert.equal(sipsin("丙", "子"), "정관"); // 子 본기 癸
  assert.equal(sipsin("庚", "未"), "정인"); // 未 본기 己
  const r = calcSaju({ year: 2024, month: 6, day: 1, hour: 9 });
  assert.equal(r.pillars.day.ganSip, "본인");
  assert.ok(r.pillars.month.ganSip && r.pillars.hour.jiSip);
});

test("대운: 양년(甲) 남자 순행, 여자 역행", () => {
  const m = calcSaju({ year: 2024, month: 6, day: 1, hour: 9, gender: "M" });
  const f = calcSaju({ year: 2024, month: 6, day: 1, hour: 9, gender: "F" });
  assert.equal(m.pillars.month.ko, "기사");
  assert.equal(m.daeun[0].ganji, "庚午");
  assert.equal(f.daeun[0].ganji, "戊辰");
  assert.equal(m.daeun.length, 8);
  m.daeun.slice(1).forEach((d, i) => assert.equal(d.age - m.daeun[i].age, 10));
  assert.equal(calcSaju({ year: 2024, month: 6, day: 1 }).daeun, null);
});

test("신살: 년지·일지 삼합 기준 도화·역마·화개, 일간 기준 천을귀인", async () => {
  const { sinsal } = await import("./saju.js");
  const p = { year: { ji: "子", gan: "壬" }, month: { ji: "酉", gan: "己" }, day: { ji: "辰", gan: "甲" }, hour: { ji: "未", gan: "辛" } };
  const s = Object.fromEntries(sinsal(p).map((x) => [x.name, x.at]));
  assert.deepEqual(s["도화살"], ["월"]); // 申子辰 → 酉
  assert.deepEqual(s["화개살"], ["일"]); // 申子辰 → 辰
  assert.deepEqual(s["천을귀인"], ["시"]); // 甲 → 丑未
  assert.equal(s["역마살"], undefined); // 寅 없음
});

test("대운 흐름: 모자란 오행을 채우면 점수↑, 지금 대운은 세는 나이 기준", async () => {
  const { daeunFlow } = await import("./saju.js");
  const s = calcSaju({ year: 1990, month: 3, day: 15, hour: 9, gender: "M" });
  const { list, current, age } = daeunFlow(s, new Date("2026-10-18T00:00:00Z"));
  assert.equal(age, 37);
  assert.equal(list.length, 8);
  for (const d of list) assert.ok(d.score >= 10 && d.score <= 95 && d.sip && d.jiSip);
  assert.equal(current, list.findLastIndex((d) => d.age <= 37));
  const weak = Object.entries(s.ohaeng).sort((a, b) => a[1] - b[1])[0][0];
  const strong = Object.entries(s.ohaeng).sort((a, b) => b[1] - a[1])[0][0];
  const fake = { ...s, daeun: [{ age: 5, ganji: { 목: "甲寅", 화: "丙午", 토: "戊辰", 금: "庚申", 수: "壬子" }[weak] }, { age: 15, ganji: { 목: "甲寅", 화: "丙午", 토: "戊辰", 금: "庚申", 수: "壬子" }[strong] }] };
  const f = daeunFlow(fake).list;
  assert.ok(f[0].score > f[1].score);
  assert.equal(daeunFlow({ ...s, daeun: [{ age: 50, ganji: "甲子" }] }, new Date("2026-10-18")).current, -1);
});

test("대운 해석: 십신 10개 전부, 슬러그 중복 없음", async () => {
  const D = JSON.parse((await import("node:fs")).readFileSync(new URL("../content/daeun.json", import.meta.url), "utf8"));
  const SIP = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
  assert.deepEqual(Object.keys(D).sort(), [...SIP].sort());
  for (const k of SIP) assert.ok(D[k].slug && D[k].verdict && D[k].body && D[k].good && D[k].caution && D[k].tip, k);
  assert.equal(new Set(SIP.map((k) => D[k].slug)).size, 10);
});

test("돈그릇 달력: 한 달 일진은 날짜 수만큼 이어지고, 그릇 유형은 다섯 중 하나", async () => {
  const { monthIljin, moneyVessel } = await import("./saju.js");
  const feb = monthIljin(2024, 2);
  assert.equal(feb.length, 29);
  assert.equal(monthIljin(2024, 1)[0].ganji, "甲子");
  assert.equal(monthIljin(2024, 1)[1].ganji, "乙丑");
  const p = (ganSip, jiSip) => ({ ganSip, jiSip });
  const mk = (...cols) => ({ pillars: { year: cols[0], month: cols[1], day: { ganSip: "본인", jiSip: cols[2] }, hour: cols[3] ?? null } });
  assert.equal(moneyVessel(mk(p("비견", "정인"), p("식신", "상관"), "편관")), "무재");
  assert.equal(moneyVessel(mk(p("편재", "정재"), p("편재", "식신"), "정관")), "재다신약");
  assert.equal(moneyVessel(mk(p("비견", "겁재"), p("비견", "정재"), "편관")), "군겁쟁재");
  assert.equal(moneyVessel(mk(p("식신", "정재"), p("정인", "비견"), "편관")), "식상생재");
  assert.equal(moneyVessel(mk(p("정관", "정재"), p("정인", "비견"), "편관")), "균형");
  for (let y = 1950; y < 2010; y += 7) assert.ok(["무재", "재다신약", "군겁쟁재", "식상생재", "균형"].includes(moneyVessel(calcSaju({ year: y, month: 5, day: 9, hour: 14 }))));
});

test("귀인 운: 甲 일간은 丑·未년 (2027 丁未, 2033 癸丑)", async () => {
  const { gwiinYears } = await import("./saju.js");
  assert.deepEqual(gwiinYears("甲", 2026, 12), [2027, 2033]);
  assert.deepEqual(gwiinYears("壬", 2020, 12), [2023, 2025]);
});

test("납음·12운성·공망: 라이브러리와 같은 답", async () => {
  const { nayin, stage, gongmang } = await import("./saju.js");
  const lunar = (await import("lunar-javascript")).default;
  assert.equal(nayin("甲子"), "海中金");
  const CN = { 长生: "장생", 沐浴: "목욕", 冠带: "관대", 临官: "건록", 帝旺: "제왕", 衰: "쇠", 病: "병", 死: "사", 墓: "묘", 绝: "절", 胎: "태", 养: "양" };
  for (let d = 0; d < 40; d++) {
    const ec = lunar.Solar.fromYmdHms(1990, 1 + Math.floor(d / 28), 1 + (d % 28), 12, 0, 0).getLunar().getEightChar();
    const day = ec.getDay();
    assert.equal(stage(day[0], ec.getYear()[1]), CN[ec.getYearDiShi()], `${day} 년지`);
    assert.equal(stage(day[0], day[1]), CN[ec.getDayDiShi()], `${day} 일지`);
    assert.equal(gongmang(day), ec.getDayXunKong(), `${day} 공망`);
  }
});

test("합·충: 천간합·지지충·삼합·반합 찾기", async () => {
  const { relations } = await import("./saju.js");
  const P = (gan, ji) => ({ gan, ji });
  const r = relations({ year: P("甲", "子"), month: P("己", "午"), day: P("庚", "申"), hour: P("丙", "辰") });
  const has = (type, key) => r.some((x) => x.type === type && x.key === key);
  assert.ok(has("천간합", "甲己") && has("천간충", "甲庚") && has("충", "子午") && has("삼합", "申子辰"));
  assert.ok(!has("반합", "申子辰"));
  const r2 = relations({ year: P("甲", "寅"), month: P("乙", "午"), day: P("丙", "子"), hour: null });
  assert.ok(r2.some((x) => x.type === "반합" && x.key === "寅午戌"));
});

test("신강·신약: 돕는 글자 비중으로 다섯 단계", async () => {
  const { strength } = await import("./saju.js");
  const p = (ganSip, jiSip) => ({ ganSip, jiSip });
  const all = (s) => ({ year: p(s, s), month: p(s, s), day: p("본인", s), hour: p(s, s) });
  assert.equal(strength(all("비견")).level, "극신강");
  assert.equal(strength(all("편재")).level, "극신약");
  assert.ok(["극신약", "신약", "중화", "신강", "극신강"].includes(strength(calcSaju({ year: 1988, month: 7, day: 22, hour: 12 }).pillars).level));
});

test("궁합: 천간합·일지충 판정, a·b 바꾸면 점수 같고 일간 관계는 거울", async () => {
  const { gunghap } = await import("./saju.js");
  const mk = (ilgan, dayJi, yearJi, ohaeng) => ({ ilgan, ohaeng, pillars: { day: { ji: dayJi }, year: { ji: yearJi } } });
  const oh = (o) => ({ 목: 0, 화: 0, 토: 0, 금: 0, 수: 0, ...o });
  const a = mk("甲", "子", "寅", oh({ 목: 4, 수: 4 }));
  const b = mk("己", "午", "亥", oh({ 토: 4, 화: 4 }));
  const r = gunghap(a, b);
  assert.equal(r.ilgan, "합");
  assert.equal(r.ilji, "충");
  assert.equal(r.ddi, "육합");
  assert.deepEqual(r.fillA, ["화", "토"]);
  assert.equal(gunghap(b, a).score, r.score);
  const c = mk("丙", "丑", "子", oh({ 화: 8 }));
  assert.equal(gunghap(a, c).ilgan, "챙김");
  assert.equal(gunghap(c, a).ilgan, "받음");
  for (let y = 1960; y < 2005; y += 3) {
    const x = gunghap(calcSaju({ year: y, month: 3, day: 9 }), calcSaju({ year: 1990, month: 11, day: 2, hour: 7 }));
    assert.ok(x.score >= 35 && x.score <= 97);
  }
});

test("기운 드는 해·인연 달: 오행 해 찾기, 일지 子면 丑월(육합)·申辰월(삼합)", async () => {
  const { elementYears, inyeonMonths } = await import("./saju.js");
  const { MONTHS_2027 } = await import("./catalog.js");
  assert.deepEqual(elementYears("금", 2026, 4).map((x) => x.year), [2028, 2029]); // 丙午 丁未 戊申 己酉
  assert.deepEqual(elementYears("화", 2026, 4).map((x) => x.ganji), ["丙午", "丁未"]);
  const m = inyeonMonths({ pillars: { day: { ji: "子" }, year: { ji: "子" } } }, MONTHS_2027);
  assert.deepEqual(m.map((x) => x.ganji[1]), ["丑", "辰", "申", "酉"]);
});

test("십신 묶음: 일간 빼고 세기, 3개 이상 many(많은 순)·0개 none", async () => {
  const { families } = await import("./saju.js");
  const P = (ganSip, jiSip) => ({ ganSip, jiSip });
  const f = families({ year: P("편재", "정재"), month: P("편재", "정인"), day: P("본인", "비견"), hour: P("편관", "정관") });
  assert.deepEqual(f.n, { 비겁: 1, 식상: 0, 재성: 3, 관성: 2, 인성: 1 });
  assert.deepEqual(f.many, ["재성"]);
  assert.deepEqual(f.none, ["식상"]);
  const r = calcSaju({ year: 1990, month: 5, day: 15, hour: 10 });
  assert.equal(Object.values(families(r.pillars).n).reduce((a, b) => a + b), 7);
  const noHour = calcSaju({ year: 1990, month: 5, day: 15 });
  assert.equal(Object.values(families(noHour.pillars).n).reduce((a, b) => a + b), 5);
});

test("지지 관계: 未 기준 2027 세운 표와 같은 답", async () => {
  const { jiPair } = await import("./saju.js");
  assert.deepEqual(jiPair("丑", "未"), ["충", "형"]);
  assert.deepEqual(jiPair("午", "未"), ["육합"]);
  assert.deepEqual(jiPair("子", "未"), ["육해", "원진"]);
  assert.deepEqual(jiPair("卯", "未"), ["반합"]);
  assert.deepEqual(jiPair("戌", "未"), ["형", "파"]);
  assert.deepEqual(jiPair("寅", "未"), ["귀문"]);
  assert.deepEqual(jiPair("申", "未"), []);
  assert.deepEqual(jiPair("未", "未"), ["같은 글자"]);
});

test("삼재: 2027(未)은 돼지·토끼·양띠 날삼재, 나머지는 아님", async () => {
  const { samjae } = await import("./saju.js");
  for (const j of "亥卯未") assert.equal(samjae(j, "未"), "날삼재");
  for (const j of "子丑寅辰巳午申酉戌") assert.equal(samjae(j, "未"), null);
  assert.equal(samjae("子", "寅"), "들삼재");
  assert.equal(samjae("子", "辰"), "날삼재");
});

test("음력 입력은 한국 음력: 1990 음력 9/28 = 양력 11/15, 2027 음력 1/1 = 양력 2/7", () => {
  assert.equal(calcSaju({ year: 1990, month: 9, day: 28, calendar: "lunar" }).solarDate, "1990-11-15");
  assert.equal(calcSaju({ year: 2027, month: 1, day: 1, calendar: "lunar" }).solarDate, "2027-02-07");
  assert.equal(calcSaju({ year: 2024, month: 1, day: 1, calendar: "lunar" }).solarDate, "2024-02-10"); // 한·중 같은 달
});

test("내 일주 오늘 운세 키: 십신·센 관계 하나·변형 번호", async () => {
  const { todayMeKey } = await import("./saju.js");
  const me = { ilgan: "甲", pillars: { day: { gan: "甲", ji: "丑" } } };
  assert.deepEqual(todayMeKey(me, "庚未", 7), { gan: "편관", ji: "충", v: 1 }); // 丑未 충·형 → 충
  assert.deepEqual(todayMeKey(me, "丙午", 3), { gan: "식신", ji: "원진", v: 0 }); // 丑午 육해·원진·귀문 → 원진
  assert.deepEqual(todayMeKey(me, "甲申", 2), { gan: "비견", ji: "무난", v: 2 });
});
