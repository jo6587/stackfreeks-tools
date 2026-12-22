import { useApp } from '@/app-context';
import { WOLJI, ILGAN_LIST, MONTHS_2027 } from '@/lib/catalog';
import { daeunFlow, gwiinYears, elementYears, inyeonMonths, sipsin, GWIIN, JI_KO, GAN_KO, OHAENG, DDI } from '@/lib/saju';
import DAEUN from '@/content/daeun.json';
import RAW from '@/content/locked.json';
import GEOK from '@/content/career/geok.json';
import { Bullets, Card, Row, Tip, Verdict } from './ui';

// 백업에서 공기밥(공유 보상)으로 열던 칸. 여기서는 모두 정식 장이다.
const fill = (v, name) => (typeof v === 'string' ? v.replaceAll('{name}', name) : Array.isArray(v) ? v.map((x) => fill(x, name)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, name)])) : v);
const ko = (gz) => GAN_KO[gz[0]] + JI_KO[gz[1]];

/** 장면 대사. 괄호 혼잣말은 쉿, 나머지는 기본 표정 */
export function chapterTalk(id, saju, name, weakest, career) {
  const scene = { remedy: RAW.remedy[weakest].scene, love: RAW.love[saju.pillars.day.jiSip].scene, gwiin: RAW.gwiin.scene, shift: RAW.shift.scene, career: career.scene }[id];
  return fill(scene, name).map((l) => ({ ...l, face: l.face ?? (l.text.startsWith('(') ? 'shh' : 'default') }));
}

export function Remedy({ saju, weakest, name }) {
  const { today } = useApp();
  const r = fill(RAW.remedy[weakest], name);
  return (
    <div className="space-y-3">
      <Card tag={`기운 처방 · 부족한 ${weakest}`}><Verdict>&ldquo;{r.verdict}&rdquo;</Verdict><Bullets label={`명부에 적힌 ${name} 님 패턴`} items={r.patterns} mark="✓" color="text-seal" /></Card>
      <Card tag={`${weakest} 기운이 들어오는 때`}>
        <Row k="앞으로 10년">{elementYears(weakest, today.y, 10).map((y) => `${y.year}(${ko(y.ganji)})`).join(', ') || '10년 안엔 해 운으로 드는 때가 없어요. 대신 아래 달을 쓰세요.'}</Row>
        <Row k="해마다 이 달">{WOLJI.filter((w) => OHAENG[w.ji] === weakest).map((w) => `${w.label}(${w.range})`).join(', ')}</Row>
        <p className="mt-2 text-xs text-muted">이때 새로 시작하면 모자란 기운이 받쳐 줘요.</p>
      </Card>
      <Card tag="채우는 방법">
        <Row k="어울리는 일·환경">{r.env}</Row>
        <Row k="곁에 두면 좋은 사람">{ILGAN_LIST.filter((i) => OHAENG[i.gan] === weakest).map((i) => i.name).join('·')} 일간인 사람. {r.people}</Row>
        <Bullets label="생활 처방" items={r.tips} />
        <p className="mt-4 text-sm leading-relaxed">{r.close}</p>
      </Card>
    </div>
  );
}

export function Love({ saju, name }) {
  const { today } = useApp();
  const love = fill(RAW.love[saju.pillars.day.jiSip], name);
  const dohwa = saju.sinsal.some((x) => x.name === '도화살');
  const months = inyeonMonths(saju, MONTHS_2027);
  return (
    <div className="space-y-3">
      <Card tag={`연애·인연 · 배우자 자리 ${saju.pillars.day.jiSip}`}><Verdict>&ldquo;{love.verdict}&rdquo;</Verdict><Bullets label={`명부에 적힌 ${name} 님 패턴`} items={love.patterns} mark="✓" color="text-seal" /></Card>
      <Card tag="연애 해부">
        <Row k="끌리는 사람">{love.type}</Row>
        <Row k={`연애할 때 ${name} 님`}>{love.me}</Row>
        <Row k="멀어지는 패턴">{love.breakup}</Row>
        <p className="mt-3 text-sm leading-relaxed">{love.dohwa[dohwa ? 'yes' : 'no']}</p>
        <Tip label="먹물 처방">{love.tip}</Tip>
      </Card>
      {today.y <= 2027 && (
        <Card tag="2027년 인연 신호">
          <p className="text-sm leading-relaxed">{RAW.love2027[sipsin(saju.ilgan, '丁')]}</p>
          {months.map((m) => <Row key={m.no} k={`${m.no}월 (${m.range})`}>{m.why}</Row>)}
        </Card>
      )}
    </div>
  );
}

