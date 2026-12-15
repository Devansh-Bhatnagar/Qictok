export interface IntentPredictionInput {
  watchMs: number;
  clipDurationMs: number;
  gesture: 'tap' | 'long_press' | 'air_swipe' | 'pinch' | 'hover';
  gazeOnScreenRatio: number;
}

export function predictIntentLocal(input: IntentPredictionInput): {
  topAction: 'react_radial' | 'save' | 'replay' | 'skip';
  confidence: number;
} {
  const ratio = input.watchMs / Math.max(1000, input.clipDurationMs);
  if (input.gesture === 'air_swipe' || input.gazeOnScreenRatio < 0.35) {
    return { topAction: 'skip', confidence: 0.86 };
  }
  if (input.gesture === 'pinch') return { topAction: 'save', confidence: 0.89 };
  if (input.gesture === 'long_press') return { topAction: 'react_radial', confidence: 0.91 };
  if (ratio > 0.9) return { topAction: 'replay', confidence: 0.82 };
  return { topAction: 'react_radial', confidence: 0.74 };
}
