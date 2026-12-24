// Looks at the sound files, because nobody here can hear them: loudest spot, average loudness, clicks at the start, the end and in the loop.
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2] ?? '../../assets/sounds';
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.wav'))) {
  const b = fs.readFileSync(path.join(dir, f)), rate = b.readUInt32LE(24), at = b.indexOf('data') + 8, n = Math.floor((b.length - at) / 2), x = Float32Array.from({ length: n }, (_, i) => b.readInt16LE(at + i * 2) / 32768);
  let peak = 0, sum = 0, dc = 0, jump = 0, clipped = 0, cross = 0; for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); peak = Math.max(peak, a); sum += x[i] ** 2; dc += x[i]; if (a > 0.995) clipped++; if (i) { jump = Math.max(jump, Math.abs(x[i] - x[i - 1])); if (x[i] * x[i - 1] < 0) cross++; } }
  let loud = 0; const win = Math.floor(rate * 0.05); for (let i = 0; i + win < n; i += win) { let s = 0; for (let k = 0; k < win; k++) s += x[i + k] ** 2; loud = Math.max(loud, Math.sqrt(s / win)); }
  const db = (v) => `${(20 * Math.log10(v || 1e-6)).toFixed(1)} dB`;
  console.log(`${f.padEnd(12)} ${(n / rate).toFixed(2).padStart(6)} s  peak ${peak.toFixed(2)}  loudest 50 ms ${db(loud).padStart(9)}  average ${db(Math.sqrt(sum / n)).padStart(9)}  around ${String(Math.round(cross / 2 / (n / rate))).padStart(5)} Hz  first ${Math.abs(x[0]).toFixed(3)} last ${Math.abs(x[n - 1]).toFixed(3)}  biggest jump ${jump.toFixed(2)}  ${f === 'sea.wav' ? `loop jump ${Math.abs(x[0] - x[n - 1]).toFixed(3)}  ` : ''}offset ${(dc / n).toFixed(4)}  clipped ${clipped}`);
}
