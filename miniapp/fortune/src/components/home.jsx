import { useState } from 'react';
import { useApp, useShowed } from '@/app-context';
import { GAN_KO, JI_KO, todayIljin, todayMeKey } from '@/lib/saju';
import { DDI_LIST } from '@/lib/catalog';
import { yearWord } from '@/lib/day';
import { TODAY } from '@/content/all';
import T from '@/content/today-me.json';
import { AiText, C, Card, Ghost, J, Primary, Scene, ShareButton, Verdict, img } from './ui';
import { dateText, timeText } from './intake';
import { toForm } from '@/lib/person';

// 글은 원래 사이트의 '명부과 사람들' 그대로. 과장님의 "결재가 나야 뒷장이 열린다."만 뺐다(전부 무료라서)
const STAFF = [
  [J('smile', ''), '이승재', '명부과 9급 임시직 차사', '동명이인 대신 잘못 끌려왔다. 이승 복귀 서류가 처리될 때까지 근무 중. 명부 한 줄에 인생 꼬여본 당사자라, 산 사람 편을 든다.'],
  [C('default', ''), '먹물', '서고지기 검은 고양이', '명부 먹물을 엎질러 까매졌다는 소문. 차사들보다 연차가 높다. 승재를 한심하게 보지만 결국 챙겨준다.'],
  [{ who: 'boss' }, '과장님', '명부과 과장', '얼굴도 이름도 본 사람이 없다. 승재가 늘 눈치 보는 그분.'],
];

