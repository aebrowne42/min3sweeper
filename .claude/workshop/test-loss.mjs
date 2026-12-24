// Hitting a mine, turning back time, a wrong mark, double clicks and shaky hands.
import { robot, check } from './robot.mjs';
const r = await robot(); await r.step(30); await r.page.click('.go'); await r.step(90);
await r.hit('cube', await r.run(() => { const p = [800, 430]; return BL.pick(O.ray(...p)).cube; })); await r.step(100);
const before = await r.state();
// A double click must not open a second cube behind the first one
const two = await r.visible(false), openBefore = (await r.state()).open; await r.page.mouse.move(two.x, two.y); await r.step(2);
for (let k = 0; k < 2; k++) { await r.page.mouse.down(); await r.step(2); await r.page.mouse.up(); await r.step(6); } await r.step(40);
let s = await r.state(); check(s.state === 'play' && s.open > openBefore && await r.run(() => BL.focus === null), 'a double click opens one cube and touches nothing behind it');
// Two quick clicks on different cubes both count
const one = await r.visible(false); await r.click(one.x, one.y); const other = await r.visible(false, one); await r.click(other.x, other.y); check(await r.run(([a, b]) => G.board.state[a] === 1 && G.board.state[b] === 1, [one.i, other.i]), 'two quick clicks on different cubes both count'); await r.step(30);
// A slip of a few pixels is still a click, a real drag is not
let c = await r.visible(), n = (await r.state()).open;
await r.page.mouse.move(c.x, c.y); await r.step(2); await r.page.mouse.down(); await r.step(1); await r.page.mouse.move(c.x + 90, c.y + 10, { steps: 4 }); await r.step(3); await r.page.mouse.up(); await r.step(30);
s = await r.state(); check(s.open === n && s.state === 'play', 'dragging turns the block and opens nothing');
// Marked cubes are safe from a left click
c = await r.visible(); await r.click(c.x, c.y, 'right'); s = await r.state(); check(s.marked === before.marked + 1, 'right click marks'); await r.step(20);
await r.hit('cube', c.i); s = await r.state(); check(s.state === 'play' && s.open === n, 'a marked cube does not open'); check(/marked/.test(s.words), `and says why: "${s.words}"`);
await r.hit('cube', c.i, 'right'); s = await r.state(); check(s.marked === before.marked, 'right click again takes the mark away');
// Boom, with a hand that shakes 5 pixels
const p = await r.visible(true), mine = p.i;
await r.page.mouse.move(p.x, p.y); await r.step(20); await r.page.mouse.down(); await r.step(1); await r.page.mouse.move(p.x + 4, p.y + 3); await r.step(1); await r.page.mouse.up(); await r.step(1);
s = await r.state(); const atBoom = s.clock; check(s.state === 'boom', 'a mine goes off, also when the mouse slips 5 pixels'); await r.step(3); await r.shot('boom-1'); await r.step(8); await r.shot('boom-2'); await r.step(30); await r.shot('boom-3'); await r.step(70); await r.shot('boom-4');
s = await r.state(); check(s.page === 'end', 'the page about it is shown'); check(s.words === '', 'no tip is in the way');
check(await r.run(() => document.querySelector('.face').innerHTML.includes('M33.500 50.500') || document.querySelector('.face').innerHTML.includes('M33.5 50.5')), 'the diver looks sad');
const yaw = await r.run(() => O.goal.yaw); await r.page.mouse.move(400, 300); await r.step(2); await r.page.mouse.down(); await r.step(1); await r.page.mouse.move(500, 300, { steps: 5 }); await r.step(3); await r.page.mouse.up(); await r.step(2); check(Math.abs(await r.run(() => O.goal.yaw) - yaw) > 10, 'you can still look around');
await r.page.click('[data-do=rewind]'); await r.step(1); check(await r.run(() => document.querySelector('.count b').textContent !== '' && document.querySelector('.time b').textContent !== ''), 'the counters are filled while time runs back'); await r.step(29); await r.shot('back-1'); await r.step(120); await r.shot('back-2');
s = await r.state(); check(s.state === 'play' && s.marked === 1, 'time is turned back and the mine is marked'); check(s.clock >= atBoom + 60 && s.clock < atBoom + 62, `it costs a minute (${atBoom.toFixed(1)} to ${s.clock.toFixed(1)})`);
check(await r.run((m) => G.board.state[m] === 2, mine), 'the right cube is marked');
// A wrong mark: the number around it goes off when cleared
const trap = await r.run(() => { const B = G.board; for (let i = 0; i < B.places.length; i++) if (B.state[i] === 1 && B.numbers[i] === 1 && B.missing(i) === 1) { const u = B.unknown(i), safe = u.find((k) => !B.mine[k]); if (safe !== undefined) return { i, safe }; } return null; });
if (trap) { await r.run(({ safe }) => { G.board.mark(safe); BL.refresh(); }, trap); await r.step(30); await r.run(({ i }) => { G.lastOpen.time = -9; G.click({ number: i }); }, trap); await r.step(100); s = await r.state(); check(s.state === 'lost', 'clearing around a number with a wrong mark sets the mine off'); await r.page.click('[data-do=again]'); await r.step(60); s = await r.state(); check(s.state === 'play' && s.open === 0 && s.clock === 0, 'a new block begins from zero'); }
check(await r.close() === 0, 'no errors');
