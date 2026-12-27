// The longer texts of the game: why a hint is right, and what somebody new should know.
import { OPEN } from './board.js';

/** Says in plain words why a hint is true. `because` holds one or two numbers; `from: null` stands for all cubes that are left (see solver.js).
 *  `countDown` is false when the numbers on the screen keep their first value. */
export function explain({ kind, cubes, because: [a, b] }, board, countDown = true) {
  const one = cubes.length === 1, safe = one ? 'So the glowing cube is safe.' : 'So the glowing cubes are safe.', mines = one ? 'So the glowing cube is a mine.' : 'So the glowing cubes are mines.';
  const left = (c) => (c.from === null ? board.minesLeft : board.missing(c.from));   // how many mines it still misses
  const name = (c) => (countDown || left(c) === board.numbers[c.from] ? left(c) : `${board.numbers[c.from]} (${left(c)} left)`);   // the number as you see it
  if (kind === 'wrong') return `${b ? `The two blinking numbers show that ${one ? 'the glowing cube is safe, but you marked it' : 'the glowing cubes are safe, but you marked them'}` : 'The blinking number has too many marks around it, and the glowing one is wrong'}. Right click to take the mark away.`;
  if (kind === 'doubt') return 'The blinking number has more marks around it than mines. One of the glowing marks must be wrong.';
  if (!b && a.from === null) return kind === 'safe' ? 'All mines are found. Everything that is left is safe.' : 'There are only as many cubes left as mines. All of them are mines.';
  if (!b) return kind === 'safe' ? `The blinking green tick means that all mines around it are marked. ${safe}` : `The blinking ${name(a)} touches only ${count(left(a), 'cube')} that can still be ${left(a) === 1 ? 'a mine' : 'mines'}. ${mines}`;
  if (a.from === null) return `All mines that are left touch the blinking ${name(b)}. Everything else is safe.`;
  if (b.from === null) return `Without the mines around the blinking ${name(a)}, just as many mines are left as cubes. ${mines}`;
  const more = left(b) - left(a);
  if (!more) return `Compare the two blinking numbers. Every cube around one of them touches the other as well, and both miss ${count(left(a), 'mine')}. That is where ${left(a) === 1 ? 'it is' : 'they are'}. ${safe}`;
  const start = `Compare the blinking ${name(a)} and ${name(b)}. The ${name(b)} needs ${count(more, 'mine')} more, and has just ${count(more, 'cube')} that the ${name(a)} does not touch.`;
  return kind === 'mine' ? `${start} ${mines}` : `${start} ${more === 1 ? 'That is a mine' : 'Those are mines'}, and all others touch both. ${safe}`;
}

export const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;

/** The next thing to learn, one at a time, and only until you have done it once. */
export function lesson({ board, learned }) {
  const know = (what) => learned.has(what);
  if (!board.numbers) return know('clear') ? '' : 'Click any cube to begin. The first one is never a mine.';
  if (!know('turn')) return 'Drag to turn the block. The wheel zooms.';
  if (!know('focus')) return 'A number says how many mines touch its place: by a side, an edge or a corner. Click a number to look closer.';
  if (!know('mark')) return 'The bright cubes are the ones this number is about. Sure that one is a mine? Right click it to mark it.';
  const ticks = board.numbers.some((n, i) => n && board.state[i] === OPEN && !board.missing(i) && board.unknown(i).length);
  if (!know('clear') && ticks) return 'A green tick: all mines of that number are marked. Click it to clear everything else around it.';
  return '';
}

export const RULES = [
  ['The block', 'Some of the cubes hide a sea mine. Open all the others. The first cube is never a mine, and you never have to guess.'],
  ['The numbers', 'Every opened place counts the mines that touch it in all directions: by a side, an edge or a corner. That is up to 26. No number means there are none.'],
  ['Left click', 'Opens a cube. On a number it shows only the cubes that number is about. On a green tick it clears what is left around it.'],
  ['Right click', 'Marks a mine, or takes the mark away. On a number it marks everything around it, if all of that must be mines. The F key does the same.'],
  ['Look around', 'Drag to turn, wheel to zoom, or use the arrow keys. Hold Space to look through the ice.'],
  ['Stuck?', 'H gives a hint and says why it is right. That costs 20 seconds. If a mine goes off, you can turn back time, which costs a minute.'],
];
