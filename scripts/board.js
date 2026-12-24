// The rules of the game and nothing else: no pictures and no sounds, so they are easy to read and to test.
// A board is a list of cubes. Everybody else calls a cube by its place in that list: cube 0, cube 1, and so on.

export const HIDDEN = 0, OPEN = 1, MARKED = 2;

// One step in every direction, also slanted: 26 of them. Two cubes touch by a side, an edge or a corner.
const STEPS = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) STEPS.push([x, y, z]);

export class Board {
  /** `places` holds an [x, y, z] for every cube. Where the mines are is only decided at the first click, see deal(). */
  constructor(places, mines) {
    const at = new Map(places.map((p, i) => [p.join(), i]));
    this.places = places;
    this.mines = mines;
    this.near = places.map(([x, y, z]) => STEPS.map(([a, b, c]) => at.get([x + a, y + b, z + c].join())).filter((i) => i !== undefined));
    this.state = places.map(() => HIDDEN);
    this.numbers = null;   // how many mines touch each cube; there are none before the first click
    this.mine = null;
  }

  /** Hides the mines. Never in the first cube or next to it, so the first click always opens a hole. */
  deal(first, random = Math.random) {
    const keep = new Set([first, ...this.near[first]]), free = this.places.map((_, i) => i).filter((i) => !keep.has(i));
    this.mines = Math.min(this.mines, free.length);
    this.mine = this.places.map(() => false);
    for (let n = 0; n < this.mines; n++) {
      const [i] = free.splice(Math.floor(random() * free.length), 1);
      this.mine[i] = true;
    }
    this.number();
  }
  number() { this.numbers = this.near.map((list) => list.filter((k) => this.mine[k]).length); }

  /**
   * Opens a cube. When no mine touches it, everything around it opens too, and so on.
   * Returns the cubes in waves: [[the cube], [those around it], ...]. Never call this for a mine.
   */
  open(first) {
    const waves = [];
    let wave = this.state[first] === HIDDEN ? [first] : [];
    while (wave.length) {
      for (const i of wave) this.state[i] = OPEN;
      waves.push(wave);
      const next = new Set();
      for (const i of wave) if (!this.numbers[i]) for (const k of this.near[i]) if (this.state[k] === HIDDEN) next.add(k);
      wave = [...next];
    }
    return waves;
  }

  /** Marks a cube as a mine, or takes the mark away. */
  mark(i) {
    if (this.state[i] !== OPEN) this.state[i] = this.state[i] === MARKED ? HIDDEN : MARKED;
  }

  /** The cubes around a number that are neither open nor marked. */
  unknown(i) { return this.near[i].filter((k) => this.state[k] === HIDDEN); }

  /** How many mines around a number still have no mark. Below 0 means too many marks. */
  missing(i) { return this.numbers[i] - this.near[i].filter((k) => this.state[k] === MARKED).length; }

  /** The whole board as a few letters, to go on with it another day, and back again. */
  pack() { return { mines: this.mines, mine: this.mine.map(Number).join(''), state: this.state.join('') }; }
  unpack({ mines, mine, state }) {
    this.mines = mines;
    this.mine = [...mine].map((m) => m === '1');
    this.state = [...state].map(Number);
    this.number();
  }

  count(state) { return this.state.filter((s) => s === state).length; }
  get minesLeft() { return this.mines - this.count(MARKED); }
  /** Part of the harmless cubes that is open, from 0 to 1. */
  get progress() { return this.count(OPEN) / (this.places.length - this.mines); }
  get won() { return this.count(OPEN) === this.places.length - this.mines; }
}
