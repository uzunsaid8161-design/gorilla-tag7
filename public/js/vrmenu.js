// Menü und HUD als Texturflächen in VR, Bedienung per Laserpointer
import * as THREE from 'three';
const W = 768, H = 768;
function panel(w, h, pw, ph) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }));
  mesh.renderOrder = 10; mesh.visible = false;
  return { mesh, tex, g: c.getContext('2d') };
}
export class VRMenu {
  constructor(scene) {
    this.menu = panel(W, H, 0.9, 0.9); this.hud = panel(512, 256, 0.44, 0.22);
    scene.add(this.menu.mesh, this.hud.mesh);
    this.buttons = []; this.hover = -1; this.ray = new THREE.Raycaster();
    this.laser = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffff66 }));
    this.laser.visible = false; scene.add(this.laser);
  }
  get open() { return this.menu.mesh.visible; }
  show(on, head, quat) {
    this.menu.mesh.visible = on; this.laser.visible = on;
    if (on && head) {
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(quat).setY(0).normalize();
      this.menu.mesh.position.copy(head).addScaledVector(f, 0.9);
      this.menu.mesh.lookAt(head);
    }
  }
  // items: [{label, action, on}]
  draw(title, items) {
    this.items = items; this.title = title; this.buttons = [];
    const g = this.menu.g; g.clearRect(0, 0, W, H);
    const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    box(0, 0, W, H, 36, '#0d1830f4'); box(0, 0, W, 144, [36, 36, 0, 0], '#08101f');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    title.split('\n').forEach((l, i) => { g.fillStyle = i ? '#b9c8e6' : '#ffd35a'; g.font = i ? '26px sans-serif' : 'bold 44px sans-serif'; g.fillText(l, W / 2, 38 + i * 38, W - 40); });
    const cols = items.length > 11 ? 3 : 2, bw = (W - 24) / cols - 12;
    let cell = 0;
    items.forEach((it, i) => {
      if (it.primary && cell % cols) cell += cols - cell % cols;
      const b = { x: 18 + (cell % cols) * (bw + 12), y: 160 + Math.floor(cell / cols) * 84, w: it.primary ? W - 36 : bw, h: 72, it }; this.buttons.push(b);
      cell += it.primary ? cols : 1;
      const hov = i === this.hover;
      box(b.x, b.y, b.w, b.h, 16, hov ? '#ffd35a' : it.primary ? '#c42f3f' : it.on ? '#2f64b8' : '#213558');
      g.fillStyle = hov ? '#08101f' : '#fff'; g.font = `${it.primary ? 'bold 34' : '28'}px sans-serif`; g.fillText(it.label, b.x + b.w / 2, b.y + b.h / 2, b.w - 16);
    });
    this.menu.tex.needsUpdate = true;
  }
  point(origin, dir, click) {
    this.ray.set(origin, dir);
    const hit = this.ray.intersectObject(this.menu.mesh)[0];
    this.laser.position.copy(origin); this.laser.lookAt(origin.clone().sub(dir)); this.laser.scale.z = hit ? hit.distance : 1.5;
    let h = -1;
    if (hit) { const x = hit.uv.x * W, y = (1 - hit.uv.y) * H; h = this.buttons.findIndex(b => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h); }
    if (h !== this.hover) { this.hover = h; this.draw(this.title, this.items); }
    if (click && h >= 0) this.buttons[h].it.action();
  }
  drawHud(lines) {
    const g = this.hud.g; g.clearRect(0, 0, 512, 256);
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5;
    lines.forEach((l, i) => { g.strokeText(l, 256, 40 + i * 38, 500); g.fillStyle = '#fff'; g.fillText(l, 256, 40 + i * 38, 500); });
    this.hud.tex.needsUpdate = true;
  }
}
