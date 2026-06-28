import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.istrejo.pendie',
  appName: 'pendie',
  webDir: 'www',
  plugins: {
    Keyboard: {
      resize: 'ionic',
    },
    LiveActivity: true,
    LocalNotifications: {
      smallIcon: 'ic_launcher',
      iconColor: '#488AFF',
    },
  },
};

export default config;
