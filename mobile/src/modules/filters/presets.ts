export interface FilterPreset {
  id: string;
  name: string;
  /** 20-element 4x5 RGBA ColorMatrix */
  matrix: number[];
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'none',
    name: 'Original',
    matrix: [
      1, 0, 0, 0, 0,
      0, 1, 0, 0, 0,
      0, 0, 1, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  {
    id: 'neon_pulse',
    name: 'Neon Pulse',
    matrix: [
      1.15, 0, 0.1, 0, 0,
      0, 1.08, 0.12, 0, 0,
      0.08, 0.15, 1.32, 0, 0.02,
      0, 0, 0, 1, 0,
    ],
  },
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    matrix: [
      1.22, 0.08, 0, 0, 0.03,
      0.05, 1.06, 0, 0, 0.01,
      0, 0, 0.84, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  {
    id: 'noir_velvet',
    name: 'Noir Velvet',
    matrix: [
      0.35, 0.55, 0.12, 0, 0,
      0.35, 0.55, 0.12, 0, 0,
      0.35, 0.55, 0.12, 0, 0,
      0, 0, 0, 1, 0,
    ],
  },
  {
    id: 'aurora_mist',
    name: 'Aurora Mist',
    matrix: [
      0.92, 0.06, 0.12, 0, 0,
      0.04, 1.16, 0.1, 0, 0.02,
      0.08, 0.12, 1.24, 0, 0.02,
      0, 0, 0, 1, 0,
    ],
  },
];

export function getFilterMatrix(id: string): number[] {
  return (FILTER_PRESETS.find((f) => f.id === id) ?? FILTER_PRESETS[0]).matrix;
}
