// The game itself: what a click does, and what happens when you win or hit a mine.
import { Script, scene, input, save, time } from 'spritez';
import { Board, HIDDEN, OPEN, MARKED } from './board.js';
import { dealFair, hint } from './solver.js';
import { ZONES, SHAPES, placesOf } from './levels.js';
import { explain, lesson } from './words.js';
import { sound, music } from './sounds.js';

export default class Game extends Script {
  static props = {
    steady: 9,          // pixels the mouse may slip during a click. Further than that, and it turns the block instead
    guard: 0.5,         // seconds in which a second click on the same spot does not count, so a double click never hits the cube behind
    hintCosts: 20,      // seconds added to the clock
    rewindCosts: 60,
  };

  start() {
    this.block = scene.find('Block').getScript('block');
    this.orbit = scene.find('Camera').getScript('orbit');
    this.water = scene.find('Water').getScript('water');
    this.hud = this.object.getScript('hud');
    this.block.onPop = (cube, what) => this.popped(cube, what);
    this.choice = { zone: 0, shape: 0, ...save.get('choice', {}) };
    this.learned = new Set(save.get('learned', []));
    this.lastOpen = { time: -9, x: 0, y: 0 };
    music();
    this.toMenu();
  }

  get zone() { return ZONES[this.choice.zone]; }
  get shape() { return SHAPES[this.choice.shape]; }
  /** The name under which this kind of block is remembered: its best time, and one that is not finished. */
  get key() { return `${this.shape.id} ${this.zone.id}`; }

  // ---- begin and end ----

  /** Puts a block on the screen: the one you did not finish last time, or a new one. */
  freshBlock(fromZero = false) {
    const places = placesOf(this.shape, this.choice.zone), saved = this.unfinished;
    this.board = new Board(places, Math.round(places.length * this.zone.mines));
    this.clock = 0;
    this.press = null;
    this.waiting?.stop();
    if (fromZero) this.keep(null);
    else if (saved) { this.board.unpack(saved); this.clock = saved.clock; }
    this.block.endHint();
    this.block.show(this.board);
    this.water.dive(this.zone.id);
    this.orbit.frame(this.block.radius);
  }

  /** The block of this kind that is not finished yet, or null. */
  get unfinished() {
    const saved = save.get('unfinished', {})[this.key];
    return saved?.state.length === placesOf(this.shape, this.choice.zone).length ? saved : null;
  }
  /** Remembers the block after every move, so you can go on another day. null forgets it. */
  keep(board = this.board) {
    const { [this.key]: old, ...others } = save.get('unfinished', {});
    if (board?.numbers) save.set('unfinished', { ...others, [this.key]: { clock: this.clock, ...board.pack() } });
    else if (old) save.set('unfinished', others);
  }

  toMenu() {
    if (this.state === 'play') this.keep();
    this.state = 'menu';
    this.freshBlock();
    this.nextMove = 1.6;
    this.hud.menu();
  }

  /** Another block picked in the menu. */
  pick(choice) {
    Object.assign(this.choice, choice);
    save.set('choice', this.choice);
    this.freshBlock();
    this.nextMove = 1.6;
  }

  dive(fromZero = false) {
    this.state = 'play';
    this.orbit.goal.yaw = Math.round(this.orbit.goal.yaw / 90) * 90 + 34;
    this.orbit.goal.pitch = 24;
    this.freshBlock(fromZero || !this.unfinished);
    this.hud.play();
    this.teach();
  }

  // ---- every frame ----

  update(dt) {
    if (this.state === 'menu') return this.playAlone(dt);
    const { hud, block, board } = this, over = hud.under;   // over: the mouse is on a button
    this.turning(dt, over);
    if (this.state !== 'play' || hud.open) { block.hovered = null; hud.label(null); return; }
    if (board.numbers) this.clock += dt;
    block.through = input.held('space') || hud.through;
    // During a click it holds on to the same cube, even if the hand shakes a little
    if (this.press) block.hovered = this.press.turning ? null : this.press.on;
    else block.hovered = over ? null : block.pick(this.orbit.ray(input.mouse.x, input.mouse.y));
    if (input.pressed('h')) this.help();
    if (input.pressed('f')) this.mark(block.hovered);
    if (this.state === 'play') hud.tick(this);
    hud.label(block.hovered);
  }

