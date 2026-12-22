// 백업 check.mjs의 글 검사(금지 표현, 두루뭉술한 장면)를 그대로 옮겼다. 폴더 위치만 다르다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../content/', import.meta.url);
const files = readdirSync(root, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.json'));
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const BANNED = ['신과함께', '해원맥', '덕춘', '사망 시기', '죽는 날', '죽을 나이', '수명은', '매수하세요', '종목 추천'];
const VAGUE = ['편입니다', '편이', '경향', '수도 있', '때때로', '가끔은'];

test('금지 표현이 없다', () => {
  assert.ok(files.length > 50);
  for (const f of files) for (const w of BANNED) assert.ok(!read(f).includes(w), `${f}: ${w}`);
});

const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const goodBad = (data) => Object.values(data).flatMap((e) => [...(e.good ?? []), ...(e.caution ?? [])]);
function patternsOf(f) {
  const data = JSON.parse(read(f));
  if (/^(sipsin|unseong)\.json$/.test(f)) return strings(data);
  if (f === 'today-me.json') return Object.values(data.gan).flatMap((e) => [...e.good, ...e.caution]);
  if (f.startsWith('career/')) return f.endsWith('geok.json') ? [] : Object.values(data).flatMap((e) => [...(e.fit ?? []), ...(e.unfit ?? [])]);
  if (f.startsWith('tojeong/') || f.startsWith('year2027/')) return goodBad(data);
  if (f.startsWith('ddi2027/')) return [...data.good, ...data.caution, ...Object.values(data.years).map((y) => y.scene)];
  if (f === 'layers.json') return Object.values(data).flatMap((k) => Object.values(k).flatMap((l) => l.patterns ?? []));
  return f.startsWith('ilju/') ? Object.values(data).flatMap((e) => e.patterns ?? []) : [];
}

test('장면 글이 두루뭉술하지 않다', () => {
  const list = files.flatMap((f) => patternsOf(f).map((t) => [f, t]));
  assert.ok(list.length > 1000, String(list.length));
  for (const [f, t] of list) for (const w of VAGUE) assert.ok(!t.includes(w), `${f}: ${w} - ${t}`);
});
