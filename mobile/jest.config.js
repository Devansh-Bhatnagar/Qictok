module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/test/'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-gesture-handler|react-native-reanimated|react-native-safe-area-context|react-native-screens|react-native-linear-gradient|@shopify/react-native-skia|@notifee/react-native|react-native-webrtc|react-native-video|react-native-permissions|react-native-keychain|react-native-haptic-feedback|react-native-image-picker|react-native-incall-manager|react-native-nitro-sound|react-native-config|react-native-worklets)/)',
  ],
};
