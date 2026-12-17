/* Take a seat: the desk at the end of the drive, explorable.
   Everything you can point at gets a detection box (label and score), the way the drive marks potholes, cows and
   people; click it and the camera flies to it and a card beside the scene says what it stands for. The ultrawide
   becomes a desktop: an icon per project, a terminal and the résumé. Esc steps back: object, desk, page.
   The cards are page text (readable by screen readers, selectable, linkable); the 3D is the way in, not the only way. */
import * as THREE from 'three';
import { APPS, drawDesk, deskHit, drawScreen } from './screen.js?v=76';
import { mumbai } from './mumbai.js?v=76';
import { sound } from './sound.js?v=76';

const R = window.PORTFOLIO && window.PORTFOLIO.RESUME;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = t => t * t * (3 - 2 * t);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const TOP = 10.76;   // the desk's surface (room.js)
export const SEAT_T = 0.8;   // where the drive waits while you sit at the desk: the room at night, before the attack

/* ---------- what's on the desk: centre, size, which way the camera looks at it from ---------- */
const SPOTS = [
  { id: 'monitor', name: 'Ultrawide monitor', label: 'ultrawide_monitor', score: 0.99, c: [12.95, 11.2, 329], s: [0.08, 0.4, 0.88], dir: [-1, 0.02, 0], margin: 1.04 },
  { id: 'window', name: 'Window', label: 'window', score: 0.9, c: [13.03, 11.84, 329], s: [0.04, 0.68, 1.75], dir: [-1, -0.06, 0], margin: 1.06 },
  { id: 'sticky', name: 'Sticky notes', label: 'sticky_note', score: 0.88, c: [12.955, 11.03, 329.33], s: [0.02, 0.09, 0.17], dir: [-1, 0.12, -0.1] },
  { id: 'f1', name: 'F1 model car', label: 'f1_model_car', score: 0.97, c: [12.94, TOP + 0.026, 329.2], s: [0.1, 0.055, 0.26], dir: [-1, 0.75, -0.2] },
  { id: 'duck', name: 'Rubber duck', label: 'rubber_duck', score: 0.98, c: [12.85, TOP + 0.04, 328.76], s: [0.09, 0.085, 0.08], dir: [-1, 0.6, 0.15] },
  { id: 'pi', name: 'Raspberry Pi', label: 'raspberry_pi', score: 0.94, c: [12.71, TOP + 0.014, 329.11], s: [0.13, 0.034, 0.13], dir: [-1, 0.95, -0.1] },
  { id: 'mug', name: '200 OK mug', label: 'coffee_mug', score: 0.92, c: [12.7, TOP + 0.05, 329.36], s: [0.1, 0.1, 0.11], dir: [-1, 0.55, -0.1] },
  { id: 'phone', name: 'Phone', label: 'phone', score: 0.95, c: [12.79, TOP + 0.08, 329.68], s: [0.06, 0.16, 0.09], dir: [-0.45, 0.55, -0.7] },   // from the left: the bottle is in front of it
  { id: 'notebook', name: 'Notebook', label: 'notebook', score: 0.91, c: [12.62, TOP + 0.018, 328.52], s: [0.24, 0.036, 0.36], dir: [-1, 1.1, 0.15] },
  { id: 'pinboard', name: 'Pinboard', label: 'pinboard', score: 0.93, c: [12.42, 11.82, 327.26], s: [1.26, 0.56, 0.04], dir: [-0.12, 0, 1], margin: 1.1 },
  { id: 'shelf', name: 'Trophy shelf', label: 'trophy_shelf', score: 0.96, c: [12.62, 11.72, 330.62], s: [0.86, 0.56, 0.2], dir: [-0.12, 0, -1], margin: 1.12 },
];
for (const s of SPOTS) { s.c = V(...s.c); s.s = V(...s.s); s.dir = V(...s.dir).normalize(); }
// the same things in the room modelled in Blender (roomkit.js), from its objects' bounds; the sticky note is on the pinboard there
const KIT_SPOTS = {
  monitor: { c: [12.952, 11.079, 329], s: [0.06, 0.36, 0.81] },
  window: { c: [13.2, 11.71, 329], s: [0.06, 0.92, 1.75] },
  sticky: { c: [12.566, 11.71, 327.24], s: [0.085, 0.085, 0.012], dir: [-0.15, 0.05, 1] },
  f1: { c: [12.935, 10.781, 329.207], s: [0.09, 0.05, 0.25] },
  duck: { c: [12.835, 10.804, 328.97], s: [0.11, 0.09, 0.1] },
  pi: { c: [12.703, 10.768, 329.122], s: [0.11, 0.035, 0.11] },
  mug: { c: [12.695, 10.807, 329.362], s: [0.085, 0.1, 0.11] },
  phone: { c: [12.787, 10.835, 329.68], s: [0.085, 0.15, 0.08] },
  notebook: { c: [12.61, 10.775, 328.45], s: [0.26, 0.03, 0.36] },
  pinboard: { c: [12.415, 11.82, 327.234], s: [1.0, 0.65, 0.03] },
  shelf: { c: [12.615, 11.81, 330.637], s: [0.86, 0.76, 0.29] },
};
/** The Blender room has taken over: move every box to its object there. */
export function useKitSpots() {
  for (const s of SPOTS) { const k = KIT_SPOTS[s.id]; if (!k) continue; s.c.set(...k.c); s.s.set(...k.s); if (k.dir) s.dir.set(...k.dir).normalize(); }
}
const byId = id => SPOTS.find(s => s.id === id);

