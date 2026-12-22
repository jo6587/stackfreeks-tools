import lunar from "lunar-javascript";
import { kLunarToSolar } from "./klunar.js";

const { Solar, LunarUtil } = lunar;

const GAN_KO = { 甲: "갑", 乙: "을", 丙: "병", 丁: "정", 戊: "무", 己: "기", 庚: "경", 辛: "신", 壬: "임", 癸: "계" };
const JI_KO = { 子: "자", 丑: "축", 寅: "인", 卯: "묘", 辰: "진", 巳: "사", 午: "오", 未: "미", 申: "신", 酉: "유", 戌: "술", 亥: "해" };
const OHAENG = {
  甲: "목", 乙: "목", 丙: "화", 丁: "화", 戊: "토", 己: "토", 庚: "금", 辛: "금", 壬: "수", 癸: "수",
  寅: "목", 卯: "목", 巳: "화", 午: "화", 辰: "토", 戌: "토", 丑: "토", 未: "토", 申: "금", 酉: "금", 亥: "수", 子: "수",
};
const DDI = { 子: "쥐", 丑: "소", 寅: "호랑이", 卯: "토끼", 辰: "용", 巳: "뱀", 午: "말", 未: "양", 申: "원숭이", 酉: "닭", 戌: "개", 亥: "돼지" };

// KST 입력을 분 단위로 당긴 양력 시각
function shift(solar, minutes) {
  const t = new Date(
    Date.UTC(solar.getYear(), solar.getMonth() - 1, solar.getDay(), solar.getHour(), solar.getMinute()) - minutes * 60000,
  );
  return Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0);
}

function pillar(ganji) {
  const [gan, ji] = ganji;
  return { gan, ji, ko: GAN_KO[gan] + JI_KO[ji] };
}

/**
 * @param {{year:number, month:number, day:number, hour?:number|null, minute?:number, calendar?:"solar"|"lunar", leap?:boolean}} input
 * hour 가 null/undefined 면 시주 없음 (시간 모름). gender("M"|"F")가 있으면 대운도 계산.
 */
export function calcSaju({ year, month, day, hour = null, minute = 0, calendar = "solar", leap = false, gender = null }) {
  const known = hour !== null && hour !== undefined;
  const h = known ? hour : 12;
  const m = known ? minute : 0;
  // 음력은 한국 음력(KASI)으로 받는다. 라이브러리(중국 음력)로 바로 바꾸면 하루 어긋나는 달이 있다 (lib/klunar.js)
  const ls = calendar === "lunar" ? kLunarToSolar(year, month, day, leap) : null;
  const solar = ls
    ? Solar.fromYmdHms(ls.getYear(), ls.getMonth(), ls.getDay(), h, m, 0)
    : Solar.fromYmdHms(year, month, day, h, m, 0);

  // 라이브러리 절기 시각은 베이징(UTC+8). 년·월주는 KST-60분으로 절입 정확히.
  const ecYM = shift(solar, 60).getLunar().getEightChar();
  // 일·시주는 한국 관례 KST-30분 (자시 23:30 시작). 시간 모르면 정오 기준 일주만.
  // ponytail: 썸머타임(1948~60, 1987~88)·출생지 경도 보정 없음, 필요해지면 shift 분 조정
  const ecDT = (known ? shift(solar, 30) : solar).getLunar().getEightChar();
  ecDT.setSect(1); // 23시대(보정 후) = 다음 날 일주. 야자시 학설 미적용

  const pillars = {
    year: pillar(ecYM.getYear()),
    month: pillar(ecYM.getMonth()),
    day: pillar(ecDT.getDay()),
    hour: known ? pillar(ecDT.getTime()) : null,
  };

  const ohaeng = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const p of Object.values(pillars)) {
    if (!p) continue;
    ohaeng[OHAENG[p.gan]]++;
    ohaeng[OHAENG[p.ji]]++;
  }

  for (const [k, p] of Object.entries(pillars)) {
    if (!p) continue;
    p.ganSip = k === "day" ? "본인" : sipsin(pillars.day.gan, p.gan);
    p.jiSip = sipsin(pillars.day.gan, p.ji);
  }

  // 대운: 성별·년간 음양으로 순행/역행. 나이는 라이브러리 기준(세는 나이). 첫 항목은 대운 전이라 제외
  const daeun = gender
    ? ecYM.getYun(gender === "M" ? 1 : 0).getDaYun().slice(1, 9).map((d) => ({ age: d.getStartAge(), ganji: d.getGanZhi() }))
    : null;

  return {
    solarDate: solar.toYmd(),
    pillars,
    daeun,
    sinsal: sinsal(pillars),
    ilgan: pillars.day.gan,
    wolji: pillars.month.ji,
    ddi: DDI[pillars.year.ji],
    ohaeng,
  };
}

