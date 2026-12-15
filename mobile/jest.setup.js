jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native').View;
  return {
    GestureHandlerRootView: View,
    Swipeable: View,
  };
});

jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  return require('react-native').View;
});

jest.mock('react-native-reanimated', () => {
  const View = require('react-native').View;
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (C) => C },
    View,
    useSharedValue: (v) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    withTiming: (v) => v,
    withRepeat: (v) => v,
    withSequence: (v) => v,
    Easing: { inOut: () => () => 0, sin: () => 0, ease: () => 0 },
  };
});

jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-video', () => 'Video');
jest.mock('react-native-config', () => ({
  API_URL: 'http://10.0.2.2:4000',
  MOCK_MODE: 'true',
  MODULES_ENABLED: 'all',
  DEV_AUTOLOGIN: 'false',
}));

jest.mock('react-native-keychain', () => ({
  getGenericPassword: jest.fn(async () => false),
  setGenericPassword: jest.fn(async () => true),
  resetGenericPassword: jest.fn(async () => true),
  ACCESSIBLE: { AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AfterFirstUnlockThisDeviceOnly' },
}));

jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

jest.mock('@notifee/react-native', () => ({
  createChannel: jest.fn(async () => 'messages'),
  requestPermission: jest.fn(async () => ({})),
  displayNotification: jest.fn(async () => 'id'),
  AndroidImportance: { HIGH: 4, MAX: 5 },
}));

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: { ANDROID: {}, IOS: {} },
  request: jest.fn(async () => 'granted'),
}));

jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(async () => ({ assets: [] })),
  launchImageLibrary: jest.fn(async () => ({ assets: [] })),
}));

jest.mock('react-native-nitro-sound', () => ({
  addRecordBackListener: jest.fn(),
  removeRecordBackListener: jest.fn(),
  startRecorder: jest.fn(async () => 'file://mock.m4a'),
  stopRecorder: jest.fn(async () => 'file://mock.m4a'),
  startPlayer: jest.fn(async () => 'ok'),
  stopPlayer: jest.fn(async () => 'ok'),
}));

jest.mock('react-native-webrtc', () => ({
  RTCPeerConnection: jest.fn(),
  RTCSessionDescription: jest.fn(),
  RTCIceCandidate: jest.fn(),
  mediaDevices: { getUserMedia: jest.fn(async () => ({ getTracks: () => [] })) },
  RTCView: 'RTCView',
}));

jest.mock('react-native-incall-manager', () => ({
  start: jest.fn(),
  stop: jest.fn(),
  setForceSpeakerphoneOn: jest.fn(),
}));

jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  ColorMatrix: 'ColorMatrix',
  Fill: 'Fill',
  Group: 'Group',
  Paint: 'Paint',
  useVideo: jest.fn(() => ({ currentFrame: { value: null } })),
}));
