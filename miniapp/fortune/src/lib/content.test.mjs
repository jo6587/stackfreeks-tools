import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = (p) => JSON.parse(readFileSync(new URL(`../content/${p}`, import.meta.url), "utf8"));
const GAN = [..."甲乙丙丁戊己庚辛壬癸"];
const JI = [..."子丑寅卯辰巳午未申酉戌亥"];

test("성격: 일간 10 × 월지 12 전부 verdict/body/tip 있음", () => {
  for (const g of GAN) {
    const file = load(`personality/${g}.json`);
    for (const j of JI) {
      const e = file[j];
      assert.ok(e?.verdict && e?.body && e?.tip, `${g}${j} 누락`);
    }
  }
});

test("오늘의 운세: 띠 12 × 일진 60, 필드 완비, 띠 안에서 판결 중복 없음", () => {
  const days = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + JI[i % 12]);
  for (const t of JI) {
    const file = load(`today/${t}.json`);
    assert.deepEqual(Object.keys(file).sort(), [...days].sort(), `${t}띠 일진 목록`);
    for (const d of days) assert.ok(file[d].line && file[d].caution && file[d].good, `${t}띠 ${d}`);
    const lines = days.map((d) => file[d].line);
    assert.equal(new Set(lines).size, 60, `${t}띠 판결 중복`);
  }
});

test("띠 출생연도: 입춘 기준 12년 주기", async () => {
  const { ddiYears } = await import("./catalog.js");
  assert.deepEqual(ddiYears("辰", 2000, 2030), [2000, 2012, 2024]);
  assert.deepEqual(ddiYears("子", 1980, 2000), [1984, 1996]);
});

test("표지·2027: 일간 10개 전부", () => {
  const cover = load("cover.json");
  const year = load("year2027.json");
  for (const g of GAN) {
    assert.ok(cover[g]?.line, `cover ${g}`);
    assert.ok(year[g]?.verdict && year[g]?.tip, `2027 ${g}`);
  }
});

test("공유 카드 주소: 일간·월지 ↔ 슬러그 왕복", async () => {
  const { cardSlug, parseCard, ILGAN_LIST, WOLJI } = await import("./catalog.js");
  assert.equal(cardSlug("甲", "寅"), "gap-in");
  const all = ILGAN_LIST.flatMap((i) => WOLJI.map((w) => cardSlug(i.gan, w.ji)));
  assert.equal(new Set(all).size, 120);
  for (const s of all) assert.equal(cardSlug(parseCard(s).ilgan.gan, parseCard(s).wolji.ji), s);
  assert.equal(parseCard("gap-nope"), null);
});

test("2027 월별 명부: 일간 10 × 12달, 월주는 만세력과 일치", async () => {
  const { MONTHS_2027 } = await import("./catalog.js");
  const lunar = (await import("lunar-javascript")).default;
  for (const m of MONTHS_2027) {
    assert.equal(lunar.Solar.fromYmdHms(2027, m.no, 15, 12, 0, 0).getLunar().getEightChar().getMonth(), m.ganji, `${m.no}월`);
  }
  for (const g of GAN) {
    const months = load(`monthly2027/${g}.json`);
    assert.equal(months.length, 12, `${g} 달 수`);
    months.forEach((e, i) => assert.ok(e.verdict && e.body && e.tip, `${g} ${i + 1}월`));
    assert.equal(new Set(months.map((e) => e.verdict)).size, 12, `${g} 판결 중복`);
  }
});

test("신살 해석: 판정하는 신살마다 4기둥 풀이 + 없음 문구", () => {
  const s = load("sinsal.json");
  for (const name of ["도화살", "역마살", "화개살", "천을귀인"]) {
    const e = s[name];
    assert.ok(e?.slug && e.verdict && e.body && e.tip, `${name} 기본`);
    for (const col of ["년", "월", "일", "시"]) assert.ok(e.at[col], `${name} ${col}주`);
  }
  assert.ok(s._none.verdict && s._none.tip);
});

test("돈그릇: 십신 10개 일진 풀이 + 그릇 5유형", () => {
  const m = load("money.json");
  for (const k of ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"]) {
    assert.ok(["in", "work", "out", "duty", "doc"].includes(m.days[k]?.kind) && m.days[k].label && m.days[k].line, k);
  }
  for (const k of ["무재", "재다신약", "군겁쟁재", "식상생재", "균형"]) assert.ok(m.vessel[k]?.name && m.vessel[k].verdict && m.vessel[k].tip, k);
});

