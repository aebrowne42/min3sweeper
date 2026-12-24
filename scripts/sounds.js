// All sounds by name, and how loud they are (0 to 1). The files are in assets/sounds.
import { audio, save } from 'spritez';

const LOUD = { pop: 0.3, mark: 0.4, unmark: 0.3, sonar: 0.3, hint: 0.4, click: 0.35, no: 0.35, boom: 0.5, rewind: 0.4, free: 0.35, won: 0.5 };
const SEA = 0.22;   // the sea in the background
let sea = null;

export const silent = () => save.get('silent', false);

export function sound(name, pitch = 1) {
  if (!silent()) audio.play(`assets/sounds/${name}.wav`, { volume: LOUD[name], pitch });
}

/** Starts the sea, and gets all other sounds ready so that the first one is not late. */
export function music() {
  audio.prepare(...Object.keys(LOUD).map((name) => `assets/sounds/${name}.wav`));
  sea?.stop();
  sea = audio.play('assets/sounds/sea.wav', { loop: true, volume: silent() ? 0 : SEA });
}

export function setSilent(value) {
  save.set('silent', value);
  if (sea) sea.volume = value ? 0 : SEA;
}
