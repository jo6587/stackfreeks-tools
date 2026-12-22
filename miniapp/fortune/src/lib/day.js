// 오늘은 언제나 한국 날짜로 센다. 휴대폰 시간대가 달라도, 앱을 켜 둔 채 자정을 넘겨도 맞는다.
const KST = 9 * 3600000, DAY = 86400000;

export function kstDay(ms = Date.now()) {
  const d = new Date(ms + KST);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  return { ms, y, m, d: day, week: '일월화수목금토'[d.getUTCDay()], no: Math.floor((ms + KST) / DAY), ymd: `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
}

/** 다음 한국 자정까지 남은 시간(ms) */
export const untilMidnight = (ms = Date.now()) => DAY - ((ms + KST) % DAY);

/** 2027년을 오늘 기준으로 부르는 말 */
export const yearWord = (y) => (y === 2026 ? '내년' : y === 2027 ? '올해' : '2027년');