export function Gwiin({ saju }) {
  const { today } = useApp();
  const letters = [...GWIIN[saju.ilgan]];
  return (
    <Card tag={`귀인 운 · ${letters.map((j) => JI_KO[j]).join('·')} 글자`}>
      <p className="leading-relaxed">{RAW.gwiin.body}</p>
      <Row k="귀인의 얼굴">{letters.map((j) => `${DDI[j]}띠`).join('·')} 사람, 또는 그 해·그 달에 만난 사람</Row>
      <Row k="귀인 드는 해">{gwiinYears(saju.ilgan, today.y, 12).map((y) => `${y}년`).join(', ')}</Row>
      <Row k="해마다 귀인 드는 달">{WOLJI.filter((w) => letters.includes(w.ji)).map((w) => `${w.label}(${w.range})`).join(', ')}</Row>
      <Tip>{RAW.gwiin.tip}</Tip>
    </Card>
  );
}

export function Shift({ saju }) {
  const { today } = useApp();
  const { list, current } = daeunFlow(saju, new Date(today.ms));
  const next = list[current + 1], now = list[current];
  const at = Number(saju.solarDate.slice(0, 4)) + next.age - 1;
  return (
    <div className="space-y-3">
      <Card tag={`대운 교체기 · ${at}년 (${next.age}세)`}><Verdict>{now ? `${now.sip} 대운` : '대운 전'} → {next.sip} 대운</Verdict></Card>
      {now && <Card tag={`지금 판 · ${now.sip}`}><p className="font-bold leading-relaxed">{DAEUN[now.sip].verdict}</p><Row k="잘 풀리는 것">{DAEUN[now.sip].good}</Row></Card>}
      <Card tag={`다음 판 · ${next.sip}`}><p className="font-bold leading-relaxed">{DAEUN[next.sip].verdict}</p><Row k="잘 풀리는 것">{DAEUN[next.sip].good}</Row><Row k="조심할 것">{DAEUN[next.sip].caution}</Row></Card>
      <Card tag="판 갈이 3년">
        {[[-1, '준비', RAW.shift.before], [0, '교체', '환경·직장·관계 중 하나는 바뀌기 쉬운 해예요. 흔들려도 이상한 게 아니에요.'], [1, '정착', RAW.shift.after]].map(([d, k, t]) => <Row key={k} k={`${at + d}년 · ${k}`}>{t}</Row>)}
      </Card>
    </div>
  );
}

export function Career({ saju, name, c }) {
  const g = GEOK[saju.pillars.month.jiSip];
  return (
    <div className="space-y-3">
      <Card tag={`직업·적성 · ${saju.pillars.day.ko}일주`}>
        <Verdict>&ldquo;{c.verdict}&rdquo;</Verdict>
        <Bullets label={`${name} 님한테 맞는 일·자리`} items={c.fit} mark="○" />
        <Bullets label="맞지 않는 일·자리" items={c.unfit} mark="△" color="text-seal" />
      </Card>
      <Card tag="일하는 모습"><Row k="일하는 방식">{c.style}</Row><Row k="돈 버는 방식">{c.money}</Row><Row k="윗사람·동료">{c.boss}</Row></Card>
      <Card tag={`사회에서 쓰이는 자리 · ${g.name}`}>
        <p className="text-sm leading-relaxed">{g.line}</p>
        <Row k="이 자리 직무">{g.jobs.join(', ')}</Row>
        <Row k="빠지기 쉬운 함정">{g.caution}</Row>
        <Tip>{c.tip}</Tip>
      </Card>
    </div>
  );
}
