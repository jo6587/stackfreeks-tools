import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { graniteEvent } from '@apps-in-toss/web-framework';
import { AppContext } from '@/app-context';
import { kstDay, untilMidnight } from '@/lib/day';
import { logEvent } from '@/lib/events';
import { clearMe, clearMet, loadMe, loadMet, saveMe, saveMet } from '@/lib/store';
import Home from '@/components/home';
import Intake from '@/components/intake';
import Reader from '@/components/reader';
import NewYear from '@/components/newyear';
import Gunghap from '@/components/gunghap';
import Tojeong from '@/components/tojeong';
import MoneyScreen from '@/components/money';

const SCREENS = { home: Home, intake: Intake, saju: Reader, newyear: NewYear, gunghap: Gunghap, tojeong: Tojeong, money: MoneyScreen };
const NEEDS_ME = new Set(['saju', 'gunghap', 'tojeong', 'money']);

/** 한국 날짜. 자정이 지나거나 앱으로 돌아오면 새로 센다 */
function useToday() {
  const [today, setToday] = useState(() => kstDay());
  useEffect(() => {
    let timer;
    const check = () => {
      setToday((t) => { const now = kstDay(); return now.no === t.no ? t : now; });
      clearTimeout(timer);
      timer = setTimeout(check, Math.min(untilMidnight() + 50, 60000));
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    window.addEventListener('focus', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  return today;
}

export default function App() {
  const today = useToday();
  const [me, setMe] = useState(undefined); // undefined 읽는 중, null 없음
  const [saved, setSaved] = useState(true); // 이 기기에 저장됐는지
  const [met, setMet] = useState(undefined); // 이승재 자기소개를 봤는지. undefined 읽는 중(화면은 기다리지 않는다)
  const [at, setAt] = useState({ name: 'home', arg: null, key: 0 });
  const memory = useRef({}); // 읽던 자리. 앱을 끄면 사라진다
  const fresh = useRef(false); // 생일을 새로 넣고 아직 결과를 못 봤는지. 저장하지 않는다
  const back = useRef(null); // 화면이 정한 '한 단계 뒤로'. 처리했으면 true

  useEffect(() => {
    let alive = true;
    loadMe().then((m) => alive && setMe((cur) => cur ?? m));
    loadMet().then((m) => alive && setMet((cur) => cur ?? m));
    return () => { alive = false; };
  }, []);

  const go = useCallback((name, arg = null) => {
    back.current = null;
    setAt((a) => ({ name, arg, key: a.key + 1 }));
    window.scrollTo(0, 0);
  }, []);
  const home = useCallback(() => go('home'), [go]);
  const open = useCallback((name) => (NEEDS_ME.has(name) && !me ? go('intake', { then: name }) : go(name)), [go, me]);
  const setBack = useCallback((fn) => { back.current = fn; }, []);

  // 토스 내비게이션 바의 뒤로가기 하나만 쓴다. 첫 화면에서는 구독하지 않아야 미니앱이 그대로 닫힌다.
  const isHome = at.name === 'home';
  useEffect(() => {
    if (isHome) return undefined;
    try {
      return graniteEvent.addEventListener('backEvent', { onEvent: () => { if (!back.current?.()) home(); }, onError: () => {} });
    } catch {
      return undefined;
    }
  }, [isHome, home]);

  const record = useCallback((name) => logEvent(name, at.name), [at.name]);
  const showed = useCallback(() => {
    if (!fresh.current) return;
    fresh.current = false;
    record('fortune_first_result');
  }, [record]);

  const keepMe = useCallback(async (next, remember, edited) => {
    if (!edited) fresh.current = true;
    setMe(next);
    memory.current = {};
    setSaved(remember ? await saveMe(next) : (await clearMe(), false));
  }, []);
  const forgetMe = useCallback(async () => {
    const [ok] = await Promise.all([clearMe(), clearMet()]); // 기기에 아무것도 안 남긴다. 그래서 자기소개도 다시 나온다
    if (ok) { fresh.current = false; setMe(null); setMet(false); memory.current = {}; }
    return ok;
  }, []);
  const meet = useCallback(() => { setMet(true); saveMet(); }, []);

  const value = useMemo(() => ({ me, saved, today, go, open, home, setBack, keepMe, forgetMe, met, meet, record, showed, memory: memory.current }), [me, saved, today, go, open, home, setBack, keepMe, forgetMe, met, meet, record, showed]);
  if (me === undefined) return <p className="p-10 text-center text-muted">명부를 찾고 있어요…</p>;
  const Screen = SCREENS[at.name];
  return (
    <AppContext.Provider value={value}>
      <main className="mx-auto max-w-md"><Screen key={at.key} arg={at.arg} /></main>
    </AppContext.Provider>
  );
}
