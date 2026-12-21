import { defineConfig } from '@apps-in-toss/web-framework/config';
import { APP } from './app-info.js';

export default defineConfig({
  appName: APP.appName,
  navigationBar: { withBackButton: true, withHomeButton: false, withTitle: true, theme: 'light' },
  webView: { pullToRefreshEnabled: false, allowsBackForwardNavigationGestures: false },
  permissions: [],
  webBundleDir: 'dist',
});
