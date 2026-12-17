/* The ultrawide on my desk, drawn on a canvas: a lock screen (the car as wallpaper, the visitor's own local time),
   then one window per beat of the story: the legal assistant answering from its documents, the editor where
   chub-guard flags an outdated API call, an agent driving a browser, and the log window where the anomaly pipeline
   catches an attack. Illustrative (made-up documents, brands and logs) — the real projects are in the cards.
   When you take a seat at the desk it becomes a desktop: an icon per project, a terminal, the résumé.
   Its clocks keep Mumbai time. */
import * as THREE from 'three';
import { mumbai } from './mumbai.js?v=73';

const W = 1600, H = 672;   // ~21:9
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
const g = canvas.getContext('2d');
export const screenTex = new THREE.CanvasTexture(canvas);
screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8;

const MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';
const SANS = '-apple-system, "SF Pro Display", "Inter", system-ui, sans-serif';
// the wallpaper is painted once (per dimming level) into its own canvas, then just copied each redraw
let wall = null;
const walls = {};
export function setWallpaper(url) { const im = new Image(); im.onload = () => { wall = im; for (const k in walls) delete walls[k]; wallpaper(0.35); drawLock(); screenTex.needsUpdate = true; last = ''; }; im.src = url; }
function wallpaper(dim = 0) {
  if (!walls[dim]) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    if (wall) { const s = Math.max(W / wall.width, H / wall.height), iw = wall.width * s, ih = wall.height * s; x.drawImage(wall, (W - iw) * 0.62, (H - ih) * 0.55, iw, ih); }
    else { const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2b3a55'); gr.addColorStop(1, '#8a3a2a'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }
    if (dim) { x.fillStyle = `rgba(6,8,12,${dim})`; x.fillRect(0, 0, W, H); }
    if (wall) walls[dim] = c; else { g.drawImage(c, 0, 0); return; }
  }
  g.drawImage(walls[dim], 0, 0);
}
function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- lock screen ---------- */
const S = W / 2048;
function drawLock() {
  wallpaper(0.08);
  g.save(); g.scale(S, S);
  const m = mumbai();
  const W = 2048, H = 860;
  g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.92)';
  g.font = `600 44px ${SANS}`; g.fillText(m.short, W / 2, 190);
  g.font = `300 200px ${SANS}`; g.fillText(m.clock, W / 2, 380);
  g.font = `600 30px ${SANS}`; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText('Mumbai', W / 2, 440);
  // avatar
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(W / 2, H - 170, 44, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c9a6e8'; g.beginPath(); g.arc(W / 2, H - 170, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a1d16'; g.beginPath(); g.arc(W / 2, H - 182, 17, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2d2b8'; g.beginPath(); g.arc(W / 2, H - 176, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.95)'; g.font = `600 28px ${SANS}`; g.fillText('Rhea L', W / 2, H - 92);
  g.textAlign = 'left';
  g.restore();
}

/* ---------- an app window on the desktop; content drawn in a 1024×640 design space ---------- */
function window_(title, body, t, k, tint) {
  wallpaper(0.35);
  g.save(); g.scale(S, S);
  const W = 2048, H = 860;
  const ww = 1240, wh = 760, x = (W - ww) / 2, y = (H - wh) / 2 + 10;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 50; g.shadowOffsetY = 20;
  roundRect(x, y, ww, wh, 18); g.fillStyle = '#16181d'; g.fill();
  g.restore();
  g.save(); roundRect(x, y, ww, wh, 18); g.clip();
  g.fillStyle = '#22252b'; g.fillRect(x, y, ww, 50);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(x + 28 + i * 24, y + 25, 8, 0, Math.PI * 2); g.fill(); });
  g.fillStyle = '#9a9ca3'; g.font = `600 19px ${MONO}`; g.textAlign = 'center'; g.fillText(title, x + ww / 2, y + 32); g.textAlign = 'left';
  if (tint) { g.fillStyle = tint; g.fillRect(x, y + 50, ww, wh - 50); }
  g.translate(x, y + 50); g.scale(ww / 1024, (wh - 50) / 590);
  body(t, k);
  g.restore();
  chrome();
  g.restore();
}
/** The Dock and the menu bar, in the 2048×860 space. */
function chrome() {
  const W = 2048, H = 860;
  // the Dock
  const icons = [['#1e1f24', '>_'], ['#2f6fed', '{ }'], ['#f2f2f2', '✎'], ['#34c759', '▶'], ['#ff9f0a', '♪'], ['#5e5ce6', '◐'], ['#ff375f', '♥'], ['#8e8e93', '⚙']];
  const is = 58, gap = 12, dw = icons.length * is + (icons.length + 1) * gap, dx = (W - dw) / 2, dy = H - is - 22;
  roundRect(dx, dy - gap, dw, is + gap * 2, 22); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill();
  icons.forEach(([c, glyph], i) => {
    const ix = dx + gap + i * (is + gap); roundRect(ix, dy, is, is, 14); g.fillStyle = c; g.fill();
    g.fillStyle = c === '#f2f2f2' ? '#333' : '#fff'; g.font = `700 24px ${SANS}`; g.textAlign = 'center'; g.fillText(glyph, ix + is / 2, dy + is / 2 + 8);
  });
  g.fillStyle = 'rgba(255,255,255,.8)'; [0, 1].forEach(i => { g.beginPath(); g.arc(dx + gap + i * (is + gap) + is / 2, dy + is + 7, 2.5, 0, Math.PI * 2); g.fill(); });
  g.textAlign = 'left';
  // menu bar
  g.fillStyle = 'rgba(20,22,26,.55)'; g.fillRect(0, 0, W, 34);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `700 18px ${SANS}`; g.fillText('Rhea L', 24, 23);
  g.font = `500 18px ${SANS}`; g.fillStyle = 'rgba(255,255,255,.78)'; ['File', 'Edit', 'View', 'Go', 'Window', 'Help'].reduce((x, m) => { g.fillText(m, x, 23); return x + g.measureText(m).width + 26; }, 104);
  const m = mumbai(); g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(`Mumbai  ${m.short.split(' ')[0]} ${m.time}`, W - 24, 23); g.textAlign = 'left';
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.strokeRect(W - 330, 11, 30, 14); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(W - 327, 14, 20, 8); g.fillRect(W - 299, 15, 3, 6);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W - 362, 26, 5 + i * 5, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
}

