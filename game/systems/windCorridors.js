// 18 cyan Wind Rings along aerial routes + permanent golden Updraft Corridors & Wind-Bridges unlocked by Wind Anchors.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';

const WIND_RING_COORDS = Object.freeze([
  { x: -82, y: 29, z: 62, yaw: -0.82 }, { x: -50, y: 27, z: 36, yaw: -0.82 }, { x: -30, y: 31, z: 22, yaw: -0.78 },
  { x: -80, y: 31, z: 22, yaw: 0.14 }, { x: -86, y: 34, z: -8, yaw: 0.12 }, { x: -92, y: 36, z: -34, yaw: 0.1 },
  { x: -46, y: 42, z: -72, yaw: -1.55 }, { x: 4, y: 45, z: -72, yaw: -1.55 }, { x: 54, y: 44, z: -70, yaw: -1.55 },
  { x: 86, y: 46, z: -56, yaw: -2.2 }, { x: 112, y: 50, z: -64, yaw: -3.0 }, { x: 96, y: 42, z: -22, yaw: 3.1 },
  { x: 34, y: 30, z: 28, yaw: -2.35 }, { x: 64, y: 30, z: 50, yaw: -2.35 }, { x: 98, y: 34, z: 36, yaw: 0.05 },
  { x: -24, y: 48, z: -8, yaw: -0.5 }, { x: 14, y: 60, z: -20, yaw: -2.1 }, { x: 18, y: 71, z: 12, yaw: 2.3 },
]);

export function createWindCorridorsSystem(scene, materials, state, bus, anchorsSystem) {
  const root = new THREE.Group();
  root.name = 'windCorridors';
  scene.add(root);

  const ringGeo = new THREE.TorusGeometry(4.4, 0.34, 8, 28);
  const innerGeo = new THREE.TorusGeometry(3.4, 0.14, 6, 24);
  const rings = WIND_RING_COORDS.map((cfg, idx) => {
    const group = new THREE.Group();
    group.position.set(cfg.x, cfg.y, cfg.z); group.rotation.y = cfg.yaw;
    const outer = new THREE.Mesh(ringGeo, materials.windRing);
    const inner = new THREE.Mesh(innerGeo, materials.beaconLit);
    group.add(outer, inner); root.add(group);
    return { id: `ring-${idx}`, ...cfg, group, outer, inner };
  });

  const bridges = [];
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xffe27a, emissive: 0xffb72b, emissiveIntensity: 1.55,
    roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
  });

  const anchorList = anchorsSystem.list();
  for (let i = 0; i < anchorList.length; i += 1) {
    const a = anchorList[i];
    const start = new THREE.Vector3(a.x, a.y + 8, a.z);
    const end = new THREE.Vector3(a.bridgeTo.x, a.bridgeTo.y, a.bridgeTo.z);
    const mid = start.clone().lerp(end, 0.5); mid.y += 14;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

    const bridgeGroup = new THREE.Group(); bridgeGroup.visible = false; root.add(bridgeGroup);
    bridgeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 1.35, 8, false), bridgeMat));

    const chevrons = [];
    for (let k = 1; k <= 6; k += 1) {
      const t = k / 7, pt = curve.getPoint(t), tang = curve.getTangent(t);
      const ch = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.24, 6, 20), materials.beaconLit);
      ch.position.copy(pt); ch.lookAt(pt.clone().add(tang));
      bridgeGroup.add(ch); chevrons.push({ mesh: ch, baseT: t });
    }

    const updraftShell = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 4.2, 54, 14, 1, true), bridgeMat);
    updraftShell.position.set(a.x, a.y + 27, a.z);
    bridgeGroup.add(updraftShell);
    bridges.push({ anchorId: a.id, anchorX: a.x, anchorY: a.y, anchorZ: a.z, curve, group: bridgeGroup, chevrons, unlocked: false });
  }

  function unlockForAnchor(anchorId) {
    for (let i = 0; i < bridges.length; i += 1) {
      if (bridges[i].anchorId === anchorId) { bridges[i].unlocked = true; bridges[i].group.visible = true; }
    }
  }

  function sampleUpdraft(x, y, z) {
    let strength = 0;
    for (let i = 0; i < bridges.length; i += 1) {
      const b = bridges[i];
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
    for (let i = 0; i < rings.length; i += 1) {
      const r = rings[i];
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
    for (let i = 0; i < bridges.length; i += 1) {
      const b = bridges[i];
      if (!b.unlocked) continue;
      for (let k = 0; k < b.chevrons.length; k += 1) {
        const ch = b.chevrons[k], t = (ch.baseT + elapsed * 0.14) % 1;
        const pt = b.curve.getPoint(t), tang = b.curve.getTangent(t);
        ch.mesh.position.copy(pt); ch.mesh.lookAt(pt.clone().add(tang));
      }
    }
  }

  function resetVisuals() { for (let i = 0; i < bridges.length; i += 1) { bridges[i].unlocked = false; bridges[i].group.visible = false; } }
  return { step, updateVisuals, unlockForAnchor, sampleUpdraft, resetVisuals, ringCount: () => rings.length };
}
