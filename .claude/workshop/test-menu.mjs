// The menu: every zone and shape, the rules, sound, Escape, going back, and what is remembered.
import { robot, check } from './robot.mjs';
const r = await robot(); await r.step(200); await r.shot('menu-0');
for (const [i, n] of [[1, 1], [2, 2], [3, 3], [4, 0]]) { await r.page.click(`.shapes button:nth-child(${i + 1})`); await r.page.click(`.zones button:nth-child(${n + 1})`); await r.step(170); await r.shot(`menu-${i}`); const c = await r.run(() => [G.choice.shape, G.choice.zone, document.querySelector('.facts').textContent]); check(c[0] === i && c[1] === n, `shape ${i} in zone ${n}: ${c[2]}`); }
await r.page.click('[data-do=rules]'); await r.step(20); await r.shot('menu-rules'); await r.press('Escape'); check(await r.run(() => H.now === 'menu'), 'Escape closes the rules');
await r.page.click('[data-do=silent]'); check(await r.run(() => document.querySelector('.small').textContent.includes('off')), 'sound can be switched off'); await r.page.click('.small [data-do=silent]');
let played = await r.run(() => G.board.numbers !== null); await r.step(400); check(await r.run(() => G.board.count(1) > 0), 'the menu plays by itself');
await r.page.click('.go'); await r.step(80); let s = await r.state(); check(s.state === 'play' && s.open === 0, 'Dive begins with a whole block');
await r.press('Escape'); await r.step(10); await r.shot('menu-pause'); s = await r.state(); check(s.page === 'pause', 'Escape opens the menu'); await r.press('Escape'); s = await r.state(); check(s.page === '', 'and closes it');
await r.page.click('.face'); await r.step(3); check((await r.state()).page === 'pause', 'the diver opens it too'); await r.page.click('[data-do=back]'); await r.step(3);
// A click on a button must not open the cube behind it
await r.page.click('.tools [data-do=through]'); await r.step(30); s = await r.state(); check(s.open === 0 && await r.run(() => BL.through), 'the buttons at the bottom work and do not click the block'); await r.page.click('.tools [data-do=through]'); await r.step(10);
await r.page.click('.face'); await r.step(3); await r.page.click('[data-do=menu]'); await r.step(40); check((await r.state()).state === 'menu', 'back to the main menu');
check(await r.run(() => localStorage.getItem('spritez:min3sweeper:choice') === '{"zone":0,"shape":4}'), 'the choice is remembered');
check(await r.close() === 0, 'no errors');
