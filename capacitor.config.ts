import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gachi.scoreboard',
  appName: '같이 점수판',
  webDir: 'dist',
  android: {
    // 점수판은 종이 대신 쓰는 물건이라, 배경색이 먼저 보이는 편이 덜 놀랍다.
    backgroundColor: '#1A2138',
  },
};

export default config;
