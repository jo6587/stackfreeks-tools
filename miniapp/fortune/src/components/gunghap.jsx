import { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/app-context';
import { ILGAN_LIST, josa } from '@/lib/catalog';
import { gunghap } from '@/lib/saju';
import { EMPTY, SIJIN, WHY, sajuOf, toInput } from '@/lib/person';
import { ILJU } from '@/content/all';
import G from '@/content/gunghap.json';
import { Banner, Book, C, Card, J, Part, Primary, ShareButton, Tip, Verdict } from './ui';
import { DateFields } from './intake';

const fmt = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

/** 상대 정보는 이 화면에만 있다. 저장하지도 보내지도 않는다 */
export default function Gunghap() {
  const { me, today, home, setBack } = useApp();
  const [f, setF] = useState({ ...EMPTY, sijin: -1 });
  const [error, setError] = useState('');
  const [other, setOther] = useState(null);
  useEffect(() => { setBack(() => (other ? (setOther(null), true) : false)); }, [setBack, other]);

  function open(e) {
    e.preventDefault();
    const name = f.name.trim().slice(0, 10);
    if (!name) return setError('상대 이름이나 별명을 넣어 주세요.');
    try { setOther({ name, saju: sajuOf(toInput(f), today.ymd) }); setError(''); return window.scrollTo(0, 0); } catch (err) { return setError(WHY[err.message] ?? WHY.date); }
  }
  if (other) return <Result a={me} b={other} onRestart={() => { setOther(null); setF({ ...EMPTY, sijin: -1 }); }} onHome={home} />;
  return (
    <div className="px-4 pb-10 pt-4">
      <Banner name="card-gunghap" alt="두 명부를 붉은 실로 잇는 검은 고양이 먹물" pos="50% 35%" />
      <h1 className="mt-4 font-serif text-2xl font-bold">궁합</h1>
      <p className="mt-2 leading-relaxed text-muted">&ldquo;두 사람 명부를 맞대 보면 다 나온다. 끌리는 칸, 부딪히는 칸, 채워 주는 칸. 인연 칸은 내 담당이다냥.&rdquo; <span className="text-sm">서고지기 먹물</span></p>
      <p className="mt-4 rounded-xl border border-line bg-paper px-4 py-3"><span className="text-xs text-gold">나</span><br /><b>{me.name}</b> <span className="text-sm text-muted">· 넣어 둔 내 정보를 써요</span></p>
      <form onSubmit={open} className="mt-3 space-y-3 rounded-2xl border border-line bg-paper p-4">
        <p className="font-bold text-gold">상대</p>
        <input maxLength={10} placeholder="이름 또는 별명" aria-label="상대 이름" autoComplete="off" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="w-full" />
        <DateFields f={f} set={setF} label="상대 " />
        <select aria-label="상대 태어난 시" value={f.sijin} onChange={(e) => setF({ ...f, sijin: Number(e.target.value) })} className="w-full">
          <option value="-1">태어난 시 모름</option>
          {SIJIN.map(([n, r], i) => <option key={n} value={i}>{n} ({r})</option>)}
        </select>
        {error && <p role="alert" className="text-sm font-bold text-seal">{error}</p>}
        <Primary type="submit">두 사람 명부 맞대 보기</Primary>
        <p className="text-center text-xs leading-relaxed text-muted">궁합을 계산하는 데만 쓰고, 상대 정보는 저장하지도 밖으로 보내지도 않아요.</p>
      </form>
    </div>
  );
}

function Result({ a, b, onRestart, onHome }) {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(() => new Set());
  const pages = useMemo(() => {
    const r = gunghap(a.saju, b.saju);
    const v = { a: a.name, b: b.name };
    const grade = G.grade.find((g) => r.score >= g.min);
    const il = G.ilgan[r.ilgan];
    const gan = (p) => ILGAN_LIST.find((i) => i.gan === p.saju.ilgan).name;
    const fills = [...r.fillA.map((el) => fmt(G.fill, { to: a.name, from: b.name, el })), ...r.fillB.map((el) => fmt(G.fill, { to: b.name, from: a.name, el }))];
    return [
      {
        title: '궁합 표지',
        talk: [C('default', '궁합 보러 왔냐. 인연 칸은 내 담당이다.'), J('panic', '(선배가 제일 신나 하시는 칸이에요…)'), C('default', `${josa(a.name, '이랑', '랑')} ${b.name}… 점수 나왔다냥.`)],
        body: (
          <>
            <Card className="text-center">
              <p className="text-sm text-muted">{a.name} × {b.name}</p>
              <p className="mt-3 font-serif text-6xl font-bold text-seal" data-score={r.score}>{r.score}<span className="text-2xl">점</span></p>
              <p className="mt-2 font-serif text-xl font-bold">{grade.title}</p>
              <p className="mt-3 leading-relaxed">&ldquo;{grade.line}&rdquo; <span className="text-sm text-muted">먹물</span></p>
              <p className="mt-4 text-xs text-muted">일간·배우자 자리·띠·오행을 맞대 본 참고용 점수예요.</p>
            </Card>
            <ShareButton text={`우리 궁합 ${r.score}점, "${grade.title}"래. 너네도 맞대 봐`} label="궁합 점수 공유하기" />
          </>
        ),
      },
      {
        title: '일간 궁합',
        talk: [C('default', `일간부터 본다. ${josa(a.name, '은', '는')} ${gan(a)}, ${josa(b.name, '은', '는')} ${gan(b)}.`), C(r.ilgan === '충' ? 'annoyed' : 'default', fmt(il.verdict, v))],
        body: <Card tag="두 사람의 본바탕"><h2 className="font-serif text-lg font-bold">{fmt(il.title, v)}</h2><div className="mt-2"><Verdict>{fmt(il.verdict, v)}</Verdict></div><p className="mt-3 leading-relaxed">{fmt(il.body, v)}</p><Tip>{fmt(il.tip, v)}</Tip></Card>,
      },
      {
        title: '배우자 자리',
        talk: [C('default', '배우자 자리(일지)끼리 맞대 봤다.'), r.ilji === '충' ? C('annoyed', '…부딪힌다. 근데 겁먹을 건 없다냥.') : C('default', G.ilji[r.ilji].verdict)],
        body: <Card tag={`배우자 자리 · ${a.saju.pillars.day.ji} × ${b.saju.pillars.day.ji}`}><Verdict>{G.ilji[r.ilji].verdict}</Verdict><p className="mt-3 leading-relaxed">{G.ilji[r.ilji].body}</p></Card>,
      },
      {
        title: '두 사람의 일주',
        talk: [C('default', '태어난 날 기둥도 꺼내 왔다. 연애하는 버릇은 여기 다 적혀 있다.'), J('shh', `${a.name} 님은 ${a.saju.pillars.day.ko}일주, ${b.name} 님은 ${b.saju.pillars.day.ko}일주예요.`), C('default', '서로 상대 칸을 읽어 봐라. 싸울 일이 반은 준다냥.')],
        body: (
          <div className="space-y-3">
            {[a, b].map((p, i) => {
              const d = p.saju.pillars.day, e = ILJU[d.gan][d.ji];
              return <Card key={i} tag={`${p.name} · ${d.ko}일주 · ${e.image}`}><Verdict>{e.verdict}</Verdict><Part label="연애할 때">{e.love}</Part><Part label="가까운 사이에서">{e.people}</Part></Card>;
            })}
          </div>
        ),
      },
      {
        title: '띠와 오행',
        talk: [C('default', '띠랑 오행도 봤다.'), fills.length ? C('default', '서로 빈칸을 채워 준다. 이건 좋은 거다냥.') : C('annoyed', '채워 주는 건 없다. 대신 닮았다.')],
        body: (
          <>
            <Card tag={`${a.saju.ddi}띠 × ${b.saju.ddi}띠`}><p className="leading-relaxed">{G.ddi[r.ddi]}</p></Card>
            <Card tag="서로 채워 주는 기운" className="mt-3">{fills.length ? fills.map((t) => <p key={t} className="mt-1 leading-relaxed">{t}</p>) : <p className="leading-relaxed">{G.noFill}</p>}</Card>
            <button type="button" onClick={onRestart} className="mt-3 w-full rounded-xl border border-line bg-paper py-3 text-sm">다른 사람이랑 맞대 보기</button>
          </>
        ),
      },
    ];
  }, [a, b]);
  return <Book pages={pages} at={at} setAt={setAt} seen={seen} setSeen={setSeen} endLabel="오늘의 운세로" onEnd={onHome} />;
}
