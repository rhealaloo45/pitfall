// End-to-end regression suite (headless Chromium, software WebGL).
// Usage: node tests/e2e.mjs
import { serve, launch } from './harness.mjs';

const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
const { srv, url } = await serve();
const { browser, ctx } = await launch({ width: 960, height: 540 });
const pageErrors = page => { const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); }); return errs; };

try {
  /* ---------- menu ---------- */
  let p = await ctx.newPage(); let errs = pageErrors(p);
  await p.goto(url + '/index.html');
  const links = await p.$$eval('a', as => as.map(a => a.getAttribute('href')));
  check('landing links to the printable page, not the games', links.includes('portfolio.html') && !links.some(h => /mumbai|circuit/.test(h || '')));
  check('landing: résumé and contact on the first screen', await p.$('#hello a[href="assets/rhea-laloo-resume.pdf"]') && await p.$('#hello a[href^="mailto:"]'));
  const land = await p.evaluate(() => ({ stories: document.querySelectorAll('#beats .story:not(.desk)').length, desk: !!document.querySelector('#beats .desk'), roles: document.querySelectorAll('#roles .role').length, stops: document.querySelectorAll('#route .stop').length, tools: document.querySelectorAll('#tools dd span').length }));
  check('landing: stories, experience, education and toolkit render from the shared data (no desk card)', land.stories === 8 && !land.desk && land.roles === 3 && land.stops === 4 && land.tools > 10, JSON.stringify(land));
  const paper = await p.evaluate(() => {
    const card = document.querySelector('.vcard'); card.querySelector('.front .flip').click();
    const turned = card.classList.contains('flipped') && document.activeElement.textContent === 'Turn back'; card.querySelector('.back .flip').click();
    return { badge: (document.querySelector('#role-tcs .idcard') || {}).textContent || '', badges: document.querySelectorAll('.idcard').length, stamp: (document.querySelector('#route .stop.paper .stamp') || {}).textContent || '', links: card.querySelectorAll('.back a').length, turned, back: !card.classList.contains('flipped') };
  });
  const kind = await p.evaluate(() => ({ want: (window.PORTFOLIO.RESUME.kindWords || []).length, hidden: document.getElementById('kind').hidden, shown: document.querySelectorAll('#kind-list figure').length }));
  check('landing: kind words show only when there are real ones in the data', kind.hidden === (kind.want === 0) && kind.shown === kind.want, JSON.stringify(kind));
  check('landing: paper things — an ID badge on the current role only, the degree stamped, a visiting card that turns over', /Rhea Laloo/.test(paper.badge) && /AI Engineer/.test(paper.badge) && /Since December 2025/.test(paper.badge) && paper.badges === 1 && /9\.95/.test(paper.stamp) && paper.links === 3 && paper.turned && paper.back, JSON.stringify(paper));
  // the drive: a scroll-driven 3D scene; line art at the top, then each project's "noticing" drawn as boxes
  const at = (page, p) => page.evaluate(async p => {
    scrollTo({ top: window.__story.yOf(p), behavior: 'instant' });   // p = how far along the drive (the page paces it)
    await new Promise(r => setTimeout(r, 80)); window.__story.snap();
    return { ink: +window.__story.ink().toFixed(2), boxes: window.__story.boxes(), alert: +(getComputedStyle(document.querySelector('.stage')).getPropertyValue('--alert') || 0), ch: (document.querySelector('.rail a.on') || {}).textContent, wide: document.documentElement.scrollWidth > innerWidth };
  }, p);
  await p.waitForFunction(() => window.__story, null, { timeout: 60000 });
  const d0 = await at(p, 0), dH = await at(p, 0.2), dC = await at(p, 0.4), dP = await at(p, 0.56), dR = await at(p, 0.82), dA = await at(p, 0.97);
  check('drive: opens as black-and-white line art, colour by the first project', d0.ink === 1 && dH.ink === 0, `ink ${d0.ink} → ${dH.ink}`);
  check('drive: potholes, cows and people get detection boxes', dH.boxes.includes('pothole') && dC.boxes.some(b => b.startsWith('cow')) && dP.boxes.includes('person'), [dH, dC, dP].map(x => x.boxes.length).join(' · '));
  check('drive: the room has no boxes; the attack turns it red', dR.boxes.length === 0 && dR.alert === 0 && dA.alert > 0.2, `alert ${dR.alert} → ${dA.alert}`);
  check('rail: follows the chapter', /Hello/.test(d0.ch) && /Work/.test(dH.ch), [d0.ch, dH.ch].join(' · '));
  await p.evaluate(async () => { await document.fonts.ready; document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); });
  await p.waitForTimeout(300);
  await p.click('.rail a[href="#contact"]');
  // software WebGL can stall a frame mid-jump, so wait for it to land rather than a fixed delay
  await p.waitForFunction(() => { const t = document.getElementById('contact').getBoundingClientRect().top; return t >= 0 && t < innerHeight * 0.8; }, null, { timeout: 15000 }).catch(() => {});
  const jumped = await p.evaluate(() => ({ top: Math.round(document.getElementById('contact').getBoundingClientRect().top), hash: location.hash, h: innerHeight }));
  check('rail: jumps straight to a chapter', jumped.hash === '#contact' && jumped.top >= 0 && jumped.top < jumped.h * 0.8, JSON.stringify(jumped));
  // act two: the car keeps driving behind the rest of the page (Marine Drive at night), under a readable veil
  const behind = sel => p.evaluate(async sel => {
    const el = document.querySelector(sel); scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.3, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 80)); window.__story.snap();
    return { t: +window.__story.t().toFixed(2), z: Math.round(window.__story.car().z), veil: +document.getElementById('veil').style.opacity };
  }, sel);
  const bE = await behind('#experience'), bC = await behind('#contact');
  check('drive: the car drives on behind Experience, under a veil', bE.t > 1 && bE.veil > 0.6, JSON.stringify(bE));
  check('drive: still on Marine Drive behind Contact', bC.t > bE.t && bC.z > bE.z, JSON.stringify(bC));
  check('landing: no sideways scroll', !d0.wide && !dA.wide);
  check('menu has no errors', errs.length === 0, errs.join('; '));
  await p.close();

  // reduced motion: the scene still follows the scroll, but jumps between shots instead of gliding
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.goto(url + '/index.html');
  await p.waitForFunction(() => window.__story, null, { timeout: 60000 });
  const rm = await at(p, 0.4);
  check('drive: works with reduced motion', rm.boxes.some(b => b.startsWith('cow')), rm.boxes.join(','));
  await p.close();

  /* ---------- the desk: take a seat, fly to things, step back ---------- */
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.goto(url + '/index.html');
  await p.waitForFunction(() => window.__desk, null, { timeout: 60000 });
  check('desk: a way in from the hero', await p.isVisible('#hello [data-seat]'));
  await p.keyboard.press('e');
  // (in software rendering the room's first frame can take seconds: wait for the scan's boxes, not a fixed time)
  await p.waitForFunction(() => window.__desk.state().ready && window.__desk.state().boxes.length >= 6, null, { timeout: 40000 }).catch(() => {});
  let ds = await p.evaluate(() => window.__desk.state());
  const pi = ds.rects.pi;
  const seated = await p.evaluate(r => ({ cls: document.documentElement.classList.contains('exploring'), bar: getComputedStyle(document.querySelector('.bar')).pointerEvents, top: r ? document.elementFromPoint((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)?.id : null }), pi);
  check('desk: E takes a seat; the page steps aside and every object gets a labelled, scored box', seated.cls && seated.bar === 'none' && seated.top === 'scene' && ds.boxes.some(b => /^raspberry_pi 0\.\d\d$/.test(b)) && ds.boxes.length >= 6, JSON.stringify(seated) + ' ' + ds.boxes.join(', '));
  if (pi) await p.mouse.click((pi[0] + pi[2]) / 2, (pi[1] + pi[3]) / 2);
  await p.waitForTimeout(500);
  ds = await p.evaluate(() => window.__desk.state());
  check('desk: clicking the Raspberry Pi flies to it and opens RoadHawk', ds.focus === 'pi' && ds.panel && /Potholes/.test(ds.title), ds.title + ' ' + JSON.stringify(pi) + ' ' + ds.mode);
  await p.evaluate(() => window.__desk.focus('monitor'));
  check('desk: the monitor opens a desktop of apps', (await p.$$('.desk-apps button')).length === 8);
  await p.click('.desk-apps button[data-app="term"]');
  await p.fill('#desk-cmd', 'whoami'); await p.press('#desk-cmd', 'Enter');
  const said = await p.textContent('#desk-term-out');
  check('desk: the terminal answers', /rhea laloo/.test(said), said);
  for (let i = 0; i < 3; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }
  await p.waitForFunction(() => !window.__desk.state().active, null, { timeout: 8000 }).catch(() => {});
  const left = await p.evaluate(() => ({ active: window.__desk.state().active, cls: document.documentElement.classList.contains('exploring'), y: scrollY }));
  check('desk: Esc steps back, object then desk then page', !left.active && !left.cls && left.y === 0, JSON.stringify(left));
  check('desk has no errors', errs.length === 0, errs.join('; '));
  await p.close();

  // no graphics chip (software WebGL, as on search engines' page testers): the plain page, all its text, no 3D
  const plain = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await plain.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  p = await plain.newPage(); errs = pageErrors(p);
  await p.goto(url + '/index.html');
  await p.waitForFunction(() => document.documentElement.classList.contains('no-3d'), null, { timeout: 10000 });
  const pl = await p.evaluate(() => ({ story: !!window.__story, roles: document.querySelectorAll('#roles .role').length, stage: getComputedStyle(document.querySelector('.stage')).display }));
  check('no GPU: plain page with every section, no 3D', !pl.story && pl.roles >= 3 && pl.stage === 'none', JSON.stringify(pl));
  check('no GPU: no errors', errs.length === 0, errs.join('; '));
  await plain.close();

  /* ---------- the extras: quick view, skills → work, command menu, chub-guard playground, GitHub ---------- */
  // GitHub and the docs come from fixed samples, so this doesn't depend on the network
  const days = Array.from({ length: 371 }, (_, i) => ({ date: new Date(Date.UTC(2025, 9, 26 + i)).toISOString().slice(0, 10), level: i % 5, count: i % 5 }));
  await ctx.route('**/api/github', r => r.fulfill({ json: { user: 'rhealaloo45', total: 2039, days } }));
  await ctx.route('https://api.github.com/**', r => r.fulfill({ json: [{ name: 'chub-guard', html_url: 'https://github.com/rhealaloo45/chub-guard', language: 'Python', stargazers_count: 3, pushed_at: '2026-04-30T00:00:00Z' }] }));
  await ctx.route('https://raw.githubusercontent.com/**', r => {
    const u = r.request().url();
    if (u.endsWith('/deprecations.json')) return r.fulfill({ json: { 'openai/package': { patterns: ['openai.ChatCompletion.create', 'text-davinci-003'] } } });
    if (u.includes('/openai/docs/package/python/')) return r.fulfill({ body: '## Usage\n```python\nfrom openai import OpenAI\n```\n- `openai.Completion.create` is deprecated → use `client.responses.create`\n' });
    return r.fulfill({ status: 404, body: '' });
  });
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.goto(url + '/index.html?3d=off');
  await p.waitForFunction(() => document.querySelectorAll('#gh-cal i:not(.pad)').length > 300 && document.querySelector('#github.has-cal'), null, { timeout: 15000 });
  const gh = await p.evaluate(() => ({ total: document.getElementById('gh-total').textContent, repos: document.querySelectorAll('.repo').length, live: (document.querySelector('#gh-repo-chub-guard .repo-meta') || {}).textContent || '' }));
  check('github: contribution graph, total and the chosen repos', gh.total === '2,039' && gh.repos === 6 && /Python/.test(gh.live), JSON.stringify(gh));
  await p.click('.acts [data-open="quick"]');
  const qv = await p.evaluate(() => ({ open: document.getElementById('quick').open, hash: location.hash, roles: document.querySelectorAll('#quick .qv-list li').length, projects: document.querySelectorAll('#quick .qv-proj').length }));
  check('quick view: opens from the top bar, with experience and projects', qv.open && qv.hash === '#quick' && qv.roles >= 3 && qv.projects === 8, JSON.stringify(qv));
  await p.keyboard.press('Escape');
  const closed = await p.waitForFunction(() => !document.getElementById('quick').open && location.hash === '', null, { timeout: 3000 }).then(() => true, () => false);
  check('quick view: closes with Escape and clears the link', closed, await p.evaluate(() => location.hash));
  const used = await p.$$eval('#tools button.used', b => b.map(x => x.dataset.skill));
  check('skills: the ones with work behind them are clickable', used.includes('Random Forest') && used.includes('Python') && used.length >= 8, used.join(', '));
  await p.keyboard.press('Control+k');
  await p.keyboard.type('random forest');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#tools .usage', { timeout: 5000 });
  const usage = await p.$$eval('#tools .usage [data-jump]', b => b.map(x => x.dataset.jump));
  check('command menu: finds a skill and shows where it was used', !(await p.evaluate(() => document.getElementById('palette').open)) && usage.includes('story:cattle'), usage.join(', '));
  await p.click('#work-chub-guard .try');
  await p.click('#playground .pg-run');
  await p.waitForSelector('#playground .pg-issues', { timeout: 10000 });
  const pg = await p.evaluate(() => ({ issues: document.querySelectorAll('#playground .pg-issues li').length, hits: document.querySelectorAll('#playground .pg-gutter b').length, text: document.querySelector('#playground .pg-out').textContent }));
  check('playground: flags the deprecated OpenAI calls in the example', pg.issues >= 2 && pg.hits === pg.issues && /text-davinci-003/.test(pg.text), JSON.stringify({ issues: pg.issues, hits: pg.hits }));
  await p.keyboard.press('Escape');
  // light mode: the switch in the top bar, remembered across a reload, and back again
  await p.click('.tbtn');
  const lightOn = await p.evaluate(() => ({ theme: document.documentElement.dataset.theme, stored: localStorage.getItem('theme'), bg: getComputedStyle(document.body).backgroundColor, label: document.querySelector('.tbtn').title }));
  check('light mode: the switch turns the page light', lightOn.theme === 'light' && lightOn.stored === 'light' && lightOn.bg === 'rgb(246, 243, 236)' && /dark/.test(lightOn.label), JSON.stringify(lightOn));
  await p.reload();
  check('light mode: remembered after a reload', await p.evaluate(() => document.documentElement.dataset.theme === 'light'));
  await p.click('.tbtn');
  check('light mode: switches back to dark', await p.evaluate(() => !document.documentElement.dataset.theme && localStorage.getItem('theme') === 'dark'));
  check('extras: no errors', errs.length === 0, errs.join('; '));
  await p.close();
  await ctx.unrouteAll();

  /* ---------- the chub-guard case study ---------- */
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.goto(url + '/chub-guard.html');
  const cs = await p.evaluate(() => ({ h1: document.querySelector('h1').textContent, rows: document.querySelectorAll('tbody tr').length, wide: document.documentElement.scrollWidth > innerWidth, play: !!document.querySelector('a[href="index.html#playground"]'), box: !!document.querySelector('.pkg[aria-hidden="true"] .box') }));
  check('case study: loads with its results table, the boxed package and a way to the playground', /chub-guard/.test(cs.h1) && cs.rows === 14 && cs.play && cs.box && !cs.wide, JSON.stringify(cs));
  check('case study: no errors', errs.length === 0, errs.join('; '));
  await p.goto(url + '/index.html?3d=off#playground');
  await p.waitForSelector('#playground[open]', { timeout: 8000 }).catch(() => {});
  check('case study: its link opens the playground on the landing page', await p.evaluate(() => !!(document.getElementById('playground') || {}).open) && await p.$('#story-chub-guard a[href="chub-guard.html"]'));
  await p.close();

  /* ---------- portfolio ---------- */
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.goto(url + '/portfolio.html');
  const items = await p.$$eval('.item', x => x.length);
  check('portfolio renders resume content', items >= 9, `${items} items`);
  check('portfolio résumé link', await p.$('a[href="assets/rhea-laloo-resume.pdf"]'));
  check('portfolio: links back to the drive, not the games', await p.$('nav a[href="index.html"]') && !(await p.$('a[href*="mumbai"], a[href*="circuit"]')));
  check('portfolio has no errors', errs.length === 0, errs.join('; '));
  await p.close();

  /* ---------- original circuit (regression) ---------- */
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.goto(url + '/circuit.html');
  await p.waitForFunction(() => window.__trackReady === true, null, { timeout: 60000 });
  await p.click('#startBtn');
  await p.keyboard.down('KeyW'); await p.waitForTimeout(3000); await p.keyboard.up('KeyW');
  const kmh = +(await p.textContent('#speedVal'));
  check('circuit: start engine and accelerate', kmh > 0, `${kmh} km/h (software WebGL is slow; any motion proves input → physics)`);
  check('circuit: menu button visible', await p.isVisible('#menuBtn'));
  check('circuit: no errors', errs.length === 0, errs.join('; '));
  await p.close();

  /* ---------- Mumbai GP ---------- */
  p = await ctx.newPage(); errs = pageErrors(p);
  const t0 = Date.now();
  await p.goto(url + '/mumbai.html');
  await p.waitForFunction(() => window.__game && !document.getElementById('btnFree').disabled, null, { timeout: 120000 });
  const buildS = await p.evaluate(() => window.__game.world.buildMs / 1000);
  check('mumbai: city builds', true, `page ready in ${((Date.now() - t0) / 1000).toFixed(1)} s, city ${buildS.toFixed(1)} s`);
  await p.click('#btnFree');
  await p.waitForTimeout(400);
  await p.keyboard.press('Space');                     // skip the intro
  // first visit: the career chapter (Pit Wall) opens on the grid before any driving
  await p.waitForFunction(() => window.__game.state.mode === 'panel', null, { timeout: 20000 });
  check('mumbai: career briefing opens on the grid', /AI Engineer/.test(await p.textContent('#panelTitle')) && /Start driving/.test(await p.textContent('#panelClose')), await p.textContent('#panelTitle'));
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => window.__game.state.mode === 'drive', null, { timeout: 20000 });
  check('mumbai: intro skips into drive mode', true);
  const g = (fn, arg) => p.evaluate(fn, arg);
  const tp = (x, z, h, v = 0) => g(([x, z, h, v]) => { const G = window.__game, V = G.sim.pos.constructor; G.sim.reset(new V(x, G.world.groundAt(x, z), z), h); if (v) G.sim.vel.copy(G.sim.forward().multiplyScalar(v)); G.rig.snapTo(G.sim.pos, G.sim.quat); }, [x, z, h, v]);
  // spawn lane + acceleration
  // keyboard → input → physics (wall-clock: any motion counts)
  // software WebGL can take a second or two per frame here, so hold W until the car moves (or give up)
  await p.keyboard.down('KeyW');
  await p.waitForFunction(() => window.__game.sim.speed > 0.2, null, { timeout: 20000, polling: 100 }).catch(() => {});
  await p.keyboard.up('KeyW');
  check('mumbai: keyboard drives the car', await g(() => window.__game.sim.speed > 0.2));
  // gameplay checks below advance simulated time directly, so they don't depend on render speed
  const adv = (sec, inp) => g(([sec, inp]) => window.__game.advanceSim(sec, inp), [sec, inp]);
  await g(() => { const G = window.__game; G.sim.vel.set(0, 0, 0); });
  await adv(3, { throttle: 1 });
  const sp = await g(() => window.__game.sim.speed * 3.6);
  check('mumbai: car accelerates', sp > 70, `${sp.toFixed(0)} km/h after 3 s`);
  // pause and resume
  await p.keyboard.press('Escape');
  check('mumbai: Esc pauses', (await g(() => window.__game.state.mode)) === 'pause');
  await p.keyboard.press('Escape');
  check('mumbai: Esc resumes', (await g(() => window.__game.state.mode)) === 'drive');
  // portfolio chapter panel: arrive slowly at K. C. College
  await tp(300, 785, 0);
  await adv(0.5);
  await p.waitForTimeout(300);
  const panel = await g(() => window.__game.state.mode === 'panel' || document.getElementById('prompt').style.display === 'flex');
  check('mumbai: K. C. College chapter opens (or prompts)', panel);
  if (await g(() => window.__game.state.mode !== 'panel')) await p.keyboard.press('KeyF');
  await p.waitForTimeout(300);
  const title = await p.textContent('#panelTitle');
  check('mumbai: chapter panel shows the college', /K\. C\. College/.test(title), title);
  check('mumbai: school years merged into one chapter', /Villa Theresa/.test(await p.textContent('#panelBody')));
  const before = await g(() => window.__game.sim.pos.toArray());
  await p.waitForTimeout(800);
  const after = await g(() => window.__game.sim.pos.toArray());
  check('mumbai: world is paused while reading', before.every((v, i) => Math.abs(v - after[i]) < 1e-6));
  await p.keyboard.press('Escape');
  check('mumbai: panel closes back to driving', (await g(() => window.__game.state.mode)) === 'drive');
  // fast travel from Pause → Progress (Bandra Fort sits on a slope: the car must land, not launch)
  await p.keyboard.press('Escape');
  await p.click('#pause nav button[data-pane="progress"]');
  await p.click('#pausePane [data-go="bandraFort"]');
  const ft = await g(() => { const G = window.__game; let vy = 0; for (let k = 0; k < 30; k++) { G.advanceSim(1 / 60); vy = Math.max(vy, Math.abs(G.sim.vel.y)); } return { mode: G.state.mode, d: Math.hypot(G.sim.pos.x + 528, G.sim.pos.z + 1578), vy }; });
  check('mumbai: Pause → Progress → Go there jumps to the place', ft.mode === 'drive' && ft.d < 30, `${ft.d.toFixed(0)} m away`);
  check('mumbai: fast travel lands on the road', ft.vy < 2, `max vertical speed ${ft.vy.toFixed(2)} m/s`);
  // big map click jumps to a chapter and opens it
  await p.keyboard.press('KeyM');
  const pt = await g(() => {   // screen point of KJSIT on the big map, via the map's own picker
    const c = document.getElementById('bigmapCanvas'), b = c.getBoundingClientRect();
    for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (window.__game.bigmapPick(x, y, 3) === 'kjsit') return [b.left + x * b.width / c.width, b.top + y * b.height / c.height];
    return null;
  });
  if (pt) await p.mouse.click(pt[0], pt[1]);
  await p.waitForTimeout(300);
  check('mumbai: clicking a chapter on the map jumps there', pt && (await g(() => window.__game.state.mode)) === 'panel' && /Somaiya/.test(await p.textContent('#panelTitle')), pt ? '' : 'KJSIT not found on the map');
  await p.keyboard.press('Escape');
  // collect a chai glass
  const chai0 = await g(() => window.__game.world.layers.play.collected.size);
  const c = await g(() => { const ch = window.__game.world.layers.play.chai.find(c => !c.got && c.y < 30); return [ch.x, ch.z]; });
  await tp(c[0], c[1], 0);
  await adv(0.3);
  const chai1 = await g(() => window.__game.world.layers.play.collected.size);
  check('mumbai: chai collectible picked up', chai1 === chai0 + 1, `${chai0} → ${chai1}`);
  // knock cones over on Colaba Causeway
  const cone = await g(() => { const pr = window.__game.world.layers.play.props.find(q => q.kind === 'cone'); return [pr.x, pr.z]; });
  const k0 = await g(() => window.__game.world.layers.play.stats.knocked);
  await g(([x, z]) => {
    const G = window.__game, V = G.sim.pos.constructor;
    const loc = G.nav.locate(x, z), r = loc.road, i = Math.max(0, loc.i - 3);   // 9 m back along the road, same lateral offset
    const lat = (x - r.x[loc.i]) * r.tz[loc.i] - (z - r.z[loc.i]) * r.tx[loc.i];
    const sx = r.x[i] + r.tz[i] * lat, sz = r.z[i] - r.tx[i] * lat;
    G.sim.reset(new V(sx, G.world.groundAt(sx, sz), sz), Math.atan2(x - sx, z - sz));
    G.sim.vel.copy(G.sim.forward().multiplyScalar(12)); G.rig.snapTo(G.sim.pos, G.sim.quat);
  }, cone);
  await adv(2, { throttle: 0.4 });
  const k1 = await g(() => window.__game.world.layers.play.stats.knocked);
  check('mumbai: props can be knocked over', k1 > k0, `${k0} → ${k1}`);
  // ramp airtime
  const ramp = await g(() => { const r = window.__game.world.layers.play.ramps[0]; return [r.x - r.s * 25, r.z - r.c * 25, r.dir]; });
  await tp(ramp[0], ramp[1], ramp[2], 26);
  const air = await g(() => { const G = window.__game; let a = 0; for (let k = 0; k < 120; k++) { G.advanceSim(1 / 30, { throttle: 1 }); if (G.sim.contacts === 0) a += 1 / 30; } return a; });
  check('mumbai: ramp launches the car', air >= 0.3, `${air.toFixed(2)} s airborne`);
  // recovery
  await p.keyboard.press('KeyR');
  await p.waitForTimeout(700);
  await adv(1);
  const onRoad = await g(() => { const G = window.__game; return G.sim.wheels.some(w => w.surface.kind === 'road'); });
  check('mumbai: R recovers onto a road', onRoad);
  // horn, night mode, resize
  await p.keyboard.press('KeyH');
  await g(() => { window.__game.atmo.set('night'); });
  await p.waitForTimeout(600);
  await p.setViewportSize({ width: 700, height: 900 });
  await p.waitForFunction(() => Math.abs(window.__game.camera.aspect - 700 / 900) < 0.01, null, { timeout: 15000 }).catch(() => {});
  const asp = await g(() => window.__game.camera.aspect);
  check('mumbai: resize updates the camera', Math.abs(asp - 700 / 900) < 0.01, asp.toFixed(3));
  const fps = await g(() => Math.round(1000 / window.__game.state.frameMs));
  const info = await g(() => { const r = window.__game.renderer.info.render; return `${r.calls} draw calls, ${(r.triangles / 1e6).toFixed(2)} M tris`; });
  check('mumbai: runs', true, `${fps} fps (software WebGL), ${info}`);
  check('mumbai: no errors', errs.length === 0, errs.join('; '));
  await p.close();
  /* ---------- Mumbai GP timed route: briefing → lights → 3 sectors → finish at KJSIT ---------- */
  p = await ctx.newPage(); errs = pageErrors(p);
  await p.addInitScript(() => localStorage.removeItem('pitfall.mumbai.visited'));   // a first-time visitor
  await p.goto(url + '/mumbai.html');
  await p.waitForFunction(() => window.__game && !document.getElementById('btnGP').disabled, null, { timeout: 120000 });
  await p.click('#btnGP'); await p.waitForTimeout(400);
  await p.keyboard.press('Space');
  await p.waitForFunction(() => window.__game.state.mode === 'panel', null, { timeout: 20000 });
  check('gp: Pit Wall briefing before the race', /Start the race/.test(await p.textContent('#panelClose')) && /Experience/.test(await p.textContent('#panelBody')));
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => window.__game.state.lapRunning, null, { timeout: 15000 });
  check('gp: lights out after the briefing', true);
  const route = await p.evaluate(async () => {
    const G = window.__game, { PLACES, SPAWN, GP_ROUTE } = await import('/src/mumbai/layout.js');
    let L = 0, a = SPAWN;
    for (const id of GP_ROUTE.slice(1)) { const b = PLACES.find(q => q.id === id); L += G.nav.route(a.x, a.z, b.x, b.z).length; a = b; }
    return { L, n: GP_ROUTE.length - 1 };
  });
  check('gp: route is a short sprint', route.L < 4500, `${(route.L / 1000).toFixed(1)} km over ${route.n} sectors`);
  const fin = await p.evaluate(async () => {
    const G = window.__game, V = G.sim.pos.constructor, { PLACES, GP_ROUTE } = await import('/src/mumbai/layout.js');
    for (const id of GP_ROUTE.slice(1)) {
      const pl = PLACES.find(q => q.id === id);
      G.sim.reset(new V(pl.x, G.world.groundAt(pl.x, pl.z), pl.z), 0); G.rig.snapTo(G.sim.pos, G.sim.quat);
      G.advanceSim(0.3); if (G.state.mode === 'panel' && id !== 'kjsit') G.closePanel();
    }
    return { gp: G.state.gp, mode: G.state.mode, title: document.getElementById('panelTitle').textContent };
  });
  check('gp: finish at KJSIT stops the clock and opens the chapter', !fin.gp && fin.mode === 'panel' && /Somaiya/.test(fin.title), fin.title);
  check('gp: no errors', errs.length === 0, errs.join('; '));
  await p.close();

  /* ---------- phone: touch controls & low quality ---------- */
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });
  await phone.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await phone.route(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\/(.*)/, r => { const rel = r.request().url().split('three@0.160.0/')[1].split('?')[0]; r.fulfill({ path: new URL('../node_modules/three/' + rel, import.meta.url).pathname, contentType: 'text/javascript' }); });
  p = await phone.newPage(); errs = pageErrors(p);
  await p.goto(url + '/mumbai.html');
  await p.waitForFunction(() => window.__game && !document.getElementById('btnFree').disabled, null, { timeout: 120000 });
  await p.tap('#btnFree'); await p.waitForTimeout(400);
  await p.evaluate(() => window.__game.rig.script && window.__game.rig.script.skip());
  await p.waitForFunction(() => window.__game.state.mode === 'panel', null, { timeout: 20000 });   // career briefing on the grid
  await p.tap('#panelClose');
  await p.waitForFunction(() => window.__game.state.mode === 'drive', null, { timeout: 20000 });
  check('phone: touch controls shown', await p.isVisible('#tThr'));
  const box = await p.locator('#tThr').boundingBox();
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  check('phone: low graphics quality auto-selected', await p.evaluate(() => window.__game.renderer.getPixelRatio() <= 1));
  check('phone: no errors', errs.length === 0, errs.join('; '));
  await phone.close();
} catch (e) {
  check('suite completed', false, e.message);
}
await browser.close(); srv.close();
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
