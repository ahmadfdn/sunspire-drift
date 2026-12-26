// 18 cyan Wind Rings along aerial routes + permanent golden Updraft Corridors & Sky-Bridges unlocked by Anchors.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';

const WIND_RING_COORDS = [
  [-82, 29, 62, -0.82], [-50, 27, 36, -0.82], [-30, 31, 22, -0.78], [-80, 31, 22, 0.14], [-86, 34, -8, 0.12], [-92, 36, -34, 0.1],
  [-46, 42, -72, -1.55], [4, 45, -72, -1.55], [54, 44, -70, -1.55], [86, 46, -56, -2.2], [112, 50, -64, -3.0], [96, 42, -22, 3.1],
  [34, 30, 28, -2.35], [64, 30, 50, -2.35], [98, 34, 36, 0.05], [-24, 48, -8, -0.5], [14, 60, -20, -2.1], [18, 71, 12, 2.3],
];

export function createWindCorridorsSystem(scene, materials, state, bus, anchorsSystem) {
  const root = new THREE.Group();
  root.name = 'windCorridors';
  scene.add(root);

  const ringGeo = new THREE.TorusGeometry(4.4, 0.34, 8, 28);
  const innerGeo = new THREE.TorusGeometry(3.4, 0.14, 6, 24);
  const rings = WIND_RING_COORDS.map(([x, y, z, yaw], idx) => {
    const group = new THREE.Group();
    group.position.set(x, y, z); group.rotation.y = yaw;
    const outer = new THREE.Mesh(ringGeo, materials.windRing);
    const inner = new THREE.Mesh(innerGeo, materials.beaconLit);
    group.add(outer, inner); root.add(group);
    return { id: `ring-${idx}`, x, y, z, yaw, group, outer, inner };
  });

  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xffe27a, emissive: 0xffb72b, emissiveIntensity: 1.55, roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
  });
  const bridges = anchorsSystem.list().map((a) => {
    const start = new THREE.Vector3(a.x, a.y + 8, a.z);
    const end = new THREE.Vector3(a.bridgeTo.x, a.bridgeTo.y, a.bridgeTo.z);
    const mid = start.clone().lerp(end, 0.5); mid.y += 10;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const group = new THREE.Group(); group.visible = false; root.add(group);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 1.02, 8, false), bridgeMat));

    const chevrons = [];
    for (let k = 1; k <= 6; k += 1) {
      const t = k / 7; const pt = curve.getPoint(t); const tang = curve.getTangent(t);
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.24, 6, 20), materials.beaconLit);
      mesh.position.copy(pt); mesh.lookAt(pt.clone().add(tang));
      group.add(mesh); chevrons.push({ mesh, baseT: t });
    }
    return { anchorId: a.id, anchorX: a.x, anchorY: a.y, anchorZ: a.z, curve, group, chevrons, unlocked: false };
  });

  function unlockForAnchor(anchorId) {
    for (const b of bridges) if (b.anchorId === anchorId) { b.unlocked = true; b.group.visible = true; }
  }

  function sampleUpdraft(x, y, z) {
    let strength = 0;
    for (const b of bridges) {
      if (!b.unlocked) continue;
      if (Math.hypot(x - b.anchorX, z - b.anchorZ) < 9.5 && y >= b.anchorY - 2 && y <= b.anchorY + 62) strength = Math.max(strength, 52);
      for (let s = 0; s <= 10; s += 1) {
        const pt = b.curve.getPoint(s / 10);
        if (Math.hypot(x - pt.x, y - pt.y, z - pt.z) < 8.5) strength = Math.max(strength, 46);
      }
    }
    return { strength };
  }

  function step(dt) {
    const p = state.player;
    for (const [id, timer] of state.passedRingTimers.entries()) {
      if (timer - dt <= 0) state.passedRingTimers.delete(id);
      else state.passedRingTimers.set(id, timer - dt);
    }
    for (const r of rings) {
      if (state.passedRingTimers.has(r.id)) continue;
      if (Math.hypot(p.x - r.x, p.y + 1.0 - r.y, p.z - r.z) < 5.6) {
        state.passedRingTimers.set(r.id, 6.0);
        state.thermal = Math.min(state.maxThermal, state.thermal + THERMAL_CONFIG.ringGain);
        state.ringsPassed += 1; state.ringStreak += 1; state.score += 100 + state.ringStreak * 25;
        p.vx = -Math.sin(p.yaw) * 36; p.vz = -Math.cos(p.yaw) * 36; p.vy = Math.max(p.vy, 7.5);
        bus.emit('ringBoost', { x: r.x, y: r.y, z: r.z, streak: state.ringStreak });
      }
    }
  }

  function updateVisuals(elapsed) {
    for (let i = 0; i < rings.length; i += 1) {
      const r = rings[i];
      r.outer.rotation.z = elapsed * 1.4 + i * 0.5; r.inner.rotation.z = -elapsed * 2.2;
      r.group.scale.setScalar(state.passedRingTimers.has(r.id) ? 0.85 : 1 + Math.sin(elapsed * 2.8 + i) * 0.05);
    }
    for (const b of bridges) {
      if (!b.unlocked) continue;
      for (const ch of b.chevrons) {
        const t = (ch.baseT + elapsed * 0.14) % 1;
        const pt = b.curve.getPoint(t); const tang = b.curve.getTangent(t);
        ch.mesh.position.copy(pt); ch.mesh.lookAt(pt.clone().add(tang));
      }
    }
  }

  function resetVisuals() { for (const b of bridges) { b.unlocked = false; b.group.visible = false; } }

  return { step, updateVisuals, unlockForAnchor, sampleUpdraft, resetVisuals, ringCount: () => rings.length };
}
