import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.printkarr.app',
  appName: 'PrintKarr',
  webDir: 'dist',
  server: {
    // Bundled locally inside APK (never loads remote website URL)
    androidScheme: 'https',
    allowNavigation: [
      'printkarr.in',
      '*.printkarr.in',
      'checkout.razorpay.com',
      '*.razorpay.com',
      'tile.openstreetmap.org',
      'tiles.openfreemap.org',
    ],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#2440E6',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
      overlaysWebView: false,
    },
  },
};

export default config;
