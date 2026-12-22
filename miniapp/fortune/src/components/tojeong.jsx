import { useState } from 'react';
import { useApp, useShowed } from '@/app-context';
import { yearWord } from '@/lib/day';
import { TARGET_YEAR, tojeong } from '@/lib/tojeong';
import { TOJEONG } from '@/content/all';
import { AiText, Bullets, Card, J, Primary, Scene, ShareButton, Tip, Verdict } from './ui';
import { YearNote } from './year';

const MONTHS = ['정월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '섣달'];

/** 넣어 둔 생일을 음력으로 바꿔 144괘 중 하나를 찾는다 */
export default function Tojeong() {
  const { me, today } = useApp();
  const [open, setOpen] = useState(false);
  useShowed(open);
  const g = tojeong(me.input);
  const e = TOJEONG[g.gwae[0]][g.gwae];
  const word = yearWord(today.y);
  return (
    <div className="px-4 pb-10 pt-4">
      <Scene line={J(open ? 'smile' : 'shh', '')} className="h-52 rounded-2xl" />
      <h1 className="mt-4 font-serif text-2xl font-bold">2027 토정비결</h1>
      <p className="mt-2 leading-relaxed text-muted">&ldquo;명부과 서고 맨 안쪽에 토정 선생 책이 한 권 있어요. 144괘 중 {me.name} 님 {word} 괘를 찾아 드릴게요. …과장님 오시기 전에요.&rdquo; <span className="text-sm">차사 이승재</span></p>
      {!open ? <Primary className="mt-4" onClick={() => setOpen(true)}>내 괘 뽑기</Primary> : (
        <div className="pop mt-4 space-y-3" data-gwae={g.gwae}>
          <YearNote />
          <Card tag={`${TARGET_YEAR} 토정비결 · ${g.gwae}괘`}>
            <p className="text-xs leading-relaxed text-muted">상괘 {g.upper} · 중괘 {g.middle} · 하괘 {g.lower} · 음력 {g.lunar.leap ? '윤' : ''}{g.lunar.month}월 {g.lunar.day}일생 · {TARGET_YEAR}년 {g.age}세(세는 나이)</p>
            <p className="mt-4 font-serif text-lg">{e.verse}</p>
            <p className="text-sm text-muted">{e.verseKo}</p>
            <div className="mt-4"><Verdict>{e.verdict}</Verdict></div>
            <p className="mt-3 leading-relaxed">{e.body}</p>
            <Bullets label="좋은 일" items={e.good} mark="○" />
            <Bullets label="조심할 일" items={e.caution} mark="△" color="text-seal" />
            <Tip>{e.tip}</Tip>
          </Card>
          <Card tag="달마다 (음력)">
            <ul className="divide-y divide-line">{e.months.map((t, i) => <li key={MONTHS[i]} className="flex gap-3 py-3 text-sm leading-relaxed"><b className="w-9 shrink-0 text-gold">{MONTHS[i]}</b><span>{t}</span></li>)}</ul>
          </Card>
          <AiText className="text-center" />
          <ShareButton text={`${TARGET_YEAR} 토정비결 내 괘는 "${e.verdict}" 래. 너도 뽑아 봐`} label="토정비결 공유하기" />
        </div>
      )}
      <Card tag="토정비결은 이렇게 뽑아요" className="mt-6">
        <p className="text-sm leading-relaxed">조선 중기 토정 이지함이 지었다고 전하는 한 해 운세 책이에요. 음력 생일과 그해 나이로 숫자 셋(상괘·중괘·하괘)을 만들어 8 × 6 × 3, 144괘 중 하나를 골라요. 그래서 같은 생일도 해마다 괘가 바뀌어요. 달은 음력이라 정월이 양력 2월 무렵에 시작해요.</p>
      </Card>
    </div>
  );
}
