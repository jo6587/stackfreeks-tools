// 토정비결 작괘. 근거·예외 결정·테스트 벡터는 research/tojeong/ALGORITHM.md
// 상괘 = (세는 나이 + 당년 태세수) % 8, 중괘 = (당년 생월 날수 + 생월 월건수) % 6, 하괘 = (생일 + 당년 그 날 일진수) % 3, 0이면 나누는 수
import lunar from "lunar-javascript";
import { kMonth, solarToKLunar } from "./klunar.js";

const { Solar } = lunar;
export const TARGET_YEAR = 2027;

const GANS = "甲乙丙丁戊己庚辛壬癸", JIS = "子丑寅卯辰巳午未申酉戌亥";
const GAN_N = { 甲: 9, 己: 9, 乙: 8, 庚: 8, 丙: 7, 辛: 7, 丁: 6, 壬: 6, 戊: 5, 癸: 5 };
const JI_N = { 子: 9, 午: 9, 丑: 8, 未: 8, 寅: 7, 申: 7, 卯: 6, 酉: 6, 辰: 5, 戌: 5, 巳: 4, 亥: 4 };
const JI_TAESE = { 子: 11, 丑: 13, 寅: 10, 卯: 10, 辰: 13, 巳: 9, 午: 9, 未: 13, 申: 12, 酉: 12, 戌: 13, 亥: 11 };

export const taese = (gz) => GAN_N[gz[0]] + JI_TAESE[gz[1]];
export const wolgeon = (gz) => GAN_N[gz[0]] + JI_N[gz[1]];
export const iljin = (gz) => taese(gz) - 2;

const yearGanji = (y) => GANS[(y - 4) % 10] + JIS[(y - 4) % 12];
/** 월건법: 음력 달 번호로 월 간지 (정월 = 寅, 천간은 해 천간에서) */
function monthGanji(yearGan, num) {
  const first = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }[yearGan];
  return GANS[(first + num - 1) % 10] + JIS[(num + 1) % 12];
}
const r = (a, n) => a % n || n;

/**
 * input: { year, month, day, calendar: "lunar"|"solar", leap }. 음력은 한국 음력으로 받는다.
 * 윤달생은 같은 번호 평달로, 그해 작은달의 30일생은 생일수 30 + 그믐 일진으로 본다.
 */
export function tojeong(input, target = TARGET_YEAR) {
  const b = input.calendar === "solar"
    ? solarToKLunar(input.year, input.month, input.day)
    : { year: input.year, month: input.month, day: input.day, leap: Boolean(input.leap) };
  if (!(b.month >= 1 && b.month <= 12 && b.day >= 1 && b.day <= 30)) throw new Error("bad lunar date");

  const ygz = yearGanji(target);
  const age = target - b.year + 1;
  const m = kMonth(target, b.month);
  const dayGz = Solar.fromJulianDay(m.start + Math.min(b.day, m.days) - 1).getLunar().getDayInGanZhi();

  const upper = r(age + taese(ygz), 8);
  const middle = r(m.days + wolgeon(monthGanji(ygz[0], b.month)), 6);
  const lower = r(b.day + iljin(dayGz), 3);
  return { gwae: `${upper}${middle}${lower}`, upper, middle, lower, age, lunar: b };
}
