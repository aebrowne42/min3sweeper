// Shows the block: the ice, the numbers and the mines, and everything that moves in it.
// It knows nothing about the mouse or about who wins. game.js tells it what happened.
import * as THREE from 'three';
import { Script, scene, save, clamp } from 'spritez';
import { OPEN, MARKED } from './board.js';
import { iceMaterial, roundedCube } from './ice.js';
import { Numbers, colorOf } from './numbers.js';
import { mineMaterial, mineShape } from './mine.js';

const MOST = 1400;   // cubes in the biggest block
const at = new THREE.Vector3(), size3 = new THREE.Vector3(), turned = new THREE.Quaternion(), matrix = new THREE.Matrix4(), axis = new THREE.Vector3();
const smooth = THREE.MathUtils.smoothstep;
const SIGN_COLORS = { [Numbers.WRONG]: '#ff4a3d', [Numbers.DONE]: '#7dffb0' };

export default class Block extends Script {
  static props = {
    gap: 0.045,          // space between two cubes
    markedSize: 0.62,    // a marked cube is smaller, so you can look past it
    seeThroughSize: 0.3, // how small the ice gets while you look through it
    dotSize: 0.09,       // and what is not important while a number is in focus
    popTime: 0.24,       // seconds it takes one cube to vanish
    waveTime: 0.055,     // seconds between one ring of cubes and the next
    numberSize: 0.576,
    blastPower: 9,       // how far the ice flies when a mine goes off
    rewindTime: 1.7,     // seconds it takes to turn that back
    countDown: true,     // numbers go down when you mark a mine next to them. The checkbox in the menu goes before this
  };

