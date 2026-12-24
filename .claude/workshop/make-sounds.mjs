// Makes all sounds of the game out of numbers: node make-sounds.mjs [folder]. Without a folder it writes into the game
import fs from 'node:fs'; import path from 'node:path';
const out = process.argv[2] ?? '../../assets/sounds'; fs.mkdirSync(out, { recursive: true });
const RATE = 32000, TAU = Math.PI * 2;
let seed = 1; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, noise = () => rnd() * 2 - 1;
const make = (seconds, f) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => f(i / RATE, i));
const mix = (...all) => { const o = new Float32Array(Math.max(...all.map(([s, at = 0]) => s.length + Math.round(at * RATE)))); for (const [s, at = 0, v = 1] of all) { const d = Math.round(at * RATE); for (let i = 0; i < s.length; i++) o[i + d] += s[i] * v; } return o; };
const low = (s, hz) => { let y = 0; return s.map((x, i) => { const k = 1 - Math.exp(-TAU * (typeof hz === 'function' ? hz(i / RATE) : hz) / RATE); return (y += (x - y) * k); }); };
const high = (s, hz) => { const l = low(s, hz); return s.map((x, i) => x - l[i]); };
/** The sound of a big space under water: many soft echoes that get duller. */
function space(s, { size = 1, wet = 0.35, tail = 1.6, dull = 2200 } = {}) {
  const n = s.length + Math.round(tail * RATE), sum = new Float32Array(n);
  for (const ms of [29.7, 37.1, 41.1, 43.7, 53.9, 61.3]) { const d = Math.round(ms * size * RATE / 1000), g = 10 ** (-3 * (d / RATE) / tail), b = new Float32Array(n); let l = 0; const k = 1 - Math.exp(-TAU * dull / RATE); for (let i = 0; i < n; i++) { const e = i >= d ? b[i - d] : 0; l += (e - l) * k; b[i] = (s[i] ?? 0) + l * g; sum[i] += b[i] / 6; } }
  let a = sum; for (const ms of [5.0, 1.7]) { const d = Math.round(ms * RATE / 1000), b = new Float32Array(n); for (let i = 0; i < n; i++) { const e = i >= d ? b[i - d] : 0; b[i] = a[i] + e * 0.6; a[i] = e - 0.6 * b[i]; } }
  return a.map((x, i) => (s[i] ?? 0) * (1 - wet) + x * wet);
}
const env = (t, up, down) => Math.min(1, t / up) * Math.exp(-Math.max(0, t - up) / down);
const tone = (seconds, hz, down, { up = 0.004, bend = 0, over = 0.15 } = {}) => { let p = 0; return make(seconds, (t) => { p += TAU * hz * (1 + bend * Math.exp(-t * 30)) / RATE; return env(t, up, down) * (Math.sin(p) + over * Math.sin(2 * p) + over * 0.4 * Math.sin(3.01 * p)); }); };
const bubble = (hz, long = 0.09) => { let p = 0; return make(long * 2, (t) => { p += TAU * hz * (1 + t * 7) / RATE; return Math.sin(p) * env(t, 0.003, long * 0.35); }); };
function save(name, s, peak = 0.8, fade = 0.02) {
  const top = s.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6), n = s.length, f = Math.round(fade * RATE), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(s[i] / top * peak * Math.min(1, (n - i) / f) * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(out, `${name}.wav`), b); console.log(name.padEnd(10), (n / RATE).toFixed(2), 's', (b.length / 1024).toFixed(0), 'KB');
}

