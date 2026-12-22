// 토스 콘솔의 전환 지표에 쓰는 기록 3개. 어느 메뉴였는지만 보내고, 이름·생일·풀이는 어떤 형태로도 넣지 않는다.
// SDK가 토스의 익명 식별값(anonymous_key)을 스스로 붙인다. 토스앱 5.208.0 미만에서는 조용히 무시된다.
import { Analytics } from '@apps-in-toss/web-framework';

const EVENTS = ['fortune_first_result', 'saju_finished', 'share_done'];
const MENUS = ['home', 'saju', 'newyear', 'gunghap', 'tojeong', 'money'];

/** 기다리지 않는다. 바로 나는 예외도 나중에 나는 오류도 삼킨다 */
export function logEvent(name, menu) {
  if (!EVENTS.includes(name) || !MENUS.includes(menu)) return;
  try {
    Promise.resolve(Analytics.log({ log_name: name, log_type: 'event', params: { menu } })).catch(() => {});
  } catch { /* 기록은 없어도 된다 */ }
}