/* ---------- the cards: what each thing stands for, from the shared portfolio data ---------- */
const ic = n => (window.TECH_ICON ? window.TECH_ICON(n) : '');
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>';
const out = (url, label, icon = 'Website') => `<a class="lnk" href="${esc(url)}" target="_blank" rel="noopener">${ic(icon)}${esc(label)}</a>`;
const story = id => R.stories.find(s => s.id === id);
function acts(o) {
  const L = o.links && R[o.links]; let h = '';
  if (o.tryIt) h += `<button type="button" class="try" data-open="playground">${PLAY}Try it live</button>`;
  if (L) h += [['npm', L.npm], ['PyPI', L.pypi], ['VS Code', L.vscode], ['GitHub', L.github]].filter(x => x[1]).map(([n, u]) => out(u, n, n)).join('');
  if (o.caseStudy) h += `<a class="lnk" href="chub-guard.html">${ic('Website')}Case study</a>`;
  if (o.repo) h += out(`https://github.com/${R.github.user}/${o.repo}`, 'Code on GitHub', 'GitHub');
  for (const m of o.more || []) h += out(m.url, m.label, m.icon || 'Website');
  return h ? `<div class="card-acts">${h}</div>` : '';
}
const chips = list => list && list.length ? `<div class="chips">${list.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : '';
const stack = list => list && list.length ? `<div class="stack">${list.map(n => `<span>${ic(n)}${esc(n)}</span>`).join('')}</div>` : '';
const head = (kicker, title) => `<p class="dk">${esc(kicker)}</p><h2 tabindex="-1">${esc(title)}</h2>`;
const storyCard = (s, kicker, title) => head(kicker || s.tag, title || s.title) + `<p>${esc(s.text)}</p>${chips(s.chips)}${stack(s.stack)}${acts(s)}`;
const list = items => `<ul class="dl">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
const proofOf = a => (R.proof || []).find(x => a.includes(x.match));
const APP_STORY = { rag: 'rag', code: 'chub-guard', agent: 'brand-agent', builder: 'agent-kit', logs: 'logs' };

