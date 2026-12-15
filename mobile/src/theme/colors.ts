/**
 * QICTOK Centralized Color Palette & Liquid-Aurora Gradients
 */
export const colors = {
  bg: '#05060A',
  bgElevated: '#0B0D14',
  text: '#F4F6FB',
  textDim: 'rgba(244,246,251,0.68)',
  textFaint: 'rgba(244,246,251,0.44)',
  glass: 'rgba(255,255,255,0.08)',
  glassStrong: 'rgba(255,255,255,0.15)',
  glassBorder: 'rgba(255,255,255,0.22)',
  cyan: '#5CE1FF',
  violet: '#9B7BFF',
  pink: '#FF7AC6',
  warm: '#FFD8A8',
  pulse: '#FFFFFF',
  danger: '#FF6B6B',
  success: '#4ADE80',
  surfaceBlur: 'rgba(11,13,20,0.82)',
} as const;

export const gradients = {
  orb: ['#7FF3FF', '#9B7BFF', '#FF9AD5'] as [string, string, string],
  cta: ['#5CE1FF', '#8F7BFF', '#FF7AC6'] as [string, string, string],
  aurora: [
    'rgba(92,225,255,0.0)',
    'rgba(92,225,255,0.38)',
    'rgba(255,122,198,0.12)',
    'rgba(155,123,255,0.0)',
  ] as [string, string, string, string],
  surfaceBg: ['#080C1A', '#05060A', '#11081C'] as [string, string, string],
  glassRim: [
    'rgba(92,225,255,0.48)',
    'rgba(155,123,255,0.30)',
    'rgba(255,122,198,0.38)',
  ] as [string, string, string],
  cardSurface: ['rgba(20,25,44,0.86)', 'rgba(9,11,20,0.93)'] as [string, string],
  cardStrong: ['rgba(30,36,62,0.92)', 'rgba(12,14,26,0.96)'] as [string, string],
  pillActive: [
    'rgba(92,225,255,0.30)',
    'rgba(155,123,255,0.26)',
    'rgba(255,122,198,0.22)',
  ] as [string, string, string],
  pillIdle: ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.04)'] as [string, string],
  navDock: ['rgba(18,23,40,0.92)', 'rgba(8,10,18,0.96)'] as [string, string],
  badge: ['#FF7AC6', '#9B7BFF'] as [string, string],
  scrimBottom: ['rgba(5,6,10,0)', 'rgba(5,6,10,0.52)', 'rgba(5,6,10,0.92)'] as [
    string,
    string,
    string,
  ],
  scrimTop: ['rgba(5,6,10,0.78)', 'rgba(5,6,10,0.28)', 'rgba(5,6,10,0)'] as [
    string,
    string,
    string,
  ],
} as const;
