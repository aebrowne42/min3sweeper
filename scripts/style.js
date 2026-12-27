// How everything on the screen looks: colours and sizes (CSS), and the small drawings (SVG).

export const STYLE = `
.min3 { position: absolute; inset: 0; --ice: #cdeffb; --dim: #8fbdd2; --mark: #ff6a3d; --glass: #06202fc9; --line: #a5e4ff2e; color: var(--ice); font-weight: 600; font-size: 16px; text-shadow: none; white-space: normal; user-select: none; }
.min3 svg { display: block; width: 1.4em; height: 1.4em; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
#ui .min3 button { all: unset; box-sizing: border-box; pointer-events: auto; cursor: pointer; color: inherit; font: inherit; transition: background .15s, color .15s, border-color .15s, transform .15s; }
#ui .min3 button:focus-visible { outline: 2px solid var(--ice); outline-offset: 2px; }
.min3 .solid { pointer-events: auto; }
.min3 .bar, .min3 .zone, .min3 .tools { opacity: 0; transition: opacity .4s; } .min3.playing .bar, .min3.playing .zone, .min3.playing .tools { opacity: 1; }
.min3:not(.playing) .bar *, .min3:not(.playing) .tools * { pointer-events: none !important; }

.min3 .bar { position: absolute; top: 18px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; }
.min3 .bar > div { display: flex; align-items: center; gap: 10px; height: 46px; min-width: 122px; box-sizing: border-box; background: var(--glass); border: 1px solid var(--line); font-size: 22px; font-variant-numeric: tabular-nums; }
.min3 .count { border-radius: 23px 0 0 23px; padding: 0 44px 0 18px; justify-content: flex-start; } .min3 .count svg { color: var(--mark); fill: var(--mark); }
.min3 .time { border-radius: 0 23px 23px 0; padding: 0 18px 0 44px; justify-content: flex-end; } .min3 .time svg { color: var(--dim); }
#ui .min3 .face { width: 78px; height: 78px; margin: 0 -34px; z-index: 1; filter: drop-shadow(0 4px 10px #0008); } #ui .min3 .face:hover { transform: scale(1.06); } .min3 .face svg { width: 78px; height: 78px; stroke: none; }

.min3 .zone { position: absolute; left: 26px; bottom: 24px; display: grid; grid-template-columns: auto auto; gap: 2px 12px; align-items: baseline; justify-content: start; }
.min3 .zone b { font-size: 20px; } .min3 .zone span { color: var(--dim); } .min3 .zone i { grid-column: 1 / 3; width: 190px; height: 5px; margin-top: 6px; border-radius: 3px; background: #ffffff1f; overflow: hidden; } .min3 .zone u { display: block; height: 100%; width: 0; border-radius: 3px; background: var(--ice); transition: width .5s; }
.min3 .tools { position: absolute; right: 22px; bottom: 20px; display: flex; gap: 10px; }
#ui .min3 .tools button { width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center; background: var(--glass); border: 1px solid var(--line); font-size: 17px; }
#ui .min3 .tools button:hover { background: #12506ce0; } #ui .min3 .tools button.on { background: var(--ice); color: #06202f; }

.min3 .words { position: absolute; left: 50%; bottom: 92px; width: min(620px, 86vw); transform: translate(-50%, 10px); opacity: 0; transition: opacity .25s, transform .25s; display: flex; justify-content: center; } .min3 .words.shown { opacity: 1; transform: translate(-50%, 0); }
.min3 .words p { margin: 0; padding: 12px 20px; border-radius: 14px; background: var(--glass); border: 1px solid var(--line); font-size: 17px; line-height: 1.45; text-align: center; text-wrap: balance; } .min3 .words.hint p { border-color: #7dffb088; }
.min3 .label { position: absolute; left: 0; top: 0; padding: 5px 11px; border-radius: 9px; background: #04141fe0; border: 1px solid var(--line); font-size: 15px; opacity: 0; transition: opacity .12s; white-space: nowrap; } .min3 .label.shown { opacity: 1; } .min3 .label b { color: #fff; }

.min3 .page { position: absolute; inset: 0; display: grid; place-items: center; }
.min3 .page.pause, .min3 .page.rules { background: #03101a80; }
.min3 .panel { box-sizing: border-box; width: 360px; max-height: 94vh; overflow: auto; padding: 26px 30px; border-radius: 22px; background: var(--glass); border: 1px solid var(--line); display: flex; flex-direction: column; gap: 10px; text-align: center; } .min3 .arrive .panel { animation: arrive .35s both; } @keyframes arrive { from { opacity: 0; transform: translateY(14px); } }
.min3 .panel h3 { margin: 0 0 4px; font-size: 28px; color: #fff; } .min3 .panel p { margin: 0; color: var(--dim); }
#ui .min3 .panel button { padding: 11px 18px; border-radius: 12px; text-align: center; border: 1px solid var(--line); } #ui .min3 .panel button:hover { background: #a5e4ff1f; }
#ui .min3 .panel .go { background: var(--ice); color: #06202f; font-size: 20px; font-weight: 750; padding: 13px; border-color: #0000; margin-top: 6px; } #ui .min3 .panel .go:hover { background: #fff; } .min3 .go small { font-size: 14px; opacity: .65; margin-left: 4px; }
.min3 .page.end { place-items: end center; padding-bottom: 7vh; box-sizing: border-box; } .min3 .big { font-size: 58px; font-weight: 750; color: #fff; line-height: 1.1; font-variant-numeric: tabular-nums; } .min3 .panel .record { color: #7dffb0; }
.min3 .page.rules .panel { width: min(640px, 92vw); text-align: left; background: #06202ff5; } .min3 dl { margin: 0; display: grid; grid-template-columns: 128px 1fr; gap: 12px 18px; line-height: 1.45; } .min3 dt { color: #fff; } .min3 dd { margin: 0; color: var(--ice); font-weight: 500; }

.min3 .page.menu { place-items: center start; padding-left: clamp(20px, 7vw, 130px); }
.min3 .menu .panel { width: 430px; background: none; border: 0; padding: 0 4px; text-align: left; gap: 0; }
.min3 h1 { margin: 0; font-size: 58px; line-height: 1; letter-spacing: -.01em; font-weight: 800; color: #fff; } .min3 h1 em { font-style: normal; color: var(--mark); } .min3 h2 { margin: 8px 0 26px; font-size: 19px; font-weight: 500; color: var(--dim); }
.min3 .zones { position: relative; display: flex; flex-direction: column; padding-left: 26px; } .min3 .zones::before { content: ""; position: absolute; left: 7px; top: 22px; bottom: 22px; width: 2px; background: linear-gradient(#9be8e6, #3c96bf, #2a5f9c, #3a3f86); }
#ui .min3 .zones button { position: relative; display: flex; align-items: baseline; gap: 12px; text-align: left; border: 0; padding: 10px 14px; border-radius: 10px; } .min3 .zones b { font-size: 20px; min-width: 92px; } .min3 .zones span { color: var(--dim); font-weight: 500; } .min3 .zones u { margin-left: auto; text-decoration: none; color: #7dffb0; font-variant-numeric: tabular-nums; }
.min3 .zones button::before { content: ""; position: absolute; left: -25px; top: 50%; width: 10px; height: 10px; margin-top: -7px; border-radius: 50%; border: 2px solid #7fc4dc; background: #0b3a55; box-sizing: content-box; } #ui .min3 .zones button.on { background: #a5e4ff24; color: #fff; } .min3 .zones button.on::before { background: #fff; border-color: #fff; box-shadow: 0 0 12px #bfefff; }
.min3 .shapes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 20px 0 16px; } #ui .min3 .shapes button { padding: 10px 2px 8px; display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 13px; color: var(--dim); } .min3 .shapes svg { width: 34px; height: 34px; stroke-width: 1.5; } #ui .min3 .shapes button.on { background: #a5e4ff24; color: #fff; border-color: #cdeffb88; }
#ui .min3 .menu .go { font-size: 23px; } .min3 .menu .facts { text-align: center; margin: 10px 0 14px; font-weight: 500; } .min3 .small { display: flex; justify-content: center; gap: 10px; } #ui .min3 .small button { padding: 8px 14px; font-size: 15px; color: var(--dim); } #ui .min3 .small button:hover { color: #fff; }
#ui .min3 .panel .check { display: flex; align-items: center; justify-content: center; gap: 10px; } #ui .min3 .menu .check { align-self: center; margin-top: 10px; padding: 8px 14px; border-color: #0000; font-size: 15px; color: var(--dim); } #ui .min3 .menu .check:hover { color: #fff; }
.min3 .check i { width: 18px; height: 18px; box-sizing: border-box; border: 2px solid currentColor; border-radius: 5px; display: grid; place-items: center; } .min3 .check i svg { width: 14px; height: 14px; stroke-width: 4; } .min3 .check[aria-checked=true] i { background: var(--ice); border-color: var(--ice); color: #06202f; }
@media (max-height: 720px) { .min3 .menu .panel { zoom: .84; } }
`;

