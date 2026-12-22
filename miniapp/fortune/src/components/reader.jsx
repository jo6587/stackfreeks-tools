import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/app-context';
import { readingOf } from '@/content/all';
import { ILGAN_LIST, WOLJI } from '@/lib/catalog';
import { daeunFlow, families, gongmang, moneyVessel, nayin, relations, stage, strength, GAN_KO, JI_KO, OHAENG } from '@/lib/saju';
import { yearWord } from '@/lib/day';
import LAYERS from '@/content/layers.json';
import SINSAL from '@/content/sinsal.json';
import SIPSIN from '@/content/sipsin.json';
import UNSEONG from '@/content/unseong.json';
import DAEUN from '@/content/daeun.json';
import MONEY from '@/content/money.json';
import NAYIN from '@/content/nayin.json';
import STRUCT from '@/content/structure.json';
import IljuReading, { Layers } from './ilju-card';
import { MonthList, YearNote, YearReading, YearTotal } from './year';
import { Money } from './money';
import { Career, Gwiin, Love, Remedy, Shift, chapterTalk } from './unlocked';
import { Banner, Book, C, Card, J, Row, ShareButton, Tip, Verdict } from './ui';

const OHAENG_COLOR = { 목: '#35703f', 화: '#b23f29', 토: '#80601e', 금: '#5f666d', 수: '#2f5a8c' };
const OHAENG_NOTE = {
  목: { many: '나무가 빽빽합니다. 밀어붙이는 힘과 고집이 같이 셉니다.', none: '나무가 없습니다. 시작하는 힘, 뻗어나가는 의지가 약해지기 쉬워요.' },
  화: { many: '불이 셉니다. 표현과 열정은 넘치는데 쉽게 달아오르고 쉽게 식어요.', none: '불이 없습니다. 드러내고 표현하는 데 서툴러 손해 보기 쉬워요.' },
  토: { many: '흙이 두텁습니다. 믿음직하지만 변화가 더디고 생각이 무겁습니다.', none: '흙이 없습니다. 중심 잡기와 꾸준함이 숙제입니다.' },
  금: { many: '쇠가 단단합니다. 결단력은 좋은데 말과 기준이 날카로워요.', none: '쇠가 없습니다. 끊고 정리하는 힘이 약해 맺고 끊기가 어려워요.' },
  수: { many: '물이 넘칩니다. 생각과 감이 깊은데 걱정도 같이 깊어요.', none: '물이 없습니다. 쉬어가는 여유와 유연함이 부족하기 쉬워요.' },
};
const pillarList = (saju) => [['년', saju.pillars.year], ['월', saju.pillars.month], ['일', saju.pillars.day], ['시', saju.pillars.hour]];
const dayGanji = (saju) => saju.pillars.day.gan + saju.pillars.day.ji;
const ilganOf = (saju) => ILGAN_LIST.find((i) => i.gan === saju.ilgan);
const woljiOf = (saju) => WOLJI.find((w) => w.ji === saju.wolji);
/** 년·월·시 지지 중 일주 공망에 걸린 기둥 */
const emptyCols = (saju) => pillarList(saju).filter(([c, p]) => c !== '일' && p && gongmang(dayGanji(saju)).includes(p.ji)).map(([c]) => c);

