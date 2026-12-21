// 웹 테스트(test/vibe-age/index.html)에서 문항·유형·채점·문구·스타일을 읽어 온다. 원본은 웹 페이지 하나뿐이다.
// 웹 페이지의 모양이 바뀌어 못 찾으면 빌드를 멈춘다.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PAGE = fileURLToPath(new URL('../../test/vibe-age/index.html', import.meta.url));

function between(src, from, to) {
  const a = src.indexOf(from);
  const b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`웹 원본에서 "${from}" ~ "${to}" 구간을 못 찾았어요: ${PAGE}`);
  return src.slice(a, b);
}

export function readWebQuiz() {
  const html = readFileSync(PAGE, 'utf8');
  const dataCode = between(html, 'var BANDS = [', 'var TOTAL =');
  const scoreCode = between(html, 'function vibeAge()', 'function showResult()');
  const i18nCode = between(html, 'window.SF_PAGE_I18N =', '</script>').replace('window.SF_PAGE_I18N =', 'return ');
  const css = between(html, '.ye-card {', '.about p {');

  // 우리 저장소의 코드를 빌드하는 컴퓨터에서만 실행한다. 번들에는 결과(JSON)와 채점 함수만 들어간다.
  const { BANDS, AREAS, QUESTIONS } = new Function(`${dataCode}; return { BANDS, AREAS, QUESTIONS };`)();
  const text = new Function(i18nCode)().ko;
  const bands = BANDS.map((b) => ({ max: b.max, range: b.range.ko, ...b.ko, match: b.match }));
  const questions = QUESTIONS.map((q) => ({ area: AREAS[q.area].ko, text: q.ko, opts: q.opts.map((o) => ({ text: o.ko, a: o.a })) }));
  if (questions.length !== 12 || bands.length !== 8) throw new Error('문항 12개, 유형 8개가 아니에요. 웹 원본을 확인해 주세요.');

  const js = `
export const BANDS = ${JSON.stringify(bands)};
export const QUESTIONS = ${JSON.stringify(questions)};
export const TEXT = ${JSON.stringify(text)};
var TOTAL = QUESTIONS.length, answers = [];
${scoreCode}
export function score(picked) { answers = picked; var age = vibeAge(); return { age: age, band: bandOf(age) }; }
`;
  return { js, css };
}