const YANG = new Set([..."甲丙戊庚壬子寅辰午申戌"]);
// 지지의 본기(대표 천간): 십신은 이 천간 기준으로 본다
const HIDDEN = { 子: "癸", 丑: "己", 寅: "甲", 卯: "乙", 辰: "戊", 巳: "丙", 午: "丁", 未: "己", 申: "庚", 酉: "辛", 戌: "戊", 亥: "壬" };
const GEN = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const CTRL = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };

/** 일간(me) 기준 다른 글자(천간 또는 지지)의 십신 */
export function sipsin(me, ch) {
  const other = HIDDEN[ch] ?? ch;
  const a = OHAENG[me], b = OHAENG[other], same = YANG.has(me) === YANG.has(other);
  if (a === b) return same ? "비견" : "겁재";
  if (GEN[a] === b) return same ? "식신" : "상관";
  if (CTRL[a] === b) return same ? "편재" : "정재";
  if (CTRL[b] === a) return same ? "편관" : "정관";
  return same ? "편인" : "정인";
}

const SAMHAP = { 申: "수", 子: "수", 辰: "수", 寅: "화", 午: "화", 戌: "화", 巳: "금", 酉: "금", 丑: "금", 亥: "목", 卯: "목", 未: "목" };
const SAL = {
  도화살: { 수: "酉", 화: "卯", 금: "午", 목: "子" },
  역마살: { 수: "寅", 화: "申", 금: "亥", 목: "巳" },
  화개살: { 수: "辰", 화: "戌", 금: "丑", 목: "未" },
};
const GWIIN = { 甲: "丑未", 戊: "丑未", 庚: "丑未", 乙: "子申", 己: "子申", 丙: "亥酉", 丁: "亥酉", 辛: "寅午", 壬: "卯巳", 癸: "卯巳" };
const COL = { year: "년", month: "월", day: "일", hour: "시" };

/**
 * 신살: 도화·역마·화개는 년지·일지의 삼합 기준, 천을귀인은 일간 기준.
 * 반환: [{ name, kind: "살"|"귀인", at: ["월", ...] }]  (해당 글자가 있는 기둥)
 */
export function sinsal(pillars) {
  const cols = Object.entries(pillars).filter(([, p]) => p);
  const found = [];
  for (const [name, table] of Object.entries(SAL)) {
    const targets = new Set([pillars.year.ji, pillars.day.ji].map((j) => table[SAMHAP[j]]));
    const at = cols.filter(([, p]) => targets.has(p.ji)).map(([k]) => COL[k]);
    if (at.length) found.push({ name, kind: "살", at });
  }
  const g = cols.filter(([, p]) => GWIIN[pillars.day.gan].includes(p.ji)).map(([k]) => COL[k]);
  if (g.length) found.push({ name: "천을귀인", kind: "귀인", at: g });
  return found;
}

/**
 * 대운 흐름: 대운 글자가 원국에서 모자란 오행을 채우면 오르막, 넘치는 오행에 얹으면 내리막.
 * ponytail: 용신·격국 판단 없는 단순 보정. 화면엔 '흐름 참고용'으로만 표시
 * now 기준 세는 나이로 지금 대운(current, 대운 전이면 -1)도 돌려준다.
 */
export function daeunFlow(saju, now = new Date()) {
  const avg = Object.values(saju.ohaeng).reduce((a, b) => a + b, 0) / 5;
  const need = (ch) => avg - saju.ohaeng[OHAENG[ch]];
  const list = saju.daeun.map((d) => {
    const [g, j] = d.ganji;
    const score = Math.round(Math.min(95, Math.max(10, 50 + 12 * (need(g) + need(j)))));
    return { ...d, gan: g, ji: j, sip: sipsin(saju.ilgan, g), jiSip: sipsin(saju.ilgan, j), score };
  });
  const age = new Date(now.getTime() + 9 * 3600000).getUTCFullYear() - Number(saju.solarDate.slice(0, 4)) + 1;
  return { list, age, current: list.findLastIndex((d) => d.age <= age) };
}

/** from년부터 n년 동안 해 지지가 천을귀인 글자인 해 (년지 = (년-4) mod 12) */
export function gwiinYears(ilgan, from, n = 12) {
  const order = Object.keys(JI_KO);
  return Array.from({ length: n }, (_, i) => from + i).filter((y) => GWIIN[ilgan].includes(order[(y - 4) % 12]));
}

