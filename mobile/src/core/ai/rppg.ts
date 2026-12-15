export function estimateBpmFromGreenChannel(fps: number, greenSamples: number[]): number {
  const n = greenSamples.length;
  if (n < 60 || fps < 10) return 72;
  const mean = greenSamples.reduce((a, b) => a + b, 0) / n;
  const centered = greenSamples.map((v) => v - mean);
  let bestBpm = 72;
  let bestPower = -1;
  for (let bpm = 48; bpm <= 165; bpm++) {
    const omega = (2 * Math.PI * (bpm / 60)) / fps;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      re += centered[i] * Math.cos(omega * i);
      im -= centered[i] * Math.sin(omega * i);
    }
    const power = re * re + im * im;
    if (power > bestPower) {
      bestPower = power;
      bestBpm = bpm;
    }
  }
  return bestBpm;
}