/** 장마다 먼저 나오는 대사와 본문. 대사는 계산 결과로만 채운다 */
export function chapters(saju, name, today) {
  const text = readingOf(saju);
  const ilgan = ilganOf(saju), wolji = woljiOf(saju);
  const oh = Object.entries(saju.ohaeng);
  const max = Math.max(...oh.map(([, v]) => v));
  const strong = oh.filter(([, v]) => v === max).map(([k]) => k).join('·');
  const missing = oh.filter(([, v]) => v === 0).map(([k]) => k).join('·');
  const weakest = oh.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
  const names = saju.sinsal.map((x) => x.name).join('·');
  const { list, current } = daeunFlow(saju, new Date(today.ms));
  const next = list[current + 1];
  const vessel = MONEY.vessel[moneyVessel(saju)];
  const st = strength(saju.pillars);
  const rels = relations(saju.pillars);
  const chung = rels.filter((r) => STRUCT.type[r.type].kind === '충').length;
  const hap = rels.length - chung;
  const empty = emptyCols(saju);
  const ny = NAYIN[nayin(dayGanji(saju))];
  const word = yearWord(today.y);
  const talkOf = (id) => chapterTalk(id, saju, name, weakest, text.career);
  const fam = families(saju.pillars);
  const layers = [...fam.many.slice(0, 2).map((k) => ['many', k, fam.n[k]]), ...(saju.pillars.hour ? fam.none.slice(0, 2).map((k) => ['none', k, 0]) : [])];

  return [
    { title: '명부 표지', talk: [J('smile', `찾았습니다. ${name} 님 명부, 표지부터 보여 드릴게요.`), C('default', `별명도 붙여 놨다. ${ny.ko}, ${ny.image}.`), C('default', '판결은 내가 썼다. 토 달지 마라냥.')], body: <Cover saju={saju} text={text} name={name} /> },
    {
      title: '팔자 원국',
      talk: [
        J('default', `첫 장은 팔자 원국이에요. 태어난 해·달·날${saju.pillars.hour ? '·시, 여덟' : ', 여섯'} 글자요.`),
        J('default', `${name} 님은 ${ilgan.name} 일간이에요. ${text.cover.image}의 기운이요.`),
        ...(saju.pillars.hour ? [] : [J('panic', '시간을 모르셔서 시주 칸은 비워 뒀어요. 나머지로도 충분히 읽힙니다.')]),
      ],
      body: <Wonguk saju={saju} name={name} />,
    },
    {
      title: '오행 분포',
      talk: [
        J('default', '오행 세어 봤습니다. 나무·불·흙·쇠·물이요.'),
        missing ? J('panic', `어… ${missing} 기운이 하나도 없네요.`) : J('smile', '다섯 기운이 다 있어요. 생각보다 드문 명부입니다.'),
        J('default', `제일 센 기운은 ${strong} 쪽이에요. 그래프 보시죠.`),
      ],
      body: <Ohaeng saju={saju} />,
    },
    {
      title: '기운의 세기',
      talk: [
        J('default', '이번엔 기운의 세기를 재 봤습니다. 내 기운이 센지, 바깥 기운이 센지요.'),
        st.level.includes('강') ? J('panic', '어… 바늘이 오른쪽으로 쭉 올라가네요.') : st.level === '중화' ? J('smile', '바늘이 딱 가운데예요. 드문 균형입니다.') : J('default', '바늘이 왼쪽이에요. 약하다는 게 나쁘단 뜻은 아니고요.'),
        C('default', '나이대별 기운 그래프도 그려 놨다. 봐라냥.'),
      ],
      body: <Strength saju={saju} />,
    },
    {
      title: '기둥 사이의 합과 충',
      talk: [
        J('shh', '기둥끼리 사이가 좋은지 나쁜지도 봤어요.'),
        ...(chung ? [J('panic', `${chung}군데서 부딪히는 소리가 나요.`)] : []),
        ...(hap ? [J('smile', `${hap}군데는 손을 잡고 있고요.`)] : []),
        ...(!chung && !hap ? [J('default', '조용한 명부예요. 크게 붙고 싸우는 데가 없어요.')] : []),
        empty.length ? C('annoyed', `그리고 ${empty.join('·')}주 자리는 비어 있다. 공망이다.`) : C('default', '비어 있는 칸도 없다. 꽉 찬 명부다냥.'),
      ],
      body: <Relations saju={saju} />,
    },
    {
      title: '내 안의 신과 살',
      talk: [
        J('shh', '이건… 원래 산 사람한텐 안 보여 드리는 칸이에요.'),
        names ? J('default', `${name} 님 명부 귀퉁이에 ${names} 표식이 박혀 있어요.`) : J('smile', `${name} 님 명부엔 살이 하나도 없네요. 깨끗합니다.`),
        C('annoyed', '겁먹을 거 없다. 쓰기 나름이다.'),
      ],
      body: <Sinsal saju={saju} />,
    },
    {
      title: '타고난 성격',
      talk: [
        J('default', '이제 타고난 성격입니다. 태어난 날의 기둥, 일주부터 봅니다.'),
        J('smile', `${name} 님은 ${saju.pillars.day.ko}일주. ${text.ilju.image}예요.`),
        J('shh', '(이 칸은 좀 자세히 적혀 있어요. 맞는 줄 있으면 눌러 보세요.)'),
        C('default', `거기에 ${wolji.label} 생이 더해진다. 뒤에 따로 적어 놨다냥.`),
      ],
      body: (
        <div className="space-y-3">
          <IljuReading ganji={dayGanji(saju)} entry={text.ilju} />
          <Layers items={layers} layers={LAYERS} name={name} />
          <Card tag={`태어난 달이 더한 것 · ${wolji.label} 생`}><Verdict>{text.personality.verdict}</Verdict><p className="mt-3 leading-relaxed">{text.personality.body}</p><Tip>{text.personality.tip}</Tip></Card>
        </div>
      ),
    },
    { title: '직업과 적성', talk: talkOf('career'), body: <Career saju={saju} name={name} c={text.career} /> },
    { title: '부족한 기운 처방', talk: talkOf('remedy'), body: <Remedy saju={saju} weakest={weakest} name={name} /> },
    { title: '연애와 인연', talk: talkOf('love'), body: <Love saju={saju} name={name} /> },
    ...(saju.sinsal.some((x) => x.kind === '귀인') ? [{ title: '귀인이 오는 때', talk: talkOf('gwiin'), body: <Gwiin saju={saju} /> }] : []),
    {
      title: '10년 대운',
      talk: [
        J('default', '명부는 10년마다 판이 바뀝니다. 대운이라고 해요.'),
        current >= 0 ? J('smile', `${name} 님은 지금 ${list[current].age}세에 시작된 ${list[current].sip} 대운 한가운데예요.`) : J('default', `아직 첫 대운 전이에요. ${list[0].age}세에 첫 판이 깔립니다.`),
        ...(next ? [J('shh', `(다음 판은 ${Number(saju.solarDate.slice(0, 4)) + next.age - 1}년에 바뀌어요. 그 얘기는 바로 다음 장에 있어요.)`)] : []),
      ],
      body: <Daeun saju={saju} />,
    },
    ...(next ? [{ title: '대운이 바뀌는 해', talk: talkOf('shift'), body: <Shift saju={saju} /> }] : []),
    { title: '재물운과 돈 달력', talk: [C('default', '돈 얘기는 내 담당이다. 승재는 돈을 모른다.'), J('panic', '(사실입니다…)'), C('default', `${name} 그릇은 '${vessel.name}'. 달력도 찍어 놨다냥.`)], body: <Money saju={saju} /> },
    {
      title: '2027 정미년',
      talk: [
        word === '내년' ? J('default', '그리고… 내년 명부가 벌써 내려와 있더라고요.') : J('default', '그리고… 2027년 명부도 따로 챙겨 뒀어요.'),
        J('smile', `2027 정미년은 ${name} 님한테 ${text.year.sipsin} 기운이 들어오는 해예요.`),
        J('shh', `${saju.pillars.day.ko}일주 기준으로 따로 적혀 있어요. ${text.year2.relation}`),
      ],
      body: <div className="space-y-3"><YearNote /><YearTotal y={text.year} name={ilgan.name} /><YearReading ganji={dayGanji(saju)} entry={text.year2} /></div>,
    },
    { title: '2027 열두 달', talk: [J('default', '정미년은 달마다도 적혀 있어요. 1월부터 12월까지 한 장에요.'), C('default', '표시해 둘 달은 지금 달력에 적어라냥.')], body: <div className="space-y-3"><YearNote /><MonthList gan={saju.ilgan} /></div> },
    {
      title: '마지막 장',
      talk: [J('panic', '(과장님 발소리…!)'), J('smile', `여기까지가 ${name} 님 명부 전부예요. 한 칸도 안 빼고 다 보여 드렸습니다.`), C('default', '내일 또 와라. 오늘 운세는 매일 바뀐다냥.')],
      body: <Last saju={saju} text={text} />,
    },
  ];
}

