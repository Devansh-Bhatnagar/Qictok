import React from 'react';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

interface IconProps {
  color?: string;
  size?: number;
  active?: boolean;
}

export const NavHomeIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3.5 10.2L12 3.2L20.5 10.2V20C20.5 20.55 20.05 21 19.5 21H14.8V14.5C14.8 13.95 14.35 13.5 13.8 13.5H10.2C9.65 13.5 9.2 13.95 9.2 14.5V21H4.5C3.95 21 3.5 20.55 3.5 20V10.2Z"
      fill={active ? color : 'none'}
      stroke={color}
      strokeWidth={active ? 1.8 : 1.9}
      strokeLinejoin="round"
    />
  </Svg>
);

export const NavSearchIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="11"
      cy="11"
      r="7"
      stroke={color}
      strokeWidth={active ? 2.4 : 1.9}
    />
    <Path
      d="M16.2 16.2L20.5 20.5"
      stroke={color}
      strokeWidth={active ? 2.5 : 2}
      strokeLinecap="round"
    />
  </Svg>
);

export const NavReelsIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="3"
      y="3.5"
      width="18"
      height="17"
      rx="4.2"
      stroke={color}
      strokeWidth={active ? 2.3 : 1.9}
    />
    <Path d="M3.5 8.5H20.5" stroke={color} strokeWidth={1.8} />
    <Path d="M8.5 3.5L11 8.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Path d="M13.5 3.5L16 8.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    <Polygon
      points="10,11.5 15.8,14.8 10,18.1"
      fill={color}
    />
  </Svg>
);

export const NavInboxIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 4L10 15"
      stroke={color}
      strokeWidth={active ? 2.2 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M21 4L14.2 20.5L10.3 14.7L3.5 10.8L21 4Z"
      fill={active ? color : 'none'}
      fillOpacity={active ? 0.2 : 0}
      stroke={color}
      strokeWidth={active ? 2.2 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const NavProfileIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="12"
      r="9"
      stroke={color}
      strokeWidth={active ? 2.4 : 1.8}
    />
    <Circle
      cx="12"
      cy="9.4"
      r="2.9"
      fill={active ? color : 'none'}
      stroke={color}
      strokeWidth={1.7}
    />
    <Path
      d="M6.8 18.4C7.9 16.1 9.8 15 12 15C14.2 15 16.1 16.1 17.2 18.4"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);

export const BackChevronIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15.5 5L8.5 12L15.5 19"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const MoreDotsIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="5.5" cy="12" r="1.7" fill={color} />
    <Circle cx="12" cy="12" r="1.7" fill={color} />
    <Circle cx="18.5" cy="12" r="1.7" fill={color} />
  </Svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 9L12 15L18 9"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const GridTabIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3.5" y="3.5" width="17" height="17" stroke={color} strokeWidth={1.8} />
    <Path d="M9.2 3.5V20.5" stroke={color} strokeWidth={1.6} />
    <Path d="M14.8 3.5V20.5" stroke={color} strokeWidth={1.6} />
    <Path d="M3.5 9.2H20.5" stroke={color} strokeWidth={1.6} />
    <Path d="M3.5 14.8H20.5" stroke={color} strokeWidth={1.6} />
  </Svg>
);

export const PlayTabIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="6.5,4.5 19.5,12 6.5,19.5"
      stroke={color}
      strokeWidth={1.9}
      strokeLinejoin="round"
    />
  </Svg>
);

export const TaggedTabIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 22 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 6.5C4 5.4 4.9 4.5 6 4.5H9.4L12 2.4L14.6 4.5H18C19.1 4.5 20 5.4 20 6.5V18.5C20 19.6 19.1 20.5 18 20.5H6C4.9 20.5 4 19.6 4 18.5V6.5Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="11" r="2.7" stroke={color} strokeWidth={1.7} />
    <Path
      d="M7.8 18C8.6 16 10.1 15 12 15C13.9 15 15.4 16 16.2 18"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const HeartIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 24, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20.6C12 20.6 4 15.2 4 9.2C4 6.4 6.2 4.3 8.8 4.3C10.4 4.3 11.4 5.1 12 6.1C12.6 5.1 13.6 4.3 15.2 4.3C17.8 4.3 20 6.4 20 9.2C20 15.2 12 20.6 12 20.6Z"
      fill={active ? color : 'none'}
      stroke={color}
      strokeWidth={active ? 1.8 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const DislikeIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 22, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10 14.5V19.2C10 20.3 10.9 21 11.9 21C12.5 21 13 20.7 13.3 20.1L16.3 14.2V4.5H6.8C5.6 4.5 4.6 5.3 4.4 6.5L3.3 12.2C3.1 13.4 4 14.5 5.3 14.5H10Z"
      fill={active ? color : 'none'}
      fillOpacity={active ? 0.25 : 0}
      stroke={color}
      strokeWidth={active ? 2 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Rect
      x="17.5"
      y="4.5"
      width="3.2"
      height="10.2"
      rx="1"
      fill={active ? color : 'none'}
      stroke={color}
      strokeWidth={1.8}
    />
  </Svg>
);

export const CommentIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 23 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20.5 11.8C20.5 16.3 16.7 19.8 12 19.8C10.5 19.8 9.1 19.4 7.9 18.8L3.8 20.1L5.1 16.3C4.1 15 3.5 13.5 3.5 11.8C3.5 7.3 7.3 3.8 12 3.8C16.7 3.8 20.5 7.3 20.5 11.8Z"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BookmarkIcon: React.FC<IconProps> = ({ color = '#F5F7FF', size = 22, active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6.2 4.5C6.2 3.95 6.65 3.5 7.2 3.5H16.8C17.35 3.5 17.8 3.95 17.8 4.5V20.2L12 16.2L6.2 20.2V4.5Z"
      fill={active ? color : 'none'}
      stroke={color}
      strokeWidth={1.9}
      strokeLinejoin="round"
    />
  </Svg>
);

export const VolumeIcon: React.FC<IconProps & { muted?: boolean }> = ({
  color = '#F5F7FF',
  size = 22,
  muted,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="4.5,9.5 8.5,9.5 13.5,5.2 13.5,18.8 8.5,14.5 4.5,14.5"
      fill={color}
      fillOpacity={muted ? 0.3 : 0.9}
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    {muted ? (
      <>
        <Path d="M16.5 9.5L20.5 14.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
        <Path d="M20.5 9.5L16.5 14.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
      </>
    ) : (
      <>
        <Path d="M16.5 8.8C17.6 10 17.6 14 16.5 15.2" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        <Path d="M19.2 6.5C21.2 9.2 21.2 14.8 19.2 17.5" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      </>
    )}
  </Svg>
);

export const SendArrowIcon: React.FC<IconProps> = ({ color = '#05060A', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 19V5M12 5L6.5 10.5M12 5L17.5 10.5"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
