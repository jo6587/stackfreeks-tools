import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/app-context';
import { EMPTY, SIJIN, WHY, sajuOf, toForm, toInput } from '@/lib/person';
import { C, J, Primary, Scene, whoName } from './ui';

const CONFIRM = 4;
const STEP_NAMES = ['성함', '성별', '생년월일', '태어난 시'];
const ASK = [
  J('shh', '열람 신청서부터 쓸게요. 성함이요? 별명도 됩니다.'),
  J('default', '성별 칸이요. 10년마다 바뀌는 대운 방향을 정할 때 써요.'),
  J('default', '생년월일 불러주세요. 양력인지 음력인지도요.'),
  J('default', "태어난 시는요? 모르시면 '모름'이요."),
];
export const dateText = (f) => `${f.calendar === 'lunar' ? '음력' : '양력'} ${f.year}년 ${f.month}월 ${f.day}일${f.leap && f.calendar === 'lunar' ? ' (윤달)' : ''}`;
export const timeText = (f) => (f.sijin === -1 || f.sijin === null ? '모름' : `${SIJIN[f.sijin][0]} (${SIJIN[f.sijin][1]})`);

/** 양력·음력, 연·월·일 입력칸. 내 정보와 궁합 상대가 같이 쓴다 */
export function DateFields({ f, set, label = '' }) {
  const on = (k) => (e) => set({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-3">
      <div className="flex min-h-8 items-center gap-5">
        {[['solar', '양력'], ['lunar', '음력']].map(([v, t]) => (
          <label key={v} className="flex items-center gap-2"><input type="radio" name={`${label}cal`} checked={f.calendar === v} onChange={() => set({ ...f, calendar: v })} /> {t}</label>
        ))}
        {f.calendar === 'lunar' && <label className="flex items-center gap-2"><input type="checkbox" checked={f.leap} onChange={(e) => set({ ...f, leap: e.target.checked })} /> 윤달</label>}
      </div>
      <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-2">
        <input inputMode="numeric" maxLength={4} placeholder="1995" aria-label={`${label}태어난 해`} value={f.year} onChange={(e) => set({ ...f, year: e.target.value.replace(/\D/g, '') })} />
        <select aria-label={`${label}월`} value={f.month} onChange={on('month')}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}</select>
        <select aria-label={`${label}일`} value={f.day} onChange={on('day')}>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}일</option>)}</select>
      </div>
    </div>
  );
}

