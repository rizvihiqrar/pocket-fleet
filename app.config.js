// EXPO_BASE_URL is set for the GitHub Pages build (for example /pocket-fleet).
const baseUrl = process.env.EXPO_BASE_URL || undefined;
module.exports = {
  expo: {
    name: 'Pocket Fleet',
    slug: 'pocket-fleet',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    backgroundColor: '#0e1013',
    ios: { supportsTablet: true, bundleIdentifier: 'dev.example.pocketfleet', infoPlist: { NSCameraUsageDescription: 'Scan QR labels and barcodes, and take photos of your cars.', NSPhotoLibraryUsageDescription: 'Choose photos of your cars.' } },
    android: { adaptiveIcon: { backgroundColor: '#0e1013', foregroundImage: './assets/android-icon-foreground.png' }, package: 'dev.example.pocketfleet', permissions: ['CAMERA'] },
    web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png', name: 'Pocket Fleet', shortName: 'Pocket Fleet', backgroundColor: '#0e1013', themeColor: '#0e1013', display: 'standalone' },
    experiments: baseUrl ? { baseUrl } : {},
    plugins: [['expo-camera', { cameraPermission: 'Scan QR labels and barcodes, and take photos of your cars.' }], 'expo-sharing', 'expo-image-picker', 'expo-font'],
  },
};