const code = [
  [['kw', 'import'], ['tx', ' openai']],
  [],
  [['kw', 'def'], ['fn', ' summarise'], ['tx', '(text):']],
  [['tx', '    resp = '], ['tx', 'openai.ChatCompletion.create(']],
  [['tx', '        model='], ['st', '"gpt-4o-mini"'], ['tx', ',']],
  [['tx', '        messages=[{'], ['st', '"role"'], ['tx', ': '], ['st', '"user"'], ['tx', ', '], ['st', '"content"'], ['tx', ': text}],']],
  [['tx', '    )']],
  [['kw', '    return'], ['tx', ' resp.choices[0].message.content']],
];
const COL = { kw: '#ff7ab2', fn: '#6bdfff', st: '#fc6a5d', tx: '#e8e8ea' };
function codeBody(t, k) {
  g.font = `500 21px ${MONO}`;
  const typed = Math.min(code.length, Math.floor(k * 3 * code.length) + 2);
  code.slice(0, typed).forEach((line, i) => {
    const y = 52 + i * 36;
    g.fillStyle = '#4b4f58'; g.fillText(String(i + 1).padStart(2, ' '), 18, y);
    let x = 62;
    for (const [c, s] of line) { g.fillStyle = COL[c]; g.fillText(s, x, y); x += g.measureText(s).width; }
  });
  if (k > 0.35) {
    const y = 52 + 3 * 36 + 8, x0 = 62 + g.measureText('    resp = ').width, x1 = x0 + g.measureText('openai.ChatCompletion.create(').width;
    g.strokeStyle = '#ffcc33'; g.lineWidth = 2.5; g.beginPath();
    for (let x = x0; x <= x1; x += 6) g.lineTo(x, y + ((x - x0) / 6 % 2 ? 4 : 0));
    g.stroke();
    g.globalAlpha = Math.min(1, (k - 0.35) * 4);
    g.fillStyle = '#2a2510'; g.strokeStyle = '#ffcc33'; g.lineWidth = 2;
    roundRect(x0 - 6, y + 16, 560, 104, 10); g.fill(); g.stroke();
    g.fillStyle = '#ffcc33'; g.font = `700 19px ${MONO}`; g.fillText('⚠ chub-guard · outdated API', x0 + 12, y + 46);
    g.fillStyle = '#efe6c8'; g.font = `500 17px ${MONO}`;
    g.fillText('ChatCompletion.create was removed in openai 1.x', x0 + 12, y + 76);
    g.fillText('→ client.chat.completions.create(...)', x0 + 12, y + 104);
    g.globalAlpha = 1;
  }
  if (Math.floor(t * 2) % 2) { g.fillStyle = '#e8e8ea'; g.fillRect(66, 52 + (typed - 1) * 36 + 6, 11, 4); }
}
/* ---------- the legal assistant: a question, the clauses it retrieved, a grounded answer ---------- */
const DOCS = ['Master Services Agreement', 'Shareholders’ Agreement', 'Non-Disclosure Agreement', 'Licence Agreement', 'Lease Deed', 'Supply Agreement', 'Employment Policy'];
const CLAUSES = [
  [0, 'cl. 14.2', 'BM25 + semantic', [['Neither party may '], ['assign', 1], [' this Agreement without the prior written '], ['consent', 1], [' of the other.']]],
  [1, 'cl. 9.1', 'semantic', [['Transfers to an '], ['Affiliate', 1], [' do not require '], ['consent', 1], [', on written notice.']]],
  [3, 'cl. 6.4', 'BM25', [['Any purported '], ['assignment', 1], [' in breach of this clause is void.']]],
];
const QUESTION = 'Can either party assign the agreement without consent?';
const ANSWER = 'No. Assignment needs the other party’s prior written consent [1], and an assignment made without it is void [3]. The exception is a transfer to an Affiliate, which needs written notice only [2].';
/** Draw text made of [string, highlighted?] parts, wrapped to maxW; returns the y of the last line. */
function rich(parts, x, y, maxW, lh, color, hi) {
  let cx = x;
  for (const [text, mark] of parts) for (const w of text.split(/(?<= )/)) {
    const ww = g.measureText(w).width;
    if (cx + ww > x + maxW && cx > x) { cx = x; y += lh; }
    if (mark) { g.fillStyle = hi; g.fillRect(cx - 2, y - lh * 0.72, g.measureText(w.trimEnd()).width + 4, lh * 0.92); }
    g.fillStyle = color; g.fillText(w, cx, y); cx += ww;
  }
  return y;
}
function ragBody(t, k) {
  // the library, down the left
  g.fillStyle = '#1b1d22'; g.fillRect(0, 0, 268, 590);
  g.fillStyle = '#8b8e96'; g.font = `700 14px ${SANS}`; g.fillText('LIBRARY', 22, 34);
  g.font = `500 12px ${MONO}`; g.textAlign = 'right'; g.fillText('1,500 docs', 248, 34); g.textAlign = 'left';
  const found = k > 0.26;
  DOCS.forEach((d, i) => {
    const y = 68 + i * 44, hit = found && CLAUSES.some(c => c[0] === i);
    if (hit) { g.fillStyle = 'rgba(57,212,255,.12)'; roundRect(10, y - 24, 248, 36, 8); g.fill(); g.fillStyle = '#39d4ff'; g.fillRect(10, y - 24, 4, 36); }
    g.fillStyle = hit ? '#e8f8ff' : '#a9acb3'; g.font = `${hit ? 600 : 500} 15px ${SANS}`; g.fillText(d, 26, y);
  });
  // the four modes, Ask selected
  let tx = 300;
  ['Ask', 'Review', 'Compare', 'Draft'].forEach((m, i) => {
    g.font = `600 16px ${SANS}`; const w = g.measureText(m).width + 28;
    if (!i) { g.fillStyle = '#2f6fed'; roundRect(tx, 16, w, 32, 16); g.fill(); }
    g.fillStyle = i ? '#8b8e96' : '#fff'; g.fillText(m, tx + 14, 38); tx += w + 8;
  });
  // the question, typed
  g.font = `600 21px ${SANS}`;
  const q = QUESTION.slice(0, Math.ceil(QUESTION.length * Math.min(1, k / 0.2)));
  g.fillStyle = '#f1efea'; g.fillText(q, 300, 92);
  if (k < 0.22 && Math.floor(t * 2) % 2) g.fillRect(302 + g.measureText(q).width, 76, 2, 20);
  // what retrieval found: three clauses, each with the words that matched
  if (k > 0.22) {
    g.fillStyle = '#8b8e96'; g.font = `700 13px ${SANS}`; g.fillText('RETRIEVED · 3 CLAUSES OF 1,500 DOCUMENTS', 300, 130);
    CLAUSES.forEach(([doc, cl, how, parts], i) => {
      const a = Math.max(0, Math.min(1, (k - 0.24 - i * 0.07) * 9)); if (!a) return;
      const y = 146 + i * 84; g.globalAlpha = a;
      g.fillStyle = '#1e2026'; g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; roundRect(300, y, 700, 74, 10); g.fill(); g.stroke();
      g.fillStyle = '#39d4ff'; g.font = `700 14px ${MONO}`; g.fillText(`[${i + 1}]`, 314, y + 25);
      g.fillStyle = '#c9ccd3'; g.font = `600 14px ${SANS}`; g.fillText(`${DOCS[doc]} · ${cl}`, 348, y + 25);
      g.textAlign = 'right'; g.fillStyle = '#7d8088'; g.font = `500 12px ${MONO}`; g.fillText(how, 986, y + 25); g.textAlign = 'left';
      g.font = `500 16px ${SANS}`; rich(parts, 314, y + 54, 672, 22, '#e8e8ea', 'rgba(255,204,51,.3)');
      g.globalAlpha = 1;
    });
  }
  // the answer, streamed, citing the clauses
  if (k > 0.5) {
    g.fillStyle = '#8b8e96'; g.font = `700 13px ${SANS}`; g.fillText('ANSWER', 300, 424);
    g.font = `500 18px ${SANS}`;
    const shown = ANSWER.slice(0, Math.ceil(ANSWER.length * Math.min(1, (k - 0.5) / 0.3)));
    rich(shown.split(/(\[\d\])/).filter(Boolean).map(x => [x, /^\[\d\]$/.test(x) ? 1 : 0]), 300, 452, 700, 26, '#f1efea', 'rgba(57,212,255,.28)');
  }
  // and the check that every claim in it is in a cited clause
  if (k > 0.84) {
    g.globalAlpha = Math.min(1, (k - 0.84) * 9);
    g.fillStyle = 'rgba(52,199,89,.14)'; g.strokeStyle = 'rgba(52,199,89,.6)'; g.lineWidth = 1.5; roundRect(300, 532, 700, 40, 10); g.fill(); g.stroke();
    g.fillStyle = '#7fe0a0'; g.font = `700 15px ${SANS}`; g.fillText('✓  Grounding check: 3 of 3 claims supported by the cited clauses', 316, 558);
    g.globalAlpha = 1;
  }
}

