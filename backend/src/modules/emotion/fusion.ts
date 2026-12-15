export interface EmotionInput {
  watchCompletion?: number;
  face?: {
    smile?: number;
    browFurrow?: number;
    eyeWiden?: number;
    mouthOpen?: number;
  };
  gaze?: {
    onScreenRatio?: number;
    fixationMs?: number;
  };
  heartRate?: {
    bpm?: number;
    baselineBpm?: number;
    quality?: number;
  };
}

export interface EmotionOutput {
  label: 'liked' | 'disliked' | 'neutral';
  confidence: number;
  signalsUsed: string[];
  modelVersion: string;
}

export function inferEmotion(input: EmotionInput): EmotionOutput {
  const signalsUsed: string[] = [];
  let valence = 0;
  let weightSum = 0;

  if (input.face) {
    signalsUsed.push('facial_expression');
    const smile = input.face.smile ?? 0;
    const brow = input.face.browFurrow ?? 0;
    const widen = input.face.eyeWiden ?? 0;
    const mouth = input.face.mouthOpen ?? 0;
    const faceScore = smile * 0.9 + widen * 0.25 + mouth * 0.15 - brow * 0.95;
    valence += faceScore * 0.55;
    weightSum += 0.55;
  }

  if (input.gaze) {
    signalsUsed.push('gaze_attention');
    const ratio = input.gaze.onScreenRatio ?? 0.5;
    const fixSec = Math.min(8, (input.gaze.fixationMs ?? 0) / 1000) / 8;
    const gazeScore = (ratio - 0.55) * 1.4 + fixSec * 0.3;
    valence += gazeScore * 0.25;
    weightSum += 0.25;
  }

  if (input.heartRate?.bpm) {
    signalsUsed.push('heart_rate');
    const base = input.heartRate.baselineBpm ?? 68;
    const delta = input.heartRate.bpm - base;
    const arousal = Math.max(-0.5, Math.min(1, delta / 18));
    // Positive facial + elevated HR reinforces engagement; negative facial + elevated HR reinforces dislike
    const direction = valence >= 0 ? 1 : -0.8;
    valence += arousal * direction * 0.2;
    weightSum += 0.2 * (input.heartRate.quality ?? 0.8);
  }

  if (typeof input.watchCompletion === 'number') {
    signalsUsed.push('watch_completion');
    const wScore = (input.watchCompletion - 0.45) * 1.1;
    valence += wScore * 0.2;
    weightSum += 0.2;
  }

  const normalized = weightSum > 0 ? valence / Math.max(0.4, weightSum) : 0;
  let label: 'liked' | 'disliked' | 'neutral' = 'neutral';
  if (normalized >= 0.25) label = 'liked';
  else if (normalized <= -0.25) label = 'disliked';

  const rawConf = Math.min(0.99, Math.max(0.4, Math.abs(normalized) * 0.85 + signalsUsed.length * 0.08));
  return {
    label,
    confidence: Number(rawConf.toFixed(3)),
    signalsUsed,
    modelVersion: 'qic-emotion-fusion-v1',
  };
}
