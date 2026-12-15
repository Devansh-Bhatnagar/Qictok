"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.estimateHeartRateFromGreen = estimateHeartRateFromGreen;
/**
 * Pure TypeScript remote photoplethysmography (rPPG) heart-rate estimator
 * operating on the green channel extracted transiently on-device or in-memory.
 * Computes dominant frequency via DFT in the physiological band 0.75–3.0 Hz (45–180 BPM).
 */
function estimateHeartRateFromGreen(fps, green) {
    const n = green.length;
    if (n < 60 || fps < 10) {
        return { bpm: 72, snr: 1.0, quality: 0.25 };
    }
    // Zero-mean detrend using local moving average (~0.7s window)
    const win = Math.max(3, Math.round(fps * 0.7));
    const half = Math.floor(win / 2);
    const detrended = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        let sum = 0;
        let cnt = 0;
        const start = Math.max(0, i - half);
        const end = Math.min(n - 1, i + half);
        for (let j = start; j <= end; j++) {
            sum += green[j];
            cnt++;
        }
        detrended[i] = green[i] - sum / cnt;
    }
    // Hann window to minimize spectral leakage
    const windowed = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
        windowed[i] = detrended[i] * w;
    }
    // Sweep frequencies 45 BPM -> 180 BPM in 1 BPM steps
    let bestBpm = 72;
    let bestPower = 0;
    let totalPower = 0;
    let count = 0;
    for (let bpm = 45; bpm <= 180; bpm++) {
        const hz = bpm / 60;
        const omega = (2 * Math.PI * hz) / fps;
        let re = 0;
        let im = 0;
        for (let i = 0; i < n; i++) {
            re += windowed[i] * Math.cos(omega * i);
            im -= windowed[i] * Math.sin(omega * i);
        }
        const power = re * re + im * im;
        totalPower += power;
        count++;
        if (power > bestPower) {
            bestPower = power;
            bestBpm = bpm;
        }
    }
    const avgPower = Math.max(1e-9, totalPower / Math.max(1, count));
    const snr = Number((bestPower / avgPower).toFixed(2));
    const quality = Math.min(0.98, Math.max(0.2, Number(((snr - 1) / 10).toFixed(2))));
    return { bpm: bestBpm, snr, quality };
}
//# sourceMappingURL=rppg.js.map