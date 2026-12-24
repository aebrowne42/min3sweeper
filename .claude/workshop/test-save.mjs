// A block that is not finished waits for you, also after the game was closed.
import { robot, check } from './robot.mjs';
const r = await robot(); await r.step(30); await r.page.click('.go'); await r.step(80);
await r.hit('cube', await r.run(() => BL.pick(O.ray(800, 430)).cube)); await r.step(100);
for (let k = 0; k < 3; k++) { const i = await r.run(() => G.board.mine.findIndex((m, i) => m && G.board.state[i] === 0)); await r.hit('cube', i, 'right'); await r.step(10); }
const pack = () => r.run(() => JSON.stringify(G.board.pack())), before = await pack(), t = (await r.state()).clock;
await r.again(); await r.step(120); check(/Continue/.test(await r.run(() => document.querySelector('.go').textContent)), `after closing the game the menu says "${await r.run(() => document.querySelector('.go').textContent)}"`); check(await pack() === before, 'the menu shows my block and does not play it for me'); await r.step(200); check(await pack() === before, 'also not later'); await r.shot('save-menu');
await r.page.click('.shapes button:nth-child(2)'); await r.step(5); check(await r.run(() => document.querySelector('.go').textContent) === 'Dive', 'another shape begins from zero'); await r.page.click('.shapes button:nth-child(1)'); await r.step(5); check(await pack() === before, 'back at my block');
await r.page.click('.go'); await r.step(60); let s = await r.state(); check(await pack() === before && s.marked === 3, 'Continue goes on with the same block'); check(s.clock >= t - 1.5 && s.clock < t + 3, `and the same time (${t.toFixed(1)} and ${s.clock.toFixed(1)})`); await r.shot('save-play');
// It can still be won, with the time from before
await r.press('Escape'); await r.page.click('[data-do=menu]'); await r.step(40); check((await r.run(() => S.save.get('unfinished')['cube sunlight'].clock)) >= s.clock, 'leaving through the menu remembers the time');
await r.page.click('.small [data-do=again]'); await r.step(40); s = await r.state(); check(s.state === 'play' && s.open === 0 && s.marked === 0 && s.clock === 0, 'New block begins from zero'); check(await r.run(() => !S.save.get('unfinished', {})['cube sunlight']), 'and forgets the old one');
// Closing the game after a mine is no way to get out of it
await r.hit('cube', await r.run(() => BL.pick(O.ray(800, 430)).cube)); await r.step(60); await r.run(() => { G.lastOpen.time = -9; G.open([G.board.mine.indexOf(true)]); }); await r.step(10); check(await r.run(() => !S.save.get('unfinished', {})['cube sunlight']), 'after a mine nothing is kept');
await r.step(120); await r.page.click('[data-do=rewind]'); await r.step(130); s = await r.state(); check(s.state === 'play' && await r.run(() => !!S.save.get('unfinished', {})['cube sunlight']), 'after turning back time it is kept again');
check(await r.close() === 0, 'no errors');
