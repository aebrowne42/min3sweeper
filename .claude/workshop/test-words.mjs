// Is what a hint says true on the board as the player sees it? Also when somebody marked other mines than the solver would have.
import { Board, HIDDEN, MARKED, OPEN } from '../../scripts/board.js'; import { dealFair, hint } from '../../scripts/solver.js'; import { ZONES, SHAPES, placesOf } from '../../scripts/levels.js'; import { explain } from '../../scripts/words.js';
const seen = {}, bad = []; let steps = 0; const t0 = Date.now();
while (Date.now() - t0 < 12000) {
  const zone = Math.floor(Math.random() * 4), shape = SHAPES[Math.floor(Math.random() * SHAPES.length)], places = placesOf(shape, zone), b = new Board(places, Math.round(places.length * ZONES[zone].mines)), first = Math.floor(Math.random() * places.length);
  dealFair(b, first, ZONES[zone].clever); b.open(first);
  while (!b.won) {
    // Somebody marks a mine that the solver has not come to yet, and sometimes a wrong one
    if (Math.random() < 0.3) { const l = b.mine.map((m, i) => i).filter((i) => b.mine[i] && b.state[i] === HIDDEN && b.near[i].some((k) => b.state[k] === OPEN)); if (l.length) b.mark(l[Math.floor(Math.random() * l.length)]); }
    if (Math.random() < 0.02) { const l = b.mine.map((m, i) => i).filter((i) => !b.mine[i] && b.state[i] === HIDDEN && b.near[i].some((k) => b.state[k] === OPEN)); if (l.length) b.mark(l[Math.floor(Math.random() * l.length)]); }
    const order = places.map((_, i) => i).sort(() => Math.random() - 0.5), h = hint(b, order); if (!h) { bad.push('no hint although it is not finished'); break; }
    const text = explain(h, b, Math.random() < 0.5), [x, y] = h.because, hidden = (c) => (c.from === null ? b.state.map((s, i) => i).filter((i) => b.state[i] === HIDDEN) : b.unknown(c.from)), left = (c) => (c.from === null ? b.minesLeft : b.missing(c.from)); steps++;
    const kind = text.replace(/\d+/g, '#').replace(/ (is|are) /g, ' ~ ').replace(/cubes?|mines?/g, 'c').slice(0, 90); (seen[kind] ??= { n: 0, text }).n++;
    const no = (why) => bad.push(`${why}: "${text}" ${JSON.stringify({ kind: h.kind, cubes: h.cubes.length, a: x && [left(x), hidden(x).length], b: y && [left(y), hidden(y).length] })}`);
    if (/undefined|NaN|null|-\d/.test(text)) no('strange text');
    if (h.kind === 'wrong') { if (!h.cubes.every((i) => b.state[i] === MARKED && !b.mine[i])) no('that mark was right'); if (!y && x.from !== null && left(x) >= 0) no('it says too many marks, but there are not'); for (const i of h.cubes) b.mark(i); continue; }
    if (h.kind === 'doubt') { if (left(x) >= 0 || h.cubes.every((i) => b.mine[i])) no('no mark there is wrong'); b.mark(h.cubes.find((i) => !b.mine[i])); continue; }
    if (!h.cubes.every((i) => b.mine[i] === (h.kind === 'mine'))) no('LIE');
    if (!y && x.from !== null) { if (h.kind === 'safe' ? left(x) !== 0 : left(x) !== hidden(x).length) no('the count is not what you see'); }
    if (y && x.from !== null && y.from !== null) {
      const A = new Set(hidden(x)), B = new Set(hidden(y)), onlyB = [...B].filter((i) => !A.has(i)).length, onlyA = [...A].filter((i) => !B.has(i)).length, more = left(y) - left(x);
      if (more < 0) no('fewer, not more'); if (more !== onlyB) no(`only ${onlyB} cubes touch just the second number`); if (h.kind === 'safe' && onlyA < h.cubes.length) no('safe cubes are not where it says');
    }
    if (h.kind === 'mine') for (const i of h.cubes) b.mark(i); else for (const i of h.cubes) b.open(i);
  }
}
console.log(`${steps} hints read`); for (const { n, text } of Object.values(seen).sort((p, q) => q.n - p.n)) console.log(`${String(n).padStart(7)}  ${text}`);
if (bad.length) { console.log(`WRONG ${bad.length} times:\n${[...new Set(bad)].slice(0, 8).join('\n')}`); process.exitCode = 1; }
