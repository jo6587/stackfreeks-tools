import { useState } from 'react';
import { useApp, useShowed } from '@/app-context';
import { DDI_LIST, ILGAN_LIST, MONTHS_2027, ddiYears } from '@/lib/catalog';
import { yearWord } from '@/lib/day';
import { GAN_KO, JI_KO, jiPair, nayin, samjae } from '@/lib/saju';
import { DDI2027, readingOf } from '@/content/all';
import NAYIN from '@/content/nayin.json';
import { AiText, Banner, Bullets, Card, Part, Primary, Row, Tip, Verdict } from './ui';
import { MonthList, YearNote, YearReading, YearTotal } from './year';
import { DdiPicker } from './home';

const ganjiOf = (y) => '甲乙丙丁戊己庚辛壬癸'[(y - 4) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(y - 4) % 12];

export default function NewYear() {
  const { me, today, go } = useApp();
  const [tab, setTab] = useState(me ? 'me' : 'ddi');
  const word = yearWord(today.y);
  return (
    <div className="px-4 pb-10 pt-4">
      <Banner name="card-2027" alt="새해 두루마리를 펼치는 차사 이승재와 붉은 양" pos="35% 40%" />
      <h1 className="mt-4 font-serif text-2xl font-bold">2027 신년운세</h1>
      <p className="mt-2 leading-relaxed text-muted">{word === '내년' ? <>&ldquo;내년 명부가 벌써 내려왔습니다. 원래 연말에 공개하는 건데… 열두 달 다 보여드릴게요.&rdquo;</> : <>&ldquo;붉은 양의 해, 2027 정미년 명부예요. 열두 달 다 보여드릴게요.&rdquo;</>} <span className="text-sm">차사 이승재</span></p>
      <div className="my-4 grid grid-cols-2 gap-2">
        {[['me', '내 신년운세'], ['ddi', '띠별 운세']].map(([k, t]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`rounded-xl border py-3 ${tab === k ? 'border-gold bg-gold font-bold text-white' : 'border-line bg-paper'}`}>{t}</button>)}
      </div>
      <YearNote />
      <div className="mt-3">
        {tab === 'ddi' ? <Ddi me={me} /> : me ? <Mine me={me} /> : (
          <Card><p className="leading-relaxed">생년월일을 넣으면 내 일간과 일주로 본 2027년을 볼 수 있어요.</p><Primary className="mt-4" onClick={() => go('intake', { then: 'newyear' })}>생년월일 넣기</Primary></Card>
        )}
      </div>
      <AiText className="mt-4 text-center" />
    </div>
  );
}

function Mine({ me }) {
  useShowed();
  const text = readingOf(me.saju);
  const d = me.saju.pillars.day;
  return (
    <div className="space-y-3">
      <YearTotal y={text.year} name={ILGAN_LIST.find((i) => i.gan === me.saju.ilgan).name} />
      <YearReading ganji={d.gan + d.ji} entry={text.year2} />
      <h2 className="pt-4 font-serif text-xl font-bold">열두 달 흐름</h2>
      <MonthList gan={me.saju.ilgan} />
    </div>
  );
}

function Ddi({ me }) {
  const mine = me?.saju.pillars.year.ji ?? null;
  // 띠는 입춘에 바뀐다. 1월~2월 초에 태어났으면 앞 해 띠의 해로 본다.
  const solarYear = me ? Number(me.saju.solarDate.slice(0, 4)) : null;
  const myYear = me ? (ganjiOf(solarYear)[1] === mine ? solarYear : solarYear - 1) : null;
  const [ji, setJi] = useState(mine);
  const [year, setYear] = useState(myYear);
  const d = DDI_LIST.find((x) => x.ji === ji);
  const e = d && DDI2027[ji];
  const years = d ? ddiYears(ji, 1948, 2009) : [];
  const rel = d ? jiPair(ji, '未') : [];
  const s = d ? samjae(ji, '未') : null;
  const x = e?.years[year];
  const pick = (v) => { setJi(v); setYear(v === mine ? myYear : null); };
  return (
    <div className="space-y-3">
      <Card tag="띠 고르기">
        <DdiPicker value={ji} mine={mine} onPick={pick} />
        <p className="mt-3 text-xs leading-relaxed text-muted">띠는 입춘(2월 4일 무렵)에 바뀌어요. 1월~2월 초에 태어났으면 앞 해 띠일 수 있어요. 2027년 삼재는 돼지띠·토끼띠·양띠의 날삼재(마지막 해)예요.</p>
      </Card>
      {e && (
        <div className="space-y-3" key={ji} data-ddi2027>
          <Card tag={`${d.name}띠의 2027년`}>
            <p className="mb-2 text-xs text-muted">양과 {rel.length ? rel.join('·') : '무난한 사이'} · {s ?? '삼재 아님'}</p>
            <Verdict>{e.verdict}</Verdict>
            <p className="mt-3 leading-relaxed">{e.body}</p>
            <Bullets label="좋은 일" items={e.good} mark="○" />
            <Bullets label="조심할 일" items={e.caution} mark="△" color="text-seal" />
            <Part label="연애·가족">{e.love}</Part>
            <Part label="돈과 일">{e.money}</Part>
            <Tip>{e.tip}</Tip>
          </Card>
          <Card tag={`태어난 해로 보는 ${d.name}띠`}>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {years.map((y) => <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} className={`min-h-11 rounded-lg border text-sm ${year === y ? 'border-gold bg-gold font-bold text-white' : 'border-line bg-ink'}`}>{y}년생</button>)}
            </div>
            {x ? (
              <div className="mt-4">
                <p className="text-xs text-muted">{year}년생 · {GAN_KO[ganjiOf(year)[0]]}{JI_KO[ji]}({ganjiOf(year)}) · {NAYIN[nayin(ganjiOf(year))].ko}</p>
                <p className="mt-2 font-serif text-lg font-bold leading-snug">{x.line}</p>
                <p className="mt-2 text-sm leading-relaxed">{x.body}</p>
                <Row k="이런 장면">{x.scene}</Row><Row k="처방">{x.tip}</Row>
              </div>
            ) : <p className="mt-3 text-sm text-muted">{year ? '태어난 해별 풀이는 1948년부터 2009년생까지 있어요. 위 띠 풀이를 봐 주세요.' : '태어난 해를 고르면 풀이가 나와요.'}</p>}
          </Card>
          <Card tag={`${d.name}띠 열두 달`}>
            <ul className="divide-y divide-line">
              {MONTHS_2027.map((m, i) => <li key={m.no} className="flex gap-3 py-3 text-sm leading-relaxed"><b className="w-9 shrink-0 text-gold">{m.no}월</b><span>{e.months[i]}</span></li>)}
            </ul>
            <p className="text-xs leading-relaxed text-muted">달은 절기 기준이라 양력 날짜와 며칠 어긋나요.</p>
          </Card>
        </div>
      )}
    </div>
  );
}