/* ---------- the agent: Claude computer use working through competitors' sites, with its own tools ---------- */
const STEPS = [
  ['open_url', 'brand-a.example/pricing', 0],
  ['record_page', 'pricing · 3 plans', 0],
  ['save_findings', 'Brand A · entry price, trial', 0],
  ['open_url', 'brand-b.example/pricing', 1],
  ['report_blocked', 'cookie wall · dismissed, retried', 1],
  ['record_page', 'pricing · 4 plans', 1],
  ['save_findings', 'Brand B · entry price, no trial', 1],
  ['open_url', 'brand-c.example/offers', 2],
];
// where the pointer goes for each step, in the page's own space
const AIM = [[330, 58], [300, 330], [470, 330], [330, 58], [318, 300], [130, 330], [470, 330], [330, 58]];
function agentBody(t, k) {
  const at = Math.min(STEPS.length - 0.001, k * STEPS.length), step = Math.floor(at), f = at - step, site = STEPS[step][2];
  // the browser the agent is driving
  g.fillStyle = '#f4f2ee'; roundRect(16, 14, 628, 562, 12); g.fill();
  g.fillStyle = '#e2dfd8'; roundRect(16, 14, 628, 46, 12); g.fill(); g.fillRect(16, 40, 628, 20);
  g.fillStyle = '#fff'; roundRect(96, 22, 468, 30, 15); g.fill();
  g.fillStyle = '#55585f'; g.font = `500 15px ${MONO}`; g.fillText(STEPS[Math.max(0, [...STEPS.keys()].filter(i => i <= step && STEPS[i][0] === 'open_url').pop())][1], 112, 43);
  ['#c9c6bf', '#c9c6bf', '#c9c6bf'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(36 + i * 18, 37, 5.5, 0, Math.PI * 2); g.fill(); });
  // the page: a header, a headline, and pricing cards (a different count on each site)
  const tint = ['#2f6fed', '#d0191f', '#177a41'][site], n = [3, 4, 3][site];
  g.fillStyle = tint; g.fillRect(16, 60, 628, 44);
  g.fillStyle = '#fff'; g.font = `700 17px ${SANS}`; g.fillText('Brand ' + 'ABC'[site], 36, 88);
  g.fillStyle = 'rgba(255,255,255,.7)'; [0, 1, 2].forEach(i => g.fillRect(470 + i * 56, 78, 40, 8));
  g.fillStyle = '#2a2c31'; g.fillRect(36, 132, 300, 20); g.fillStyle = '#b9b6ae'; g.fillRect(36, 164, 420, 10); g.fillRect(36, 182, 360, 10);
  const cw = (588 - (n - 1) * 14) / n;
  for (let i = 0; i < n; i++) {
    const x = 36 + i * (cw + 14);
    g.fillStyle = '#fff'; g.strokeStyle = '#d9d6cf'; g.lineWidth = 1.5; roundRect(x, 226, cw, 250, 10); g.fill(); g.stroke();
    g.fillStyle = '#2a2c31'; g.fillRect(x + 14, 246, cw * 0.5, 12);
    g.fillStyle = tint; g.fillRect(x + 14, 274, cw * 0.36, 24);
    g.fillStyle = '#c9c6bf'; for (let r = 0; r < 4; r++) g.fillRect(x + 14, 322 + r * 22, cw - 28 - (r % 2) * 20, 8);
    g.fillStyle = tint; g.globalAlpha = 0.16; roundRect(x + 14, 428, cw - 28, 30, 8); g.fill(); g.globalAlpha = 1;
  }
  const kind = STEPS[step][0];
  // a cookie wall the agent reports and gets past
  if (kind === 'report_blocked' && f < 0.75) {
    g.fillStyle = 'rgba(20,22,26,.45)'; g.fillRect(16, 60, 628, 516);
    g.fillStyle = '#fff'; roundRect(150, 236, 360, 150, 12); g.fill();
    g.fillStyle = '#2a2c31'; g.font = `700 17px ${SANS}`; g.fillText('We value your privacy', 174, 274);
    g.fillStyle = '#b9b6ae'; g.fillRect(174, 290, 300, 9); g.fillRect(174, 308, 240, 9);
    g.fillStyle = '#2a2c31'; roundRect(174, 334, 130, 34, 8); g.fill(); g.fillStyle = '#fff'; g.font = `600 14px ${SANS}`; g.fillText('Reject all', 206, 356);
  }
  // what it has recorded on this page
  if (kind === 'record_page' || kind === 'save_findings') {
    g.strokeStyle = '#ff5fa8'; g.lineWidth = 3; g.setLineDash([10, 6]); g.lineDashOffset = -t * 30; roundRect(28, 216, 604, 270, 12); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ff5fa8'; roundRect(28, 190, 150, 24, 6); g.fill(); g.fillStyle = '#fff'; g.font = `700 13px ${MONO}`; g.fillText(kind === 'record_page' ? 'recording page' : 'saving findings', 38, 207);
  }
  // the pointer: glides to this step's target, and clicks
  const from = AIM[Math.max(0, step - 1)], to = AIM[step], e = Math.min(1, f / 0.55), s2 = e * e * (3 - 2 * e);
  const px = 16 + from[0] + (to[0] - from[0]) * s2, py = 14 + from[1] + (to[1] - from[1]) * s2;
  if (f > 0.55 && f < 0.9) { g.strokeStyle = 'rgba(255,95,168,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(px, py, 8 + (f - 0.55) * 60, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + 22); g.lineTo(px + 6, py + 17); g.lineTo(px + 10, py + 26); g.lineTo(px + 14, py + 24); g.lineTo(px + 10, py + 15); g.lineTo(px + 17, py + 15); g.closePath(); g.fill(); g.stroke();
  // the run, on the right: each tool call, then how much of its allowance it has used
  g.fillStyle = '#1b1d22'; roundRect(660, 14, 348, 562, 12); g.fill();
  g.fillStyle = '#f1efea'; g.font = `700 17px ${SANS}`; g.fillText('Agent run', 680, 46);
  g.fillStyle = '#8b8e96'; g.font = `500 13px ${MONO}`; g.fillText('brand benchmark · computer use', 680, 68);
  STEPS.forEach(([tool, note], i) => {
    if (i > step) return;
    const y = 104 + i * 44, done = i < step || f > 0.9;
    g.fillStyle = i === step ? 'rgba(255,255,255,.07)' : 'transparent'; roundRect(672, y - 20, 324, 38, 8); g.fill();
    g.fillStyle = tool === 'report_blocked' ? '#ffcc33' : '#39d4ff'; g.font = `700 14px ${MONO}`; g.fillText(tool, 684, y - 2);
    g.fillStyle = '#a9acb3'; g.font = `500 12px ${MONO}`; g.fillText(note, 684, y + 13);
    g.textAlign = 'right'; g.font = `700 15px ${SANS}`; g.fillStyle = done ? '#7fe0a0' : '#8b8e96'; g.fillText(done ? '✓' : '…', 984, y + 4); g.textAlign = 'left';
  });
  [['steps', (step + 1) / 40, `${step + 1} of 40`], ['budget', (step + 1) / 40 * 0.9, `${Math.round((step + 1) / 40 * 90)}% used`]].forEach(([label, v, text], i) => {
    const y = 486 + i * 40;
    g.fillStyle = '#8b8e96'; g.font = `600 13px ${SANS}`; g.fillText(label, 680, y); g.textAlign = 'right'; g.fillText(text, 988, y); g.textAlign = 'left';
    g.fillStyle = '#2a2d33'; roundRect(680, y + 8, 308, 8, 4); g.fill(); g.fillStyle = '#39d4ff'; roundRect(680, y + 8, Math.max(8, 308 * v), 8, 4); g.fill();
  });
}

