import { Dimensions } from 'react-native';

const window = Dimensions.get('window');

export const dimensions = {
  screenWidth: window.width,
  screenHeight: window.height,
  navBarHeight: 68,
  orbSize: 64,
  storyRingSize: 66,
  storyAvatarSize: 58,
  gridColumns: 3,
  touchTargetMin: 44,
} as const;