/** 양력 한 달의 날짜별 일진. [{ day, ganji }] */
export function monthIljin(year, month) {
  const n = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => ({ day: i + 1, ganji: Solar.fromYmd(year, month, i + 1).getLunar().getDayInGanZhi() }));
}

/**
 * 돈그릇: 원국(일간 제외 7~5글자)의 재성·식상·비겁·인성 개수로 다섯 유형.
 * ponytail: 개수만 본다(강약·위치 가중 없음). 유형 경계가 어색하면 기준 숫자만 조정
 */
export function moneyVessel(saju) {
  const n = { 재: 0, 식: 0, 비: 0, 인: 0 };
  const G = { 편재: "재", 정재: "재", 식신: "식", 상관: "식", 비견: "비", 겁재: "비", 편인: "인", 정인: "인" };
  for (const p of Object.values(saju.pillars)) {
    if (!p) continue;
    for (const x of [p.ganSip, p.jiSip]) if (G[x]) n[G[x]]++;
  }
  if (n.재 === 0) return "무재";
  if (n.재 >= 3 && n.비 + n.인 <= 1) return "재다신약";
  if (n.비 >= 3 && n.재 <= 1) return "군겁쟁재";
  if (n.식 >= 1) return "식상생재";
  return "균형";
}

const GANS = "甲乙丙丁戊己庚辛壬癸", JIS = "子丑寅卯辰巳午未申酉戌亥";

/** 납음오행 (예: "甲子" → "海中金"). 라이브러리 표(간체 한자) 그대로 */
export const nayin = (ganji) => LunarUtil.NAYIN[ganji];

export const STAGES = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
const SAENG = { 甲: "亥", 丙: "寅", 戊: "寅", 庚: "巳", 壬: "申", 乙: "午", 丁: "酉", 己: "酉", 辛: "子", 癸: "卯" };
/** 12운성: 일간(gan)이 지지(ji)에서 어느 단계인지. 양간은 순행, 음간은 역행 */
export function stage(gan, ji) {
  const d = JIS.indexOf(ji) - JIS.indexOf(SAENG[gan]);
  return STAGES[((YANG.has(gan) ? d : -d) % 12 + 12) % 12];
}

/** 공망: 일주가 속한 순(旬)에서 빠진 지지 두 개 */
export function gongmang(dayGanji) {
  const start = (JIS.indexOf(dayGanji[1]) - GANS.indexOf(dayGanji[0]) + 12) % 12;
  return JIS[(start + 10) % 12] + JIS[(start + 11) % 12];
}

const PAIRS = {
  천간합: ["甲己", "乙庚", "丙辛", "丁壬", "戊癸"],
  천간충: ["甲庚", "乙辛", "丙壬", "丁癸"],
  육합: ["子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未"],
  충: ["子午", "丑未", "寅申", "卯酉", "辰戌", "巳亥"],
};
const SAMHAP_GROUP = ["申子辰", "寅午戌", "巳酉丑", "亥卯未"];
/**
 * 기둥 사이 합·충. 반환: [{ type, key, cols: ["년","일"] }]
 * key는 PAIRS의 표기(순서 고정) 또는 삼합 묶음. 반합은 왕지(子午卯酉)가 낀 두 글자만.
 * ponytail: 형·파·해는 안 본다. 필요해지면 PAIRS에 표만 추가
 */
export function relations(pillars) {
  const cols = Object.entries(pillars).filter(([, p]) => p).map(([k, p]) => [COL[k], p]);
  const out = [];
  for (let a = 0; a < cols.length; a++) {
    for (let b = a + 1; b < cols.length; b++) {
      const [ca, pa] = cols[a], [cb, pb] = cols[b];
      for (const [type, list] of Object.entries(PAIRS)) {
        const part = type.startsWith("천간") ? "gan" : "ji";
        const key = list.find((k) => k === pa[part] + pb[part] || k === pb[part] + pa[part]);
        if (key) out.push({ type, key, cols: [ca, cb] });
      }
    }
  }
  for (const g of SAMHAP_GROUP) {
    const hit = cols.filter(([, p]) => g.includes(p.ji));
    const kinds = new Set(hit.map(([, p]) => p.ji));
    if (kinds.size === 3) out.push({ type: "삼합", key: g, cols: hit.map(([c]) => c) });
    else if (kinds.size === 2 && kinds.has(g[1])) out.push({ type: "반합", key: g, cols: hit.map(([c]) => c) });
  }
  return out;
}