const icon = (d, more = '') => `<svg viewBox="0 0 24 24" ${more}>${d}</svg>`;
export const ICONS = {
  flag: icon('<path d="M6 21V4l12 4.5L6 13"/>'),
  clock: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  hint: icon('<path d="M9.5 18h5M10.5 21h3M8.2 14.5a6 6 0 1 1 7.6 0c-.8.7-1.3 1.300-1.300 2.200v.300h-5v-.300c0-.900-.500-1.500-1.300-2.200z"/>'),
  eye: icon('<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>'),
  sound: icon('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'),
  mute: icon('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'),
  tick: icon('<path d="M5 13l5 5L19 7"/>'),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  cube: icon('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'),
  ball: icon('<circle cx="12" cy="12" r="9"/><path d="M7 9.500a5.500 5.500 0 0 1 3.500-3"/>'),
  pyramid: icon('<path d="M12 4L2.500 17 12 21l9.500-4zM12 4v17"/>'),
  ring: icon('<ellipse cx="12" cy="12" rx="9.500" ry="6.500"/><ellipse cx="12" cy="11.300" rx="3.800" ry="2"/>'),
  tree: icon('<path d="M12 2.500l4.500 6h-2.500l4 5h-3l4 5H5l4-5H6l4-5H7.500zM12 18.500V22"/>'),
};

