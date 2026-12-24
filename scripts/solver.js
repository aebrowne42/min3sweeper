// Thinks like a player. It makes sure that every block can be solved without guessing, and it finds the hints.
// It only ever looks at numbers that are open, never at where the mines really are.
import { HIDDEN, OPEN, MARKED } from './board.js';

const UNSURE = 0, SEEN = 1, MINE = 2, SAFE = 3;   // what it knows about a cube
const BIGGEST_HOLE = 0.5;                         // the first click opens at most this part of the block

class Thinker {
  /** `clever`: also compares two numbers with each other. `order`: which numbers to look at first. */
  constructor(board, clever = true, order = board.places.map((_, i) => i)) {
    Object.assign(this, { board, clever, order, at: 0 });
    this.known = board.state.map((s) => (s === OPEN ? SEEN : UNSURE));
  }

  /** What a number still tells: which cubes it may be about, and how many of those are mines. */
  clue(i) {
    if (this.known[i] !== SEEN || !this.board.numbers[i]) return null;
    const cubes = [];
    let mines = this.board.numbers[i];
    for (const k of this.board.near[i]) if (this.known[k] === UNSURE) cubes.push(k); else if (this.known[k] === MINE) mines--;
    return cubes.length ? { from: i, cubes, mines } : null;
  }

  /** All cubes that are left together count as one more number: the one that says how many mines are left. */
  rest() {
    const cubes = this.order.filter((i) => this.known[i] === UNSURE);
    return { from: null, cubes, mines: this.board.mines - this.known.filter((k) => k === MINE).length };
  }

  /** Finds out something new: { safe, mines, because }. null: from here on you could only guess. */
  think() {
    const clues = [];
    for (let n = 0; n < this.order.length; n++) {
      const c = this.clue(this.order[(this.at + n) % this.order.length]), found = c && this.alone(c);
      if (found) { this.at = (this.at + n) % this.order.length; return found; }
      if (c) clues[c.from] = c;
    }
    const rest = this.rest();
    if (!rest.cubes.length) return null;
    return this.alone(rest) ?? (this.clever ? this.compare(clues, rest) : null);
  }

  /** One number by itself. All of its mines are found: the others are safe. As many cubes as mines: all of them are mines. */
  alone(c) {
    if (c.mines === 0) return this.learn(c.cubes, [], [c]);
    if (c.mines === c.cubes.length) return this.learn([], c.cubes, [c]);
    return null;
  }

  /**
   * Two numbers, a and b. Say b misses two mines more than a, and only two of its cubes are not counted by a. Then those two must
   * be mines, and all other mines of b are in the part they share. That uses up the mines of a, so the cubes that only a counts are safe.
   */
  compare(clues, rest) {
    const list = this.order.map((i) => clues[i]).filter(Boolean);
    for (const a of [...list, rest]) {
      const inA = new Set(a.cubes), others = new Set();
      if (a !== rest) for (const k of a.cubes) for (const i of this.board.near[k]) if (clues[i] && i !== a.from) others.add(clues[i]);
      for (const b of a === rest ? list : [...others, rest]) {
        const onlyB = b.cubes.filter((k) => !inA.has(k));
        if (b.mines - a.mines !== onlyB.length) continue;
        const inB = new Set(b.cubes), onlyA = a.cubes.filter((k) => !inB.has(k));
        if (onlyA.length || onlyB.length) return this.learn(onlyA, onlyB, [a, b]);
      }
    }
    return null;
  }

  learn(safe, mines, because) {
    for (const i of safe) this.known[i] = SAFE;
    for (const i of mines) this.known[i] = MINE;
    return { safe, mines, because };
  }

  /** Opens a cube in its head, the way the board would. */
  open(i) {
    const list = [i];
    while (list.length) {
      const k = list.pop();
      if (this.known[k] === SEEN) continue;
      this.known[k] = SEEN;
      if (!this.board.numbers[k]) list.push(...this.board.near[k]);
    }
  }

  /** Goes on as long as there is something to find out. Does it get to the end? */
  finish() {
    for (let step = this.think(); step; step = this.think()) for (const i of step.safe) this.open(i);
    return !this.known.includes(UNSURE);
  }
}

/** Can somebody who never guesses finish this board, beginning with this cube? */
export function solvable(board, first, clever = true) {
  const t = new Thinker(board, clever);
  t.open(first);
  return t.finish();
}

/**
 * Hides the mines in a way that needs no guessing, and so that the first click does not open too much: then there would be
 * nothing left to do. It just tries until it is so, which takes some milliseconds.
 */
export function dealFair(board, first, clever = true, random = Math.random) {
  for (let tries = 1, unfair = 0; ; tries++) {
    board.deal(first, random);
    const t = new Thinker(board, clever);
    t.open(first);
    if (t.known.filter((k) => k === SEEN).length > board.places.length * BIGGEST_HOLE && tries < 1000) continue;
    if (t.finish()) return tries;
    if (++unfair % 50 === 0) board.mines--;   // too crowded for this shape: one mine less
  }
}

/**
 * What a player could find out next: { kind, cubes, because }. null: nothing without guessing.
 * kind: 'safe', 'mine', 'wrong' (these marks are wrong) or 'doubt' (one of these marks is wrong, but nobody can say which one yet).
 */
export function hint(board, order) {
  const t = new Thinker(board, true, order), are = (list, state) => list.filter((i) => board.state[i] === state);
  for (let step = t.think(); step; step = t.think()) {
    const { because } = step, wrong = are(step.safe, MARKED), safe = are(step.safe, HIDDEN), mine = are(step.mines, HIDDEN);
    if (wrong.length) return { kind: 'wrong', cubes: wrong, because };
    const crowded = because.find((c) => c.from !== null && board.missing(c.from) < 0);
    if (crowded) return { kind: 'doubt', cubes: are(board.near[crowded.from], MARKED), because: [crowded] };
    if (safe.length) return { kind: 'safe', cubes: safe, because };
    if (mine.length) return { kind: 'mine', cubes: mine, because };
  }
  return null;
}