export default function Home() {
  const { me, saved, today, open, go } = useApp();
  const iljin = todayIljin(new Date(today.ms));
  const word = yearWord(today.y);
  const MENU = [
    ['saju', '전체 사주', '이승재가 한 장씩 풀어 주는 성격·직업·재물·대운·월별 흐름', 'card-saju', '45% 20%'],
    ['newyear', '2027 신년운세', `${word === '2027년' ? '' : `${word} `}총평과 열두 달, 띠별 운세`, 'card-2027', '35% 30%'],
    ['gunghap', '궁합', '두 사람 명부를 맞대 보는 점수와 풀이', 'card-gunghap', '65% 35%'],
    ['tojeong', '2027 토정비결', '음력 생일로 뽑는 144괘, 정월부터 섣달까지', 'bg', '50% 60%'],
    ['money', '재물운과 돈 달력', '내 돈그릇과 이번 달·다음 달 돈 흐름', 'card-money', '50% 30%'],
  ];
  return (
    <div className="px-4 pb-[calc(32px+env(safe-area-inset-bottom))] pt-4" data-day={today.ymd}>
      <header>
        <p className="text-sm text-muted">{today.m}월 {today.d}일 {today.week}요일 · 일진 {GAN_KO[iljin[0]]}{JI_KO[iljin[1]]}({iljin})</p>
        <h1 className="mt-1 font-serif text-2xl font-bold">먹물 오늘의 운세</h1>
      </header>
      <p className="mt-2 rounded-lg bg-ink-2 px-3 py-2 text-xs leading-relaxed">이 앱의 풀이 글과 그림은 생성형 AI로 만들었어요. 재미로 보는 운세예요.</p>

      <Scene line={C(me ? 'default' : 'annoyed', '')} className="mt-3 h-52 rounded-2xl" />
      {me ? <MyToday me={me} today={today} iljin={iljin} /> : (
        <Card className="mt-3">
          <p className="leading-relaxed">&ldquo;생일 불러 봐라. 오늘 일진이랑 맞대서 읽어 준다. 한 번만 넣으면 내일부턴 바로 나온다냥.&rdquo;</p>
          <Primary className="mt-4" onClick={() => go('intake', { then: 'home' })}>내 오늘의 운세 보기</Primary>
          <p className="mt-2 text-center text-xs text-muted">생년월일은 이 기기 안에서만 쓰고 밖으로 보내지 않아요.</p>
        </Card>
      )}
      <DdiToday key={me?.saju.pillars.year.ji ?? 'none'} mine={me?.saju.pillars.year.ji ?? null} iljin={iljin} />

      <nav aria-label="다른 운세" className="mt-8">
        <h2 className="font-serif text-xl font-bold">명부 더 펼치기</h2>
        <ul className="mt-3 space-y-3">
          {MENU.map(([name, title, desc, pic, pos]) => (
            <li key={name}>
              <button type="button" data-menu={name} onClick={() => open(name)} className="paper flex w-full items-center gap-4 rounded-2xl p-3 text-left">
                <img src={img(pic)} alt="" className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover" style={{ objectPosition: pos }} />
                <span><span className="block font-serif text-lg font-bold">{title}</span><span className="mt-0.5 block text-sm leading-snug text-muted">{desc}</span></span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">메뉴 그림은 AI로 만들었어요.</p>
      </nav>
      <section aria-labelledby="staff" className="mt-8">
        <h2 id="staff" className="font-serif text-xl font-bold">명부과 사람들</h2>
        <ul className="mt-3 space-y-3">
          {STAFF.map(([line, name, role, desc]) => (
            <li key={name} data-staff={name} className="paper flex overflow-hidden rounded-2xl">
              <Scene line={line} className="staff min-h-[176px] w-[124px] shrink-0" />
              <div className="min-w-0 flex-1 self-center p-4">
                <h3 className="font-serif text-lg font-bold">{name}</h3>
                <p className="text-xs text-muted">{role}</p>
                <p className="mt-2 text-sm leading-relaxed">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {me && <MyInfo me={me} saved={saved} />}
      <p className="mt-8 text-xs leading-relaxed text-muted">전통 명리 이론을 바탕으로 쓴 오락용 풀이예요. 건강·돈·진로처럼 중요한 결정은 풀이로 정하지 말고 직접 판단해 주세요.</p>
    </div>
  );
}

/** 오늘 일진을 내 일간·배우자 자리와 맞대 본 운세 */
function MyToday({ me, today, iljin }) {
  useShowed();
  const k = todayMeKey(me.saju, iljin, today.no);
  const g = T.gan[k.gan], j = T.ji[k.ji], d = me.saju.pillars.day;
  return (
    <Card tag={`${me.name} 님 오늘 · ${GAN_KO[d.gan]}${JI_KO[d.ji]}일주`} className="mt-3">
      <div data-today>
        <Verdict>{g.title}</Verdict>
        <p className="mt-3 leading-relaxed">{g.lines[k.v]}</p>
        <p className="mt-2 leading-relaxed">{j.lines[k.v]}</p>
        <p className="mt-3 text-sm leading-relaxed"><b className="text-gold">좋은 것 · </b>{g.good[k.v]}</p>
        <p className="mt-1 text-sm leading-relaxed"><b className="text-seal">조심 · </b>{g.caution[k.v]}</p>
      </div>
      <AiText className="mt-3" />
      <ShareButton text={`오늘 내 운세: "${g.title}" 너는 오늘 어떤지 봐 봐`} label="오늘 운세 공유하기" />
    </Card>
  );
}

/** 띠별 오늘 운세. 생년월일이 없어도 볼 수 있다 */
function DdiToday({ mine, iljin }) {
  const [ddi, setDdi] = useState(mine);
  const [pick, setPick] = useState(!mine);
  const e = ddi && TODAY[ddi][iljin];
  const name = DDI_LIST.find((d) => d.ji === ddi)?.name;
  return (
    <Card tag="띠별 오늘 운세" className="mt-3">
      {e && (
        <div data-ddi>
          <p className="text-sm font-bold">{name}띠{ddi === mine ? ' · 내 띠' : ''}</p>
          <p className="mt-1 font-serif text-lg font-bold leading-snug">&ldquo;{e.line}&rdquo;</p>
          <p className="mt-2 text-sm"><b className="text-gold">좋은 것 · </b>{e.good}</p>
          <p className="mt-1 text-sm"><b className="text-seal">조심 · </b>{e.caution}</p>
          {e.end && <p className="mt-1 text-sm text-muted">{e.end}</p>}
          <AiText className="mt-3" />
        </div>
      )}
      {!e && <p className="text-sm">띠를 고르면 먹물이 오늘 장을 찾아와요.</p>}
      {pick ? (
        <>
          <DdiPicker value={ddi} mine={mine} onPick={setDdi} />
          <p className="mt-2 text-xs text-muted">띠는 입춘(2월 4일 무렵)에 바뀌어요. 1~2월생은 앞 해 띠일 수 있어요.</p>
        </>
      ) : <Ghost className="mt-3" onClick={() => setPick(true)}>다른 띠 보기</Ghost>}
    </Card>
  );
}

export function DdiPicker({ value, mine, onPick }) {
  return (
    <div className="mt-3 grid grid-cols-4 gap-2">
      {DDI_LIST.map((d) => (
        <button key={d.ji} type="button" aria-pressed={value === d.ji} onClick={() => onPick(d.ji)} className={`min-h-11 rounded-lg border text-sm ${value === d.ji ? 'border-gold bg-gold font-bold text-white' : 'border-line bg-ink'}`}>
          {d.name}{d.ji === mine ? ' (나)' : ''}
        </button>
      ))}
    </div>
  );
}

function MyInfo({ me, saved }) {
  const { go, forgetMe } = useApp();
  const [ask, setAsk] = useState(false);
  const [fail, setFail] = useState(false);
  const f = toForm(me.name, me.input);
  return (
    <section aria-label="내 정보" className="mt-8 rounded-2xl border border-line p-4">
      <h2 className="font-bold">내 정보</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">{me.name} · {dateText(f)} · {f.sijin === -1 ? '태어난 시 모름' : timeText(f)}</p>
      <p className="mt-1 text-xs text-muted">{saved ? '이 기기에만 저장돼 있어요.' : '저장하지 않았어요. 앱을 닫으면 사라져요.'}</p>
      {ask ? (
        <div className="mt-3">
          <p className="text-sm">지우면 다음에 생년월일을 다시 넣어야 해요. 지울까요?</p>
          <div className="mt-2 grid grid-cols-2 gap-2"><Ghost onClick={() => setAsk(false)}>그대로 두기</Ghost><Ghost className="border-seal font-bold text-seal" onClick={async () => { if (!(await forgetMe())) setFail(true); }}>지우기</Ghost></div>
          {fail && <p role="alert" className="mt-2 text-sm text-seal">지우지 못했어요. 잠시 뒤에 다시 눌러 주세요.</p>}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2"><Ghost onClick={() => go('intake', { edit: true })}>고치기</Ghost><Ghost onClick={() => setAsk(true)}>내 정보 지우기</Ghost></div>
      )}
    </section>
  );
}
