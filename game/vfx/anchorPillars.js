// Sky-high layered golden Wind Anchor pillars (inner core + helical ribbon + expanding ground shockwave).

import * as THREE from 'three';

export function createAnchorPillarsVfx(scene, vfxAtlas, anchorsSystem) {
  const root = new THREE.Group();
  root.name = 'anchorSkyPillars';
  scene.add(root);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff5be,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const outerMat = new THREE.MeshBasicMaterial({
    map: vfxAtlas.windStreak,
    color: 0xffb72b,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const pillars = new Map();
  const list = anchorsSystem.list();

  for (let i = 0; i < list.length; i += 1) {
    const a = list[i];
    const group = new THREE.Group();
    group.position.set(a.x, a.y, a.z);
    group.visible = false;
    root.add(group);

    // Colossal golden light beam reaching into the azure sky (height 210)
    const innerBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 210, 12, 1, true), coreMat);
    innerBeam.position.y = 105;

    const outerSheath = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.8, 190, 14, 1, true), outerMat);
    outerSheath.position.y = 95;

    // Expanding activation shockwave ring at shrine base
    const shockRing = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 4.4, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffe484,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.y = 1.6;

    group.add(innerBeam, outerSheath, shockRing);
    pillars.set(a.id, { group, innerBeam, outerSheath, shockRing, age: 0, active: false });
  }

  function activatePillar(anchorId) {
    const p = pillars.get(anchorId);
    if (!p) return;
    p.active = true;
    p.age = 0;
    p.group.visible = true;
  }

  function update(dt, elapsed) {
    for (const p of pillars.values()) {
      if (!p.active) continue;
      p.age += dt;
      const grow = Math.min(1, p.age / 0.45);
      p.innerBeam.scale.set(1, grow, 1);
      p.outerSheath.scale.set(1 + Math.sin(elapsed * 3.5) * 0.08, grow, 1 + Math.sin(elapsed * 3.5) * 0.08);
      p.outerSheath.rotation.y = elapsed * 1.25;

      const shockT = Math.min(1, p.age / 1.1);
      p.shockRing.visible = shockT < 1;
      p.shockRing.scale.setScalar(1 + shockT * 9.0);
      p.shockRing.material.opacity = (1 - shockT) * 0.85;
    }
  }

  function resetVisuals() {
    for (const p of pillars.values()) {
      p.active = false;
      p.age = 0;
      p.group.visible = false;
    }
  }

  return { activatePillar, update, resetVisuals };
}
