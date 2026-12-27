// Runs tests at the same time, after a quick look whether the game starts at all: node all.mjs [names ...]
import { spawn } from 'node:child_process'; import os from 'node:os';
const JOBS = { ...Object.fromEntries(['cube', 'ball', 'pyramid', 'ring', 'tree'].map((s) => [`rules ${s}`, ['test-rules.mjs', '24', s]])), words: ['test-words.mjs'], loss: ['test-loss.mjs'], save: ['test-save.mjs'], views: ['test-views.mjs'], menu: ['test-menu.mjs'], keep: ['test-keep.mjs'], win: ['test-win.mjs', '0', '0'], 'win tree': ['test-win.mjs', '0', '4'], 'win ring': ['test-win.mjs', '0', '3'], 'win twilight': ['test-win.mjs', '1', '0'], 'win midnight': ['test-win.mjs', '2', '1'], 'win abyss': ['test-win.mjs', '3', '0'], export: ['test-export.mjs'] };
const run = (name, args, limit = 75) => new Promise((done) => {
  const t0 = Date.now(), p = spawn(process.execPath, args, { cwd: import.meta.dirname }); let text = ''; p.stdout.on('data', (d) => { text += d; }); p.stderr.on('data', (d) => { text += d; });
  const stop = setTimeout(() => { text += '\nSTOPPED: took too long'; p.kill(); }, limit * 1000);
  p.on('close', (code) => { clearTimeout(stop); done({ name, ok: code === 0 && !/STOPPED|WRONG/.test(text), text: text.trim(), took: ((Date.now() - t0) / 1000).toFixed(1) }); });
});
if (process.env.SEED) console.log(`seed ${process.env.SEED}`);
const words = process.argv.slice(2), quiet = !words.includes('-v'), wanted = words.filter((w) => w !== '-v'), t0 = Date.now(), smoke = await run('smoke', ['smoke.mjs'], 40);
if (!smoke.ok) { console.log(`THE GAME DOES NOT START\n${smoke.text}`); process.exit(1); }
const list = Object.entries(JOBS).filter(([n]) => !wanted.length || wanted.some((w) => n.startsWith(w))), results = [], most = Number(process.env.MOST) || Math.min(6, Math.max(2, Math.floor(os.cpus().length / 3)));   // not all of the computer: somebody may be working on it
await Promise.all(Array.from({ length: most }, async () => { for (let j = list.shift(); j; j = list.shift()) results.push(await run(...j)); }));
for (const r of results.sort((a, b) => a.ok - b.ok)) console.log(`${r.ok ? 'fine ' : 'WRONG'} ${r.name.padEnd(14)} ${r.took} s${r.ok && quiet ? '' : `\n${r.text.replace(/^/gm, '      ')}`}`);
console.log(`${results.filter((r) => r.ok).length} of ${results.length} fine, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exitCode = results.every((r) => r.ok) ? 0 : 1;
