// 토스 공유 창. 보내는 글에는 풀이 한 줄과 앱 주소만 넣는다. 이름과 생년월일은 넣지 않는다.
import { getTossShareLink, share } from '@apps-in-toss/web-framework';
import { APP } from '../../app-info.js';

export async function shareText(text) {
  const link = await getTossShareLink(`intoss://${APP.appName}`);
  await share({ message: `${text}\n${link}` });
}