/** 이 기기에서 전체 사주를 처음 열 때만 표지 대사 앞에 붙는 자기소개 */
const INTRO = [
  J('default', '아, 인사가 늦었습니다. 명부과 9급 임시직 차사, 이승재예요.'),
  J('shh', '저도 명부 한 줄 잘못 적혀 끌려온 처지라, 산 사람 편이에요. 과장님껜 비밀입니다.'),
];

export default function Reader() {
  const { me, today, home, memory, met, meet, record } = useApp();
  const mem = memory.saju ?? { at: 0, seen: new Set() };
  const [at, setAt] = useState(mem.at);
  const [seen, setSeen] = useState(mem.seen);
  const done = useRef(Boolean(mem.done)); // 이번에 펼친 명부에서 마지막 장에 닿았는지. 첫 화면에 다녀와도 이어진다
  const [intro, setIntro] = useState(() => met === false && mem.at === 0 && mem.seen.size === 0);
  useEffect(() => { if (intro) meet(); }, [intro, meet]);
  // 표지 대사를 다 봤거나 다른 장으로 가면 소개는 끝. '대사 다시'에도 안 나온다
  const turn = (i) => { setIntro(false); setAt(i); };
  const mark = (fn) => { setIntro(false); setSeen(fn); };
  const pages = useMemo(() => {
    const list = chapters(me.saju, me.name, today);
    return intro ? [{ ...list[0], talk: [...INTRO, ...list[0].talk] }, ...list.slice(1)] : list;
  }, [me, today, intro]);
  useEffect(() => {
    if (at >= pages.length - 1 && !done.current) { done.current = true; record('saju_finished'); }
    memory.saju = { at, seen, done: done.current };
  }, [memory, at, seen, pages, record]);
  return <Book pages={pages} at={Math.min(at, pages.length - 1)} setAt={turn} seen={seen} setSeen={mark} toc endLabel="오늘의 운세로" onEnd={() => { memory.saju = undefined; home(); }} />;
}

