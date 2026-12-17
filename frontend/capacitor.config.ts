import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hevytracker.app',
  appName: 'Hevy Tracker',
  webDir: 'dist',
  server: {
    // 使用 http scheme 并允许明文流量，便于在未配置 HTTPS 域名时直接连接阿里云公网 IP
    androidScheme: 'http',
    cleartext: true
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
