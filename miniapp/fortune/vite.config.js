import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import devtools from '@apps-in-toss/devtools/unplugin';
import { APP } from './app-info.js';

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    { name: 'app-name', transformIndexHtml: (html) => html.replace('%APP_NAME%', APP.name) },
    // 글꼴은 woff2만 싣는다. 옛 형식(woff)까지 넣으면 용량이 두 배가 된다.
    { name: 'woff2-only', enforce: 'pre', transform: (code, id) => (/noto-serif-kr.*\.css/.test(id) ? code.replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, '') : null) },
    devtools.vite({ panel: !process.env.AIT_NO_PANEL }), // 개발 서버에서만 켜진다. 빌드에는 들어가지 않는다.
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // 윈도우에서 ait build를 하면 하위 폴더 경로가 역슬래시로 적힌다. 폴더를 없애 피한다.
  build: { assetsDir: '', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 },
});
