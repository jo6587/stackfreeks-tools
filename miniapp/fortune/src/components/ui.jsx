import { useEffect, useState } from 'react';
import { useApp, useShowed } from '@/app-context';
import { shareText } from '@/lib/share';

const IMG = Object.fromEntries(Object.entries(import.meta.glob('../img/*.webp', { eager: true, import: 'default' })).map(([p, url]) => [p.match(/([^/]+)\.webp$/)[1], url]));
export const img = (name) => IMG[name];
export const portraitOf = (l) => (l.who === 'boss' ? 'boss-silhouette' : l.who === 'cat' ? `mukmul-${l.face}` : `jae-${l.face}`);
export const whoName = (l) => (l.who === 'cat' ? '서고지기 먹물' : '차사 이승재');
export const J = (face, text) => ({ who: 'jae', face, text });
export const C = (face, text) => ({ who: 'cat', face, text });

// 원본에서 갓 윗부분이 잘린 그림. 장면 위쪽 끝에 붙여 잘린 자리가 안 보이게 한다
const CUT = new Set(['jae-panic', 'jae-shh', 'jae-smile', 'boss-silhouette']); // 과장님은 배경째 꽉 채운다
const ALT = { cat: '검은 고양이 먹물', jae: '차사 이승재', boss: '창호지에 비친 과장님 그림자' };

// 그림 폭을 1로 본 얼굴 중심(가로, 세로)과 잘라낼 크기
const FACE = {
  'jae-default': [0.505, 0.38, 0.36], 'jae-panic': [0.46, 0.35, 0.38], 'jae-shh': [0.475, 0.28, 0.38], 'jae-smile': [0.465, 0.31, 0.38],
  'mukmul-annoyed': [0.3, 0.22, 0.46], 'mukmul-default': [0.525, 0.19, 0.32],
};
/** 대사 옆의 작은 얼굴 */
function Face({ line }) {
  const p = portraitOf(line), [x, y, w] = FACE[p], k = 48 / w;
  return <span className="scene h-12 w-12 shrink-0 rounded-full"><img src={img(p)} alt="" className="absolute max-w-none" style={{ width: k, left: 24 - x * k, top: 24 - y * k }} /></span>;
}

/** 어두운 서고를 배경으로 인물이 서 있는 장면 그림 */
export function Scene({ line, className = '', children }) {
  const p = portraitOf(line);
  return (
    <div className={`scene ${className}`}>
      <img className="bg" src={img('bg')} alt="" />
      <img key={p} className={`who pop ${CUT.has(p) ? 'cut' : ''}`} src={img(p)} alt={ALT[line.who]} />
      <span className="ai-chip">AI로 만든 그림</span>
      {children}
    </div>
  );
}

/** 메뉴 맨 위에 까는 그림 */
export function Banner({ name, alt, pos = '50% 40%' }) {
  return (
    <div className="relative overflow-hidden rounded-2xl">
      <img src={img(name)} alt={alt} className="block aspect-[16/9] w-full object-cover" style={{ objectPosition: pos }} />
      <span className="ai-chip">AI로 만든 그림</span>
    </div>
  );
}

export const AiText = ({ className = '' }) => <p className={`text-xs text-muted ${className}`}>AI로 만든 풀이예요. 재미로 봐 주세요.</p>;

export function Card({ tag, children, className = '' }) {
  return (
    <section className={`paper rounded-2xl p-5 ${className}`}>
      {tag && <p className="mb-2 text-xs font-bold tracking-wide text-gold">{tag}</p>}
      {children}
    </section>
  );
}
export const Verdict = ({ children }) => <p className="font-serif text-xl font-bold leading-snug">{children}</p>;
export const Tip = ({ children, label = '처방' }) => <p className="mt-4 rounded-lg bg-ink-2 px-4 py-3 text-sm leading-relaxed"><b className="text-gold">{label} · </b>{children}</p>;
export const Row = ({ k, children }) => <p className="mt-2 text-sm leading-relaxed"><b className="text-gold">{k}</b> · {children}</p>;
export const Part = ({ label, children }) => (
  <div className="mt-4">
    <p className="text-xs font-bold text-gold">{label}</p>
    <p className="mt-1 leading-relaxed">{children}</p>
  </div>
);
export function Bullets({ label, items, mark = '·', color = 'text-gold' }) {
  return (
    <div className="mt-4">
      {label && <p className="text-xs font-bold text-gold">{label}</p>}
      <ul className="mt-2 space-y-1.5 text-sm leading-relaxed">
        {items.map((t) => <li key={t} className="flex gap-2"><span aria-hidden="true" className={`font-bold ${color}`}>{mark}</span><span>{t}</span></li>)}
      </ul>
    </div>
  );
}
export const Primary = ({ className = '', ...p }) => <button type="button" {...p} className={`w-full rounded-xl bg-seal px-4 py-4 font-bold text-white disabled:opacity-50 ${className}`} />;
export const Ghost = ({ className = '', ...p }) => <button type="button" {...p} className={`w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm ${className}`} />;

