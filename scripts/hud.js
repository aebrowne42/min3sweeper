// Everything on the screen that is not the block: the counter, the clock, the diver, the menu and the messages.
import { Script, scene, input, ui, save } from 'spritez';
import { ZONES, SHAPES, placesOf } from './levels.js';
import { RULES, count } from './words.js';
import { sound, silent, setSilent } from './sounds.js';
import { STYLE, ICONS, diver } from './style.js';

/** 75 seconds becomes 1:15. */
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default class Hud extends Script {
  start() {
    ui.html('style', `<style>${STYLE}</style>`, { at: 'screen' });
    this.game = this.object.getScript('game');
    this.root = ui.html('hud', '<div class="min3"><div class="bar"></div><div class="zone"></div><div class="tools"></div><div class="words"></div><div class="label"></div><div class="page"></div></div>', { at: 'screen' }).firstChild;
    const part = (name) => this.root.querySelector(`.${name}`);
    this.parts = { bar: part('bar'), zone: part('zone'), tools: part('tools'), words: part('words'), label: part('label'), page: part('page') };
    // One listener for all buttons: <button data-do="dive"> runs doing.dive()
    this.root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) { b.blur(); sound('click'); this.doing[b.dataset.do]?.(b.dataset.with); } });
    this.doing = {
      dive: () => this.game.dive(), again: () => this.game.dive(true), menu: () => this.game.toMenu(), rewind: () => this.game.rewind(),
      hint: () => this.game.help(), rules: () => this.rules(), pause: () => this.pause(), back: () => this.closePage(),
      through: () => { this.through = !this.through; this.tools(); },
      silent: () => { setSilent(!silent()); this.tools(); if (this.now === 'menu') this.menu(); else if (this.now === 'pause') this.pause(); },
      keep: () => { this.game.switchCountDown(); if (this.now === 'menu') this.menu(); else this.pause(); },
      zone: (n) => { this.game.pick({ zone: Number(n) }); this.menu(); }, shape: (n) => { this.game.pick({ shape: Number(n) }); this.menu(); },
    };
    this.through = false;
    this.now = '';
  }

  /** Is the mouse on something that can be clicked, instead of on the block? */
  get under() { return !!this.root.querySelector('.solid:hover'); }
  /** How many pixels at the left the menu covers. */
  get covered() { return this.root.querySelector('.menu .panel')?.getBoundingClientRect().right ?? 0; }
  /** Is there a page in front of the game? */
  get open() { return this.now === 'pause' || this.now === 'rules'; }

  update() {
    if (!input.pressed('escape')) return;
    if (this.open) this.closePage();
    else if (this.game.state === 'play') { if (this.game.block.focus !== null) this.game.lookAt(null); else this.pause(); }
  }

  page(name, html = '') {
    this.parts.page.className = `page ${name}${name === this.now ? '' : ' arrive'}`;   // only a new page floats in, not one that was changed
    this.now = name;
    this.parts.page.innerHTML = html;
    this.root.classList.toggle('playing', this.game.state !== 'menu');
  }
  closePage() {
    if (this.game.state === 'menu') this.menu();
    else if (this.now === 'rules') this.pause();
    else this.page('');
  }

  // ---- while you play ----

  play() {
    const { zone, shape } = this.game;
    this.page('');
    this.through = false;
    this.parts.bar.innerHTML = `<div class="count" title="Mines that are not marked yet">${ICONS.flag}<b></b></div><button class="solid face" data-do="pause" title="Menu (Esc)"></button><div class="time"><b></b>${ICONS.clock}</div>`;
    this.parts.zone.innerHTML = `<b>${zone.name}</b><span>${shape.name}</span><i><u></u></i>`;
    this.shown = {};
    this.tools();
    this.say('');
    this.tick(this.game);
  }

  tools() {
    const b = (what, icon, name, on) => `<button class="solid${on ? ' on' : ''}" data-do="${what}" title="${name}">${ICONS[icon]}</button>`;
    this.parts.tools.innerHTML = b('hint', 'hint', 'Hint (H)') + b('through', 'eye', 'Look through the ice (hold Space)', this.through) + b('silent', silent() ? 'mute' : 'sound', 'Sound on or off') + b('pause', 'menu', 'Menu (Esc)');
  }

  /** Every frame. Only touches the page when something is different. */
  tick(game) {
    const { board, clock: seconds, press } = game;
    this.set('count', String(board.minesLeft), (v) => { this.parts.bar.querySelector('.count b').textContent = v; });
    this.set('time', clock(seconds), (v) => { this.parts.bar.querySelector('.time b').textContent = v; });
    this.set('done', Math.round(board.progress * 100), (v) => { this.parts.zone.querySelector('u').style.width = `${v}%`; });
    this.mood(press?.on?.cube !== undefined && !press.turning ? 'tense' : 'calm');
  }
  set(what, value, draw) { if (this.shown[what] !== value) { this.shown[what] = value; draw(value); } }

  /** The game is over: no more tips, and the diver shows how it went. */
  over(mood) { this.tip(''); this.say(''); this.label(null); this.mood(mood); }

  mood(name) { this.set('mood', name, () => { const face = this.parts.bar.querySelector('.face'); if (face) face.innerHTML = diver(name); }); }

  /** A message. `long` ones (hints) stay until the next move, others go away by themselves. */
  say(text, long = false) {
    this.message?.stop();
    this.words(text || this.lesson, long && text ? 'hint' : text ? 'note' : '');
    if (text && !long) this.message = this.after(3.2, () => this.words(this.lesson));
  }
  /** What somebody new should know now. Other messages go in front of it. */
  tip(text) { if (text !== this.lesson) { this.lesson = text; this.say(''); } }
  words(text = '', kind = '') {
    const { words } = this.parts;
    if (text) words.innerHTML = `<p>${text}</p>`;
    words.className = `words ${kind} ${text ? 'shown' : ''}`;
  }

  /** A small note at the mouse: what is this number about? */
  label(on) {
    const { label } = this.parts, { board } = this.game;
    let text = '';
    if (on?.number !== undefined) {
      const missing = board.missing(on.number), unknown = board.unknown(on.number).length;
      text = missing < 0 || missing > unknown ? 'Too many marks here' : missing === 0 ? 'All marked. Click to clear the rest' : `<b>${count(missing, missing === board.numbers[on.number] ? 'mine' : 'more mine')}</b> in ${count(unknown, 'cube')}`;
    }
    this.set('label', text, (v) => { if (v) label.innerHTML = v; label.classList.toggle('shown', !!v); });
    if (text) label.style.transform = `translate(${Math.min(input.mouse.x + 20, innerWidth - 260)}px, ${Math.min(input.mouse.y + 18, innerHeight - 50)}px)`;
  }

  // ---- pages ----

  menu() {
    const { choice, unfinished, board } = this.game, best = save.get('best', {}), places = placesOf(SHAPES[choice.shape], choice.zone), mines = Math.round(places.length * ZONES[choice.zone].mines);
    this.words('');
    this.lesson = '';
    this.page('menu', `<div class="solid panel">
      <h1>MIN<em>3</em>SWEEPER</h1><h2>A minefield with depth</h2>
      <div class="zones">${ZONES.map((z, i) => { const time = best[`${SHAPES[choice.shape].id} ${z.id}`]; return `<button data-do="zone" data-with="${i}" class="${i === choice.zone ? 'on' : ''}"><b>${z.name}</b><span>${z.from} – ${z.to} m</span>${time !== undefined ? `<u>${clock(time)}</u>` : ''}</button>`; }).join('')}</div>
      <div class="shapes">${SHAPES.map((s, i) => `<button data-do="shape" data-with="${i}" class="${i === choice.shape ? 'on' : ''}" title="${s.name}">${ICONS[s.id]}<span>${s.name}</span></button>`).join('')}</div>
      <button class="go" data-do="dive">${unfinished ? `Continue <small>${Math.floor(board.progress * 100)}% clear, ${clock(unfinished.clock)}</small>` : 'Dive'}</button>
      <p class="facts">${places.length} cubes, ${mines} mines</p>
      <div class="small">${unfinished ? '<button data-do="again">New block</button>' : ''}<button data-do="rules">How to play</button><button data-do="silent">Sound: ${silent() ? 'off' : 'on'}</button></div>${this.keepBox()}</div>`);
  }

  /** The checkbox for numbers that do not go down, in both menus. */
  keepBox() {
    const on = !this.game.block.countDown;
    return `<button class="check" data-do="keep" role="checkbox" aria-checked="${on}" title="Numbers do not go down when you mark a mine"><i>${on ? ICONS.tick : ''}</i>Keep original numbers</button>`;
  }

  rules() { this.page('rules', `<div class="solid panel"><h3>How to play</h3><dl>${RULES.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><button class="go" data-do="back">Got it</button></div>`); }

  pause() {
    this.page('pause', `<div class="solid panel"><h3>${this.game.zone.name}, ${this.game.shape.name}</h3><button class="go" data-do="back">Continue</button>
      <button data-do="again">New block</button><button data-do="rules">How to play</button><button data-do="silent">Sound: ${silent() ? 'off' : 'on'}</button>${this.keepBox()}<button data-do="menu">Back to the surface</button></div>`);
  }

  lost({ board, rewindCosts }) {
    this.page('end', `<div class="solid panel"><h3>That was a mine</h3><p>${Math.floor(board.progress * 100)}% of the block was clear.</p>
      <button class="go" data-do="rewind">Turn back time <small>+${rewindCosts} s</small></button><button data-do="again">New block</button><button data-do="menu">Back to the surface</button></div>`);
  }

  won({ clock: seconds, zone, shape }, record, before) {
    this.page('end won', `<div class="solid panel"><h3>All clear</h3><p>${zone.name}, ${shape.name}</p><div class="big">${clock(seconds)}</div>
      <p class="${record ? 'record' : ''}">${record ? (before === null ? 'Your first time here' : `New best time! It was ${clock(before)}`) : `Your best: ${clock(before)}`}</p>
      <button class="go" data-do="again">Another one</button><button data-do="menu">Back to the surface</button></div>`);
  }
}