function Cover({ saju, text, name }) {
  const n = NAYIN[nayin(dayGanji(saju))];
  return (
    <Card tag="저승 명부 · 열람본" className="relative">
      <span className="stamp absolute right-5 top-5 rounded px-2 py-1 font-serif text-sm font-bold">열람 허가</span>
      <h2 className="mt-1 pr-24 font-serif text-2xl font-bold">{name} 님의 명부</h2>
      <p className="text-sm text-muted">{text.cover.image}의 기운 · {saju.ddi}띠</p>
      <p className="mt-6 whitespace-nowrap font-serif text-[clamp(1.4rem,7.4vw,2.1rem)] font-bold">{pillarList(saju).filter(([, p]) => p).map(([, p]) => p.gan + p.ji).join(' ')}</p>
      <div className="mt-5 rounded-lg bg-ink-2 p-3">
        <p className="text-xs text-muted">명부 별명 · 일주 납음</p>
        <p className="mt-0.5 font-serif text-lg font-bold">{n.image} <span className="text-sm">{n.ko} {n.trad}</span></p>
        <p className="mt-1 text-sm leading-relaxed">{n.body}</p>
      </div>
      <p className="mt-4 text-xs text-muted">서고지기 먹물의 한 줄 판결</p>
      <p className="mt-1 font-serif text-lg font-bold leading-snug">&ldquo;{text.cover.line}&rdquo;</p>
    </Card>
  );
}

