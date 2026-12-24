// Plays with a real mouse, the way a person does: it looks for a spot on the screen where a cube or a number can be seen, turns the block if there is none, and clicks there.
import { game } from './play.mjs';
export async function robot(options) {
  const g = await game(options);
  const hook = () => g.run(() => { const f = (n, s) => S.scene.find(n).getScript(s); window.G = f('Game', 'game'); window.H = f('Game', 'hud'); window.BL = f('Block', 'block'); window.O = f('Camera', 'orbit');
    // A mouse only knows whole pixels. The best spot is one with the same thing all around it, as a person would pick.
    window.spotFor = (kind, i) => {
      const c = BL.list[i], p = S.scene.onScreen([c.x, c.y, c.z]), is = (x, y) => BL.pick(O.ray(x, y))?.[kind] === i;
      let best = null, most = -1;
      for (let r = 0; r <= 60 && most < 4; r += 6) for (let a = 0; a < (r ? 12 : 1); a++) {
        const x = Math.round(p.x + Math.cos(a / 12 * 6.283) * r), y = Math.round(p.y + Math.sin(a / 12 * 6.283) * r);
        if (x < 5 || y < 5 || x > innerWidth - 5 || y > innerHeight - 5 || document.elementFromPoint(x, y)?.tagName !== 'CANVAS' || !is(x, y)) continue;
        const room = is(x - 4, y) + is(x + 4, y) + is(x, y - 4) + is(x, y + 4);
        if (room > most) { most = room; best = { x, y }; }
      }
      return best;
    };
  });
  await hook();
  const again = async () => { await g.begin(); await hook(); };
  const find = (kind, i) => g.run(([kind, i]) => spotFor(kind, i), [kind, i]);
  /** Any closed cube that can be seen, or only a mine, or only a harmless one. Turns the block if there is none. */
  async function visible(mine = null, from = null) {   // from: not closer than 60 pixels to this spot
    for (let t = 0; t < 12; t++) {
      const found = await g.run(([mine, from]) => { const { state, mine: m } = G.board; for (let i = 0; i < state.length; i++) if (state[i] === 0 && (mine === null || m[i] === mine)) { const p = spotFor('cube', i); if (p && !(from && Math.hypot(p.x - from.x, p.y - from.y) < 60)) return { i, ...p, mine: m?.[i] }; } return null; }, [mine, from]);
      if (found) return found;
      await g.run((t) => O.turn(47, t % 4 === 3 ? 60 : t % 4 === 1 ? -60 : 0), t); await g.step(40);
    }
    throw new Error('no cube can be seen');
  }
  const click = async (x, y, button = 'left', frames = 2) => { await g.page.mouse.move(x, y); await g.step(2); await g.page.mouse.down({ button }); await g.step(frames); await g.page.mouse.up({ button }); await g.step(2); };
  /** Clicks a cube or a number. Turns the block until it can be seen; if it is buried, holds Space to look through the ice. */
  const how = { plain: 0, turned: 0, through: 0, never: 0 };
  async function hit(kind, i, button) {
    const look = async (turns) => { for (let t = 0; t < turns; t++) { const p = await find(kind, i); if (p) { await click(p.x, p.y, button); return t + 1; } await g.run((t) => O.turn(47, t % 4 === 3 ? 60 : t % 4 === 1 ? -60 : 0), t); await g.step(30); } return 0; };
    const seen = await look(9);
    if (seen) { how[seen === 1 ? 'plain' : 'turned']++; return true; }
    await g.page.keyboard.down('Space'); await g.step(25); const found = await look(9); await g.page.keyboard.up('Space'); await g.step(20);
    how[found ? 'through' : 'never']++; return !!found;
  }
  const state = () => g.run(() => ({ state: G.state, open: G.board.count(1), marked: G.board.count(2), won: G.board.won, clock: G.clock, focus: BL.focus, page: H.now, words: document.querySelector('.words.shown')?.textContent ?? '' }));
  const press = async (key, frames = 2) => { await g.page.keyboard.down(key); await g.step(frames); await g.page.keyboard.up(key); await g.step(2); };
  return { ...g, again, find, visible, click, hit, how, state, press };
}
export const check = (ok, what) => { console.log(`${ok ? '  ok  ' : 'WRONG '} ${what}`); if (!ok) process.exitCode = 1; };