const CARDS = {
  monitor: () => head('ultrawide_monitor', 'What’s on my screen') + '<p>The work I do now, running. Click an icon on the screen, or open one here.</p>' +
    `<div class="desk-apps">${APPS.map(a => `<button type="button" data-app="${a.id}">${esc(a.name)}</button>`).join('')}</div>`,
  window: () => {
    const m = mumbai();
    const out = { night: 'it’s dark out', sunset: 'the sun is low over the bay', day: 'it’s daytime out there' }[m.sky];
    return head('window', 'Mumbai, right now') + `<p>It’s <b>${esc(m.time)}</b> in Mumbai, ${esc(m.date)}. The desk keeps Mumbai hours: the screen and the phone show the time here, and through the window ${out}.</p>` +
      '<p>The view is the one I’d like one day: the Queen’s Necklace, Marine Drive’s lights along the bay.</p>' + (m.monsoon ? '<p>It’s monsoon season, so it’s raining on the glass.</p>' : '') +
      '<p class="dm">Rendered in Blender from real buildings and coastline. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p>';
  },
  sticky: () => {
    const n = R.now || { items: [] };
    return head('sticky_note', 'Now') + list(n.items.map(esc)) + (n.updated ? `<p class="dm">Updated ${esc(n.updated)}.</p>` : '');
  },
  f1: () => head('f1_model_car', 'Why this site is a drive') + '<p>There’s a race helmet on the shelf and a LIGHTS OUT print on the wall. So the site is a drive: it starts on a street, with potholes and cattle, and ends here at my desk, with LLM systems and agents.</p>' +
    '<div class="card-acts"><button type="button" class="try" data-replay>' + PLAY + 'Replay the drive</button></div>',
  duck: () => storyCard(story('chub-guard'), 'rubber_duck', 'Rubber-duck debugging, automated'),
  pi: () => storyCard(story('roadhawk'), 'raspberry_pi'),
  mug: () => {
    const total = (document.getElementById('gh-total') || {}).textContent || '';
    return head('coffee_mug', '200 OK') + (/\d/.test(total) ? `<p><b>${esc(total)}</b> contributions on GitHub in the last year.</p>` : '<p>What I’ve been pushing lately.</p>') +
      list(R.github.featured.map(r => out(`https://github.com/${R.github.user}/${r}`, r, 'GitHub'))) + `<div class="card-acts">${out(R.contact.github, R.contact.githubLabel, 'GitHub')}</div>`;
  },
  phone: () => {
    const C = R.contact;
    return head('phone', 'Get in touch') + '<p>Email is quickest. I’m open to AI/ML engineering roles and interesting collaborations.</p>' +
      `<div class="card-acts"><a class="try" href="mailto:${esc(C.email)}">${esc(C.email)}</a><button type="button" class="lnk" data-copy="${esc(C.email)}">${ic('Website')}Copy address</button>` +
      `${out(C.linkedin, 'LinkedIn', 'LinkedIn')}${out(C.github, 'GitHub', 'GitHub')}<a class="lnk" href="${esc(C.resume)}" download="Rhea-Laloo-Resume.pdf">${ic('Website')}Résumé PDF</a></div>`;
  },
  notebook: () => {
    const p = story('patterns'), certs = R.achievements.filter(a => /certif|badge/i.test(a));
    return head('notebook', 'Research and certificates') + `<p>${esc(p.text)}</p>${chips(p.chips)}${acts(p)}<h3>Certificates</h3>` +
      list(certs.map(a => { const pr = proofOf(a); return esc(a.replace(/\.$/, '')) + (pr ? ' ' + out(pr.url, pr.label, 'Certificate') : ''); }));
  },
  pinboard: () => {
    const E = R.education;
    return head('pinboard', 'Where I learned to look') + list([E.college, E.junior, E.school].map(e => `<b>${esc(e.name)}</b><br>${esc(e.course)} · ${esc(e.score)}`)) +
      '<h3>On campus</h3>' + list((R.campus || []).map(c => `<b>${esc(c.role)}</b>, ${esc(c.when)}${c.text ? '. ' + esc(c.text) : ''}${c.url ? ' ' + out(c.url, 'Website') : ''}`));
  },
  shelf: () => {
    const ciia = R.achievements.find(a => /CiiA/.test(a)), pr = ciia && proofOf(ciia);
    return head('trophy_shelf', 'Awards') + list([
      `<b>CiiA Top 80 of 695 teams</b>, in 2024 and again in 2025, for RoadHawk${pr ? ' ' + out(pr.url, pr.label, 'Certificate') : ''}`,
      '<b>1st rank in college</b>: B.Tech IT at K. J. Somaiya Institute of Technology, CGPA 9.95',
      '<b>1st place, CodeCheck</b>, the IETE-KJSIT coding competition',
      '<b>State-level finalist, Avishkar 2024</b>, with research on cattle management',
      '<b>Mentor at the IndiaAI Impact Summit</b>, among 150+ students mentored across India']);
  },
};
const APP_CARDS = {
  term: () => head('Terminal', 'Ask the desk') + '<p>Type a command. Try <code>help</code>, <code>whoami</code> or <code>ls projects</code>.</p>' +
    '<form class="desk-term" autocomplete="off"><label for="desk-cmd">Command</label><div><span aria-hidden="true">~ %</span><input id="desk-cmd" name="cmd" autocapitalize="off" spellcheck="false" enterkeyhint="send"></div></form><p class="sr" role="status" id="desk-term-out"></p>',
  resume: () => head('Résumé.pdf', 'One page, as a PDF') + '<p>Experience, projects, education and skills.</p>' +
    `<div class="card-acts"><a class="try" href="${esc(R.contact.resume)}" download="Rhea-Laloo-Resume.pdf">${PLAY}Download résumé</a><button type="button" class="lnk" data-open="quick">${ic('Website')}Quick view</button></div>`,
  readme: () => head('README.txt', 'Hi, I’m Rhea.') + `<p>AI Engineer at Tata Consultancy Services, in Mumbai. ${esc(R.tagline)}</p><p>Most things on this desk open up. Esc steps back.</p>`,
};
const appCard = id => '<button type="button" class="desk-up" data-apps>← All apps</button>' + (APP_STORY[id] ? storyCard(story(APP_STORY[id])) : APP_CARDS[id]());

