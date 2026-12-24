// Does the game start at all? A few seconds, and the first thing to run after a change.
import { robot, check } from './robot.mjs';
const r = await robot(); await r.step(20); check(await r.run(() => !!document.querySelector('.go')), `the menu is there (after ${(r.took / 1000).toFixed(1)} s)`); check(await r.close() === 0, 'no errors');