/* ---------- the agent builder: a workflow drawn as nodes, its config beside it, the model provider switched ---------- */
const NODES = [
  ['Input', 'user question', 60, 196, '#8b8e96'],
  ['Plan', 'LLM · provider', 232, 196, '#39d4ff'],
  ['Tool', 'get_price()', 404, 120, '#ffcc33'],
  ['Tool', 'search_docs()', 404, 272, '#ffcc33'],
  ['Check', 'guardrails', 576, 196, '#ff5fa8'],
  ['Output', 'answer', 748, 196, '#7fe0a0'],
];
const EDGES = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]];
const PROVIDERS = [['Claude', 'anthropic', 'claude-sonnet-4-5'], ['GPT', 'openai', 'gpt-5'], ['Gemini', 'google', 'gemini-2.5-flash']];
const CONFIG = [
  ['name', 'support-agent'],
  ['model', ''],
  ['  provider', '@p'],
  ['  name', '@m'],
  ['tools', ''],
  ['  - get_price', ''],
  ['  - search_docs', ''],
  ['memory', ''],
  ['  type', 'conversation'],
  ['middleware', ''],
  ['  - guardrails', ''],
  ['  - cost_limit', ''],
];
function builderBody(t, k) {
  const prov = Math.min(2, Math.floor(k * 3 * 0.999)), pk = (k * 3) % 1;
  // the canvas: a dotted grid, then the nodes arriving one after another, then the edges
  g.fillStyle = '#14161b'; g.fillRect(0, 0, 640, 590);
  g.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 16; x < 640; x += 24) for (let y = 16; y < 590; y += 24) g.fillRect(x, y, 2, 2);
  const S = 0.74, ox = 14, oy = 70;   // the graph was laid out in a 930-wide space; this fits it into the canvas
  const pos = i => [ox + NODES[i][2] * S, oy + NODES[i][3] * S];
  const shown = Math.min(NODES.length, Math.floor(k * 9) + 1);
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2;
  for (const [a, b] of EDGES) {
    if (Math.max(a, b) >= shown) continue;
    const [x0, y0] = pos(a), [x1, y1] = pos(b);
    g.beginPath(); g.moveTo(x0 + 108 * S + 22, y0 + 36 * S); g.bezierCurveTo(x0 + 170 * S, y0 + 36 * S, x1 - 60 * S, y1 + 36 * S, x1, y1 + 36 * S); g.stroke();
  }
  // a packet of work travelling the graph while it runs
  if (k > 0.2) {
    const f = (t * 0.35) % 1, seg = Math.min(EDGES.length - 1, Math.floor(f * EDGES.length)), u = f * EDGES.length - seg;
    const [a, b] = EDGES[seg], [x0, y0] = pos(a), [x1, y1] = pos(b);
    g.fillStyle = '#39d4ff'; g.beginPath(); g.arc(x0 + 108 * S + 22 + (x1 - x0 - 108 * S - 22) * u, y0 + 36 * S + (y1 - y0) * u, 6, 0, Math.PI * 2); g.fill();
  }
  NODES.forEach(([kind, label, , , c], i) => {
    if (i >= shown) return;
    const [x, y] = pos(i), h = 72 * S;
    g.fillStyle = '#1f2229'; g.strokeStyle = c; g.lineWidth = 2; roundRect(x, y, 108 * S + 22, h, 10); g.fill(); g.stroke();
    g.fillStyle = c; g.font = `700 11px ${MONO}`; g.fillText(kind.toUpperCase(), x + 11, y + 20);
    g.fillStyle = '#e8e8ea'; g.font = `500 12.5px ${MONO}`; g.fillText(label, x + 11, y + 40);
  });
  // the provider switch: three choices, one lit
  g.fillStyle = '#8b8e96'; g.font = `700 12px ${SANS}`; g.fillText('MODEL PROVIDER', 22, 34);
  PROVIDERS.forEach(([name], i) => {
    const x = 22 + i * 104; g.font = `600 14px ${SANS}`;
    g.fillStyle = i === prov ? '#2f6fed' : 'rgba(255,255,255,.06)'; roundRect(x, 44, 94, 30, 15); g.fill();
    g.fillStyle = i === prov ? '#fff' : '#9a9da4'; g.textAlign = 'center'; g.fillText(name, x + 47, 64); g.textAlign = 'left';
  });
  // the run, under the graph: what each step of the last question did
  const rows = [['plan', 'decides to call get_price'], ['tool', 'get_price("SKU-001") → 4.99'], ['check', 'cost 0.2 of limit 1.0 · grounded'], ['answer', 'SKU-001 costs 4.99.']];
  g.fillStyle = '#8b8e96'; g.font = `700 12px ${SANS}`; g.fillText('LAST RUN', 22, 386);
  rows.forEach(([a, b], i) => {
    if (k * 9 < 4 + i * 0.8) return;
    const y = 412 + i * 36; g.fillStyle = 'rgba(255,255,255,.05)'; roundRect(22, y - 18, 596, 30, 8); g.fill();
    g.fillStyle = '#39d4ff'; g.font = `700 13px ${MONO}`; g.fillText(a, 34, y + 2); g.fillStyle = '#d8dadf'; g.font = `500 13px ${MONO}`; g.fillText(b, 100, y + 2);
  });
  // agent_config.yaml, typed; only the provider lines change when the provider does
  g.fillStyle = '#1b1d22'; roundRect(660, 14, 348, 562, 12); g.fill();
  g.fillStyle = '#f1efea'; g.font = `700 15px ${MONO}`; g.fillText('agent_config.yaml', 680, 44);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(680, 56, 308, 1);
  const typed = Math.min(CONFIG.length, Math.floor(k * 18) + 1);
  CONFIG.slice(0, typed).forEach(([key, val], i) => {
    const y = 92 + i * 36, v = val === '@p' ? PROVIDERS[prov][1] : val === '@m' ? PROVIDERS[prov][2] : val;
    const changing = (val === '@p' || val === '@m') && pk < 0.35 && k > 0.34;
    if (changing) { g.fillStyle = 'rgba(255,204,51,.16)'; g.fillRect(670, y - 20, 328, 28); }
    g.font = `500 15px ${MONO}`; g.fillStyle = key.trim().startsWith('-') ? '#9fd8a6' : '#6bdfff'; g.fillText(key, 680, y);
    if (v) { g.fillStyle = '#fc9d6a'; g.fillText(v, 680 + g.measureText(key + ' ').width, y); }
  });
  if (k > 0.5) { g.fillStyle = '#7fe0a0'; g.font = `600 13px ${SANS}`; g.fillText('Your code never changes.', 680, 546); }
}