  start() {
    this.countDown = save.get('countDown', this.countDown);
    const { material, uniforms } = iceMaterial();
    this.ice = uniforms;
    this.cubes = this.crowd(roundedCube(), material);
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.cubes.geometry.setAttribute('look', this.look);
    this.mineLook = mineMaterial();
    this.mines = this.crowd(mineShape(), this.mineLook);
    this.numbers = new Numbers(this.object.node, MOST * 2);   // twice, because a number can have a small sign next to it
    // A thin frame around the 26 places that a number is about
    this.frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3, 3, 3)), new THREE.LineBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0 }));
    this.frame.raycast = () => {};
    this.object.node.add(this.frame);
    this.bubbles = scene.find('Bubbles');
    this.list = [];
    this.onPop = () => {};
  }

  /** Many copies of one shape, drawn in one go. */
  crowd(shape, material) {
    const mesh = new THREE.InstancedMesh(shape, material, MOST);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    mesh.count = 0;
    this.object.node.add(mesh);
    return mesh;
  }

  /** Puts another board on the screen. */
  show(board) {
    const { places } = board, size = [0, 1, 2].map((a) => Math.max(...places.map((p) => p[a])) + 1);
    this.board = board;
    this.list = places.map(([x, y, z], i) => {
      const c = { x: x - (size[0] - 1) / 2, y: y - (size[1] - 1) / 2, z: z - (size[2] - 1) / 2, size: 0, mark: 0, lit: 0, alarm: 0, number: 0, loud: 0, gone: board.state[i] === OPEN ? 1 : 0, wait: 0, sign: null, dice: Math.random() };
      c.born = Math.hypot(c.x, c.y, c.z) * 0.06 + c.dice * 0.15;   // the block grows from the middle
      return c;
    });
    this.radius = Math.max(...this.list.map((c) => Math.hypot(Math.abs(c.x) + 0.5, Math.abs(c.y) + 0.5, Math.abs(c.z) + 0.5)));
    // How full every place is, and which light its number gives. The ice looks it up to know where it is dark (see ice.js).
    const [w, h, d] = size.map((n) => n + 4);
    this.around?.dispose();
    this.around = new THREE.Data3DTexture(new Uint8Array(w * h * d * 4), w, h, d);
    this.around.minFilter = this.around.magFilter = THREE.LinearFilter;
    this.ice.iceAround.value = this.around;
    this.ice.iceSpan.value.set(w, h, d);
    this.ice.iceCorner.value.set(w, h, d).multiplyScalar(-0.5);
    this.spotOf = places.map(([x, y, z]) => ((z + 2) * h + y + 2) * w + x + 2);
    this.hovered = this.focus = this.blast = this.risen = this.tip = null;
    this.through = false;
    this.mineLook.userData.light.value.set('#ff3b1e');
    this.refresh();
  }

  /** After something changed on the board: what does every number say now? */
  refresh() {
    const { board } = this;
    this.list.forEach((c, i) => {
      c.sign = c.badge = null;
      if (!board.numbers?.[i] || board.state[i] !== OPEN) return;
      const missing = board.missing(i), unknown = board.unknown(i).length;
      if (!unknown && !missing) return;   // everything around it is known, so it has nothing more to tell
      const special = missing < 0 || missing > unknown ? Numbers.WRONG : missing === 0 ? Numbers.DONE : null;
      // Counting down, a tick or "!" takes the place of the number. Otherwise the number stays, and gets it as a small badge
      if (this.countDown) c.sign = special ?? missing; else { c.sign = board.numbers[i]; c.badge = special; }
      c.color = SIGN_COLORS[c.sign] ?? colorOf(c.sign);
    });
    if (this.focus !== null && this.list[this.focus].sign === null) this.focus = null;
  }

  /** Lets cubes pop, one ring after the other. `waves` comes from board.open(). */
  pop(waves) {
    this.many = waves.flat().length;
    waves.forEach((wave, n) => { for (const i of wave) this.list[i].wait = n * this.waveTime + Math.random() * 0.04; });
    this.refresh();
  }

  /** A mine goes off: everything flies apart. rewind() lets time run backwards until it is whole again. */
  explode(i) {
    this.hovered = this.focus = this.tip = null;
    this.through = false;
    this.blast = { from: this.list[i], hit: i, time: 0 };
  }
  rewind(done) { Object.assign(this.blast, { back: 0, late: this.blast.time, done }); }

  /** Won: the ice around the mines breaks, their lights turn green and they rise to the surface. */
  rise() {
    this.hovered = this.focus = this.tip = null;
    this.through = false;
    const mines = this.list.filter((_, i) => this.board.mine[i]);
    mines.sort((a, b) => a.y - b.y).forEach((c, n) => { c.turn = 0.5 + n * Math.min(0.09, 2.5 / mines.length); });
    this.risen = { time: 0, last: Math.max(...mines.map((c) => c.turn)) };
  }

  /** Lights up a hint: some cubes, and the numbers that prove it. */
  showHint(cubes, numbers, color) {
    this.tip = { cubes: new Set(cubes), numbers: new Set(numbers) };
    this.ice.iceLit.value.set(color);
  }
  endHint() { this.tip = null; this.ice.iceLit.value.set('#fff2c4'); }

  /** Only what is around this number stays; everything else shrinks to dots. */
  get kept() { return this.focus === null ? null : new Set([this.focus, ...(this.tip?.numbers ?? [])].flatMap((i) => [i, ...this.board.near[i]])); }

  update(dt) {
    if (!this.board) return;
    const { board, list, focus, hovered, tip, kept, blast, risen } = this, data = this.around.image.data, numbers = [];
    const ease = (speed) => 1 - Math.exp(-speed * dt), quick = ease(16), calm = ease(9), beat = 0.5 + 0.5 * Math.sin(this.ice.iceNow.value * 6);
    const told = hovered?.number !== undefined ? new Set(board.unknown(hovered.number)) : null;   // the cubes that a number is about
    const tellers = hovered?.cube !== undefined ? new Set(board.near[hovered.cube]) : null;       // the numbers that are about a cube
    let cubes = 0, mines = 0;
    if (blast) {
      if (blast.back === undefined) blast.time += dt;
      else {
        blast.back = Math.min(1, blast.back + dt / this.rewindTime);
        blast.time = blast.late * (1 - blast.back) ** 3;   // fast at first, and slowly into place at the end
        if (blast.back === 1) { this.blast = null; blast.done(); }
      }
    }
    if (risen) risen.time += dt;
    const burst = this.blast ? 1 - Math.exp(-this.blast.time * 2.6) : 0;

    list.forEach((c, i) => {
      if (c.born > 0) { c.born -= dt; return; }
      const state = board.state[i], marked = state === MARKED, out = kept && !kept.has(i), mine = board.mine?.[i];
      if (state === OPEN && c.gone < 1) {
        if (c.wait > 0) c.wait -= dt; else { if (!c.gone) this.puff(c, this.many); c.gone = Math.min(1, c.gone + dt / this.popTime); }
      }
      const goal = out ? this.dotSize : marked ? this.markedSize : this.through ? this.seeThroughSize : 1 - this.gap;
      c.size += (goal - c.size) * (c.size < goal ? calm : quick);
      c.mark += ((marked ? 1 : 0) - c.mark) * quick;
      const lit = tip ? (tip.cubes.has(i) ? 0.45 + beat * 0.75 : 0) : told?.has(i) ? 1 : hovered?.cube === i ? 0.75 : kept?.has(i) ? 0.12 : 0;
      c.lit += (lit - c.lit) * quick;
      const swell = c.gone < 0.3 ? 1 + c.gone * 0.4 : 1.12 * (1 - ((c.gone - 0.3) / 0.7) ** 2);   // a little bigger first, then gone
      let size = c.gone < 1 ? c.size * swell : 0;

      // The ice
      at.set(c.x, c.y, c.z); turned.identity();
      if (this.blast) this.fly(c, burst);
      if (risen && mine) { const t = (risen.time - c.turn) / 0.25; if (t > 0) { if (!c.freed) { c.freed = true; this.puff(c, 40); this.onPop(c, 'free'); } size *= Math.max(0, 1 - t); } }
      if (this.blast?.hit === i) size = 0;
      if (size > 0.01) {
        this.cubes.setMatrixAt(cubes, matrix.compose(at, turned, size3.setScalar(size * (1 - burst * 0.35))));
        this.look.setXYZW(cubes++, c.mark, c.lit, c.alarm, c.dice);
      }
      // The mine inside, once it shows
      if (mine && ((this.blast && this.blast.hit !== i) || (risen && c.freed))) {
        const up = risen ? Math.max(0, risen.time - risen.last - 0.4 - c.dice * 0.8) : 0, sway = Math.sin(this.ice.iceNow.value * 0.9 + c.dice * 20);
        at.set(c.x + sway * up * 0.05, c.y + Math.min(up * up * 0.35, up * 2.2), c.z);
        turned.setFromEuler(new THREE.Euler(sway * 0.12, c.dice * 6, sway * 0.09));
        this.mines.setMatrixAt(mines++, matrix.compose(at, turned, size3.setScalar(this.blast ? clamp(this.blast.time * 5, 0, 1) * 0.95 : 0.95)));
      }

      // The number comes when the ice is gone
      const loud = i === focus || hovered?.number === i || tellers?.has(i) || tip?.numbers.has(i);
      const shown = c.sign === null || c.gone < 1 || out || risen ? 0 : (kept && i !== focus) || (tip && !loud) ? 0.35 : 1;
      c.number += (shown - c.number) * (shown ? calm : quick);
      c.loud += ((loud ? 1 : 0) - c.loud) * quick;
      const there = c.number * (1 - Math.min(1, burst * 2.5)), spot = this.spotOf[i] * 4;
      if (there > 0.01 && c.sign !== null) {
        const throb = tip?.numbers.has(i) ? beat * 0.12 : 0;
        const n = { x: c.x, y: c.y, z: c.z, sign: c.sign, color: c.color, size: this.numberSize * (0.4 + 0.6 * c.number) * (1 + c.loud * 0.25 + throb), alpha: there * (tellers && !loud ? 0.55 : 1) };
        numbers.push(n);
        if (c.badge !== null) numbers.push({ ...n, sign: c.badge, color: SIGN_COLORS[c.badge], size: n.size * 0.6, shift: n.size * 0.34 });
        const [r, g, b] = this.rgb(c.color);
        data[spot] = r * there * 255; data[spot + 1] = g * there * 255; data[spot + 2] = b * there * 255;
      } else data[spot] = data[spot + 1] = data[spot + 2] = 0;
      data[spot + 3] = Math.min(1, size) * (1 - burst) * 255;
    });

    this.cubes.count = cubes;
    this.mines.count = mines;
    this.cubes.instanceMatrix.needsUpdate = this.mines.instanceMatrix.needsUpdate = this.look.needsUpdate = this.around.needsUpdate = true;
    this.ice.iceNow.value += dt;
    if (risen) this.mineLook.userData.light.value.lerp(new THREE.Color('#3dffa0'), ease(1.5));
    this.showFrame(focus === null ? null : list[focus], quick);

    // The far side of the block fades into the water, which shows what is near and what is far
    const eye = scene.camera.worldPosition, away = eye.distanceTo(this.object.position);
    this.ice.iceFade.value.set(away - this.radius * 0.6, away + this.radius * 1.3, focus === null ? 0.62 : 0.2, 0);
    if (focus === null) for (const n of numbers) n.alpha *= 1 - 0.6 * smooth(Math.hypot(n.x - eye.x, n.y - eye.y, n.z - eye.z), away - this.radius * 0.5, away + this.radius);
    this.numbers.draw(numbers, eye);
  }

  /** Where a piece of ice is during the explosion. `burst` goes from 0 to 1. The same burst is always the same place, so it also works backwards. */
  fly(c, burst) {
    const { from, time } = this.blast, wild = (n) => ((c.dice * n) % 1) - 0.5;
    axis.set(c.x - from.x + wild(17) * 0.8, c.y - from.y + wild(31) * 0.8, c.z - from.z + wild(53) * 0.8);
    const away = axis.length();
    axis.normalize();
    at.addScaledVector(axis, burst * (this.blastPower * (0.45 + 1.4 / (1 + away * 0.45))) + time * 0.12);
    turned.setFromAxisAngle(axis.set(wild(71), wild(83), wild(97)).normalize(), burst * (2 + c.dice * 5) + time * 0.1);
  }

  showFrame(c, k) {
    const { material, position, scale } = this.frame;
    if (c) { if (material.opacity < 0.02) scale.setScalar(1.25); position.set(c.x, c.y, c.z); }
    material.opacity += ((c ? 0.5 : 0) - material.opacity) * k;
    scale.lerp(size3.setScalar(1), k);
    this.frame.visible = material.opacity > 0.01;
  }

  /** Bubbles where a cube was. With many cubes at once each gets fewer. */
  puff(c, many = 1) {
    this.onPop(c, 'pop');
    if (!this.bubbles) return;
    this.bubbles.position.set(c.x, c.y, c.z);
    this.bubbles.burst(clamp(Math.round(500 / many), 1, 7));
  }

  rgb(color) {
    this.known ??= new Map();
    if (!this.known.has(color)) { const c = new THREE.Color(color); this.known.set(color, [Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b)]); }
    return this.known.get(color);
  }

  /** What the mouse points at: { cube: 12 }, { number: 12 } or null. `ray` starts at the camera. */
  pick(ray) {
    const { board, kept } = this, box = new THREE.Box3(), spot = new THREE.Vector3(), hit = new THREE.Vector3();
    let best = null, nearest = Infinity;
    this.list.forEach((c, i) => {
      if (c.born > 0 || (kept && !kept.has(i))) return;
      spot.set(c.x, c.y, c.z);
      let away = Infinity;
      if (board.state[i] !== OPEN) {
        const half = c.size > 0.85 ? 0.5 : c.size * 0.62;   // no gaps between whole cubes, or you would hit what is behind them
        box.min.copy(spot).subScalar(half); box.max.copy(spot).addScalar(half);
        if (ray.intersectBox(box, hit)) away = hit.distanceTo(ray.origin);
      } else if (c.sign !== null && c.gone >= 1 && ray.distanceSqToPoint(spot) < 0.36 ** 2) away = spot.distanceTo(ray.origin) - 0.3;
      if (away < nearest) { nearest = away; best = board.state[i] === OPEN ? { number: i } : { cube: i }; }
    });
    return best;
  }
}
