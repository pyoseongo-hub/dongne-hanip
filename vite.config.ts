import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 안드로이드 WebView는 파일을 상대 경로로 읽는다. 절대 경로로 두면 앱에서 빈 화면이 뜬다.
  base: './',
  build: {
    outDir: 'dist',
    // 폰트를 통째로 담아야 인터넷 없이도 글씨가 제대로 나온다.
    assetsInlineLimit: 0,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
