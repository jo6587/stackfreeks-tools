// 사람 한 명의 입력(이름·생년월일·시·성별)을 검사하고 사주로 바꾼다. 화면과 저장값이 같은 검사를 쓴다.
import { calcSaju } from './saju.js';

// 우리 계산은 한국 시간에서 30분을 뺀 시각이 기준이라 자시가 23:30에 시작한다. 자시는 날짜가 넘어가므로 밤/새벽으로 나눈다.
export const SIJIN = [
  ['새벽 자시', '00:00~01:30', 0, 45], ['축시', '01:30~03:30', 2, 30], ['인시', '03:30~05:30', 4, 30],
  ['묘시', '05:30~07:30', 6, 30], ['진시', '07:30~09:30', 8, 30], ['사시', '09:30~11:30', 10, 30],
  ['오시', '11:30~13:30', 12, 30], ['미시', '13:30~15:30', 14, 30], ['신시', '15:30~17:30', 16, 30],
  ['유시', '17:30~19:30', 18, 30], ['술시', '19:30~21:30', 20, 30], ['해시', '21:30~23:30', 22, 30],
  ['밤 자시', '23:30~24:00', 23, 45],
];

export const EMPTY = { name: '', gender: '', calendar: 'solar', leap: false, year: '', month: '1', day: '1', sijin: null };

export function toInput(f) {
  const t = f.sijin === -1 || f.sijin === null ? null : SIJIN[f.sijin];
  return {
    year: Number(f.year), month: Number(f.month), day: Number(f.day),
    hour: t ? t[2] : null, minute: t ? t[3] : 0,
    calendar: f.calendar, leap: f.calendar === 'lunar' && Boolean(f.leap), gender: f.gender || null,
  };
}

export function toForm(name, input) {
  const i = SIJIN.findIndex((s) => s[2] === input.hour);
  return { name, gender: input.gender ?? '', calendar: input.calendar, leap: input.leap, year: String(input.year), month: String(input.month), day: String(input.day), sijin: input.hour === null ? -1 : i };
}

const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

/** 틀리면 Error('year' | 'date' | 'future' | 'shape'). today는 'YYYY-MM-DD'(한국 날짜), 없으면 앞날 검사를 건너뛴다 */
export function sajuOf(input, today = null) {
  if (!input || !['solar', 'lunar'].includes(input.calendar)) throw new Error('shape');
  if (!int(input.year, 1900, 2100)) throw new Error('year');
  if (!int(input.month, 1, 12) || !int(input.day, 1, 31)) throw new Error('date');
  if (input.hour !== null && !(int(input.hour, 0, 23) && int(input.minute, 0, 59))) throw new Error('shape');
  if (input.gender !== null && !['M', 'F'].includes(input.gender)) throw new Error('shape');
  if (input.calendar === 'solar' && new Date(Date.UTC(input.year, input.month - 1, input.day)).getUTCDate() !== input.day) throw new Error('date');
  let saju;
  try { saju = calcSaju(input); } catch { throw new Error('date'); }
  if (today && saju.solarDate > today) throw new Error('future');
  return saju;
}

export const WHY = {
  year: '연도를 1900년부터 숫자 네 자리로 넣어 주세요.',
  date: '달력에 없는 날짜예요. 음력이면 그달 일수와 윤달을 다시 봐 주세요.',
  future: '아직 오지 않은 날이에요. 태어난 날을 다시 봐 주세요.',
  shape: '빈칸이 있어요. 다시 골라 주세요.',
};
