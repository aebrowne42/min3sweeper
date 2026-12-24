// Checks the rules, the solver and all blocks, without any pictures: node test-rules.mjs [how many of each] [shape]
// All shapes at the same time: node all.mjs rules
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const at = (f) => pathToFileURL(path.resolve(import.meta.dirname, process.env.GAME ?? '../..', 'scripts', f)).href;
const { Board, HIDDEN, OPEN, MARKED } = await import(at('board.js')), { dealFair, solvable, hint } = await import(at('solver.js')), { ZONES, SHAPES, placesOf } = await import(at('levels.js'));
const MANY = Number(process.argv[2]) || 30, ONLY = process.argv[3];

// The rules
const cube = (n) => { const p = []; for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) p.push([x, y, z]); return p; };
{
  const b = new Board(cube(3), 1), middle = 13;
  assert.equal(b.near[middle].length, 26, 'the one in the middle touches all others');
  assert.equal(b.near[0].length, 7, 'a corner touches seven');
  b.mine = b.places.map((_, i) => i === 0); b.numbers = b.near.map((l) => l.filter((k) => b.mine[k]).length);
  assert.equal(b.numbers[middle], 1, 'a corner counts'); assert.equal(b.numbers[26], 0);
  const waves = b.open(26);
  assert.deepEqual(waves[0], [26]); assert.equal(waves.flat().length, 26, 'everything but the mine opens'); assert.ok(b.won); assert.equal(b.progress, 1);
  assert.equal(new Set(waves.flat()).size, 26, 'nothing opens twice'); assert.deepEqual(b.unknown(middle), [0]); assert.equal(b.missing(middle), 1);
  b.mark(0); assert.equal(b.missing(middle), 0); assert.equal(b.minesLeft, 0); assert.deepEqual(b.unknown(middle), []); b.mark(5); assert.equal(b.state[5], OPEN, 'an open cube cannot be marked');
  b.mark(0); assert.equal(b.state[0], HIDDEN);
}
{
  const b = new Board(cube(4), 5); b.mark(63); b.deal(0); assert.ok(!b.mine[0]); assert.ok(b.near[0].every((k) => !b.mine[k])); assert.equal(b.mine.filter(Boolean).length, 5);
  b.open(0); assert.equal(b.state[63], MARKED, 'a marked cube never opens by itself');
}
console.log('rules are right');

// Is what the solver says always true, and does it get to the end by its own hints?
let rows = [];
for (const shape of SHAPES.filter((x) => !ONLY || x.id === ONLY)) for (const [level, zone] of ZONES.entries()) {
  const places = placesOf(shape, level), count = Math.round(places.length * zone.mines); let tries = 0, slowest = 0, total = 0, less = 0, steps = 0, pairs = 0, hole = 0, hints = 0, slowHint = 0;
  const near = new Board(places, 1).near, joined = new Set([0]), todo = [0]; while (todo.length) for (const k of near[todo.pop()]) if (!joined.has(k)) { joined.add(k); todo.push(k); }
  assert.equal(joined.size, places.length, `${shape.name} is in one piece`);
  for (let t = 0; t < (level > 1 ? Math.ceil(MANY / 3) : MANY); t++) {
    const b = new Board(places, count), first = Math.floor(Math.random() * places.length), t0 = performance.now();
    tries += dealFair(b, first, zone.clever); const took = performance.now() - t0; total += took; slowest = Math.max(slowest, took); less += count - b.mines;
    assert.ok(solvable(b, first, true));
    const opened = b.open(first).flat().length / places.length; hole += opened; assert.ok(opened <= 0.5, 'the first click never opens more than half');
    const copy = new Board(places, 0); copy.unpack(JSON.parse(JSON.stringify(b.pack()))); assert.deepEqual([copy.state, copy.mine, copy.numbers, copy.minesLeft], [b.state, b.mine, b.numbers, b.minesLeft], 'a saved board comes back the same');
    let n = 0;
    while (!b.won) {
      const h0 = performance.now(), h = hint(b); slowHint = Math.max(slowHint, performance.now() - h0); hints++; n++;
      assert.ok(h, 'there is always a next step'); assert.ok(h.cubes.length); assert.notEqual(h.kind, 'wrong');
      if (h.because.length > 1) { pairs++; assert.ok(zone.clever, 'the first zone never needs two numbers'); }
      for (const i of h.cubes) { assert.equal(b.mine[i], h.kind === 'mine', 'a hint is never wrong'); if (h.kind === 'mine') b.mark(i); else b.open(i); }
    }
    steps += n;
    assert.ok(b.places.every((_, i) => b.mine[i] || b.state[i] === OPEN));
  }
  const m = level > 1 ? Math.ceil(MANY / 3) : MANY;
  rows.push({ block: `${shape.name} ${zone.name}`, cubes: places.length, mines: count, 'less mines': +(less / m).toFixed(1), tries: +(tries / m).toFixed(1), 'ms avg': +(total / m).toFixed(1), 'ms worst': +slowest.toFixed(0), 'first hole %': +(hole / m * 100).toFixed(0), steps: +(steps / m).toFixed(0), 'with two numbers': +(pairs / m).toFixed(1), 'slowest hint ms': +slowHint.toFixed(1) });
}
console.table(rows);
// A wrong mark is found
{
  let found = 0;
  for (let t = 0; t < 40; t++) { const b = new Board(placesOf(SHAPES[0], 0), 15); dealFair(b, 100); b.open(100); const h = hint(b); if (h?.kind !== 'safe') { for (const i of h.cubes) b.mark(i); } const s = hint(b); if (s?.kind === 'safe') { b.mark(s.cubes[0]); const w = hint(b); assert.equal(w.kind, 'wrong'); assert.ok(w.cubes.includes(s.cubes[0])); found++; } }
  assert.ok(found > 10); console.log(`wrong marks are found (${found} times)`);
}