/** 이승재가 받아 적는 신청서. arg: { then: 다 쓰고 갈 화면, edit: 저장된 정보 고치기 } */
export default function Intake({ arg }) {
  const { me, today, go, home, keepMe, setBack } = useApp();
  const editMe = Boolean(arg?.edit && me);
  const then = arg?.then ?? 'home';
  const [form, setForm] = useState(() => (editMe ? toForm(me.name, me.input) : EMPTY));
  const [step, setStep] = useState(editMe ? CONFIRM : 0);
  const [fixing, setFixing] = useState(false); // 확인 카드에서 한 칸만 고치는 중
  const [line, setLine] = useState(() => (editMe ? J('default', '적어 둔 신청서예요. 틀린 칸을 눌러 주세요.') : J('shh', '어서 오세요… 쉿. 여긴 비공식 창구예요. 신청서부터 쓸게요. 성함이요? 별명도 됩니다.')));
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(null); // 명부 찾는 동안의 대사들
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function to(next, l) {
    setError('');
    if (fixing) { setFixing(false); setLine(J('smile', '고쳤습니다. 다른 칸도 맞는지 봐 주세요.')); setStep(CONFIRM); return; }
    setLine(l);
    setStep(next);
  }
  useEffect(() => {
    setBack(() => {
      if (busy) return true;
      setError('');
      if (fixing) { setFixing(false); setStep(CONFIRM); setLine(J('default', '그대로 둘게요.')); return true; }
      if (step === 0 || (editMe && step === CONFIRM)) return false;
      setStep(step - 1);
      setLine(ASK[step - 1]);
      return true;
    });
  }, [setBack, step, fixing, busy, editMe]);

  function submitName(e) {
    e.preventDefault();
    const name = form.name.trim().slice(0, 10);
    if (!name) return setError('성함 칸이 비었어요. 별명이라도 괜찮아요.');
    setForm({ ...form, name });
    return to(1, J('smile', `${name} 님… 이름은 멀쩡하네요. 팔자도 그런지 볼게요. 성별 칸이요.`));
  }
  function pickGender(g) {
    setForm({ ...form, gender: g });
    to(2, ASK[2]);
  }
  function submitDate(e) {
    e.preventDefault();
    try { sajuOf(toInput({ ...form, sijin: -1 }), today.ymd); } catch (err) {
      setLine(J('panic', '어… 명부에 없는 날짜라는데요?'));
      return setError(WHY[err.message] ?? WHY.date);
    }
    return to(3, J('default', `${form.year}년생… 서고 안쪽 칸이네요. 태어난 시는요? 모르시면 '모름'이요.`));
  }
  function pickTime(i) {
    setForm({ ...form, sijin: i });
    to(CONFIRM, J('shh', '다 받았어요. 틀린 데 있으면 지금 고쳐 주세요.'));
  }
  function edit(i) {
    setFixing(true);
    setStep(i);
    setLine(J('default', `${STEP_NAMES[i]} 칸 다시 받을게요.`));
  }
  function open() {
    const input = toInput(form);
    let saju;
    try { saju = sajuOf(input, today.ymd); } catch (err) { setError(WHY[err.message] ?? WHY.date); return; }
    const lines = then === 'home'
      ? [C('annoyed', '냥. 승재 또 몰래 꺼낸다.'), C('default', '오늘 장 찾았다. 읽어라냥.')]
      : [J('panic', '(과장님 자리 비우셨는지 확인 중…)'), J('smile', `찾았습니다. ${form.name} 님 명부, 지금 펼칩니다.`)];
    setBusy(true);
    setLine(lines[0]);
    timers.current.push(setTimeout(() => setLine(lines[1]), 900));
    timers.current.push(setTimeout(() => { keepMe({ name: form.name, input, saju }, remember, editMe); go(then); }, 1900));
  }

  const rows = [form.name, form.gender === 'F' ? '여자' : '남자', dateText(form), timeText(form)];
  return (
    <div className="flex h-dvh flex-col" data-step={step}>
      <Scene line={line} className="min-h-[150px] flex-1" />
      <div className="safe-b max-h-[72dvh] shrink-0 space-y-3 overflow-y-auto border-t border-line px-4 pt-4">
        <div role="status" className="paper rounded-2xl p-4">
          <p className="text-xs font-bold text-gold">{whoName(line)}</p>
          <p className="mt-1 leading-relaxed">{line.text}</p>
        </div>
        {!busy && step === 0 && (
          <form onSubmit={submitName} className="flex gap-2">
            <input maxLength={10} placeholder="홍길동" aria-label="이름 또는 별명" autoComplete="off" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="flex-1" />
            <button className="shrink-0 rounded-xl bg-gold px-5 font-bold text-white">다음</button>
          </form>
        )}
        {!busy && step === 1 && (
          <div className="grid grid-cols-2 gap-2">
            {[['F', '여자예요'], ['M', '남자예요']].map(([v, t]) => <button key={v} type="button" onClick={() => pickGender(v)} className="rounded-xl border border-line bg-paper py-4">{t}</button>)}
          </div>
        )}
        {!busy && step === 2 && (
          <form onSubmit={submitDate} className="space-y-3">
            <DateFields f={form} set={setForm} />
            <button className="w-full rounded-xl bg-gold py-3.5 font-bold text-white">다음</button>
          </form>
        )}
        {!busy && step === 3 && (
          <div className="grid grid-cols-3 gap-2">
            {SIJIN.map(([t, range], i) => (
              <button key={t} type="button" onClick={() => pickTime(i)} className="rounded-xl border border-line bg-paper px-1 py-2 text-center">
                <span className="block text-sm font-bold">{t}</span><span className="block whitespace-nowrap text-xs text-muted">{range}</span>
              </button>
            ))}
            <button type="button" onClick={() => pickTime(-1)} className="col-span-2 rounded-xl border border-gold bg-paper py-2 font-bold">모름</button>
          </div>
        )}
        {!busy && step === CONFIRM && (
          <div>
            <dl className="divide-y divide-line">
              {rows.map((v, i) => (
                <div key={STEP_NAMES[i]} className="flex items-center gap-3 py-2">
                  <dt className="w-16 shrink-0 text-sm text-muted">{STEP_NAMES[i]}</dt><dd className="flex-1 font-bold">{v}</dd>
                  <button type="button" onClick={() => edit(i)} aria-label={`${STEP_NAMES[i]} 고치기`} className="px-2 py-1.5 text-sm text-gold underline underline-offset-4">고치기</button>
                </div>
              ))}
            </dl>
            <label className="flex items-center gap-2 py-3 text-sm"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> 이 기기에 저장하고 다음에도 바로 보기</label>
            <Primary onClick={open}>{editMe ? '이대로 저장하기' : then === 'home' ? '오늘의 운세 보기' : '명부 펼치기'}</Primary>
          </div>
        )}
        {error && <p role="alert" className="text-sm font-bold text-seal">{error}</p>}
        <p className="text-center text-xs leading-relaxed text-muted">사주를 계산하려고 생년월일을 받아요. 계산도 저장도 이 기기 안에서만 하고 밖으로 보내지 않아요.</p>
        {!busy && step === 0 && <button type="button" onClick={home} className="block w-full py-1 text-center text-sm text-muted underline underline-offset-4">나중에 넣을게요</button>}
      </div>
    </div>
  );
}
