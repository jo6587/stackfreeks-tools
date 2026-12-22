// 내 정보는 이 기기에만 저장한다. 토스 저장소 → 브라우저 저장소 → 메모리 순서로 물러나고, 저장이 안 돼도 화면은 뜬다.
import { Storage } from '@apps-in-toss/web-framework';
import { sajuOf } from './person.js';

const KEY = 'fortune.me';
const MET = 'fortune.met'; // 이승재 자기소개를 봤으면 '1'. 내 정보와 섞지 않는다
const wait = (p, ms = 1500) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const local = {
  getItem: async (k) => window.localStorage.getItem(k),
  setItem: async (k, v) => window.localStorage.setItem(k, v),
  removeItem: async (k) => window.localStorage.removeItem(k),
};

export function parseMe(raw) {
  try {
    const m = JSON.parse(raw);
    const name = typeof m.name === 'string' ? m.name.trim().slice(0, 10) : '';
    if (!name || !m.input?.gender) return null;
    return { name, input: m.input, saju: sajuOf(m.input) };
  } catch {
    return null; // 깨진 값은 없는 것으로 본다
  }
}

export async function loadMe() {
  for (const s of [Storage, local]) {
    try {
      const me = parseMe(await wait(s.getItem(KEY)));
      if (me) return me;
    } catch { /* 다음 저장소 */ }
  }
  return null;
}

async function save(key, raw) {
  for (const s of [Storage, local]) {
    try { await wait(s.setItem(key, raw)); return true; } catch { /* 다음 저장소 */ }
  }
  return false;
}
async function remove(key) {
  for (const s of [Storage, local]) {
    try { await wait(s.removeItem(key)); } catch { /* 부른 쪽에서 확인 */ }
  }
}

/** 저장했으면 true */
export const saveMe = ({ name, input }) => save(KEY, JSON.stringify({ name, input }));

/** 두 곳에서 모두 지운다. 지워졌는지 다시 읽어 확인한다 */
export async function clearMe() {
  await remove(KEY);
  return (await loadMe()) === null;
}

/** 자기소개를 본 기기인지. 저장소를 못 쓰면 처음 보는 것으로 친다 */
export async function loadMet() {
  for (const s of [Storage, local]) {
    try { if ((await wait(s.getItem(MET))) === '1') return true; } catch { /* 다음 저장소 */ }
  }
  return false;
}
export const saveMet = () => save(MET, '1');
export const clearMet = () => remove(MET);