function Wonguk({ saju, name }) {
  const { me } = useApp();
  const cols = [['시', '말년·자식', saju.pillars.hour], ['일', '나·배우자', saju.pillars.day], ['월', '청년·사회', saju.pillars.month], ['년', '초년·조상', saju.pillars.year]];
  const cell = (p, part, mine) => (
    <>
      <span className="block font-serif text-4xl font-bold" style={{ color: mine ? 'var(--seal)' : OHAENG_COLOR[OHAENG[p[part]]] }}>{p[part]}</span>
      <span className="block text-xs text-muted">{(part === 'gan' ? GAN_KO : JI_KO)[p[part]]}·{OHAENG[p[part]]}</span>
      <span className={`mt-1 block rounded px-1 py-0.5 text-xs font-bold ${mine ? 'bg-seal text-white' : 'bg-ink-2 text-gold'}`}>{part === 'gan' ? p.ganSip : p.jiSip}</span>
    </>
  );
  const sips = [...new Set(cols.flatMap(([k, , p]) => (p ? [k === '일' ? null : p.ganSip, p.jiSip] : [])).filter(Boolean))];
  return (
    <div className="space-y-3">
      <Card tag="사주팔자">
        <p className="text-sm leading-relaxed">명부 첫 장에 적힌 {saju.pillars.hour ? '여덟' : '여섯'} 글자예요. 전부 {name} 님 거예요.</p>
        <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
          {cols.map(([k, sub, p]) => (
            <div key={k} className={`rounded-xl border px-1 py-2 ${k === '일' ? 'border-seal' : 'border-line'}`}>
              <p className="font-serif font-bold">{k}</p><p className="text-xs text-muted">{sub}</p>
              {p ? <><div className="mt-2">{cell(p, 'gan', k === '일')}</div><div className="mt-3">{cell(p, 'ji', false)}</div></> : <p className="mt-10 text-sm text-muted">모름</p>}
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed">위 글자가 천간(하늘의 기운), 아래가 지지(땅의 기운)예요. 글자 밑 이름은 십신인데, 붉은 글자인 &lsquo;나(일간)&rsquo;와 무슨 사이인지 부르는 말이에요.</p>
      </Card>
      <Card tag="내 명부에 있는 십신">
        <ul className="space-y-5">
          {sips.map((s) => {
            const e = SIPSIN[s];
            return (
              <li key={s}>
                <p className="font-serif text-lg font-bold">{s} <span className="font-sans text-xs font-normal text-muted">{e.one}</span></p>
                <p className="mt-1 text-sm leading-relaxed">{e.verdict} {e.body}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{e.sex[me.input.gender === 'F' ? '여' : '남']}</p>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function Ohaeng({ saju }) {
  const entries = Object.entries(saju.ohaeng);
  const total = entries.reduce((a, [, v]) => a + v, 0);
  const max = Math.max(...entries.map(([, v]) => v));
  const strong = entries.filter(([, v]) => v === max).map(([k]) => k);
  const missing = entries.filter(([, v]) => v === 0).map(([k]) => k);
  return (
    <Card tag={`${total === 8 ? '여덟' : '여섯'} 글자를 나무·불·흙·쇠·물로 나눠 센 것`}>
      <div className="mt-3 space-y-2">
        {entries.map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-sm">
            <span className="w-5 font-serif font-bold">{k}</span>
            <div className="h-3 flex-1 rounded-full bg-ink-2"><div className="h-full rounded-full" style={{ width: `${(v / total) * 100}%`, background: OHAENG_COLOR[k] }} /></div>
            <span className="w-4 text-right tabular-nums">{v}</span>
          </div>
        ))}
      </div>
      <div className="mt-4">
        {strong.length === 1 ? <Row k={`가장 센 기운 ${strong[0]}`}>{OHAENG_NOTE[strong[0]].many}</Row> : <Row k={`가장 센 기운 ${strong.join('·')}`}>한쪽으로 쏠리지 않고 {strong.length}가지 기운이 나란히 셉니다. 상황 따라 얼굴이 바뀌는 타입이에요.</Row>}
        {missing.length ? missing.map((k) => <Row key={k} k={`없는 기운 ${k}`}>{OHAENG_NOTE[k].none}</Row>) : <Row k="빠진 기운 없음">다섯 기운이 다 있는 명부예요. 대신 어느 쪽으로 쏠리는지가 관건입니다.</Row>}
      </div>
    </Card>
  );
}

const LEVELS = ['극신약', '신약', '중화', '신강', '극신강'];
function Strength({ saju }) {
  const st = strength(saju.pillars);
  const S = STRUCT.strength[st.level];
  const cols = pillarList(saju);
  const stg = (p) => stage(saju.ilgan, p.ji);
  return (
    <div className="space-y-3">
      <Card tag="신강·신약, 내 기운의 세기">
        <h2 className="font-serif text-2xl font-bold">{st.level}</h2>
        <div className="mt-3 grid grid-cols-5 gap-1 text-center text-xs">
          {LEVELS.map((l) => <div key={l}><div className={`h-2.5 rounded ${l === st.level ? 'bg-seal' : 'bg-ink-2'}`} /><p className={`mt-1 ${l === st.level ? 'font-bold' : 'text-muted'}`}>{l}</p></div>)}
        </div>
        <div className="mt-4"><Verdict>{S.verdict}</Verdict></div>
        <p className="mt-2 leading-relaxed">{S.body}</p>
        <Tip>{S.tip}</Tip>
        <p className="mt-3 text-xs leading-relaxed text-muted">나를 돕는 글자(비겁·인성) 비중 {Math.round(st.ratio * 100)}%. 월지 3, 일지 2, 나머지 1점으로 센 참고용 점수예요.</p>
      </Card>
      <Card tag="12운성, 나이대별 기운">
        <div className="mt-2 grid h-24 grid-cols-4 items-end gap-3">
          {cols.map(([c, p]) => <div key={c} className="flex h-full flex-col justify-end"><div className="rounded-t bg-gold" style={{ height: p ? `${STRUCT.stages[stg(p)].energy * 10}%` : 2 }} /></div>)}
        </div>
        <div className="grid grid-cols-4 gap-3 border-t border-line pt-1 text-center text-xs">
          {cols.map(([c, p]) => <span key={c}>{STRUCT.posLabel[c]}<br /><b className="text-gold">{p ? stg(p) : '모름'}</b></span>)}
        </div>
        <ul className="mt-4 space-y-4 text-sm leading-relaxed">
          {cols.filter(([, p]) => p).map(([c, p]) => {
            const g = STRUCT.stages[stg(p)];
            return <li key={c}><b>{STRUCT.posLabel[c]} · {stg(p)}</b> <span className="text-muted">({g.one})</span><br />{g.body} {UNSEONG[stg(p)].pos[c]}</li>;
          })}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-muted">병·사·묘 같은 이름은 기운이 도는 순서를 부르는 옛말이에요. 실제 건강이나 수명과는 상관없어요.</p>
      </Card>
    </div>
  );
}

function Relations({ saju }) {
  const rels = relations(saju.pillars);
  const empty = emptyCols(saju);
  const ko = (k) => [...k].map((ch) => GAN_KO[ch] ?? JI_KO[ch]).join('');
  return (
    <div className="space-y-3">
      {rels.length === 0 && <Card><p className="leading-relaxed">{STRUCT.none}</p></Card>}
      {rels.map((r) => {
        const kind = STRUCT.type[r.type].kind;
        const pos = r.cols.length === 3 ? STRUCT.pos.셋[kind] : STRUCT.pos[r.cols.join('')]?.[kind];
        return (
          <Card key={r.type + r.key + r.cols.join('')} tag={`${r.cols.join('·')}주 · ${r.type}`}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-serif text-2xl font-bold">{r.key} <span className="text-base">{ko(r.key)}</span></h3>
              <span className={`shrink-0 rounded px-2 py-1 text-xs font-bold text-white ${kind === '합' ? 'bg-gold' : 'bg-seal'}`}>{kind === '합' ? '끌림' : '충돌'}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{STRUCT.type[r.type].one}</p>
            <p className="mt-2 leading-relaxed">{STRUCT.key[r.key]}</p>
            {pos && <p className="mt-2 rounded-lg bg-ink-2 p-3 text-sm leading-relaxed">{pos}</p>}
          </Card>
        );
      })}
      <Card tag={`공망, 비어 있는 칸 (${[...gongmang(dayGanji(saju))].map((j) => JI_KO[j]).join('·')})`}>
        <p className="text-sm leading-relaxed">{STRUCT.gongmang.intro}</p>
        {empty.length ? empty.map((c) => <Row key={c} k={`${c}주`}>{STRUCT.gongmang[c]}</Row>) : <p className="mt-2 text-sm">{STRUCT.gongmang.none}</p>}
      </Card>
    </div>
  );
}

function Sinsal({ saju }) {
  const found = saju.sinsal;
  const e = SINSAL._none;
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-muted">도화·역마·화개는 태어난 해와 날의 띠 글자로, 천을귀인은 일간으로 봤어요.</p>
      {found.length === 0 && <Card tag="신살 없음"><Verdict>{e.verdict}</Verdict><p className="mt-2 leading-relaxed">{e.body}</p><Tip>{e.tip}</Tip></Card>}
      {found.map((x) => {
        const c = SINSAL[x.name];
        return (
          <Card key={x.name} tag={`${c.one} · ${x.at.join('·')}주`}>
            <h3 className="font-serif text-2xl font-bold">{x.name}</h3>
            <div className="mt-2"><Verdict>{c.verdict}</Verdict></div>
            <p className="mt-2 leading-relaxed">{c.body}</p>
            {x.at.map((col) => <p key={col} className="mt-2 rounded-lg bg-ink-2 p-3 text-sm leading-relaxed"><b>{col}주</b> · {c.at[col]}</p>)}
            <Tip>{c.tip}</Tip>
          </Card>
        );
      })}
      <ShareButton text={found.length ? `내 명부에 ${found.map((x) => x.name).join('·')} 있대. 너는 뭐 박혀 있는지 봐봐` : '내 명부엔 살이 하나도 없대. 너는?'} label="내 신살 공유하기" />
    </div>
  );
}

function Daeun({ saju }) {
  const { today } = useApp();
  const { list, age, current } = daeunFlow(saju, new Date(today.ms));
  const [sel, setSel] = useState(Math.max(current, 0));
  const d = list[sel], c = DAEUN[d.sip];
  return (
    <div className="space-y-3">
      <Banner name="card-daeun" alt="빛나는 인생 그래프를 가리키는 차사 이승재" pos="50% 25%" />
      <Card tag="인생 그래프">
        <p className="text-sm text-muted">{today.y}년에 {age}세(세는 나이). 막대를 누르면 그 판을 펼쳐요.</p>
        <div className="mt-6 grid grid-cols-8 gap-1">
          {list.map((x, i) => (
            <button key={x.age} type="button" aria-pressed={i === sel} aria-label={`${x.age}세 ${GAN_KO[x.gan]}${JI_KO[x.ji]} 대운, ${x.sip}`} onClick={() => setSel(i)} className={`relative rounded-md pb-1 text-center text-xs leading-tight ${i === sel ? 'bg-ink-2 font-bold' : ''}`}>
              {i === current && <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-seal px-1 text-xs text-white">지금</span>}
              <span className="flex h-28 items-end px-1"><span className="block w-full rounded-t" style={{ height: `${x.score}%`, background: OHAENG_COLOR[OHAENG[x.gan]], opacity: i === sel ? 1 : 0.55 }} /></span>
              <span className="mt-1 block">{x.age}</span><span className="block font-serif">{x.gan}{x.ji}</span><span className="block">{x.sip}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">막대 높이는 대운 글자가 내 명부에 모자란 오행을 채우는지로만 본 참고용이에요. 색은 대운 천간의 오행이에요.</p>
      </Card>
      <Card tag={`${d.age}~${d.age + 9}세 · ${GAN_KO[d.gan]}${JI_KO[d.ji]} 대운${sel === current ? ' · 지금 판' : ''}`}>
        <h3 className="font-serif text-2xl font-bold">{d.sip} 대운</h3>
        <p className="text-sm text-muted">{c.one} · 뒤 5년은 {d.jiSip} 기운이 섞여요</p>
        <div className="mt-3"><Verdict>{c.verdict}</Verdict></div>
        <p className="mt-2 leading-relaxed">{c.body}</p>
        <Row k="잘 풀리는 것">{c.good}</Row><Row k="조심할 것">{c.caution}</Row>
        <Tip>{c.tip}</Tip>
      </Card>
      <ShareButton text={current >= 0 ? `나 지금 ${list[current].sip} 대운이래. "${DAEUN[list[current].sip].verdict}" 너는 몇 번째 판이야?` : '내 첫 대운이 뭔지 봤어. 너는?'} label="내 대운 공유하기" />
    </div>
  );
}

/** 결과 카드. 이름과 생년월일, 여덟 글자는 넣지 않는다 */
function Last({ saju, text }) {
  const ilgan = ilganOf(saju), wolji = woljiOf(saju);
  const rels = relations(saju.pillars).map((r) => r.key).join(' ');
  return (
    <div className="space-y-3">
      <Card tag="내 결과 카드" className="relative">
        <span className="stamp absolute right-5 top-5 rounded px-2 py-1 font-serif text-sm font-bold">열람 완료</span>
        <h2 className="pr-24 font-serif text-xl font-bold leading-snug">{ilgan.name} · {wolji.label}생<br />{text.cover.image}의 명부</h2>
        <p className="mt-4 font-serif text-lg font-bold leading-snug">&ldquo;{text.cover.line}&rdquo;</p>
        <p className="mt-4 border-t border-line pt-4 font-bold leading-relaxed">{text.personality.verdict}</p>
        <p className="mt-2 text-sm leading-relaxed">{text.personality.body}</p>
        <p className="mt-3 text-xs text-muted">이름과 생년월일은 안 담겨 있어요.</p>
      </Card>
      <ShareButton text={`내 명부엔 "${text.cover.line}" 이라고 적혀 있대. 너도 열람해 봐`} label="내 결과 카드 공유하기" />
      <Card tag="오늘 펼친 명부 한눈에">
        <Row k="명부 별명">{NAYIN[nayin(dayGanji(saju))].ko}</Row>
        <Row k="기운의 세기">{strength(saju.pillars).level}</Row>
        <Row k="합과 충">{rels || '조용한 명부'}</Row>
        <Row k="신과 살">{saju.sinsal.map((x) => x.name).join(', ') || '살 없는 명부'}</Row>
        <Row k="직업과 적성">{text.career.verdict}</Row>
        <Row k="돈그릇">{MONEY.vessel[moneyVessel(saju)].name}</Row>
        <Row k="2027 정미년">{text.year.verdict}</Row>
      </Card>
    </div>
  );
}
