import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.istrejo.pendie',
  appName: 'pendie',
  webDir: 'www',
  plugins: {
    Keyboard: {
      resize: 'ionic',
    },
    LiveActivity: {},
    LocalNotifications: {
      smallIcon: 'ic_launcher',
      iconColor: '#488AFF',
    },
  },
};

export default config;