test("봉한 칸: 오행 처방 5 + 연애 10(도화 유무·2027) + 귀인·교체기, 장면 대사 포함", () => {
  const l = load("locked.json");
  const SIP = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
  const scene = (x, k) => assert.ok(x.length >= 2 && x.every((m) => ["jae", "cat"].includes(m.who) && m.text), k + " 장면");
  for (const k of ["목", "화", "토", "금", "수"]) {
    const r = l.remedy[k];
    scene(r.scene, k);
    assert.ok(r.verdict && r.patterns.length === 3 && r.tips.length === 3 && r.close && r.env && r.people, k);
  }
  for (const k of SIP) {
    const v = l.love[k];
    scene(v.scene, k);
    assert.ok(v.verdict && v.patterns.length === 3 && v.dohwa.yes && v.dohwa.no && v.tip && l.love2027[k] && v.type && v.me && v.breakup, k);
  }
  scene(l.gwiin.scene, "귀인");
  scene(l.shift.scene, "교체기");
  assert.ok(l.gwiin.body && l.gwiin.tip && l.shift.before && l.shift.after);
});

test("납음 30 · 합충 풀이 · 12운성 · 신강신약 · 공망: 계산이 내놓는 모든 키에 글이 있음", async () => {
  const { nayin, STAGES } = await import("./saju.js");
  const N = load("nayin.json"), S = load("structure.json");
  for (let i = 0; i < 60; i++) {
    const n = N[nayin(GAN[i % 10] + JI[i % 12])];
    assert.ok(n?.slug && n.ko && n.image && n.line && n.body, GAN[i % 10] + JI[i % 12]);
  }
  assert.equal(new Set(Object.values(N).map((x) => x.slug)).size, 30);
  for (const k of ["甲己", "乙庚", "丙辛", "丁壬", "戊癸", "甲庚", "乙辛", "丙壬", "丁癸", "子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未", "子午", "丑未", "寅申", "卯酉", "辰戌", "巳亥", "申子辰", "寅午戌", "巳酉丑", "亥卯未"]) assert.ok(S.key[k], k);
  for (const p of ["년월", "년일", "년시", "월일", "월시", "일시"]) assert.ok(S.pos[p].합 && S.pos[p].충, p);
  for (const t of STAGES) assert.ok(S.stages[t]?.energy && S.stages[t].body, t);
  for (const l of ["극신약", "신약", "중화", "신강", "극신강"]) assert.ok(S.strength[l]?.verdict && S.strength[l].tip, l);
  for (const c of ["년", "월", "시", "none", "intro"]) assert.ok(S.gongmang[c], c);
});

test("궁합: 계산이 내놓는 관계 키마다 글이 있음", () => {
  const g = load("gunghap.json");
  for (const k of ["합", "비화", "챙김", "받음", "리드", "따름", "충"]) assert.ok(g.ilgan[k]?.title && g.ilgan[k].verdict && g.ilgan[k].body && g.ilgan[k].tip, k);
  for (const k of ["육합", "삼합", "같음", "무난", "충"]) assert.ok(g.ilji[k]?.verdict && g.ddi[k], k);
  assert.equal(g.grade.at(-1).min, 0);
  assert.ok(g.fill.includes("{el}") && g.noFill);
});

test("일주 60: 필드 완비, 이런 적 5개, 같은 일간 안에서 문장 중복 없음", () => {
  const FIELDS = ["image", "verdict", "first", "inside", "work", "love", "people", "weak", "tip"];
  for (let g = 0; g < 10; g++) {
    const file = load(`ilju/${GAN[g]}.json`);
    const jis = JI.filter((_, j) => j % 2 === g % 2);
    assert.deepEqual(Object.keys(file).sort(), [...jis].sort(), `${GAN[g]} 일지 목록`);
    const all = [];
    for (const j of jis) {
      const e = file[j];
      for (const f of FIELDS) assert.ok(typeof e[f] === "string" && e[f].trim(), `${GAN[g]}${j} ${f}`);
      assert.equal(typeof e.tag, "string", `${GAN[g]}${j} tag`);
      assert.equal(e.patterns?.length, 5, `${GAN[g]}${j} patterns 5개`);
      all.push(...e.patterns, e.verdict);
    }
    assert.equal(new Set(all).size, all.length, `${GAN[g]} 문장 중복`);
  }
});

test("십신 묶음 레이어: many·none × 5묶음", () => {
  const layers = load("layers.json");
  for (const kind of ["many", "none"]) {
    for (const f of ["비겁", "식상", "재성", "관성", "인성"]) {
      const l = layers[kind]?.[f];
      assert.ok(l?.title && l?.line && l?.tip && l?.patterns?.length >= 1, `${kind} ${f}`);
    }
  }
});

test("일주 주소: 60개 왕복, 겹치지 않음", async () => {
  const { GANJI60, iljuSlug, parseIlju } = await import("./catalog.js");
  assert.equal(iljuSlug("甲子"), "gapja");
  const slugs = GANJI60.map(iljuSlug);
  assert.equal(new Set(slugs).size, 60);
  for (const g of GANJI60) assert.equal(parseIlju(iljuSlug(g)), g);
  assert.equal(parseIlju("nope"), null);
});