/**
 * 신강·신약: 나를 돕는 글자(비겁·인성) 비중. 월지 3, 일지 2, 나머지 1점.
 * ponytail: 통근·투간·합화 무시한 점수식. 경계 사례가 어색하면 가중치만 조정
 */
export function strength(pillars) {
  const HELP = new Set(["비견", "겁재", "편인", "정인"]);
  const items = [
    [pillars.month.jiSip, 3], [pillars.day.jiSip, 2], [pillars.year.ganSip, 1], [pillars.year.jiSip, 1], [pillars.month.ganSip, 1],
    ...(pillars.hour ? [[pillars.hour.ganSip, 1], [pillars.hour.jiSip, 1]] : []),
  ];
  const total = items.reduce((a, [, w]) => a + w, 0);
  const ratio = items.reduce((a, [s, w]) => a + (HELP.has(s) ? w : 0), 0) / total;
  const level = ratio < 0.2 ? "극신약" : ratio < 0.4 ? "신약" : ratio <= 0.6 ? "중화" : ratio <= 0.8 ? "신강" : "극신강";
  return { level, ratio };
}

const FAMILY = { 비견: "비겁", 겁재: "비겁", 식신: "식상", 상관: "식상", 편재: "재성", 정재: "재성", 편관: "관성", 정관: "관성", 편인: "인성", 정인: "인성" };
/**
 * 십신 묶음 개수: 일간을 뺀 글자(시주 모르면 5개, 알면 7개)를 비겁·식상·재성·관성·인성으로 센다.
 * many = 3개 이상(많은 순), none = 0개. 시주를 모르면 빈 칸이 시주에 있을 수 있어 none은 화면에서 안 쓴다.
 */
export function families(pillars) {
  const n = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  for (const p of Object.values(pillars)) {
    if (!p) continue;
    for (const s of [p.ganSip, p.jiSip]) if (FAMILY[s]) n[FAMILY[s]]++;
  }
  const keys = Object.keys(n);
  return { n, many: keys.filter((k) => n[k] >= 3).sort((a, b) => n[b] - n[a]), none: keys.filter((k) => n[k] === 0) };
}

const JI_EXTRA = {
  형: ["丑戌", "戌未", "丑未", "寅巳", "巳申", "寅申", "子卯"],
  파: ["子酉", "丑辰", "寅亥", "卯午", "巳申", "未戌"],
  육해: ["子未", "丑午", "寅巳", "卯辰", "申亥", "酉戌"],
  원진: ["子未", "丑午", "寅酉", "卯申", "辰亥", "巳戌"],
  귀문: ["子酉", "丑午", "寅未", "卯申", "辰亥", "巳戌"],
};
/** 지지 두 글자 사이 관계 이름들 (세운·궁합 설명용). 예: 丑·未 → ["충", "형"] */
export function jiPair(x, y) {
  if (x === y) return ["같은 글자"];
  const has = (list) => list.some((k) => k === x + y || k === y + x);
  const out = [];
  if (has(PAIRS.육합)) out.push("육합");
  if (has(PAIRS.충)) out.push("충");
  if (SAMHAP_GROUP.some((g) => g.includes(x) && g.includes(y))) out.push("반합");
  for (const [name, list] of Object.entries(JI_EXTRA)) if (has(list)) out.push(name);
  return out;
}

const hasPair = (type, x, y) => PAIRS[type].some((k) => k === x + y || k === y + x);
const sameSamhap = (x, y) => x !== y && SAMHAP_GROUP.some((g) => g.includes(x) && g.includes(y));
const ILGAN_REL = { 비견: "비화", 겁재: "비화", 식신: "챙김", 상관: "챙김", 편재: "리드", 정재: "리드", 편관: "따름", 정관: "따름", 편인: "받음", 정인: "받음" };
const jiRel = (x, y) => (x === y ? "같음" : hasPair("육합", x, y) ? "육합" : hasPair("충", x, y) ? "충" : sameSamhap(x, y) ? "삼합" : "무난");
const W = {
  ilgan: { 합: 15, 비화: 3, 챙김: 6, 받음: 6, 리드: 2, 따름: 2, 충: -8 },
  ilji: { 육합: 12, 삼합: 8, 같음: 3, 무난: 0, 충: -10 },
  ddi: { 육합: 5, 삼합: 4, 같음: 0, 무난: 0, 충: -4 },
};