const ips = ['10.4.2.17', '10.4.2.31', '172.16.8.4', '10.4.3.9', '192.168.1.20'];
function logsBody(t, k) {
  g.font = `500 17px ${MONO}`;
  const scroll = Math.floor(t * 9);
  for (let i = 0; i < 17; i++) {
    const idx = scroll + i, bad = k > 0.25 && idx % 3 !== 0;
    const ts = `21:${String(4 + (idx >> 6) % 50).padStart(2, '0')}:${String(idx % 60).padStart(2, '0')}`;
    const msg = bad ? `sshd: Failed password for admin from 203.0.113.${(idx * 7) % 250}` : `sshd: Accepted publickey for rhea from ${ips[idx % ips.length]}`;
    const y = 34 + i * 31;
    if (bad && k > 0.45) { g.fillStyle = 'rgba(255,51,64,.16)'; g.fillRect(14, y - 21, 620, 28); }
    g.fillStyle = '#5c6068'; g.fillText(ts, 22, y);
    g.fillStyle = bad ? (k > 0.45 ? '#ff6b74' : '#e8e8ea') : '#9fd8a6'; g.fillText(msg.slice(0, 52), 118, y);
  }
  const a = Math.max(0, Math.min(1, (k - 0.45) * 3));
  if (a > 0) {
    g.globalAlpha = a;
    g.fillStyle = '#1e1013'; g.strokeStyle = '#ff3340'; g.lineWidth = 2; roundRect(650, 18, 356, 552, 12); g.fill(); g.stroke();
    g.fillStyle = '#ff6b74'; g.font = `700 20px ${MONO}`; g.fillText('ANOMALY 0.97', 670, 54);
    g.fillStyle = '#c9c2c4'; g.font = `600 15px ${MONO}`; g.fillText('Isolation Forest + Autoencoder', 670, 80);
    g.fillStyle = '#e8e8ea'; g.font = `700 16px ${MONO}`; g.fillText('Why (SHAP)', 670, 124);
    [['failed logins / min', 0.92], ['new source IPs', 0.71], ['user = admin', 0.48], ['off-hours', 0.3]].forEach(([l, v], i) => {
      const y = 154 + i * 44;
      g.fillStyle = '#b7b0b2'; g.font = `500 14px ${MONO}`; g.fillText(l, 670, y);
      g.fillStyle = '#2a1a1d'; g.fillRect(670, y + 8, 300, 12);
      g.fillStyle = '#ff3340'; g.fillRect(670, y + 8, 300 * v * Math.min(1, a * 1.4), 12);
    });
    g.fillStyle = '#e8e8ea'; g.font = `700 16px ${MONO}`; g.fillText('What (LLM)', 670, 354);
    g.fillStyle = '#f3d6d9'; g.font = `500 15px ${MONO}`;
    ['Likely a brute-force login', 'attempt against admin from', 'rotating external IPs.', '', '→ block range, alert on-call'].forEach((l, i) => g.fillText(l, 670, 384 + i * 24));
    g.globalAlpha = 1;
  }
}

