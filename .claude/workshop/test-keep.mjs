// The checkbox "Keep original numbers": numbers stay the same when mines are marked, and get a small tick or "!" instead.
import { robot, check } from './robot.mjs';
const r = await robot(), ticked = () => r.run(() => document.querySelector('.check').getAttribute('aria-checked')); await r.step(100);
check(await ticked() === 'false', 'it is off at first'); await r.page.click('.check'); await r.step(30); check(await ticked() === 'true', 'and can be switched on in the menu'); await r.shot('keep-menu');
await r.again(); await r.step(60); check(await ticked() === 'true', 'it is remembered');
await r.page.click('.go'); await r.step(90); await r.hit('cube', await r.run(() => BL.pick(O.ray(800, 400)).cube)); await r.step(120);
await r.shot('keep-before');
// A number of 2 or more that can be seen. Its mines get marked one by one
const n = await r.run(() => BL.list.findIndex((c, i) => c.sign !== null && G.board.numbers[i] >= 2 && spotFor('number', i))), first = await r.run((n) => G.board.numbers[n], n);
const look = () => r.run((n) => { const c = BL.list[n], B = G.board; return { sign: c.sign, badge: c.badge, missing: B.missing(n) }; }, n);
const mines = await r.run((n) => G.board.near[n].filter((k) => G.board.mine[k]), n), mark = (k) => r.run((k) => G.mark({ cube: k }), k);
check(n >= 0 && mines.length === first, `a ${first} to try it on`);
await mark(mines[0]); await r.step(20); let c = await look(); check(c.sign === first && c.badge === null && c.missing === first - 1, 'it does not go down when a mine is marked');
// The same in the pause menu, back and forth
await r.press('Escape'); await r.step(20); await r.shot('keep-pause'); await r.page.click('.check'); await r.step(5); c = await look(); check(c.sign === first - 1, 'switched off in the pause menu it does'); await r.page.click('.check'); await r.step(5); c = await look(); check(c.sign === first && await ticked() === 'true', 'and on again it does not'); await r.press('Escape'); await r.step(5);
for (const k of mines.slice(1)) await mark(k); await r.step(40); c = await look(); check(c.sign === first && c.badge === 27, 'with all mines marked it keeps its number and gets a tick'); await r.shot('keep-tick');
const extra = await r.run((n) => G.board.unknown(n)[0], n); await mark(extra); await r.step(20); c = await look(); check(c.sign === first && c.badge === 28, 'with one mark too many it gets a "!"'); await r.shot('keep-wrong'); await mark(extra); await r.step(10);
await r.hit('number', n); await r.step(60); check(await r.run((n) => G.board.unknown(n).length === 0, n), 'a click on the ticked number clears the rest');
// A hint that is on the screen changes with the checkbox, and is not paid twice
for (let i = 0; i < 40; i++) {
  await r.press('h'); await r.step(3);
  if (/\(\d+ left\)/.test((await r.state()).words)) break;
  await r.run(() => { const [...cubes] = BL.tip.cubes, mine = G.board.mine[cubes[0]]; for (const k of cubes) if (G.board.state[k] === 0) { if (mine) G.mark({ cube: k }); else { G.lastOpen.time = -9; G.open([k]); } } }); await r.step(12);
}
let s = await r.state(); check(/\(\d+ left\)/.test(s.words), `a hint says both: "${s.words}"`); await r.step(50); await r.shot('keep-hint');
const paid = s.clock; await r.run(() => G.switchCountDown()); await r.step(3); s = await r.state(); check(s.words && !/left\)/.test(s.words) && s.clock - paid < 1, `without the checkbox: "${s.words}"`);
check(await r.close() === 0, 'no errors');
