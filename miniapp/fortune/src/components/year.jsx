import { useApp } from '@/app-context';
import { jiPair, sipsin, stage, GAN_KO, JI_KO } from '@/lib/saju';
import { MONTHS_2027 } from '@/lib/catalog';
import { MONTHLY } from '@/content/all';
import { Bullets, Card, Part, Tip, Verdict } from './ui';

/** 2027년 글 안의 '올해'가 헷갈리지 않게, 2027년이 아닐 때만 보인다 */
export function YearNote() {
  const { today } = useApp();
  return today.y === 2027 ? null : <p className="rounded-lg bg-ink-2 px-3 py-2 text-xs leading-relaxed">2027년 풀이예요. 글에 나오는 &lsquo;올해&rsquo;는 2027년, &lsquo;작년&rsquo;은 2026년, &lsquo;내년&rsquo;은 2028년이에요.</p>;
}

/** 일간으로 본 2027년 총평 */
export function YearTotal({ y, name }) {
  return (
    <Card tag={`정미년 총평 · ${name} 일간 · ${y.sipsin}`}>
      <Verdict>{y.verdict}</Verdict>
      <p className="mt-3 leading-relaxed">{y.body}</p>
      <Tip>{y.tip}</Tip>
    </Card>
  );
}

/** 2027 정미년 × 일주 해석 */
export function YearReading({ ganji, entry: e }) {
  const [gan, ji] = ganji;
  const rel = jiPair(ji, '未');
  return (
    <Card tag={`2027 정미년 · ${GAN_KO[gan]}${JI_KO[ji]}일주`}>
      <p className="mb-2 text-xs text-muted">丁 {sipsin(gan, '丁')} · 未 {sipsin(gan, '未')} · 12운성 {stage(gan, '未')} · 배우자 자리와 {rel.length ? rel.join('·') : '무난'}</p>
      <Verdict>{e.verdict}</Verdict>
      <p className="mt-2 text-sm text-gold">{e.relation}</p>
      <p className="mt-3 leading-relaxed">{e.body}</p>
      <Bullets label="2027년에 생기기 쉬운 일" items={e.good} mark="○" />
      <Bullets label="2027년에 조심할 일" items={e.caution} mark="△" color="text-seal" />
      <Part label="연애·가까운 사이">{e.love}</Part>
      <Part label="돈과 일">{e.money}</Part>
      <Tip>{e.tip}</Tip>
    </Card>
  );
}

/** 일간으로 본 2027년 열두 달 */
export function MonthList({ gan }) {
  const { today } = useApp();
  return (
    <div>
      <p className="text-xs leading-relaxed text-muted">사주의 달은 절기로 바뀌어요. 기간은 한국 시간 기준이고, 1월은 입춘 전이라 아직 병오년 축월이에요.</p>
      <ol className="mt-3 space-y-3">
        {MONTHS_2027.map((m, i) => {
          const e = MONTHLY[gan][i];
          return (
            <li key={m.no} className="paper rounded-2xl p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-bold">{m.no}월 <span className="text-sm font-normal text-muted">{m.ko}월({m.ganji})</span>{today.y === 2027 && today.m === m.no && <span className="ml-2 rounded bg-seal px-1.5 py-0.5 text-xs text-white">이번 달</span>}</h3>
                <span className="text-xs text-muted">{m.range}</span>
              </div>
              <p className="mt-2 font-serif text-lg font-bold leading-snug">{e.verdict}</p>
              <p className="mt-2 text-sm leading-relaxed">{e.body}</p>
              <p className="mt-2 text-sm"><b className="text-gold">처방 · </b>{e.tip}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