// One cube goes: a small glassy drop. The game plays it higher and lower.
save('pop', space(mix([bubble(520), 0, 0.8], [tone(0.25, 1046, 0.05, { bend: 0.05 }), 0, 0.35], [high(make(0.03, (t) => noise() * env(t, 0.001, 0.008)), 2500), 0, 0.25]), { wet: 0.3, tail: 0.5 }), 0.7);
// Marking a mine: a clamp closes. And opens again.
const clank = (hz) => mix([tone(0.3, hz, 0.05, { over: 0.6 }), 0, 0.5], [tone(0.3, hz * 2.76, 0.035), 0, 0.3], [tone(0.3, hz * 5.4, 0.02), 0, 0.15], [low(make(0.05, (t) => noise() * env(t, 0.001, 0.012)), 3000), 0, 0.6]);
save('mark', space(mix([clank(330), 0, 0.7], [clank(440), 0.055, 1]), { wet: 0.28, tail: 0.6 }), 0.75);
save('unmark', space(mix([clank(400), 0, 0.8], [clank(262), 0.06, 0.7]), { wet: 0.28, tail: 0.6 }), 0.6);
// Sonar: a number comes into focus, and a hint.
save('sonar', space(tone(0.7, 880, 0.16, { up: 0.01, over: 0.05 }), { wet: 0.6, tail: 2.2, size: 1.4, dull: 1800 }), 0.6, 0.3);
save('hint', space(mix([tone(0.6, 659, 0.14, { up: 0.01, over: 0.08 })], [tone(0.7, 988, 0.2, { up: 0.01, over: 0.08 }), 0.13]), { wet: 0.55, tail: 2, size: 1.4 }), 0.6, 0.3);
save('click', space(mix([tone(0.08, 620, 0.018, { over: 0.3 })]), { wet: 0.15, tail: 0.25 }), 0.5);
save('no', space(mix([tone(0.2, 180, 0.05, { over: 0.5 })], [tone(0.2, 150, 0.06, { over: 0.5 }), 0.09]), { wet: 0.2, tail: 0.4 }), 0.6);
// A mine goes off under water: a crack, a very low thump, rumble, and bubbles.
{
  let p = 0; const thump = make(2.4, (t) => { p += TAU * (34 + 85 * Math.exp(-t * 9)) / RATE; return Math.tanh(Math.sin(p) * 2.2) * env(t, 0.004, 0.55); });
  const crack = low(make(0.35, (t) => noise() * env(t, 0.001, 0.05)), 5200), rumble = low(low(make(3.2, (t) => noise() * env(t, 0.02, 0.8)), (t) => 90 + 900 * Math.exp(-t * 3.2)), (t) => 120 + 1500 * Math.exp(-t * 4));
  const drops = Array.from({ length: 46 }, () => [bubble(180 + rnd() * 520, 0.06 + rnd() * 0.09), 0.25 + rnd() ** 1.6 * 2.3, 0.05 + rnd() * 0.12]);
  const boom = space(mix([thump, 0, 1], [crack, 0, 0.7], [rumble, 0, 3.2], ...drops), { wet: 0.4, tail: 2.6, size: 1.8, dull: 900 }).map((x) => Math.tanh(x * 1.5));
  save('boom', boom, 0.95, 0.8);
  // Time runs backwards: the same, the other way round and quicker
  const back = boom.slice(0, Math.round(2.2 * RATE)).reverse(), quick = make(back.length / RATE / 1.5, (t, i) => { const x = i * 1.5, a = Math.floor(x); return (back[a] ?? 0) * (1 - x + a) + (back[a + 1] ?? 0) * (x - a); });
  save('rewind', quick, 0.7, 0.05);
}
// Won: a calm climbing tune, and the little bell when one mine is freed
const bell = (hz, long = 0.9) => mix([tone(2.2, hz, long * 0.5, { up: 0.006, over: 0.1 }), 0, 0.7], [tone(2.2, hz * 2.0, long * 0.28), 0, 0.22], [tone(1.2, hz * 5.4, 0.06), 0, 0.05]);
save('free', space(bell(784, 0.5), { wet: 0.4, tail: 1.2 }), 0.55, 0.2);
save('won', space(mix(...[[392, 0], [494, 0.16], [587, 0.32], [784, 0.48], [988, 0.72], [1175, 0.96], [1568, 1.28]].map(([hz, t]) => [bell(hz, 1.3), t, 0.5]), [bell(196, 2), 0, 0.5], [bell(392, 2), 1.28, 0.45]), { wet: 0.5, tail: 3, size: 1.6, dull: 3000 }), 0.75, 1);
// The sea: a deep hum with slow swells. It has to go on without a seam, so everything in it fits a whole number of times.
{
  const L = 24, n = L * RATE, fit = (hz) => Math.round(hz * L) / L, raw = make(L + 3, () => noise()), murmur = low(low(raw, 260), 420), deep = low(low(raw.slice().reverse(), 70), 90), loop = (s) => make(L, (t, i) => (i < 3 * RATE ? s[i] * Math.sqrt(i / (3 * RATE)) + s[n + i] * Math.sqrt(1 - i / (3 * RATE)) : s[i]));
  const a = loop(murmur), b = loop(deep), hum = [[55, 0.5, 1], [82.5, 0.3, 2], [110, 0.22, 3], [164.8, 0.1, 5]];
  const sea = make(L, (t, i) => a[i] * 1.6 * (0.7 + 0.3 * Math.sin(TAU * t * 2 / L)) + b[i] * 6 * (0.75 + 0.25 * Math.sin(TAU * t * 3 / L + 1)) + hum.reduce((s, [hz, v, m]) => s + v * 0.1 * Math.sin(TAU * fit(hz) * t) * (0.55 + 0.45 * Math.sin(TAU * t * m / L + hz)), 0));
  save('sea', sea, 0.6, 0);   // no fading at the end, or it would tick every time it begins again
}
