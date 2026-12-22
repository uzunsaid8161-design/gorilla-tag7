// Weihnachtsupdate: Schnee, Baum, Geschenke, herumlaufende Gorillas, Adventskalender
import * as THREE from 'three';
import { height, collide } from './world.js';
import { Gorilla } from './gorilla.js';
import { makeMonster, slime } from './monster.js';
import { sound } from './audio.js';

const TREE = { x: 0, z: -7 };
export function buildXmas(scene, low) {
  const y0 = height(TREE.x, TREE.z), tree = new THREE.Group(); tree.position.set(TREE.x, y0, TREE.z); scene.add(tree);
  const mat = (color, glow = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, emissive: color, emissiveIntensity: glow });
  const add = (geo, m, x, y, z, parent = tree) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  add(new THREE.CylinderGeometry(0.25, 0.3, 0.8), mat(0x6b4226), 0, 0.4, 0);
  const green = mat(0x14713a, 0.08);
  [[1.6, 1.6, 1.4], [1.25, 1.4, 2.3], [0.9, 1.3, 3.1]].forEach(([r, h, y]) => add(new THREE.ConeGeometry(r, h, 14), green, 0, y, 0));
  const star = add(new THREE.OctahedronGeometry(0.25), mat(0xffd23a, 1.5), 0, 4, 0);
  const bulb = new THREE.SphereGeometry(0.07, 8, 6), colors = [0xff3b30, 0xffd60a, 0x32ade6, 0xff66c4].map(c => mat(c, 1.6));
  for (let i = 0; i < 48; i++) { const t = i / 48, a = t * Math.PI * 9, r = 1.55 * (1 - t) + 0.25; add(bulb, colors[i % 4], Math.cos(a) * r, 0.9 + t * 2.7, Math.sin(a) * r); }
  const box = new THREE.BoxGeometry(1, 1, 1), red = mat(0xc81e2d), gold = mat(0xf2b824, 0.2), blue = mat(0x2464c8);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, s = 0.3 + (i % 3) * 0.1, x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.9, y = height(TREE.x + x, TREE.z + z) - y0 + s / 2;
    add(box, [red, blue, green][i % 3], x, y, z).scale.setScalar(s);
    add(box, gold, x, y, z).scale.set(s * 1.04, s * 1.04, s * 0.18);
  }

  // NPC-Gorillas mit Weihnachtsmützen, Knöchelgang im Kreis
  const npcs = Array.from({ length: low ? 3 : 6 }, (_, i) => {
    const g = new Gorilla(scene, ['Bobo', 'Kiki', 'Momo', 'Nana', 'Coco', 'Lulu'][i]);
    const type = i % 3;                            // 0 normal, 1 groß, 2 schnell
    const size = [1.15, 1.35, 1][type], speed = [2.4, 1.8, 3.1][type];
    g.setLook(i % 3, 7, false);                   // freundlich: Gorilla mit Weihnachtsmütze
    const stump = null;
    return { size, speed, pos: null, disguised: false, isMonster: false, name: ['Bobo', 'Kiki', 'Momo', 'Nana', 'Coco', 'Lulu'][i], index: i, stump, dead: 0, holder: -1, vel: new THREE.Vector3(), g, r: 3.5 + i * 1.1, a: i * 2.1, v: (i % 2 ? -1 : 1) * 0.9, head: new THREE.Vector3(), q: new THREE.Quaternion(), hands: [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })) };
  });

  // Schnee folgt der Kamera
  const N = low ? 700 : 2500, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = Math.random() * 30;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.09, transparent: true, depthWrite: false }));
  snow.frustumCulled = false; scene.add(snow);

  const puffs = [], puffGeo = new THREE.SphereGeometry(0.05, 6, 4);
  function behead(n, hand) {
    n.dead = 6; n.holder = hand; n.vel.set(0, 3, 0);
    for (const o of n.g.root.children) o.visible = o === n.g.head || o === n.g.body;
    n.stump.visible = true;
    for (let k = 0; k < 60; k++) {
      const m = add(puffGeo, slime, 0, 0, 0, scene); m.position.copy(n.head); m.position.y -= 0.15;
      puffs.push({ m, life: 1, v: new THREE.Vector3(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(3) });
    }
    sound('bounce'); sound('coin');
  }
  const held = [null, null], was = [false, false], hit = new THREE.Vector3();
  let mode = 'off', grace = 0;
  // Ein Bot ist nur zeitweise ein Monster, danach wieder ein normaler Gorilla
  let hunter = 0, timer = 0;
  function become(n, monster, label) {
    n.g.dispose(); n.g = new Gorilla(scene, label || (monster ? 'MONSTER' : n.name));
    n.isMonster = monster; n.disguised = false; n.stump = null;
    if (monster) n.stump = makeMonster(n.g); else n.g.setLook(n.index % 3, 7, false);
    for (const o of [n.g.head, n.g.body]) o.scale.setScalar(n.size);
    n.g.hands.forEach(h => h.scale.setScalar(n.size * (monster ? 1.35 : 1.2)));
  }
  const wrap = (v, m) => m + ((((v - m + 15) % 30) + 30) % 30) - 15;
  const UP = new THREE.Vector3(0, 1, 0);
  function setMode(v) {
    mode = v; grace = 5;
    hunter = 0; timer = 0;
    for (const n of npcs) { become(n, false); n.pos = null; n.dead = 0; n.holder = -1; }
    if (v === 'infect') become(npcs[0], true);
    if (v === 'shift') { become(npcs[0], false, 'Freund?'); npcs[0].disguised = true; }
  }
  function animate(time, dt, cam, hands, aim) {   // gibt die Zahl neu abgerissener Köpfe zurück
    let kills = 0; grace -= dt; animate.caught = false;
    star.rotation.y = time;
    colors.forEach((m, i) => m.emissiveIntensity = 1 + Math.sin(time * 3 + i * 1.6) * 0.8);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = wrap(pos[i * 3] + Math.sin(time + i) * dt * 0.3, cam.x);
      pos[i * 3 + 1] = wrap(pos[i * 3 + 1] - dt * (0.6 + (i % 5) * 0.15), cam.y);
      pos[i * 3 + 2] = wrap(pos[i * 3 + 2], cam.z);
    }
    geo.attributes.position.needsUpdate = true;
    hands.forEach((h, i) => {
      const pressed = h.grip && !was[i]; was[i] = h.grip;
      if (held[i]) {                                   // Kopf am Hals gepackt: wegziehen
        const n = held[i];
        if (!h.grip || n.dead) held[i] = null;
        else if (h.p.distanceTo(n.head) > 0.45) { behead(n, i); held[i] = null; kills++; }
      } else if (pressed) held[i] = npcs.find(n => n.isMonster && !n.dead && n.head.distanceTo(h.p) < 0.35) || null;
    });
    if (aim) {                                         // Flachbild: anschauen + F
      const n = npcs.find(n => n.isMonster && !n.dead && n.head.distanceTo(cam) < 3 && n.head.clone().sub(cam).normalize().dot(aim) > 0.9);
      if (n) { behead(n, -1); kills++; }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.life -= dt; p.v.y -= 6 * dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) { scene.remove(p.m); puffs.splice(i, 1); }
    }
    // Infektion: alle 30 s verwandelt sich ein anderer. Shapeshifter: nach 12 s wieder harmlos.
    const h = npcs[hunter];
    if (mode !== 'off' && !h.dead) {
      if (h.isMonster) timer += dt;
      if (mode === 'infect' && timer > 30) { become(h, false); hunter = (hunter + 1) % npcs.length; become(npcs[hunter], true); timer = 0; grace = 3; }
      if (mode === 'shift' && timer > 12) { become(h, false); hunter = (hunter + 1) % npcs.length; become(npcs[hunter], false, 'Freund?'); npcs[hunter].disguised = true; timer = 0; grace = 3; }
    }
    for (const n of npcs) {
      if (n.dead) {
        n.dead -= dt;
        const body = n.g.body, ground = height(body.position.x, body.position.z) + 0.6;   // Körper kippt um
        body.position.y = Math.max(ground, body.position.y - dt * 1.5); body.rotation.x = Math.max(-1.4, body.rotation.x - dt * 3);
        const hd = n.g.head.position;
        if (n.holder >= 0 && hands[n.holder].grip) hd.copy(hands[n.holder].p);
        else {                                         // losgelassen: Kopf fliegt und bleibt liegen
          if (n.holder >= 0) n.holder = -1;
          n.vel.y -= 9.81 * dt; hd.addScaledVector(n.vel, dt);
          const floor = height(hd.x, hd.z) + 0.18;
          if (hd.y < floor) { hd.y = floor; n.vel.set(0, 0, 0); }
        }
        if (n.dead <= 0) { n.dead = 0; n.holder = -1; n.stump.visible = false; n.g.body.rotation.set(0, 0, 0); for (const o of n.g.root.children) o.visible = true; n.stump.visible = false; }
        continue;
      }
      n.a += n.v / n.r * dt;
      const circle = { x: TREE.x + Math.cos(n.a) * n.r, z: TREE.z + Math.sin(n.a) * n.r };
      n.pos ||= new THREE.Vector3(circle.x, 0, circle.z);
      const chase = grace <= 0 && n.isMonster;
      let tx = circle.x - n.pos.x, tz = circle.z - n.pos.z;
      if (chase) { tx = cam.x - n.pos.x; tz = cam.z - n.pos.z; }
      const dist = Math.hypot(tx, tz) || 1, go = Math.min(dist, (chase ? n.speed : 2) * dt);
      n.pos.x += tx / dist * go; n.pos.z += tz / dist * go;
      n.pos.y = height(n.pos.x, n.pos.z) + 0.6; collide(n.pos, 0.4, hit);   // um Bäume herum schieben
      const px = n.pos.x, pz = n.pos.z, fx = tx / dist, fz = tz / dist, step = time * 6 + n.r;
      if (n.disguised && mode === 'shift' && grace <= 0 && Math.hypot(cam.x - px, cam.z - pz) < 4) { become(n, true); timer = 0; grace = 1; sound('tag'); }
      if (chase && Math.hypot(cam.x - px, cam.z - pz) < 0.4 + n.size * 0.3 && Math.abs(cam.y - n.head.y) < 1.5) animate.caught = true;
      n.head.set(px, height(px, pz) + 0.85 * n.size + Math.abs(Math.sin(step)) * 0.05, pz);
      n.q.setFromAxisAngle(UP, Math.atan2(-fx, -fz));
      n.hands.forEach((h, i) => {
        const s = i ? 1 : -1, f = 0.3 * n.size + Math.sin(step + i * Math.PI) * 0.25;
        const hx = px + fx * f - fz * s * 0.33 * n.size, hz = pz + fz * f + fx * s * 0.33 * n.size;
        h.p.set(hx, height(hx, hz) + 0.07 + Math.max(0, Math.cos(step + i * Math.PI)) * 0.15, hz); h.q.copy(n.q);
      });
      n.g.update(n.head, n.q, n.hands);
      for (const [up, low] of n.g.arms) for (const a of [up, low]) a.scale.x = a.scale.z = 0.1 * n.size * 1.15;
    }
    return kills;
  }
  animate.setMode = setMode;
  animate.setMap = id => { tree.visible = id === 'forest'; tree.position.y = height(TREE.x, TREE.z); setMode(mode); };
  return animate;
}

// ---------- Adventskalender ----------
export function canOpen(n, d = new Date()) { return (d.getMonth() === 11 && d.getDate() >= n) || (d.getMonth() === 0 && d.getDate() <= 6); }
export function openDoor(me, n) {
  if (me.doors.includes(n) || !canOpen(n)) return null;
  me.doors.push(n);
  const hat = n === 6 ? 7 : n === 24 ? 8 : 0, coins = n === 24 ? 200 : 10 + n * 2;
  me.bananas += coins;
  if (hat) me.owned.push('h' + hat);
  return `Türchen ${n}: ${coins} Bananen${hat === 7 ? ' und die Weihnachtsmütze!' : hat === 8 ? ' und das Rentiergeweih!' : '!'}`;
}
