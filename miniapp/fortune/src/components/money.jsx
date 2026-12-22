import { useMemo, useState } from 'react';
import { useApp, useShowed } from '@/app-context';
import { moneyVessel, monthIljin, sipsin, GAN_KO, JI_KO } from '@/lib/saju';
import MONEY from '@/content/money.json';
import { AiText, Banner, Card, ShareButton, Tip, Verdict } from './ui';

const KIND = {
  in: { mark: '재', color: '#8a6410', name: '들어오는 날' },
  work: { mark: '벌', color: '#2f6f40', name: '버는 날' },
  out: { mark: '샘', color: '#b3261e', name: '새는 날' },
  duty: { mark: '출', color: '#5d646c', name: '나갈 돈' },
  doc: { mark: '문', color: '#2f5a8c', name: '문서·지갑 닫기' },
};
const JAE = new Set(['편재', '정재']);

/** 그달 일진을 일간 기준 십신으로 보고 돈 흐름을 찍은 달력 */
function Month({ ilgan, y, m, d }) {
  const [sel, setSel] = useState(d || 1);
  const days = useMemo(() => monthIljin(y, m).map((x) => {
    const sip = sipsin(ilgan, x.ganji[0]);
    return { ...x, sip, big: JAE.has(sip) && JAE.has(sipsin(ilgan, x.ganji[1])), ...MONEY.days[sip] };
  }), [ilgan, y, m]);
  const pad = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const s = days[sel - 1];
  const pick = (k) => days.filter((x) => x.kind === k).map((x) => x.day).join(', ');
  return (
    <>
      <Card>
        <h2 className="font-serif text-xl font-bold">{y}년 {m}월</h2>
        <div aria-hidden="true" className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted">{[...'일월화수목금토'].map((w) => <span key={w}>{w}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: pad }, (_, i) => <span key={`p${i}`} />)}
          {days.map((x) => (
            <button key={x.day} type="button" onClick={() => setSel(x.day)} aria-label={`${m}월 ${x.day}일 ${x.label}`} aria-pressed={x.day === sel} className={`relative flex min-h-12 flex-col items-center justify-center rounded-lg border ${x.day === sel ? 'border-text bg-ink-2' : 'border-line'}`}>
              <span className={`text-xs ${x.day === d ? 'font-bold text-seal underline' : ''}`}>{x.day}</span>
              <span className="font-serif text-sm font-bold" style={{ color: KIND[x.kind].color }}>{KIND[x.kind].mark}{x.big ? '★' : ''}</span>
            </button>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {Object.entries(KIND).map(([k, v]) => <li key={k}><b style={{ color: v.color }}>{v.mark}</b> {v.name}</li>)}
          <li><b style={{ color: KIND.in.color }}>★</b> 돈 글자 겹친 날</li>
        </ul>
      </Card>
      <Card tag={`${m}월 ${s.day}일${s.day === d ? ' · 오늘' : ''} · ${GAN_KO[s.ganji[0]]}${JI_KO[s.ganji[1]]}일 · ${s.sip}`} className="mt-3">
        <p className="font-serif text-lg font-bold" style={{ color: KIND[s.kind].color }}>{s.label}{s.big ? ' ★' : ''}</p>
        <p className="mt-1 leading-relaxed">&ldquo;{s.line}&rdquo; <span className="text-xs text-muted">먹물</span></p>
      </Card>
      <Card tag={`${m}월 한눈에`} className="mt-3">
        {['in', 'work', 'out'].map((k) => <p key={k} className="mt-1 text-sm leading-relaxed"><b style={{ color: KIND[k].color }}>{KIND[k].name}</b> · {pick(k) || '없음'}{pick(k) ? '일' : ''}</p>)}
      </Card>
    </>
  );
}

/** 돈그릇과 이번 달·다음 달 달력. 전체 사주와 재물운 메뉴가 같이 쓴다 */
export function Money({ saju }) {
  const { today } = useApp();
  const [next, setNext] = useState(false);
  const v = MONEY.vessel[moneyVessel(saju)];
  const nm = today.m === 12 ? { y: today.y + 1, m: 1, d: 0 } : { y: today.y, m: today.m + 1, d: 0 };
  const cur = next ? nm : today;
  return (
    <>
      <Card tag="먹물이 감정한 돈그릇">
        <h2 className="font-serif text-2xl font-bold">{v.name}</h2>
        <div className="mt-2"><Verdict>&ldquo;{v.verdict}&rdquo;</Verdict></div>
        <p className="mt-2 leading-relaxed">{v.body}</p>
        <Tip>{v.tip}</Tip>
      </Card>
      <div className="my-4 grid grid-cols-2 gap-2">
        {[[false, `${today.m}월`, '이번 달'], [true, `${nm.m}월`, '다음 달']].map(([on, t, l]) => (
          <button key={l} type="button" aria-pressed={next === on} onClick={() => setNext(on)} className={`rounded-xl border py-3 ${next === on ? 'border-gold bg-gold font-bold text-white' : 'border-line bg-paper'}`}>{l} · {t}</button>
        ))}
      </div>
      <Month key={`${cur.y}-${cur.m}-${cur.d}`} ilgan={saju.ilgan} y={cur.y} m={cur.m} d={cur.d} />
      <p className="mt-3 text-xs leading-relaxed text-muted">그날 일진과 태어난 날의 천간(일간)이 무슨 사이인지로만 본 재미용 달력이에요. 투자나 재무 판단의 근거로 쓰지 마세요.</p>
      <ShareButton text={`내 돈그릇은 '${v.name}'이래. 이번 달 돈 들어오는 날도 나옴`} label="내 돈그릇 공유하기" />
    </>
  );
}

export default function MoneyScreen() {
  const { me } = useApp();
  useShowed();
  return (
    <div className="px-4 pb-10 pt-4">
      <Banner name="card-money" alt="엽전 더미 위에 앉은 검은 고양이 먹물" pos="50% 25%" />
      <h1 className="mt-4 font-serif text-2xl font-bold">재물운과 돈 달력</h1>
      <p className="mb-4 mt-2 leading-relaxed text-muted">&ldquo;매일 바뀌는 일진이 {me.name} 일간한테 돈 글자냐, 몫 뺏는 글자냐. 그거 달력에 찍어 둔 거다냥.&rdquo;</p>
      <Money saju={me.saju} />
      <AiText className="mt-4 text-center" />
    </div>
  );
}