/* ---------- the terminal ---------- */
const term = { lines: [], input: '', ver: 0 };
const say = (text, c) => term.lines.push({ text, c });
say(`Last login: ${mumbai().short} on ttys001`, '#8b8e96'); say('Type help to see what’s here.', '#8b8e96');
const PROJECTS = { 'legal-assistant': 'rag', 'chub-guard': 'code', 'brand-agent': 'agent', 'agent-builder': 'builder', 'log-anomaly': 'logs' };
function run(cmd, openApp) {
  const c = cmd.trim(), [w, ...rest] = c.split(/\s+/), arg = rest.join(' ');
  term.lines.push({ cmd: c });
  if (!c) return;
  const C = R.contact;
  if (w === 'help') say('whoami · ls · ls projects · cat now.txt · open <project> · resume · contact · date · clear · exit');
  else if (w === 'whoami') say('rhea laloo · ai engineer, tata consultancy services · mumbai');
  else if (w === 'ls' && /^projects\/?$/.test(arg)) { say(Object.keys(PROJECTS).join('   ')); say('roadhawk   cattle-app   adhd-detection', '#8b8e96'); }
  else if (w === 'ls') say('projects/   now.txt   contact.txt   resume.pdf');
  else if (w === 'cat' && /now/.test(arg)) for (const x of (R.now || { items: [] }).items) say('· ' + x);
  else if ((w === 'cat' && /contact/.test(arg)) || w === 'contact') { say(C.email); say(C.githubLabel); say('linkedin.com' + C.linkedinLabel); }
  else if (w === 'open' && PROJECTS[arg.replace(/\/$/, '')]) { say('opening ' + arg + '…', '#7fe0a0'); setTimeout(() => openApp(PROJECTS[arg.replace(/\/$/, '')]), 500); }
  else if (w === 'open') say(arg ? `open: ${arg}: not found. Try ls projects` : 'usage: open <project>');
  else if (w === 'resume' || (w === 'open' && /resume/.test(arg))) { say('opening resume.pdf…', '#7fe0a0'); setTimeout(() => openApp('resume'), 500); }
  else if (w === 'date') { const m = mumbai(); say(`${m.date}, ${m.time} IST`); }
  else if (w === 'clear') term.lines = [];
  else if (w === 'exit') setTimeout(() => openApp(null), 300);
  else if (w === 'sudo') say('rhea is not in the sudoers file. This incident will be reported.', '#ffcc33');
  else say(`zsh: command not found: ${w}`, '#ff6b74');
  if (term.lines.length > 60) term.lines = term.lines.slice(-60);
}

