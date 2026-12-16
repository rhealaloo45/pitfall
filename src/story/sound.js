/* Sound, off until you ask for it (M, the command menu, or the speaker at the desk): an engine on the drive that
   follows how fast you scroll, a quiet room at the desk, keys when you type in its terminal, and rain in the
   monsoon. All made with the Web Audio API, so there are no files to download. */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let ctx = null, master, eng, roomG, rainG, noiseBuf, on = false, lastUpd = 0;

function build() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  // the engine: a saw and a square an octave down, through a resonant low-pass that opens with the revs
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; lp.type = 'lowpass'; lp.Q.value = 4; g.gain.value = 0;
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master); o1.start(); o2.start();
  eng = { o1, o2, lp, g };
  // noise for the room, the rain and the keys
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = i % 2 ? b * 3.5 : Math.random() * 2 - 1; }
  const loop = () => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(); return s; };
  const f = (type, hz, q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = hz; x.Q.value = q; return x; };
  roomG = ctx.createGain(); roomG.gain.value = 0; loop().connect(f('lowpass', 260)).connect(roomG).connect(master);
  rainG = ctx.createGain(); rainG.gain.value = 0; loop().connect(f('bandpass', 2600, 0.35)).connect(f('highpass', 700)).connect(rainG).connect(master);
  return true;
}
const blip = (from, to, len = 0.07, vol = 0.05) => {
  if (!on || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
  o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.06);
};

export const sound = {
  get on() { return on; },
  toggle(v = !on) {
    if (v && !ctx && !build()) return false;
    on = v;
    if (ctx) { if (on) ctx.resume(); master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.12); }
    dispatchEvent(new CustomEvent('soundchange', { detail: on }));
    return on;
  },
  /** each frame: speed in drive-units a second; where we are */
  update({ speed, street, room, rain }) {
    if (!on || !ctx) return;
    const t = ctx.currentTime; if (t - lastUpd < 0.08) return; lastUpd = t;
    const r = clamp(speed / 0.22);
    eng.o1.frequency.setTargetAtTime(44 + 120 * r, t, 0.12); eng.o2.frequency.setTargetAtTime(22 + 60 * r, t, 0.12);
    eng.lp.frequency.setTargetAtTime(260 + 1100 * r, t, 0.12);
    eng.g.gain.setTargetAtTime(street ? 0.03 + 0.1 * r : 0, t, 0.3);
    roomG.gain.setTargetAtTime(room ? 0.06 : 0, t, 0.5);
    rainG.gain.setTargetAtTime(rain ? 0.09 : 0, t, 0.8);
  },
  /** a key: a short click of filtered noise */
  key() {
    if (!on || !ctx) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), hp = ctx.createBiquadFilter(), t = ctx.currentTime;
    s.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 1800 + Math.random() * 900;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    s.connect(hp).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + 0.05);
  },
  in() { blip(660, 990); },
  out() { blip(700, 440); },
};

// M, anywhere but a text box
addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'm' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const el = e.target; if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
  sound.toggle();
});
window.__sound = sound;
