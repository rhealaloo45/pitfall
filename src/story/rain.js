/* Monsoon rain on the room's window, June to September by Mumbai's calendar (or ?rain=1): beads on the glass and
   drops running down it, drawn on a canvas in front of the view. Only built in the monsoon, only redrawn while the
   room is in view. */
import * as THREE from 'three';

const W = 512, H = 346;
export function buildRain(room) {
  const view = room.windowView; if (!view) return null;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.18), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  glass.position.copy(view.position); glass.position.x -= 0.008; glass.rotation.copy(view.rotation); glass.userData.noEdges = true;
  room.group.add(glass);   // (the view itself has been merged into the room's meshes by now; its position and turn still hold)
  // a few hundred beads that stay put, and drops that run down, each with its own lane and speed
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const beads = [...Array(170)].map((_, i) => [rnd(i, 1) * W, rnd(i, 2) * H, 0.7 + rnd(i, 3) * 1.8]);
  const runs = [...Array(26)].map((_, i) => ({ x: rnd(i, 4) * W, v: 40 + rnd(i, 5) * 90, o: rnd(i, 6) * H, r: 1.6 + rnd(i, 7) * 1.6 }));
  let last = -1;
  function draw(t) {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(70,84,104,.16)'; g.fillRect(0, 0, W, H);   // a wet-glass haze over the view
    for (const [x, y, r] of beads) {
      g.strokeStyle = 'rgba(210,225,245,.22)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2); g.stroke();   // a bead of water: a rim, and a glint
      g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - r * 0.35, y - r * 0.55, Math.max(0.7, r * 0.35), Math.max(0.7, r * 0.35));
    }
    for (const d of runs) {
      const y = (d.o + t * d.v) % (H + 60) - 30, wob = Math.sin(y * 0.05 + d.x) * 1.5;
      const tr = g.createLinearGradient(0, y - 70, 0, y); tr.addColorStop(0, 'rgba(200,220,245,0)'); tr.addColorStop(1, 'rgba(200,220,245,.35)');
      g.strokeStyle = tr; g.lineWidth = d.r * 0.8; g.beginPath(); g.moveTo(d.x + wob * 0.5, y - 70); g.lineTo(d.x + wob, y); g.stroke();
      g.fillStyle = 'rgba(225,236,250,.6)'; g.beginPath(); g.ellipse(d.x + wob, y, d.r, d.r * 1.35, 0, 0, Math.PI * 2); g.fill();
    }
    tex.needsUpdate = true;
  }
  draw(0);
  return {
    mesh: glass,
    /** redraw about 20 times a second, and only while the room can be seen */
    update(t, visible) { glass.visible = visible; if (!visible || t - last < 0.05) return; last = t; draw(t); },
  };
}
