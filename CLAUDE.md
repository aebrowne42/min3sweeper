# About this game

This is a 3D game made with Spritez. How scenes and scripts work: @.spritez/GUIDE.md

The person making it is new to game development. Explain what you did in plain words, keep scripts
short with a comment where something is not obvious, and prefer settings (`static props`) for numbers
they may want to tune.

## Notes about the game

**The idea.** An old naval minefield is frozen into a block of ice. Sea mines hang at every depth, so this is the one minefield that
really has three dimensions. You dig *into* a solid block. An opened cube disappears and leaves a number: how many mines touch that
place by a side, an edge or a corner, up to 26.

**Decisions**
- Nobody ever has to guess. `dealFair` in `solver.js` hides the mines again and again until thinking alone is enough to finish. The
  first cube is never a mine and opens at most half of the block.
- Deeper is harder: in Sunlight one number at a time is always enough, further down two sometimes have to be compared.
- Blocks that are 5, 8 or 11 cubes thick often end in a coin flip, because of how the numbers add up. Avoid them in `levels.js`.
- The hard part of 3D is seeing. So numbers light up the ice around them and vanish when they have nothing more to tell, marked cubes
  shrink, the far side fades, a click on a number shows only its cubes, and Space looks through the ice.
- Numbers go down when a mine next to them is marked. "Keep original numbers" in both menus switches that off, as in the old game; the
  tick and the "!" are then small signs next to the number, and hints say "5 (3 left)".
- White always means "this one", so the ice itself must never get close to white.
- Made for unsteady hands: a click may slip a few pixels, a second click on the same spot right after it does nothing, and no single
  key can end a game.
- A mistake costs time, not the game: turning back time 1 minute, a hint 20 seconds. Hints always say why they are right.
- Blocks that are not finished are kept, one for every zone and shape. After a mine they are forgotten, unless time is turned back.

**Where things are**
- `board.js` (rules), `solver.js` (fairness, hints), `levels.js` (zones and shapes; a new shape is one line): no pictures in these.
- `game.js` (clicks, winning, losing, saving), `hud.js`, `style.js` and `words.js` (screen, colours, texts), `sounds.js` (volumes).
- `block.js` (shows and moves the block), `ice.js`, `numbers.js`, `mine.js`, `water.js` (looks), `orbit.js` (camera).
- The scene looks empty in the editor, because the block is only built when the game starts.
- `scenes/starter.scene.json` and `scripts/spinner.js` are the example that every new project begins with. The game does not use them.

**Testing.** `node .claude/workshop/all.mjs` plays the game by itself in an invisible browser, in about a minute. More in the README there.