test("2027 × 일주 60: 필드 완비, 좋은 일·조심할 일 3개씩, 같은 일간 안에서 중복 없음", () => {
  for (let g = 0; g < 10; g++) {
    const file = load(`year2027/${GAN[g]}.json`);
    const jis = JI.filter((_, j) => j % 2 === g % 2);
    assert.deepEqual(Object.keys(file).sort(), [...jis].sort(), `${GAN[g]} 일지 목록`);
    const all = [];
    for (const j of jis) {
      const e = file[j];
      for (const f of ["verdict", "relation", "body", "love", "money", "tip"]) assert.ok(typeof e[f] === "string" && e[f].trim(), `${GAN[g]}${j} ${f}`);
      assert.equal(e.good?.length, 3, `${GAN[g]}${j} good`);
      assert.equal(e.caution?.length, 3, `${GAN[g]}${j} caution`);
      all.push(e.verdict, ...e.good, ...e.caution);
    }
    assert.equal(new Set(all).size, all.length, `${GAN[g]} 문장 중복`);
  }
});

test("2027 띠별: 12띠 필드 완비, 월 12줄, 출생연도 1948~2009 전부, 연도 판결 중복 없음", async () => {
  const { ddiYears } = await import("./catalog.js");
  for (const j of JI) {
    const e = load(`ddi2027/${j}.json`);
    for (const f of ["verdict", "body", "love", "money", "tip"]) assert.ok(typeof e[f] === "string" && e[f].trim(), `${j} ${f}`);
    assert.equal(e.good?.length, 3, `${j} good`);
    assert.equal(e.caution?.length, 3, `${j} caution`);
    assert.equal(e.months?.length, 12, `${j} months`);
    for (const m of e.months) assert.ok(!/^\d+월\s*[:—]/.test(m), `${j} 월 이름은 화면이 붙인다: ${m.slice(0, 10)}`);
    const ys = ddiYears(j, 1948, 2009).map(String);
    assert.deepEqual(Object.keys(e.years).sort(), ys, `${j} 출생연도`);
    for (const y of ys) assert.ok(e.years[y].line && e.years[y].body && e.years[y].scene && e.years[y].tip, `${j} ${y}`);
    const lines = ys.map((y) => e.years[y].line);
    assert.equal(new Set(lines).size, lines.length, `${j} 연도 판결 중복`);
  }
});

test("토정비결: 144괘 전부, 필드 완비, 월 12줄, 상괘 안에서 판결 중복 없음", () => {
  for (let u = 1; u <= 8; u++) {
    const file = load(`tojeong/${u}.json`);
    const keys = [];
    for (let m = 1; m <= 6; m++) for (let l = 1; l <= 3; l++) keys.push(`${u}${m}${l}`);
    assert.deepEqual(Object.keys(file).sort(), keys, `상괘 ${u} 괘 목록`);
    for (const k of keys) {
      const e = file[k];
      for (const f of ["verse", "verseKo", "verdict", "body", "tip"]) assert.ok(typeof e[f] === "string" && e[f].trim(), `${k} ${f}`);
      assert.equal(e.good?.length, 3, `${k} good`);
      assert.equal(e.caution?.length, 3, `${k} caution`);
      assert.equal(e.months?.length, 12, `${k} months`);
    }
    const v = keys.map((k) => file[k].verdict);
    assert.equal(new Set(v).size, 18, `상괘 ${u} 판결 중복`);
  }
});

test("직업·적성: 일주 60 필드 완비, 격국 10", () => {
  for (let g = 0; g < 10; g++) {
    const file = load(`career/${GAN[g]}.json`);
    const jis = JI.filter((_, j) => j % 2 === g % 2);
    assert.deepEqual(Object.keys(file).sort(), [...jis].sort(), `${GAN[g]} 일지 목록`);
    for (const j of jis) {
      const e = file[j];
      for (const f of ["verdict", "style", "money", "boss", "tip"]) assert.ok(typeof e[f] === "string" && e[f].trim(), `${GAN[g]}${j} ${f}`);
      assert.equal(e.fit?.length, 3, `${GAN[g]}${j} fit`);
      assert.equal(e.unfit?.length, 2, `${GAN[g]}${j} unfit`);
      assert.ok(e.scene?.length >= 2 && e.scene.every((l) => ["jae", "cat"].includes(l.who) && l.text), `${GAN[g]}${j} scene`);
    }
  }
  const geok = load("career/geok.json");
  for (const k of ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"]) {
    assert.ok(geok[k]?.name && geok[k].line && geok[k].jobs?.length === 4 && geok[k].caution, `격국 ${k}`);
  }
});

test("내 일주 오늘 운세: 십신 10 × 변형 3, 지지 관계 10 × 변형 3", () => {
  const t = load("today-me.json");
  for (const k of ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"]) {
    const e = t.gan[k];
    assert.ok(e?.title && e.lines?.length === 3 && e.good?.length === 3 && e.caution?.length === 3, `gan ${k}`);
  }
  for (const k of ["육합", "충", "반합", "형", "파", "육해", "원진", "귀문", "같은 글자", "무난"]) assert.equal(t.ji[k]?.lines?.length, 3, `ji ${k}`);
});
