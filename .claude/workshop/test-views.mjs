// Focus, looking through the ice, hints and tips. Makes pictures of all of them.
import { robot, check } from './robot.mjs';
const r = await robot({ before: `localStorage.setItem('spritez:min3sweeper:choice', '{"zone":1,"shape":0}')` }); await r.step(30); await r.page.click('.go'); await r.step(90);
let s = await r.state(); check(/begin/.test(s.words), `first tip: "${s.words}"`);
await r.press('h'); s = await r.state(); check(/first one/.test(s.words) && s.clock === 0, 'a hint before the first click costs nothing');
await r.hit('cube', await r.run(() => BL.pick(O.ray(800, 400)).cube)); await r.step(100); s = await r.state(); check(/Drag/.test(s.words), `second tip: "${s.words}"`);
await r.page.mouse.move(300, 500); await r.step(2); await r.page.mouse.down(); await r.step(1); for (let i = 1; i <= 10; i++) { await r.page.mouse.move(300 + i * 30, 500 + i * 4); await r.step(1); } await r.page.mouse.up(); await r.step(40);
s = await r.state(); check(/A number says/.test(s.words), `third tip: "${s.words.slice(0, 60)}..."`); await r.shot('view-tip');
// Focus
const number = await r.run(() => { const B = G.board; let best = null; let most = 0; BL.list.forEach((c, i) => { if (c.sign === null || c.sign > 20) return; const p = S.scene.onScreen([c.x, c.y, c.z]), h = BL.pick(O.ray(p.x, p.y)); if (h?.number === i && B.unknown(i).length > most) { most = B.unknown(i).length; best = i; } }); return best; });
check(await r.hit('number', number), 'a number can be clicked'); await r.step(60); await r.shot('view-focus'); s = await r.state(); check(s.focus === number, 'it comes into focus'); check(/bright cubes/.test(s.words), 'fourth tip');
await r.run(() => O.turn(70, 15)); await r.step(50); await r.shot('view-focus2');
check(await r.run((n) => { const near = new Set([n, ...G.board.near[n]]); for (let y = 100; y < 800; y += 20) for (let x = 300; x < 1300; x += 20) { const h = BL.pick(O.ray(x, y)); if (h && !near.has(h.cube ?? h.number)) return false; } return true; }, number), 'nothing else can be clicked in focus');
await r.press('Escape'); await r.step(50); s = await r.state(); check(s.focus === null && s.page === '', 'Escape shows everything again');
// Through the ice
await r.page.keyboard.down('Space'); await r.step(40); await r.shot('view-through'); await r.page.keyboard.up('Space'); await r.step(30);
// Hints
for (let i = 0; i < 40; i++) {
  await r.press('h'); await r.step(8);
  const h = await r.run(() => ({ words: document.querySelector('.words').textContent, cubes: [...(BL.tip?.cubes ?? [])], numbers: BL.tip?.numbers.size ?? 0, mines: [...(BL.tip?.cubes ?? [])].map((k) => G.board.mine[k]) }));
  if (i === 0 || (h.numbers === 2 && !globalThis.two)) { if (h.numbers === 2) globalThis.two = true; await r.step(60); await r.shot(h.numbers === 2 ? 'view-hint2' : 'view-hint'); console.log(`        hint: "${h.words}"`); }
  if (!h.cubes.length || h.mines.some((m) => m !== h.mines[0])) { check(false, 'hint is clean'); break; }
  await r.run(([cubes, mine]) => { for (const k of cubes) mine ? G.mark({ cube: k }) : G.board.state[k] === 0 && (G.lastOpen.time = -9, G.open([k])); }, [h.cubes, h.mines[0]]); await r.step(16);
  if ((await r.state()).state !== 'play') break;
}
s = await r.state(); check(s.state === 'play' || s.state === 'won', `forty hints in a row never lie (${s.open} open)`); check(s.clock > 700, `and each one costs time (${Math.round(s.clock)} s)`);
check(await r.close() === 0, 'no errors');
