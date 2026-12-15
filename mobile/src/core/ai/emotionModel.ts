export interface OnDeviceEmotionInput {
  smile: number;
  browFurrow: number;
  eyeWiden: number;
  gazeOnScreenRatio: number;
  watchCompletion: number;
  heartRateBpm?: number;
  baselineBpm?: number;
}

export interface OnDeviceEmotionResult {
  label: 'liked' | 'disliked' | 'neutral';
  confidence: number;
}

export function runOnDeviceEmotionFusion(input: OnDeviceEmotionInput): OnDeviceEmotionResult {
  const faceScore = input.smile * 0.9 + input.eyeWiden * 0.25 - input.browFurrow * 0.95;
  const gazeScore = (input.gazeOnScreenRatio - 0.55) * 1.4;
  const watchScore = (input.watchCompletion - 0.45) * 1.0;
  let hrBoost = 0;
  if (input.heartRateBpm) {
    const delta = input.heartRateBpm - (input.baselineBpm ?? 68);
    hrBoost = Math.max(-0.2, Math.min(0.3, delta / 25)) * (faceScore >= 0 ? 1 : -1);
  }
  const combined = faceScore * 0.52 + gazeScore * 0.25 + watchScore * 0.23 + hrBoost * 0.2;
  const label: OnDeviceEmotionResult['label'] =
    combined >= 0.24 ? 'liked' : combined <= -0.24 ? 'disliked' : 'neutral';
  const confidence = Math.min(0.99, Math.max(0.42, Math.abs(combined) * 0.85 + 0.32));
  return { label, confidence: Number(confidence.toFixed(3)) };
}