  /** The mouse buttons, the wheel and the arrow keys. Looking around also works after an explosion. */
  turning(dt, over) {
    const { orbit, block } = this, { mouse } = input, playing = this.state === 'play' && !this.hud.open;
    if (input.x || input.y) { orbit.turn(-input.x * orbit.keySpeed * dt, input.y * orbit.keySpeed * dt); this.learn('turn', 3 * dt); }
    if (mouse.wheel && !over) orbit.zoom(mouse.wheel);
    for (const key of ['mouse', 'mouse-right', 'mouse-middle']) {
      if (!input.pressed(key)) continue;
      const on = playing ? block.hovered : null;
      if (key === 'mouse-right' && on) this.mark(on); else this.press = { key, on, x: mouse.x, y: mouse.y, turning: false };
    }
    const { press } = this;
    if (!press) return;
    press.turning ||= Math.hypot(mouse.x - press.x, mouse.y - press.y) > this.steady;
    if (press.turning) { orbit.turn(-mouse.dx * orbit.dragSpeed, mouse.dy * orbit.dragSpeed); this.learn('turn', (Math.abs(mouse.dx) + Math.abs(mouse.dy)) / 250); }
    if (input.held(press.key)) return;
    this.press = null;
    if (playing && !press.turning && press.key === 'mouse') this.click(press.on);
  }

  // ---- what you can do ----

  click(on) {
    const { board, block, lastOpen } = this, { x, y } = input.mouse;
    if (!on) return this.lookAt(null);
    if (time.now - lastOpen.time < this.guard && Math.hypot(x - lastOpen.x, y - lastOpen.y) < 20) return;
    if (on.cube !== undefined) {
      if (board.state[on.cube] !== MARKED) return this.open([on.cube]);
      sound('no');
      return this.hud.say('This cube is marked as a mine. Right click takes the mark away.');
    }
    if (board.missing(on.number) === 0 && board.unknown(on.number).length) { this.learn('clear'); return this.open(board.unknown(on.number)); }
    this.lookAt(block.focus === on.number ? null : on.number);
  }

  /** Opens cubes. The very first one decides where the mines are. */
  open(cubes) {
    const { board, block } = this;
    if (!board.numbers) dealFair(board, cubes[0], this.zone.clever);
    this.lastOpen = { time: time.now, x: input.mouse.x, y: input.mouse.y };
    const hit = cubes.find((i) => board.mine[i]);
    if (hit !== undefined) return this.boom(hit);
    const waves = [];
    for (const i of cubes) board.open(i).forEach((wave, n) => { (waves[n] ??= []).push(...wave); });
    this.note = 0;
    block.pop(waves);
    this.changed();
  }

  /** Marks a cube as a mine. On a number: marks everything around it, when all of that must be mines. */
  mark(on) {
    const { board, block } = this;
    if (!on) return;
    if (on.cube !== undefined) {
      board.mark(on.cube);
      sound(board.state[on.cube] === MARKED ? 'mark' : 'unmark');
    } else {
      const unknown = board.unknown(on.number);
      if (!unknown.length || unknown.length !== board.missing(on.number)) { sound('no'); return this.hud.say('It is not certain yet which of these cubes are mines.'); }
      for (const i of unknown) board.mark(i);
      sound('mark');
    }
    block.refresh();
    this.learn('mark');
    this.changed();
  }

  /** After every move: hints are out of date, and there may be something new to explain. */
  changed() {
    this.block.endHint();
    this.hud.say('');
    if (this.block.focus === null) this.orbit.look(null);   // nothing left to see at the number that was in focus
    if (this.board.won) return this.win();
    this.keep();
    this.teach();
  }

  /** Brings one number into focus: only the cubes that it counts stay. null shows everything again. */
  lookAt(number) {
    this.block.endHint();
    this.hud.say('');
    if (number === null && this.block.focus === null) return;
    this.block.focus = number;
    this.orbit.look(number === null ? null : this.block.list[number]);
    sound(number === null ? 'click' : 'sonar');
    if (number !== null) this.learn('focus');
  }