let last = '';
const RATE = { lock: 0, rag: 8, code: 4, agent: 12, builder: 10, logs: 6 };   // redraws a second while that window is up
const WINDOWS = {
  rag: ['Ask — legal knowledge assistant', ragBody],
  code: ['summarise.py — chub-guard', codeBody],
  agent: ['Agent — brand benchmark', agentBody],
  builder: ['Agent builder — workflow', builderBody],
  logs: ['auth.log — anomaly monitor', logsBody],
};
/** mode: 'lock' | 'rag' | 'code' | 'agent' | 'builder' | 'logs'; t seconds, k 0–1 progress through the beat. Redraws only when
    something visible changes: the lock screen twice a minute, the windows a few times a second. */
export function drawScreen(mode, t, k) {
  const tick = mode + '|' + (mode === 'lock' ? Math.floor(Date.now() / 30000) : Math.floor(t * RATE[mode])) + '|' + Math.round(k * 80);
  if (tick === last) return;
  last = tick;
  if (mode === 'lock') drawLock();
  else window_(WINDOWS[mode][0], WINDOWS[mode][1], t, k, null);
  screenTex.needsUpdate = true;
}
drawLock();

/* ---------- the desktop, when you take a seat: an icon per project, a terminal, the résumé ---------- */
export const APPS = [
  ['rag', 'Legal assistant', '§', '#2f6fed'], ['code', 'chub-guard', '{ }', '#c98f00'],
  ['agent', 'Brand agent', '◎', '#e0428c'], ['builder', 'Agent builder', '◇', '#0a8fb0'],
  ['logs', 'Log monitor', '!', '#c81c24'], ['term', 'Terminal', '>_', '#1e1f24'],
  ['resume', 'Résumé.pdf', 'PDF', '#f4f2ee'], ['readme', 'README.txt', 'TXT', '#f4f2ee'],
].map(([id, name, glyph, color]) => ({ id, name, glyph, color }));
const ICON = 104;
const iconAt = i => [1172 + (i & 3) * 196, 70 + (i >> 2) * 186];   // two rows across the top right, clear of the sticky notes on the corner
const WIN = { x: 404, y: 60, w: 1240, h: 760 };   // where window_ puts a window