/** The diver at the top. A nod to the yellow face of the old game. */
export function diver(mood) {
  const eyes = { calm: '<circle cx="32" cy="38" r="3.200"/><circle cx="48" cy="38" r="3.200"/>', tense: '<circle cx="32" cy="37" r="4"/><circle cx="48" cy="37" r="4"/>', sad: '<path d="M28.500 34.500l6 6m0-6l-6 6M45.500 34.500l6 6m0-6l-6 6"/>', happy: '<path d="M28 39q4-5.500 8 0M44 39q4-5.500 8 0"/>' }[mood];
  const mouth = { calm: '<path d="M33 46.500q7 5.500 14 0"/>', tense: '<circle cx="40" cy="48.500" r="2.800"/>', sad: '<path d="M33.500 50.500q6.500-5 13 0"/>', happy: '<path d="M32 45.500q8 9 16 0z"/>' }[mood], line = mood === 'sad' || mood === 'happy';
  return `<svg viewBox="0 0 80 80"><defs><radialGradient id="brass" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".5" stop-color="#dc9b3c"/><stop offset="1" stop-color="#7d4a17"/></radialGradient></defs>
    <path d="M14 62h52l5 11q-31 8-62 0z" fill="url(#brass)"/><circle cx="40" cy="38" r="31" fill="url(#brass)"/><rect x="3" y="30" width="9" height="16" rx="3" fill="#b87a2a"/><rect x="68" y="30" width="9" height="16" rx="3" fill="#b87a2a"/>
    <circle cx="40" cy="40" r="22.500" fill="#7d4a17"/><circle cx="40" cy="40" r="19.500" fill="#ffd34d"/><g fill="${line ? 'none' : '#3a2408'}" stroke="#3a2408" stroke-width="${line ? 2.800 : 0}" stroke-linecap="round">${eyes}</g><g fill="${mood === 'calm' || mood === 'sad' ? 'none' : '#3a2408'}" stroke="#3a2408" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round">${mouth}</g>
    <path d="M26 30a18 18 0 0 1 12-7.500" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="${40 + 26.600 * Math.cos(a * Math.PI / 180)}" cy="${40 + 26.600 * Math.sin(a * Math.PI / 180)}" r="2" fill="#ffe3a0"/>`).join('')}</svg>`;
}