  /** A hint: what can be found out now, and why. Begins with the numbers closest to what you look at. */
  help() {
    const { board, block } = this;
    if (!board.numbers) return this.hud.say('Click any cube. The first one is never a mine.');
    const eye = block.focus === null ? this.orbit.object.position : block.list[block.focus], far = block.list.map((c) => Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z));
    const found = hint(board, far.map((_, i) => i).sort((a, b) => far[a] - far[b]));
    if (!found) return;
    const numbers = found.because.map((c) => c.from).filter((i) => i !== null);
    this.clock += this.hintCosts;
    block.showHint(found.cubes, numbers, found.kind === 'safe' || found.kind === 'wrong' ? '#58ffa8' : '#ff5535');
    block.focus = numbers[0] ?? null;
    this.orbit.look(numbers.length ? block.list[numbers[0]] : null);
    sound('hint');
    this.found = found;
    this.sayHint();
  }
  sayHint() { this.hud.say(explain(this.found, this.board, this.block.countDown), true); }

  /** The checkbox in the menu: do numbers go down when you mark a mine, or do they keep their first value? */
  switchCountDown() {
    const { block } = this;
    block.countDown = !block.countDown;
    save.set('countDown', block.countDown);
    block.refresh();
    if (block.tip) this.sayHint();   // a hint on the screen names the numbers, so say it again
  }

  // ---- mines ----

  boom(i) {
    this.state = 'boom';
    this.hit = i;
    this.keep(null);
    this.block.explode(i);
    this.orbit.look(null);
    this.orbit.shake(0.55);
    scene.flash({ position: this.block.list[i], color: '#ffb27a', brightness: 60, range: 60, time: 0.7 });
    sound('boom');
    this.hud.over('sad');
    this.waiting = this.after(1.3, () => { this.state = 'lost'; this.hud.lost(this); });
  }

  /** Takes the last click back: time runs backwards, and the mine is marked. It costs a minute. */
  rewind() {
    if (this.state !== 'lost') return;
    this.state = 'back';
    this.hud.play();
    sound('rewind');
    this.block.rewind(() => {
      if (this.board.state[this.hit] === HIDDEN) this.board.mark(this.hit);
      this.block.refresh();
      this.clock += this.rewindCosts;
      this.state = 'play';
      this.changed();
    });
  }

  win() {
    this.state = 'won';
    this.keep(null);
    const all = save.get('best', {}), before = all[this.key] ?? null, record = before === null || this.clock < before;
    if (record) save.set('best', { ...all, [this.key]: this.clock });
    this.hud.tick(this);
    this.hud.over('happy');
    this.waiting = this.after(0.7, () => {
      this.block.rise();
      sound('won');
      this.waiting = this.after(2.2, () => this.hud.won(this, record, before));
    });
  }

  // ---- small things ----

  /** Every cube that pops makes a note. Many in a row climb up. */
  popped(cube, what) {
    if (this.state === 'menu') return;
    const scale = [0, 2, 4, 7, 9], tone = (n) => 2 ** ((scale[n % 5] + 12 * Math.floor(n / 5)) / 12);   // five notes that always sound well together
    if (what === 'free') { this.freed = ((this.freed ?? -1) + 1) % 10; return sound('free', 0.8 * tone(this.freed)); }
    if (time.now - (this.lastNote ?? 0) < 0.035) return;
    this.lastNote = time.now;
    sound('pop', 0.75 * tone(Math.min(this.note++, 12)));
  }

  /** Remembers that you know how something works. `part` is how much of it: small moves only count together. */
  learn(what, part = 1) {
    if (this.learned.has(what)) return;
    this.practice = { ...this.practice, [what]: (this.practice?.[what] ?? 0) + part };
    if (this.practice[what] < 1) return;
    this.learned.add(what);
    save.set('learned', [...this.learned]);
    this.teach();
  }
  teach() { this.hud.tip(this.state === 'play' ? lesson(this) : ''); }

  /** In the menu the solver plays by itself, so you see what the game is about. A block of yours it leaves alone. */
  playAlone(dt) {
    const { board, block, orbit } = this;
    orbit.frame(block.radius, this.hud.covered);
    orbit.goal.yaw += dt * 9;
    orbit.goal.pitch = 22;
    if ((this.nextMove -= dt) > 0 || this.unfinished) return;
    this.nextMove = 0.75;
    if (block.risen) { if (block.risen.time > 7) this.freshBlock(); return; }
    if (board.won) return block.rise();
    if (!board.numbers) {
      const outside = board.places.map((_, i) => i).filter((i) => board.near[i].length < 26), first = outside[Math.floor(Math.random() * outside.length)];
      dealFair(board, first, this.zone.clever);
      return block.pop(board.open(first));
    }
    const step = hint(board);
    if (step?.kind === 'mine') { for (const i of step.cubes) board.mark(i); block.refresh(); } else if (step) block.pop(step.cubes.map((i) => board.open(i).flat()));
  }
}
