import test from "node:test";
import assert from "node:assert/strict";
import { tojeong, taese, wolgeon, iljin } from "./tojeong.js";
import { kMonth, kLunarToSolar, solarToKLunar } from "./klunar.js";
import lunar from "lunar-javascript";

const L = (s, target) => {
  const leap = s.includes("윤");
  const [y, m, d] = s.replace("윤", "").split("-").map(Number);
  return tojeong({ year: y, month: m, day: d, calendar: "lunar", leap }, target).gwae;
};

test("한국 음력: 2027 월표(KASI)와 같고, 중국 음력과 다른 달을 바로잡는다", () => {
  const ymd = (jd) => lunar.Solar.fromJulianDay(jd).toYmd().slice(5);
  const got = Array.from({ length: 12 }, (_, i) => { const x = kMonth(2027, i + 1); return `${ymd(x.start)}/${x.days}`; });
  assert.deepEqual(got, ["02-07/29", "03-08/30", "04-07/29", "05-06/30", "06-05/29", "07-04/29", "08-02/30", "09-01/29", "09-30/29", "10-29/30", "11-28/30", "12-28/30"]);
  assert.equal(kLunarToSolar(2027, 12, 30).toYmd(), "2028-01-26");
  assert.deepEqual(solarToKLunar(1990, 11, 15), { year: 1990, month: 9, day: 28, leap: false });
  assert.deepEqual(solarToKLunar(2027, 2, 6), { year: 2026, month: 12, day: 30, leap: false });
  assert.deepEqual(solarToKLunar(1990, 1, 20), { year: 1989, month: 12, day: 24, leap: false });
});

test("토정 수표: 출처 대조값", () => {
  assert.equal(taese("辛巳"), 16);
  assert.equal(taese("丙午"), 16);
  assert.equal(taese("己卯"), 19);
  assert.equal(taese("丁未"), 19);
  assert.equal(wolgeon("丙子"), 16);
  assert.equal(wolgeon("戊戌"), 10);
  assert.equal(iljin("戊午"), 12);
  assert.equal(iljin("辛亥"), 16);
});

test("토정비결 공개 예제: chunun 212, cynicalkim 531(한국 음력)", () => {
  assert.equal(L("1976-08-26", 2005), "212");
  assert.equal(L("1990-09-28", 2026), "531");
  assert.equal(L("1990-04-21", 2026), "521"); // 달 번호 월건(주류). 절기 월건 계산기는 551
});

test("토정비결 2027 계산 벡터 (ALGORITHM.md §7.2)", () => {
  const V = {
    "1990-04-21": "163", "1991-04-21": "863", "1985-01-01": "662", "1985-01-15": "663", "2000-01-29": "762",
    "1996-01-30": "363", "1960-12-30": "711", "1972-12-29": "313", "1988-03-30": "311", "1977-06-30": "613",
    "2020-윤04-15": "363", "1989-12-24": "212", "1970-02-30": "551", "2001-08-15": "621", "1955-11-03": "431",
    "2026-10-10": "552", "2027-01-01": "462",
  };
  for (const [k, v] of Object.entries(V)) assert.equal(L(k), v, k);
  assert.equal(tojeong({ year: 1990, month: 1, day: 20, calendar: "solar" }).gwae, "212"); // 양력 → 음력 1989-12-24
});

test("토정비결 2027 하괘 전체표 (ALGORITHM.md §7.3)", () => {
  const T = [
    "222112321111223222332211331223", "122333321211222111322321233211", "133322313222233133311332211231",
    "123311113232233322213313231132", "221113312133331121112211332231", "223112222131331113332112131223",
    "211133322313222233133311332211", "233122333321211222111322321231", "132221113312133331121112211331",
    "331223112222131331113332112131", "221333222112321111223222332211", "331223112222131331113332112131",
  ];
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= 30; d++) assert.equal(String(tojeong({ year: 1990, month: m, day: d, calendar: "lunar" }).lower), T[m - 1][d - 1], `${m}/${d}`);
  }
});

test("한국 음력 윤달 자리: 2012 윤3월(중국 윤4월), 2017 윤5월(중국 윤6월)", () => {
  assert.deepEqual(solarToKLunar(2012, 4, 21), { year: 2012, month: 3, day: 1, leap: true });
  assert.deepEqual(solarToKLunar(2012, 5, 21), { year: 2012, month: 4, day: 1, leap: false });
  assert.deepEqual(solarToKLunar(2017, 6, 24), { year: 2017, month: 5, day: 1, leap: true });
  assert.deepEqual(solarToKLunar(2017, 7, 23), { year: 2017, month: 6, day: 1, leap: false });
  assert.equal(kLunarToSolar(2012, 3, 1, true).toYmd(), "2012-04-21");
  assert.equal(kLunarToSolar(2017, 6, 1).toYmd(), "2017-07-23");
  assert.throws(() => kLunarToSolar(2012, 4, 1, true)); // 한국 2012엔 윤4월이 없다
});