/** 토스 공유 창 열기. 이름과 생년월일은 안 담긴다 */
export function ShareButton({ text, label, className = 'mt-3' }) {
  const { record } = useApp();
  const [state, setState] = useState('');
  async function open() {
    if (state === 'busy') return;
    setState('busy');
    try { await shareText(text); } catch { setState('fail'); return; }
    setState('');
    record('share_done');
  }
  return (
    <div className={className}>
      <Ghost onClick={open}>{label}</Ghost>
      {state === 'fail' && <p role="status" className="mt-1 text-center text-xs text-muted">지금은 공유 창을 열 수 없어요. 잠시 뒤에 다시 눌러 주세요.</p>}
    </div>
  );
}

const CHAR_MS = 35;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 한 줄씩 말하는 장면. 누르면 글자를 다 찍고, 한 번 더 누르면 다음 줄, 마지막 줄 뒤엔 onDone */
export function Talk({ lines, onDone, endLabel = '명부 넘기기' }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(() => (calm() ? 999 : 0));
  const l = lines[i];
  const done = n >= l.text.length;
  useEffect(() => {
    if (done) return undefined;
    const id = setTimeout(() => setN((v) => v + 1), CHAR_MS);
    return () => clearTimeout(id);
  }, [n, done]);
  function tap() {
    if (!done) return setN(999);
    if (i < lines.length - 1) { setN(calm() ? 999 : 0); return setI(i + 1); }
    return onDone();
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-talk>
      <Scene line={l} className="min-h-0 flex-1">
        <button type="button" onClick={onDone} className="absolute left-3 top-2 rounded-full bg-black/60 px-4 py-2 text-xs text-white">건너뛰기</button>
      </Scene>
      <button type="button" onClick={tap} className="block w-full border-t border-line bg-paper p-5 text-left" data-tap>
        <span className="block text-xs font-bold text-gold">{whoName(l)}</span>
        <span className="mt-1 block min-h-[5.2rem] text-base leading-relaxed">
          <span aria-hidden="true">{l.text.slice(0, n)}<span className="invisible">{l.text.slice(n)}</span></span>
          <span className="sr-only" aria-live="polite">{l.text}</span>
        </span>
        <span className={`block text-right text-xs text-muted ${done ? '' : 'opacity-0'}`}>{i < lines.length - 1 ? '다음 ▼' : `${endLabel} ▼`}</span>
      </button>
    </div>
  );
}

/** 대사 → 풀이 카드를 한 장씩 넘기는 틀. pages: [{ title, talk, body }] */
export function Book({ pages, at, setAt, seen, setSeen, onEnd, endLabel, toc = false }) {
  const [open, setOpen] = useState(false);
  const n = pages.length;
  const cur = pages[Math.min(at, n - 1)];
  const last = cur.talk.at(-1);
  useShowed(!open && seen.has(cur.title)); // 대사 뒤 풀이 카드가 보일 때
  const turn = (i) => { setOpen(false); setAt(i); };
  const mark = (on) => setSeen((s) => { const x = new Set(s); if (on) x.add(cur.title); else x.delete(cur.title); return x; });
  return (
    <div className="flex h-dvh flex-col" data-page={cur.title}>
      <div className="px-4 pb-3 pt-3">
        <div className="flex min-h-9 items-center justify-between gap-2">
          <h1 className="font-serif text-lg font-bold">{cur.title}</h1>
          <span className="flex items-center gap-3 text-sm text-muted">
            <span className="tabular-nums">{at + 1} / {n}</span>
            {toc && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs text-text">목차</button>}
          </span>
        </div>
        <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded bg-ink-2"><div className="h-full rounded bg-gold" style={{ width: `${((at + 1) / n) * 100}%` }} /></div>
      </div>
      {open ? (
        <ol className="min-h-0 flex-1 overflow-y-auto border-t border-line px-4 py-2">
          {pages.map((p, i) => (
            <li key={p.title}><button type="button" aria-current={i === at ? 'page' : undefined} onClick={() => turn(i)} className={`flex w-full gap-3 border-b border-line py-3 text-left ${i === at ? 'font-bold text-seal' : ''}`}><span className="w-6 tabular-nums text-muted">{i + 1}</span>{p.title}</button></li>
          ))}
        </ol>
      ) : !seen.has(cur.title) ? (
        <Talk key={cur.title} lines={cur.talk} onDone={() => mark(true)} />
      ) : (
        <div key={cur.title} className="min-h-0 flex-1 overflow-y-auto border-t border-line px-4 py-4" data-body>
          <div className="mb-4 flex items-center gap-3">
            <Face line={last} />
            <p className="flex-1 text-sm leading-relaxed">&ldquo;{last.text}&rdquo;</p>
            <button type="button" onClick={() => mark(false)} className="shrink-0 rounded-full border border-line bg-paper px-3 py-2 text-xs">대사 다시</button>
          </div>
          <div className="pop">{cur.body}</div>
          <AiText className="mt-4 text-center" />
        </div>
      )}
      <div className="safe-b grid grid-cols-2 gap-2 border-t border-line px-3 pt-3">
        <button type="button" disabled={at === 0} onClick={() => turn(at - 1)} className="rounded-xl border border-line bg-paper py-3 disabled:opacity-40">앞 장</button>
        {at < n - 1
          ? <button type="button" onClick={() => turn(at + 1)} className="rounded-xl bg-gold py-3 font-bold text-white">다음 장</button>
          : <button type="button" onClick={onEnd} className="rounded-xl bg-seal py-3 font-bold text-white">{endLabel}</button>}
      </div>
    </div>
  );
}