/**
 * 궁합 (a 기준): 일간 관계, 일지(배우자 자리) 관계, 띠(년지) 관계, 서로 없는 오행 채워 주기.
 * 점수는 62점에서 가감하는 참고용 (35~97). a·b를 바꾸면 일간 관계만 거울(챙김↔받음, 리드↔따름)이고 점수는 같다.
 * ponytail: 원진·귀문·용신 궁합은 안 본다. 필요해지면 W 표와 관계 함수만 추가
 */
export function gunghap(a, b) {
  const ia = a.ilgan, ib = b.ilgan;
  const ilgan = hasPair("천간합", ia, ib) ? "합" : hasPair("천간충", ia, ib) ? "충" : ILGAN_REL[sipsin(ia, ib)];
  const ilji = jiRel(a.pillars.day.ji, b.pillars.day.ji);
  const ddi = jiRel(a.pillars.year.ji, b.pillars.year.ji);
  const fill = (x, y) => Object.keys(x.ohaeng).filter((el) => x.ohaeng[el] === 0 && y.ohaeng[el] >= 2);
  const fillA = fill(a, b), fillB = fill(b, a); // fillA: b가 a에게 채워 주는 오행
  const raw = 62 + W.ilgan[ilgan] + W.ilji[ilji] + W.ddi[ddi] + Math.min(12, 4 * (fillA.length + fillB.length));
  return { ilgan, ilji, ddi, fillA, fillB, score: Math.max(35, Math.min(97, raw)) };
}

/** from년부터 n년 동안 해의 천간이나 지지가 el 오행인 해. [{ year, ganji }] */
export function elementYears(el, from, n = 10) {
  return Array.from({ length: n }, (_, i) => from + i)
    .map((year) => ({ year, ganji: GANS[(year - 4) % 10] + JIS[(year - 4) % 12] }))
    .filter(({ ganji }) => OHAENG[ganji[0]] === el || OHAENG[ganji[1]] === el);
}

/** 인연이 닿기 쉬운 달: 월지가 일지(배우자 자리)와 육합·삼합이거나, 년지·일지 기준 도화 글자인 달 */
export function inyeonMonths(saju, months) {
  const d = saju.pillars.day.ji;
  const dohwa = new Set([saju.pillars.year.ji, d].map((j) => SAL.도화살[SAMHAP[j]]));
  return months.flatMap((m) => {
    const j = m.ganji[1];
    const why = hasPair("육합", d, j) ? "배우자 자리와 짝이 맞는 달" : sameSamhap(d, j) ? "배우자 자리와 같은 편인 달" : dohwa.has(j) ? "도화(끌림)가 드는 달" : null;
    return why ? [{ ...m, why }] : [];
  });
}

const SAMJAE_START = { 申: "寅", 子: "寅", 辰: "寅", 巳: "亥", 酉: "亥", 丑: "亥", 寅: "申", 午: "申", 戌: "申", 亥: "巳", 卯: "巳", 未: "巳" };
/** 삼재: 띠 지지(ddi)가 그해 지지(yearJi)에서 들삼재·눌삼재·날삼재인지, 아니면 null */
export function samjae(ddi, yearJi) {
  const d = (JIS.indexOf(yearJi) - JIS.indexOf(SAMJAE_START[ddi]) + 12) % 12;
  return ["들삼재", "눌삼재", "날삼재"][d] ?? null;
}

const DAY_REL_ORDER = ["충", "육합", "원진", "형", "반합", "귀문", "파", "육해", "같은 글자"];
/**
 * 내 일주 오늘 운세 키: 일진 천간 → 내 일간 기준 십신, 일진 지지 ↔ 내 일지 관계(여럿이면 센 것 하나).
 * v: 날짜마다 돌아가는 문장 변형 번호(0~2). dayNo는 KST 날짜 일련번호
 */
export function todayMeKey(saju, iljin, dayNo) {
  const rels = jiPair(saju.pillars.day.ji, iljin[1]);
  return { gan: sipsin(saju.ilgan, iljin[0]), ji: DAY_REL_ORDER.find((r) => rels.includes(r)) ?? "무난", v: ((dayNo % 3) + 3) % 3 };
}

/** 오늘(KST 날짜)의 일진. 예: "甲子" */
export function todayIljin(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600000);
  return Solar.fromYmd(kst.getUTCFullYear(), kst.getUTCMonth() + 1, kst.getUTCDate()).getLunar().getDayInGanZhi();
}

export { GAN_KO, JI_KO, OHAENG, DDI, SAL, GWIIN };
