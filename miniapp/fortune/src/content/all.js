// 미리 써 둔 풀이를 모두 앱 안에 싣는다. 실행 중에 받아 오는 글이 없다.
import cover from './cover.json';
import year2027 from './year2027.json';

const byKey = (files) => Object.fromEntries(Object.entries(files).map(([path, data]) => [path.match(/([^/]+)\.json$/)[1], data]));

export const PERSONALITY = byKey(import.meta.glob('./personality/*.json', { eager: true, import: 'default' }));
export const ILJU = byKey(import.meta.glob('./ilju/*.json', { eager: true, import: 'default' }));
export const YEAR_ILJU = byKey(import.meta.glob('./year2027/*.json', { eager: true, import: 'default' }));
export const CAREER = byKey(import.meta.glob('./career/*.json', { eager: true, import: 'default' }));
export const MONTHLY = byKey(import.meta.glob('./monthly2027/*.json', { eager: true, import: 'default' }));
export const DDI2027 = byKey(import.meta.glob('./ddi2027/*.json', { eager: true, import: 'default' }));
export const TODAY = byKey(import.meta.glob('./today/*.json', { eager: true, import: 'default' }));
export const TOJEONG = byKey(import.meta.glob('./tojeong/*.json', { eager: true, import: 'default' }));

/** 한 사람 명부에 필요한 풀이만 고른다 */
export function readingOf(saju) {
  const g = saju.ilgan, j = saju.pillars.day.ji;
  return {
    cover: cover[g],
    personality: PERSONALITY[g][saju.wolji],
    ilju: ILJU[g][j],
    year: year2027[g],
    year2: YEAR_ILJU[g][j],
    career: CAREER[g][j],
  };
}