function drawDesktop(v, m) {
  wallpaper(0.12);
  g.save(); g.scale(S, S);
  // a clock on the desktop, on Mumbai time
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; roundRect(64, 70, 440, 214, 28); g.fillStyle = 'rgba(24,26,32,.62)'; g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `700 22px ${SANS}`; g.fillText('MUMBAI · IST', 100, 122);
  g.fillStyle = '#fff'; g.font = `300 92px ${SANS}`; g.fillText(m.clock, 96, 212);
  const cw = g.measureText(m.clock).width; g.font = `600 30px ${SANS}`; g.fillText(m.h < 12 ? 'AM' : 'PM', 110 + cw, 212);
  g.fillStyle = 'rgba(255,255,255,.72)'; g.font = `500 24px ${SANS}`; g.fillText(m.date + (m.monsoon ? ' · monsoon' : ''), 100, 254);
  APPS.forEach((a, i) => {
    const [x, y] = iconAt(i), on = v.hover === a.id;
    if (on) { roundRect(x - 30, y - 14, ICON + 60, ICON + 72, 18); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); }
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
    roundRect(x, y, ICON, ICON, 24); g.fillStyle = a.color; g.fill(); g.restore();
    if (a.color === '#f4f2ee') {   // a document: a folded corner and a few lines of text
      g.fillStyle = '#d8d4cb'; g.beginPath(); g.moveTo(x + ICON - 30, y); g.lineTo(x + ICON, y + 30); g.lineTo(x + ICON - 30, y + 30); g.fill();
      g.fillStyle = '#c4c0b6'; for (let r = 0; r < 3; r++) g.fillRect(x + 20, y + 62 + r * 11, ICON - 40 - r * 12, 5);
      g.fillStyle = a.id === 'resume' ? '#d0191f' : '#55585f'; g.font = `800 24px ${SANS}`; g.textAlign = 'center'; g.fillText(a.glyph, x + ICON / 2, y + 48);
    } else { g.fillStyle = '#fff'; g.font = `700 ${a.glyph.length > 1 ? 36 : 46}px ${a.id === 'term' || a.id === 'code' ? MONO : SANS}`; g.textAlign = 'center'; g.fillText(a.glyph, x + ICON / 2, y + ICON / 2 + 15); }
    g.font = `600 22px ${SANS}`; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 6;
    g.fillText(a.name, x + ICON / 2, y + ICON + 36); g.shadowBlur = 0; g.textAlign = 'left';
  });
  chrome();
  g.restore();
}

