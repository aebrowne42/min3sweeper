// A whole game with the mouse only, from the menu to the end: node test-win.mjs [zone] [shape]
// It plays for at most 40 seconds. If a big block (zone 2 or 3) is not finished by then, it only counts whether every cube could be reached.
import { robot, check } from './robot.mjs';
const [zone = 0, shape = 0] = process.argv.slice(2).map(Number), name = `win${zone}${shape}`;
const r = await robot({ before: `localStorage.setItem('spritez:min3sweeper:choice', '{"zone":${zone},"shape":${shape}}')` });
await r.step(30); await r.page.click('.go'); await r.step(90);
const first = await r.run(() => { let best = null; BL.list.forEach((c, i) => { const p = S.scene.onScreen([c.x, c.y, c.z]), h = BL.pick(O.ray(p.x, p.y)); if (h?.cube !== undefined && !best) best = h.cube; }); return best; });
check(await r.hit('cube', first), 'the first cube can be clicked'); await r.step(90);
let s = await r.state(); check(s.open > 8 && s.state === 'play', `the first click opens a hole (${s.open} cubes)`);
let moves = 0, unseen = 0, shots = 0, same = 0, last = '', strays = 0; const t0 = Date.now(), trail = [];
while (Date.now() - t0 < 40000) {
  s = await r.state(); if (s.state !== 'play') break;
  // Nothing changed for six moves? Then something is stuck: stop at once and tell what it tried.
  same = last === `${s.open} ${s.marked}` ? same + 1 : 0; last = `${s.open} ${s.marked}`; if (same >= 6) { console.log('STUCK. The last moves:\n' + trail.slice(-5).join('\n')); await r.shot(`${name}-stuck`); break; }
  // A green tick: click it. A number with as many cubes as mines: right click it. Otherwise ask the solver.
  const next = await r.run(async () => {
    const { hint } = await import('/scripts/solver.js'), B = G.board;
    const h = hint(B); if (!h) return null;
    if (h.kind === 'wrong') return ['cube', h.cubes[0], 'right'];   // the robot hit another cube than it wanted
    const tick = BL.list.findIndex((c, i) => c.sign === 27); if (tick >= 0 && B.unknown(tick).every((k) => !B.mine[k])) return ['number', tick, 'left'];
    const c = h.because[0]; if (h.kind === 'mine' && h.because.length === 1 && c.from !== null) return ['number', c.from, 'right'];
    return ['cube', h.cubes[0], h.kind === 'mine' ? 'right' : 'left'];
  });
  if (!next) break;
  trail.push(JSON.stringify(next) + ' ' + JSON.stringify(s) + ' ' + JSON.stringify(await r.run(([k, i]) => ({ cell: G.board.state[i], mine: G.board.mine[i], sign: BL.list[i].sign, missing: G.board.missing(i), unknown: G.board.unknown(i).length, hovered: BL.hovered }), next)));
  if (!(await r.hit(...next))) { unseen++; await r.run(([kind, i, b]) => { b === 'right' ? G.mark({ [kind]: i }) : (G.lastOpen.time = -9, G.click({ [kind]: i })); }, next); }
  await r.step(26); moves++;
  if (moves % 12 === 0 && shots < 3) await r.shot(`${name}-${++shots}`);
}
s = await r.state();
if (zone > 1 && s.state === 'play') {
  check(moves > 40, `${moves} moves in zone ${zone}: seen at once ${r.how.plain}, after turning ${r.how.turned}, through the ice ${r.how.through}, never ${r.how.never}`); check(unseen === 0, 'every cube and number could be reached with the mouse'); await r.shot(`${name}-deep`);
  check(await r.close() === 0, 'no errors'); process.exit(process.exitCode);
}
check(s.state === 'won', `won after ${moves} moves (${s.open} open, state ${s.state}); seen at once ${r.how.plain}, after turning ${r.how.turned}, through the ice ${r.how.through}, never ${r.how.never}`);
check(unseen === 0, 'every cube and number could be reached with the mouse');
await r.step(45); await r.shot(`${name}-a`); await r.step(110); await r.shot(`${name}-b`); await r.step(100); await r.shot(`${name}-c`);
s = await r.state(); check(s.page === 'end won' || s.page === 'end', `the result is shown (${s.page})`);
const best = await r.run(() => localStorage.getItem('spritez:min3sweeper:best')); check(!!best, `the time is remembered: ${best}`);
check(await r.close() === 0, 'no errors');
