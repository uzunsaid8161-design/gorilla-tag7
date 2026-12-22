// Blasses, blutiges Monster mit offenem Maul (Modelle aus Blender)
import * as THREE from 'three';
import { attach } from './models.js';

const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const mats = { flesh: std({ roughness: 0.6 }), hole: std({ roughness: 1 }), gum: std({ roughness: 0.3 }), bone: std({ roughness: 0.35 }),
  claw: std({ roughness: 0.25 }), glow: new THREE.MeshBasicMaterial({ color: 0xff2410 }) };
export const slime = new THREE.MeshStandardMaterial({ color: 0x8a0a10, roughness: 0.15 });
const ball = new THREE.SphereGeometry(1, 16, 12);

export function makeMonster(g) {
  g.head.clear(); g.body.clear(); g.hatGroup = null;
  attach(g.head, 'monster_head', mats); attach(g.body, 'monster_body', mats);
  g.hands.forEach((h, i) => { h.clear(); attach(h, `monster_hand_${i ? 'r' : 'l'}`, mats); });
  g.arms.forEach(a => { a[0].geometry = attach(new THREE.Group(), 'monster_upper', mats).children[0].geometry;
    a[1].geometry = attach(new THREE.Group(), 'monster_fore', mats).children[0].geometry;
    a[0].material = a[1].material = mats.flesh; });
  for (const m of [g.fur, g.joint, g.back, g.skin]) m.color.setHex(0x8fa3ad);
  g.fur.emissive.setHex(0);
  g.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // Halsstumpf, erst beim Abreißen sichtbar
  const stump = new THREE.Group(); g.body.add(stump); stump.visible = false;
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(ball, slime); stump.add(m);
    m.position.set(i ? Math.cos(i) * 0.07 : 0, i ? -0.1 - (i % 3) * 0.02 : -0.08, 0.04 + (i ? Math.sin(i) * 0.07 : 0));
    m.scale.set(i ? 0.018 : 0.09, i ? 0.045 : 0.03, i ? 0.018 : 0.09);
  }
  return stump;
}