/* the terminal: what you type in the page's own text box, echoed here */
function termBody(t, k, term) {
  g.fillStyle = '#0d0f12'; g.fillRect(0, 0, 1024, 590);
  g.font = `500 19px ${MONO}`;
  const rows = [...term.lines, { cmd: term.input, live: true }].slice(-20);
  rows.forEach((l, i) => {
    const y = 36 + i * 27;
    if ('cmd' in l) {
      g.fillStyle = '#7fe0a0'; g.fillText('rhea@desk', 20, y); let x = 20 + g.measureText('rhea@desk ').width;
      g.fillStyle = '#6bdfff'; g.fillText('~ %', x, y); x += g.measureText('~ % ').width;
      g.fillStyle = '#f1efea'; g.fillText(l.cmd, x, y); x += g.measureText(l.cmd).width;
      if (l.live && Math.floor(t * 2) % 2 === 0) g.fillRect(x + 2, y - 17, 11, 21);
    } else { g.fillStyle = l.c || '#c9ccd3'; g.fillText(l.text, 20, y); }
  });
}

/* the résumé, as a page in a PDF viewer (the real PDF is the download beside it) */
function resumeBody() {
  const R = window.PORTFOLIO && window.PORTFOLIO.RESUME;
  g.fillStyle = '#3a3c42'; g.fillRect(0, 0, 1024, 590);
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20; g.fillStyle = '#fff'; g.fillRect(232, 18, 560, 760); g.restore();
  if (!R) return;
  let y = 64; const x = 264, line = (txt, font, c, dy) => { g.font = font; g.fillStyle = c; g.fillText(txt, x, y); y += dy; };
  line(R.name, `800 30px ${SANS}`, '#18171b', 24);
  line(`${R.role} · ${R.location} · ${R.contact.email}`, `500 12px ${SANS}`, '#625d55', 26);
  g.fillStyle = '#d0191f'; g.fillRect(x, y - 14, 496, 2);
  line('EXPERIENCE', `800 12px ${SANS}`, '#d0191f', 20);
  for (const e of R.experience) {
    line(`${e.org} — ${e.role}`, `700 13px ${SANS}`, '#18171b', 17);
    for (const p of (e.points || []).slice(0, 2)) line('· ' + (p.length > 86 ? p.slice(0, 84) + '…' : p), `400 10.5px ${SANS}`, '#3d3a35', 15);
    y += 6;
  }
  line('EDUCATION', `800 12px ${SANS}`, '#d0191f', 20);
  for (const e of [R.education.college, R.education.junior, R.education.school]) line(`${e.name} — ${e.course} · ${e.score.split(' — ')[0]}`, `500 11.5px ${SANS}`, '#18171b', 17);
  y += 6; line('SKILLS', `800 12px ${SANS}`, '#d0191f', 20);
  for (const [k2, v] of Object.entries(R.skills).slice(0, 4)) line(`${k2}: ${v.length > 80 ? v.slice(0, 78) + '…' : v}`, `400 10.5px ${SANS}`, '#3d3a35', 15);
}

function readmeBody() {
  const R = window.PORTFOLIO && window.PORTFOLIO.RESUME;
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, 1024, 590);
  const lines = ['# README', '', "Hi, I'm Rhea.", 'AI Engineer at Tata Consultancy Services, in Mumbai.', '',
    ...(R ? wrap(R.tagline, 64) : []), '', 'Most things on this desk open up.', 'Try the duck. Esc steps back.'];
  g.font = `500 21px ${MONO}`;
  lines.forEach((l, i) => { g.fillStyle = l.startsWith('#') ? '#d0191f' : '#2a2c31'; g.fillText(l, 40, 52 + i * 34); });
}
const wrap = (s, n) => s.split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);

/** The desktop, or one app open on it. view: { app, t, k, hover, term }. */
export function drawDesk(view) {
  const m = mumbai(), app = view.app;
  const tick = 'desk|' + (app || '') + '|' + (app ? Math.floor(view.t * (RATE[app] || 2)) + '|' + Math.round(view.k * 80) : view.hover || '') + '|' + (view.term ? view.term.ver : '') + '|' + m.time;
  if (tick === last) return;
  last = tick;
  if (!app) drawDesktop(view, m);
  else if (WINDOWS[app]) window_(WINDOWS[app][0], WINDOWS[app][1], view.t, view.k, null);
  else if (app === 'term') window_('rhea — zsh', t => termBody(t, 0, view.term), view.t, view.k, null);
  else if (app === 'resume') window_('Résumé.pdf', resumeBody, view.t, view.k, null);
  else window_('README.txt', readmeBody, view.t, view.k, null);
  screenTex.needsUpdate = true;
}
/** What's at a point on the screen (u, v from the 3D screen's surface): an app's icon, or with an app open, its close button, the window, or outside it. */
export function deskHit(u, v, app) {
  const x = u * 2048, y = (1 - v) * 860;
  if (app) {
    if (Math.hypot(x - (WIN.x + 28), y - (WIN.y + 25)) < 24) return 'close';
    return x > WIN.x && x < WIN.x + WIN.w && y > WIN.y && y < WIN.y + WIN.h ? 'window' : 'outside';
  }
  for (let i = 0; i < APPS.length; i++) { const [ix, iy] = iconAt(i); if (x > ix - 30 && x < ix + ICON + 30 && y > iy - 14 && y < iy + ICON + 58) return APPS[i].id; }
  return null;
}
