import { defineConfig } from 'vite';
import devtools from '@apps-in-toss/devtools/unplugin';
import { APP } from './app-info.js';
import { PAGE, readWebQuiz } from './web-quiz.js';

const IDS = { 'virtual:web-quiz': 'js', 'virtual:web-quiz.css': 'css' };

export default defineConfig({
  plugins: [
    {
      name: 'web-quiz',
      resolveId: (id) => (id in IDS ? '\0' + id : null),
      load(id) {
        const kind = IDS[id.slice(1)];
        if (!id.startsWith('\0') || !kind) return null;
        this.addWatchFile(PAGE);
        return readWebQuiz()[kind];
      },
      transformIndexHtml: (html) => html.replace('%APP_NAME%', APP.name),
    },
    devtools.vite({ panel: !process.env.AIT_NO_PANEL }), // 개발 서버에서만 켜진다. 빌드에는 들어가지 않는다.
  ],
  // 윈도우에서 ait build를 하면 하위 폴더 경로가 역슬래시로 적힌다. 폴더를 없애 피한다.
  build: { assetsDir: '' },
  server: { fs: { allow: ['../..'] } },
});
