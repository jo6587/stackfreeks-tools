// 한국 음력(KASI). lunar-javascript는 중국 음력(베이징 UTC+8)이라 합삭이 베이징 23시대에 걸린 달은
// 한국(UTC+9)에서 초하루가 하루 늦다. 달 번호·윤달은 라이브러리를 따르고 초하루만 한국 시각으로 다시 잡는다.
// 윤달 자리가 한·중 다른 해는 RELABEL로 바로잡는다. UTC+8:30 시절(1954~61)은 그 사이 베이징 23시대 합삭이
// 전부 23:30 이후라(1954-02·1955-02·1958-02) 한국 기준 +1시간과 결과가 같아 따로 보정하지 않는다.
import lunar from "lunar-javascript";

const { ShouXingUtil, Solar, Lunar, LunarYear, LunarMonth } = lunar;
const J2000 = Solar.J2000;

// 중국 달 번호(윤달은 음수) → 한국 달 번호. KST로 중기가 없는 달이 한국 윤달 (KASI 2012 윤3월, 2017 윤5월)
const RELABEL = { 2012: { 4: -3, [-4]: 4 }, 2017: { 6: -5, [-6]: 6 } };
const toKorean = (y, cn) => RELABEL[y]?.[cn] ?? cn;
function toChinese(y, ko) {
  const map = Object.entries(RELABEL[y] ?? {});
  const hit = map.find(([, v]) => v === ko);
  if (hit) return Number(hit[0]);
  if (map.some(([k]) => Number(k) === ko)) throw new Error("no such lunar month"); // 중국에만 있는 윤달
  return ko;
}

/** 라이브러리 음력 달(LunarMonth)의 한국 초하루 (율리우스일, 정수) */
function kStart(month) {
  const first = month.getFirstJulianDay();
  const k = Math.round((first - 2451551) / 29.5306);
  let best = null;
  for (const kk of [k - 1, k, k + 1]) {
    const t = ShouXingUtil.shuoHigh(kk * 2 * Math.PI); // 베이징 시각 합삭, J2000 기준 일수
    if (best === null || Math.abs(t - (first - J2000)) < Math.abs(best - (first - J2000))) best = t;
  }
  return Math.floor(best + 1 / 24 + 0.5) + J2000;
}

const nextOf = (month) => {
  const list = LunarYear.fromYear(month.getYear()).getMonths();
  const i = list.findIndex((x) => x.getYear() === month.getYear() && x.getMonth() === month.getMonth());
  return list[i + 1] ?? LunarYear.fromYear(month.getYear() + 1).getMonths().find((x) => x.getYear() === month.getYear() + 1);
};
const prevOf = (month) => {
  const list = LunarYear.fromYear(month.getYear()).getMonths();
  const i = list.findIndex((x) => x.getYear() === month.getYear() && x.getMonth() === month.getMonth());
  return list[i - 1];
};

/** 한국 음력 y년 m월(윤달이면 leap)의 초하루 율리우스일과 날수 */
export function kMonth(y, m, leap = false) {
  const month = LunarMonth.fromYm(y, toChinese(y, leap ? -m : m));
  if (!month) throw new Error("no such lunar month");
  const start = kStart(month);
  return { start, days: kStart(nextOf(month)) - start };
}

/** 한국 음력 → 양력 Solar */
export function kLunarToSolar(y, m, d, leap = false) {
  const { start, days } = kMonth(y, m, leap);
  if (!(d >= 1 && d <= days)) throw new Error("no such lunar day");
  return Solar.fromJulianDay(start + d - 1);
}

/** 양력 → 한국 음력 { year, month, day, leap } */
export function solarToKLunar(y, m, d) {
  const jd = Solar.fromYmdHms(y, m, d, 12, 0, 0).getJulianDay(); // 정오 = 정수 율리우스일
  const l = Lunar.fromSolar(Solar.fromYmd(y, m, d));
  let month = LunarMonth.fromYm(l.getYear(), l.getMonth());
  let start = kStart(month);
  if (jd < start) {
    month = prevOf(month);
    start = kStart(month);
  }
  const ko = toKorean(month.getYear(), month.getMonth());
  return { year: month.getYear(), month: Math.abs(ko), day: jd - start + 1, leap: ko < 0 };
}
