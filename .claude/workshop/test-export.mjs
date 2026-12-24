// The finished single file, opened like a friend would open it: only by looking and clicking. node test-export.mjs
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { check } from './robot.mjs'; import { SHOTS } from './play.mjs';
const { chromium } = createRequire('file:///C:/spritez/package.json')('playwright-core'), file = path.join(SHOTS, 'game.html');
console.log(execFileSync(process.execPath, ['pack.mjs', '../..', file], { cwd: import.meta.dirname }).toString().trim());
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), log = [];
page.on('console', (m) => log.push(`${m.type()}: ${m.text()}`)); page.on('pageerror', (e) => log.push(`error: ${e.stack}`)); page.setDefaultTimeout(20000);
await page.goto(pathToFileURL(file).href); await page.waitForSelector('.go'); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOTS, 'export-menu.png') });
await page.click('.go'); await page.waitForTimeout(1200); await page.mouse.move(640, 360); await page.waitForTimeout(100); await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); await page.waitForTimeout(1800);
const width = () => page.evaluate(() => parseFloat(document.querySelector('.zone u').style.width)); check(await width() > 5, `the first click opens a hole (${await width()}% clear)`);
await page.keyboard.press('h', { delay: 60 }); await page.waitForTimeout(900); check(/blinking|glowing|safe|mine/.test(await page.textContent('.words')), `a hint: "${await page.textContent('.words')}"`); await page.screenshot({ path: path.join(SHOTS, 'export-play.png') });
await page.reload(); await page.waitForSelector('.go'); await page.waitForTimeout(600); check(/Continue/.test(await page.textContent('.go')), `after opening it again: "${await page.textContent('.go')}"`);
const bad = log.filter((l) => /^(error|warning)/.test(l) && !/GPU stall|ReadPixels/.test(l)); check(!bad.length, `no errors ${[...new Set(bad)].slice(0, 5).join('\n')}`); await browser.close();
