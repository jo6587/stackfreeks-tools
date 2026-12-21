import '@fontsource/jua/index.css';
import '@fontsource/gowun-dodum/index.css';
import 'virtual:web-quiz.css';
import './style.css';
import { Ads, graniteEvent } from '@apps-in-toss/web-framework';
import { BANDS, QUESTIONS, TEXT, score } from 'virtual:web-quiz';
import { APP } from './app-info.js';
import ren from '../../shared/scene/ren.webp';

const ART = Object.values(import.meta.glob('../../test/vibe-age/types/t*.webp', { eager: true, import: 'default' }));
const $ = (id) => document.getElementById(id);
let screen = 'intro';
let answers = [];

document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = TEXT[el.dataset.t]; });
$('ren').src = ren;

function show(next) {
  screen = next;
  for (const id of ['intro', 'quiz', 'result']) $(id).hidden = id !== next;
  window.scrollTo(0, 0);
  syncBack();
  if (next !== 'result') removeAd();
}

function renderQuestion() {
  const i = answers.length;
  const q = QUESTIONS[i];
  $('qArea').textContent = q.area;
  $('qProgress').textContent = `${i + 1} / ${QUESTIONS.length}`;
  $('qProgFill').style.width = `${(i / QUESTIONS.length) * 100}%`;
  $('qProg').setAttribute('aria-valuenow', i);
  $('qText').textContent = q.text;
  $('qOpts').replaceChildren(...q.opts.map((o, n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ye-opt';
    b.dataset.n = n + 1;
    b.textContent = o.text;
    b.addEventListener('click', () => choose(n), { once: true });
    return b;
  }));
  $('qText').focus({ preventScroll: true });
}

function choose(n) {
  answers.push(n);
  if (answers.length < QUESTIONS.length) renderQuestion();
  else showResult();
}

function start() {
  answers = [];
  show('quiz');
  renderQuestion();
}

function showResult() {
  const { age, band } = score(answers);
  const b = BANDS[band];
  const m = BANDS[b.match];
  $('resAge').textContent = TEXT.age_tpl.replace('{age}', age);
  $('resName').textContent = `「${b.name}」`;
  $('resLine').textContent = b.line;
  $('resDesc').textContent = b.desc;
  $('resTip').textContent = b.tip;
  $('resMatch').textContent = `${m.name} (${m.range})`;
  $('resArt').src = ART[band];
  $('resArt').alt = b.name;
  $('resMatchArt').src = ART[b.match];
  show('result');
  $('resAge').focus({ preventScroll: true });
  showAd(); // 결과를 다 그린 뒤에 부른다. 광고가 실패해도 위 내용은 그대로다.
}

$('startBtn').addEventListener('click', start);
$('againBtn').addEventListener('click', start);

// ── 뒤로가기: 토스 내비게이션 바의 버튼 하나만 쓴다 ──
// 첫 화면에서는 구독하지 않아야 토스 기본 동작(미니앱 닫기)이 살아 있다.
let offBack = null;
function syncBack() {
  try {
    if (screen === 'intro') {
      offBack?.();
      offBack = null;
    } else if (!offBack) {
      offBack = graniteEvent.addEventListener('backEvent', { onEvent: goBack, onError: (e) => console.warn('뒤로가기 구독 실패', e) });
    }
  } catch (e) {
    console.warn('뒤로가기 구독 실패', e);
  }
}
function goBack() {
  if (screen === 'quiz' && answers.length) {
    answers.pop();
    renderQuestion();
  } else {
    show('intro');
  }
}

// ── 결과 화면 배너 광고 하나 ──
// 앱을 열 때 준비만 해 두고 결과 화면에서 붙인다. 실패하면 자리를 비우고, 다시 시도하지 않는다.
let adReady = false;
let banner = null;
function removeAd() {
  try { banner?.destroy(); } catch (e) { console.warn('광고 제거 실패', e); }
  banner = null;
  $('ad').replaceChildren();
}
function showAd() {
  if (!adReady || banner || screen !== 'result') return;
  try {
    banner = Ads.attachBanner(APP.adGroupId, $('ad'), {
      theme: 'light',
      variant: 'card',
      callbacks: { onNoFill: removeAd, onAdFailedToRender: removeAd },
    });
  } catch (e) {
    console.warn('광고 표시 실패', e);
    removeAd();
  }
}
try {
  if (APP.adGroupId && Ads.initializeBanner.isSupported()) {
    Ads.initializeBanner({
      callbacks: {
        onInitialized: () => { adReady = true; showAd(); },
        onInitializationFailed: (e) => console.warn('광고 준비 실패', e),
      },
    });
  }
} catch (e) {
  console.warn('광고 준비 실패', e);
}
