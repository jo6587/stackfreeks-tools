import { useState } from 'react';
import { sipsin, stage, GAN_KO, JI_KO } from '@/lib/saju';
import { Bullets, Card, Part, ShareButton, Tip, Verdict } from './ui';

/** 일주 정밀 해석. '이런 적'은 눌러서 맞은 개수를 센다 */
export default function IljuReading({ ganji, entry: e }) {
  const [gan, ji] = ganji;
  const ko = GAN_KO[gan] + JI_KO[ji];
  const [hit, setHit] = useState(() => new Set());
  const toggle = (i) => setHit((s) => { const x = new Set(s); if (!x.delete(i)) x.add(i); return x; });
  return (
    <Card tag={`${ko}일주 · ${e.image}${e.tag ? ` · ${e.tag}` : ''}`}>
      <p className="mb-2 text-xs text-muted">배우자 자리 {sipsin(gan, ji)} · 12운성 {stage(gan, ji)}</p>
      <Verdict>{e.verdict}</Verdict>
      <Part label="남이 보는 나">{e.first}</Part>
      <Part label="나만 아는 나">{e.inside}</Part>
      <div className="mt-5 rounded-xl border border-gold/50 p-3">
        <p className="font-serif font-bold">이런 적 있으시죠? <span className="font-sans text-xs font-normal text-muted">맞으면 눌러 보세요</span></p>
        <ul className="mt-2 space-y-1 text-sm leading-relaxed">
          {e.patterns.map((t, i) => (
            <li key={t}>
              <button type="button" onClick={() => toggle(i)} aria-pressed={hit.has(i)} className={`flex w-full gap-2 rounded-lg px-2 py-2 text-left ${hit.has(i) ? 'bg-seal/10' : ''}`}>
                <span aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 rounded border text-center text-xs font-bold leading-[18px] ${hit.has(i) ? 'border-seal bg-seal text-white' : 'border-muted'}`}>{hit.has(i) ? '✓' : ''}</span>
                <span>{t}</span>
              </button>
            </li>
          ))}
        </ul>
        {hit.size > 0 && <ShareButton text={`${ko}일주 명부 '이런 적' ${e.patterns.length}개 중 ${hit.size}개가 나랑 똑같대. 너도 맞는지 봐`} label={`${e.patterns.length}개 중 ${hit.size}개 맞음 · 공유하기`} />}
      </div>
      <Part label="일과 돈">{e.work}</Part>
      <Part label="연애">{e.love}</Part>
      <Part label="사람 사이">{e.people}</Part>
      <Part label="약한 고리">{e.weak}</Part>
      <Tip>{e.tip}</Tip>
    </Card>
  );
}

/** 몰리거나 빠진 십신 묶음 문단. items: [['many'|'none', 묶음, 개수]] */
export function Layers({ items, layers, name }) {
  if (!items.length) return null;
  return (
    <Card tag={`같은 일주라도 ${name} 님만 다른 것`}>
      <div className="space-y-6">
        {items.map(([kind, fam, n]) => {
          const l = layers[kind][fam];
          return (
            <div key={kind + fam}>
              <p className="font-serif text-lg font-bold">{l.title} <span className="font-sans text-xs font-normal text-muted">{fam} {kind === 'many' ? `${n}개` : '없음'}</span></p>
              <p className="mt-1 text-sm leading-relaxed">{l.line}</p>
              <Bullets items={l.patterns} />
              <Tip>{l.tip}</Tip>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
