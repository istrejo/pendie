import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.istrejo.pendie',
  appName: 'pendie',
  webDir: 'www',
  plugins: {
    Keyboard: {
      resize: 'ionic',
    },
  },
};

export default config;