/* ---------- the explorer ---------- */
export function createExplore({ camera, canvas, detLayer, screenMesh, getTarget, snap, restoreView }) {
  const html = document.documentElement;
  const frame = canvas.parentElement;   // the stage: the canvas shrinks to the visible part while the page is pinch-zoomed, the stage never does
  let active = false, ready = false, holding = false, mode = null, focusId = null, app = null, appT0 = 0, unlocked = false;
  let blendOut = 0, scanUntil = 0, now = 0, hover = null, screenHover = null;
  let yaw = 0, yawT = 0, pitch = 0, pitchT = 0, offX = 0, offY = 0;
  let px = -1, py = -1, downX = 0, downY = 0, lastX = 0, dragged = false;
  const cur = { pos: V(0, 0, 0), look: V(0, 0, 0), fov: 60 }, tgt = { pos: V(0, 0, 0), look: V(0, 0, 0), fov: 60 };

  /* the page side: the card, the bar, a list of the objects for the keyboard, the cut to black */
  const ui = document.createElement('div');
  ui.className = 'desk-ui'; ui.hidden = true;
  ui.innerHTML = `
    <aside class="desk-panel" aria-label="About this object"><button type="button" class="x desk-x" aria-label="Step back"><svg class="ui" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button><div class="desk-body"></div></aside>
    <div class="desk-bar" role="toolbar" aria-label="At my desk">
      <button type="button" class="desk-back">← <span>Back</span></button>
      <span class="desk-where" aria-live="polite">My desk</span>
      <span class="desk-clock" title="Mumbai time"></span>
      <button type="button" class="desk-snd" aria-pressed="false" aria-label="Sound" title="Sound (M)"><svg class="ui" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path class="on" d="M16 9a5 5 0 0 1 0 6"/><path class="on" d="M19.4 18.4a9 9 0 0 0 0-12.8"/><path class="off" d="m22 9-6 6"/><path class="off" d="m16 9 6 6"/></svg></button>
      <button type="button" class="desk-q" aria-expanded="false" aria-controls="desk-help" aria-label="How this works">?</button>
    </div>
    <div class="desk-help" id="desk-help" role="note">${touch ? '<span><b>Drag</b> to look around</span><span><b>Tap</b> anything to fly to it</span>' : '<span><b>Move</b> to look around</span><span><b>Click</b> anything to fly to it</span>'}<span><b>Esc</b> or <b>Back</b> steps back: object, desk, page</span>${touch ? '' : '<span><b>M</b> sound on or off</span>'}</div>
    <nav class="desk-objs" aria-label="Things on the desk"><ul>${SPOTS.map(s => `<li><button type="button" data-spot="${s.id}">${esc(s.name)}</button></li>`).join('')}</ul></nav>`;
  document.body.append(ui);
  const panel = ui.querySelector('.desk-panel'), body = ui.querySelector('.desk-body'), where = ui.querySelector('.desk-where'), clockEl = ui.querySelector('.desk-clock');
  const help = ui.querySelector('.desk-help'), q = ui.querySelector('.desk-q');
  const snd = ui.querySelector('.desk-snd'), showSnd = () => snd.setAttribute('aria-pressed', String(sound.on));
  addEventListener('soundchange', showSnd);
  const cutEl = document.createElement('div'); cutEl.className = 'desk-cut'; document.body.append(cutEl);
  const seat = document.createElement('button');
  seat.type = 'button'; seat.className = 'seat'; seat.dataset.seat = ''; seat.innerHTML = 'Take a seat at my desk <kbd>E</kbd>';
  document.body.append(seat);

  // a box per object, in the same layer as the drive's detection boxes
  for (const s of SPOTS) {
    s.el = document.createElement('div'); s.el.className = 'box desk';
    s.el.innerHTML = `<i></i><span>${s.label} <b>${s.score.toFixed(2)}</b></span>`;
    detLayer.append(s.el); s.rect = null; s.shown = false;
  }

  function cut(mid) {
    if (reduced) { mid(); return; }
    cutEl.classList.add('on');
    setTimeout(() => { mid(); requestAnimationFrame(() => requestAnimationFrame(() => cutEl.classList.remove('on'))); }, 260);
  }
  let helpTimer = 0;
  function showHelp(on, ms) {
    help.classList.toggle('on', on); q.setAttribute('aria-expanded', String(on));
    clearTimeout(helpTimer); if (on && ms) helpTimer = setTimeout(() => showHelp(false), ms);
  }

  function enter() {
    if (active && !blendOut) return;
    const near = Math.abs(getTarget() - SEAT_T) < 0.22 && !reduced;
    active = true; blendOut = 0; mode = 'overview'; focusId = null; app = null; yawT = yaw = pitch = pitchT = 0;
    offX = 0; offY = frame.clientWidth / frame.clientHeight < 0.9 ? frame.clientHeight * 0.16 : 0;   // where main.js's framing left it
    html.classList.add('exploring'); ui.hidden = false; panel.classList.remove('on'); where.textContent = 'My desk';
    tick();
    const begin = () => { ready = true; holding = true; scanUntil = now + 2.4; };
    if (near) { cur.pos.copy(camera.position); camera.getWorldDirection(cur.look); cur.look.multiplyScalar(1.5).add(camera.position); cur.fov = camera.fov; begin(); }
    else { ready = false; cut(() => { begin(); snapCam = true; }); }
    showHelp(true, 6000);
    if (!touch) ui.querySelector('.desk-back').focus({ preventScroll: true });
  }
  let snapCam = false;
  function exit(after) {
    if (!active) return;
    mode = null; focusId = null; app = null; hover = null; screenHover = null;
    html.classList.remove('exploring', 'desk-hot'); ui.hidden = true; panel.classList.remove('on'); showHelp(false);
    for (const s of SPOTS) if (s.shown) { s.shown = false; s.el.classList.remove('on', 'dim'); }
    const far = reduced || after || Math.abs(getTarget() - SEAT_T) > 0.22;
    if (far) cut(() => { active = false; ready = false; holding = false; after && after(); snap(); restoreView(); });
    else { holding = false; blendOut = 1; }
  }
  function back() {
    sound.out();
    if (app) openApp(null);
    else if (mode === 'focus') toOverview();
    else exit();
  }
  function toOverview() {
    mode = 'overview'; focusId = null; panel.classList.remove('on'); where.textContent = 'My desk';
  }
  function focus(id, kb) {
    const s = byId(id); if (!s) return;
    mode = 'focus'; focusId = id; hover = null; showHelp(false); sound.in();
    if (id === 'monitor') unlocked = true;
    body.innerHTML = id === 'monitor' && app ? appCard(app) : CARDS[id]();
    panel.classList.add('on'); body.scrollTop = 0; where.textContent = s.name;
    wire();
    if (kb) body.querySelector('h2').focus({ preventScroll: true });
  }
  function openApp(id) {
    if (focusId !== 'monitor') focus('monitor');
    app = id; appT0 = now;
    body.innerHTML = id ? appCard(id) : CARDS.monitor(); body.scrollTop = 0;
    where.textContent = id ? (APPS.find(a => a.id === id) || {}).name : byId('monitor').name;
    wire();
    if (id === 'term') { const i = body.querySelector('#desk-cmd'); i.value = term.input; i.focus({ preventScroll: true }); }
  }
  function wire() {
    const f = body.querySelector('.desk-term');
    if (!f) return;
    const i = f.querySelector('input'), o = body.querySelector('#desk-term-out');
    i.addEventListener('input', () => { term.input = i.value; term.ver++; sound.key(); });
    f.addEventListener('submit', e => {
      e.preventDefault(); const n = term.lines.length;
      run(i.value, openApp); i.value = ''; term.input = ''; term.ver++;
      o.textContent = term.lines.slice(n + 1).map(l => l.text).join('. ');
    });
  }

  /* clicks and keys */
  ui.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const kb = e.detail === 0;
    if (t.matches('.desk-back, .desk-x')) back();
    else if (t.matches('.desk-snd')) sound.toggle();
    else if (t.matches('.desk-q')) showHelp(!help.classList.contains('on'));
    else if (t.dataset.spot) focus(t.dataset.spot, kb);
    else if (t.dataset.app) openApp(t.dataset.app);
    else if ('apps' in t.dataset) openApp(null);
    else if ('replay' in t.dataset) exit(() => scrollTo({ top: 0, behavior: 'instant' }));
    else if (t.dataset.copy) navigator.clipboard?.writeText(t.dataset.copy).then(() => { t.lastChild.textContent = 'Copied'; }, () => {});
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-seat]')) { e.preventDefault(); enter(); } });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    const typing = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
    if (!active || blendOut) { if (e.key.toLowerCase() === 'e' && !typing(e.target) && !html.classList.contains('no-3d')) { e.preventDefault(); enter(); } return; }
    if (e.key === 'Escape') { e.preventDefault(); back(); }
    else if (app === 'term' && !typing(e.target) && e.key.length === 1) body.querySelector('#desk-cmd')?.focus();
  });

  /* pointing: look around, hover, click */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointermove', e => {
    if (!active) return;
    const r = frame.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top;
    if (touch || e.pointerType === 'touch') {
      if (e.buttons) { if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 8) dragged = true; yawT = clamp(yawT - (e.clientX - lastX) * 0.005, -0.6, 0.6); lastX = e.clientX; }
    } else { yawT = (px / r.width - 0.5) * 1.05; pitchT = -(py / r.height - 0.5) * 0.3; }
  });
  canvas.addEventListener('pointerdown', e => { downX = lastX = e.clientX; downY = e.clientY; dragged = false; const r = frame.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
  canvas.addEventListener('pointerleave', () => { if (!touch) { px = py = -1; } });
  canvas.addEventListener('click', () => {
    if (!active || !ready || dragged) return;
    if (focusId === 'monitor') {
      const h = screenAt();
      if (h) { if (h === 'close' || h === 'outside') openApp(null); else if (h !== 'window') openApp(h); return; }
    }
    const s = spotAt();
    if (s) focus(s.id); else if (mode === 'focus') toOverview();
  });
  function screenAt() {
    if (px < 0) return null;
    ndc.set(px / frame.clientWidth * 2 - 1, -(py / frame.clientHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(typeof screenMesh === 'function' ? screenMesh() : screenMesh)[0];
    return hit && hit.uv ? deskHit(hit.uv.x, hit.uv.y, app) : null;
  }
  function spotAt() {
    if (px < 0) return null;
    let best = null, area = Infinity;
    for (const s of SPOTS) {
      const r = s.rect; if (!r || s.id === focusId) continue;
      if (px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3]) { const a = (r[2] - r[0]) * (r[3] - r[1]); if (a < area) { area = a; best = s; } }
    }
    return best;
  }

  /* the camera */
  function overviewPose(aspect) {
    const tall = aspect < 0.9;
    tgt.pos.set(tall ? 11.2 : 11.62, 11.44, 329);
    const L = V(12.95, 11.1, 329).sub(tgt.pos).applyAxisAngle(UP, -yaw); L.y += pitch;
    tgt.look.copy(tgt.pos).add(L); tgt.fov = tall ? 76 : 60;
  }
  const _f = V(0, 0, 0), _r = V(0, 0, 0), _u = V(0, 0, 0), _h = V(0, 0, 0);
  function focusPose(s, aspect, fx, fy) {
    const fov = aspect < 0.9 ? 62 : 42, tanV = Math.tan(fov * Math.PI / 360);
    _f.copy(s.dir).negate(); _r.crossVectors(_f, UP).normalize(); _u.crossVectors(_r, _f);
    _h.copy(s.s).multiplyScalar(0.5);
    const ext = a => Math.abs(_h.x * a.x) + Math.abs(_h.y * a.y) + Math.abs(_h.z * a.z);
    const d = Math.max(s.margin ? 0.3 : 0.5, Math.max(ext(_r) / (tanV * aspect * fx), ext(_u) / (tanV * fy)) * (s.margin || 2.6) + ext(_f));   // small things are shown with some desk round them
    tgt.look.copy(s.c).addScaledVector(_r, yaw * 0.03 * d).addScaledVector(_u, pitch * 0.05 * d);
    tgt.pos.copy(s.c).addScaledVector(s.dir, d); tgt.fov = fov;
  }
  const _sp = V(0, 0, 0), _sl = V(0, 0, 0);
  function place(dt) {
    if (!active || !ready) return;
    const w = frame.clientWidth, h = frame.clientHeight, aspect = w / h, phone = w <= 760;
    const panelOn = mode === 'focus', pw = Math.min(420, w * 0.42) + 24;
    const fx = panelOn && !phone ? (w - pw) / w : 1, fy = panelOn && phone ? 0.48 : 1;
    const k = reduced || snapCam ? 1 : 1 - Math.exp(-dt * 3.4), kl = reduced ? 1 : 1 - Math.exp(-dt * 5);
    yaw += (yawT * (mode === 'overview' ? 1 : 0.25) - yaw) * kl; pitch += (pitchT * (mode === 'overview' ? 1 : 0.25) - pitch) * kl;
    if (mode === 'focus') focusPose(byId(focusId), aspect, fx, fy); else overviewPose(aspect);
    cur.pos.lerp(tgt.pos, k); cur.look.lerp(tgt.look, k); cur.fov += (tgt.fov - cur.fov) * k; snapCam = false;
    offX += ((panelOn && !phone ? pw / 2 : 0) - offX) * k; offY += ((panelOn && phone ? h * 0.26 : 0) - offY) * k;
    if (blendOut > 0) {
      // standing up: from the seat back into the drive's own shot, which main.js has just placed
      blendOut = Math.max(0, blendOut - dt / 0.9);
      const b = sstep(blendOut);
      _sp.copy(camera.position); camera.getWorldDirection(_sl); _sl.multiplyScalar(1.5).add(_sp);
      camera.position.lerpVectors(_sp, cur.pos, b); camera.lookAt(_sl.lerp(cur.look, b));
      camera.fov += (cur.fov - camera.fov) * b;
      const base = aspect < 0.9 ? h * 0.16 : 0;
      camera.setViewOffset(w, h, offX * b, base + (offY - base) * b, w, h);
      camera.updateMatrixWorld();
      if (!blendOut) { active = false; ready = false; restoreView(); }
      return;
    }
    camera.position.copy(cur.pos); camera.lookAt(cur.look); camera.fov = cur.fov;
    camera.setViewOffset(w, h, offX, offY, w, h);   // also updates the projection
    camera.updateMatrixWorld();   // lookAt left the world matrix half-updated (new position, last rotation); the boxes project through it
  }

  /* the boxes: hovered objects, a quick scan of everything as you sit down, and on touch screens all of them, dimmed */
  const corners = [...Array(8)].map(() => V(0, 0, 0));
  function boxes(w, h) {
    if (!active || !ready || blendOut) return;
    const scanning = now < scanUntil && mode === 'overview';
    if (focusId === 'monitor') { const sh = screenAt(); if (sh !== screenHover) screenHover = sh; }
    for (const s of SPOTS) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, behind = false;
      for (let k = 0; k < 8; k++) {
        const c = corners[k].set(s.c.x + (k & 1 ? 0.5 : -0.5) * s.s.x, s.c.y + (k & 2 ? 0.5 : -0.5) * s.s.y, s.c.z + (k & 4 ? 0.5 : -0.5) * s.s.z).project(camera);
        if (c.z > 1) behind = true;
        x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y);
      }
      const L = (x0 + 1) / 2 * w, Rr = (x1 + 1) / 2 * w, T = (1 - y1) / 2 * h, B = (1 - y0) / 2 * h;
      const onScreen = !behind && Rr > 0 && L < w && B > 0 && T < h && (Rr - L) < w * 1.2;
      s.rect = onScreen ? [L, T, Rr, B] : null;
    }
    hover = focusId === 'monitor' && screenHover ? null : spotAt();
    html.classList.toggle('desk-hot', !!(hover || (screenHover && screenHover !== 'window')));
    SPOTS.forEach((s, i) => {
      const dim = (touch && mode === 'overview') || scanning, show = !!s.rect && s.id !== focusId && (s === hover || dim);
      if (show) {
        const [L, T, Rr, B] = s.rect;
        s.el.style.transform = `translate(${L.toFixed(1)}px, ${T.toFixed(1)}px)`;
        s.el.style.width = `${Math.max(16, Rr - L).toFixed(1)}px`; s.el.style.height = `${Math.max(16, B - T).toFixed(1)}px`;
        s.el.style.transitionDelay = scanning && !s.shown ? `${i * 70}ms` : '0ms';
      }
      if (show !== s.shown) { s.shown = show; s.el.classList.toggle('on', show); }
      s.el.classList.toggle('dim', show && dim && s !== hover);
    });
  }

  /* the screen: locked while you look round, a desktop once you've looked at it */
  function screen(time) {
    if (!active || !ready) return false;
    if (!unlocked) { drawScreen('lock', time, 0); return true; }
    const dur = { rag: 9, code: 6, agent: 12, builder: 10, logs: 8 }[app] || 1.2, e = now - appT0;
    drawDesk({ app, t: time, k: app ? Math.min(1, (e % (dur + 3)) / dur) : 0, hover: app ? null : screenHover, term });
    return true;
  }

  function tick() { clockEl.textContent = 'Mumbai ' + mumbai().time; }
  setInterval(() => { if (active) tick(); }, 15000);

  let seatOn = false;
  return {
    get holding() { return holding; },
    get active() { return active; },
    T: SEAT_T,
    /** after main.js has placed its own camera: take over (or blend back) while seated */
    camera(dt) { now += dt; place(dt); },
    screen, boxes,
    /** the "take a seat" button shows while the drive is at the desk */
    seatable(T) { const on = !active && T > 0.765 && T < 0.99; if (on !== seatOn) { seatOn = on; html.classList.toggle('at-desk', on); } },
    enter, exit, focus, openApp, back,
    state: () => ({ active, ready, mode, focus: focusId, app, panel: panel.classList.contains('on'), title: (body.querySelector('h2') || {}).textContent || '', boxes: SPOTS.filter(s => s.shown).map(s => s.el.textContent), rects: Object.fromEntries(SPOTS.map(s => [s.id, s.rect && s.rect.map(Math.round)])) }),
  };
}
