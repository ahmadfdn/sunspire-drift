// Articulated third-person explorer rig: tunic, flared cape, crimson scarf, gull-wing glider & grapple tether.
import * as THREE from 'three';

function buildGliderWingSide(side, mats) {
  const wing = new THREE.Group();
  const specs = [
    [[1.75, 0.11, 0.16], mats.gildedBrass, [side * 0.88, 0.22, -0.06], [0, -side * 0.16, side * 0.22], false],
    [[1.7, 0.07, 1.18], mats.wingCanvas, [side * 0.88, 0.2, 0.34], [0.16, -side * 0.16, side * 0.22], true],
    [[1.72, 0.085, 0.24], mats.heroScarf, [side * 0.88, 0.22, 0.56], [0.16, -side * 0.16, side * 0.22], false],
    [[1.85, 0.065, 0.96], mats.wingCanvas, [side * 2.48, 0.26, 0.64], [0.14, -side * 0.36, -side * 0.14], true],
    [[1.86, 0.08, 0.22], mats.heroScarf, [side * 2.48, 0.28, 0.84], [0.14, -side * 0.36, -side * 0.14], false],
    [[0.1, 0.48, 0.86], mats.gildedBrass, [side * 3.32, 0.24, 0.98], [0, 0, -side * 0.26], false],
  ];
  for (const [sz, mat, pos, rot, cast] of specs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), mat);
    m.position.set(...pos); m.rotation.set(...rot);
    if (cast) m.castShadow = true;
    wing.add(m);
  }
  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(side * 3.34, 0.22, 1.05);
  wing.add(tipMarker);
  return { wing, tipMarker };
}

export function createHeroModel(scene, mats) {
  const root = new THREE.Group();
  root.name = 'heroExplorer';
  scene.add(root);
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const addBody = (geo, mat, pos, rx = 0, cast = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rx) m.rotation.x = rx;
    if (cast) m.castShadow = true;
    bodyPivot.add(m);
    return m;
  };

  const packCoreMat = new THREE.MeshStandardMaterial({ color: 0x5ef8ff, emissive: 0x1ee6ff, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.3 });
  const parts = [
    [new THREE.CylinderGeometry(0.36, 0.52, 1.05, 8), mats.heroTunic, [0, 1.18, 0], 0, true],
    [new THREE.CylinderGeometry(0.46, 0.46, 0.16, 8), mats.gildedBrass, [0, 0.84, 0]],
    [new THREE.ConeGeometry(0.66, 0.52, 8), mats.heroTunic, [0, 1.62, 0], 0, true],
    [new THREE.SphereGeometry(0.28, 10, 8), mats.heroSkin, [0, 1.94, -0.02], 0, true],
    [new THREE.ConeGeometry(0.36, 0.5, 8), mats.heroTunic, [0, 2.08, 0.08], 0.42],
    [new THREE.BoxGeometry(0.36, 0.12, 0.16), mats.gildedBrass, [0, 1.98, -0.22]],
    [new THREE.BoxGeometry(0.52, 0.64, 0.3), mats.woodBeam, [0, 1.32, 0.34], 0, true],
    [new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), packCoreMat, [0, 1.34, 0.51], Math.PI / 2],
  ];
  for (const args of parts) addBody(...args);
  const cape = addBody(new THREE.BoxGeometry(0.74, 0.08, 1.08), mats.heroTunic, [0, 1.32, 0.62], -0.34, true);

  const legGeo = new THREE.CapsuleGeometry(0.13, 0.55, 4, 6);
  const armGeo = new THREE.CapsuleGeometry(0.1, 0.5, 4, 6);
  const lLeg = addBody(legGeo, mats.woodBeam, [-0.2, 0.42, 0], 0, true);
  const rLeg = addBody(legGeo, mats.woodBeam, [0.2, 0.42, 0], 0, true);
  const lArm = addBody(armGeo, mats.heroTunic, [-0.48, 1.34, 0]);
  const rArm = addBody(armGeo, mats.heroTunic, [0.48, 1.34, 0]);

  const scarfSegs = [];
  let prev = bodyPivot;
  for (let i = 0; i < 4; i += 1) {
    const pv = new THREE.Group();
    pv.position.set(0, i === 0 ? 1.66 : 0, i === 0 ? 0.28 : 0.42);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.28 - i * 0.03, 0.06, 0.48), mats.heroScarf);
    cloth.position.z = 0.22; cloth.castShadow = true;
    pv.add(cloth); prev.add(pv);
    scarfSegs.push(pv); prev = pv;
  }

  const gliderRoot = new THREE.Group();
  gliderRoot.position.set(0, 1.68, 0.24);
  bodyPivot.add(gliderRoot);
  const leftWing = buildGliderWingSide(-1, mats);
  const rightWing = buildGliderWingSide(1, mats);
  gliderRoot.add(leftWing.wing, rightWing.wing);

  const grappleGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]);
  const grappleLine = new THREE.Line(grappleGeo, new THREE.LineBasicMaterial({ color: 0x62f8ff }));
  grappleLine.visible = false;
  scene.add(grappleLine);

  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.82, 14), new THREE.MeshBasicMaterial({ color: 0x16242b, transparent: true, opacity: 0.32, depthWrite: false }));
  shadowDisc.rotation.x = -Math.PI / 2;
  scene.add(shadowDisc);

  const tmpL = new THREE.Vector3();
  const tmpR = new THREE.Vector3();
  const tmpA = new THREE.Vector3();

  function update(dt, state) {
    const p = state.player;
    root.position.set(p.x, p.y, p.z);
    root.rotation.y = p.yaw;
    const gliding = p.mode === 'glide';
    const grappling = p.mode === 'grapple';
    const onSkiff = p.mode === 'skiff';

    p.wingDeploy += ((gliding || grappling ? 1 : 0) - p.wingDeploy) * Math.min(1, dt * 11);
    bodyPivot.rotation.x += ((gliding ? -0.42 + p.pitch * 0.35 : onSkiff ? -0.1 : 0) - bodyPivot.rotation.x) * Math.min(1, dt * 10);
    bodyPivot.rotation.z += (p.bank - bodyPivot.rotation.z) * Math.min(1, dt * 10);
    bodyPivot.position.y = onSkiff ? 0.55 : 0;

    gliderRoot.visible = p.wingDeploy > 0.04;
    const ws = 0.25 + p.wingDeploy * 0.85;
    leftWing.wing.scale.set(ws, 1, ws); rightWing.wing.scale.set(ws, 1, ws);
    leftWing.wing.rotation.z = (1 - p.wingDeploy) * 1.15 - p.bank * 0.2;
    rightWing.wing.rotation.z = -(1 - p.wingDeploy) * 1.15 - p.bank * 0.2;

    const hSpeed = Math.hypot(p.vx, p.vz);
    if (gliding || grappling) { lLeg.rotation.x = 0.55; rLeg.rotation.x = 0.45; lArm.rotation.z = 0.72; rArm.rotation.z = -0.72; }
    else if (onSkiff) { lLeg.rotation.x = -0.35; rLeg.rotation.x = 0.25; lArm.rotation.z = 0.35; rArm.rotation.z = -0.35; }
    else {
      const sw = Math.sin(p.walkCycle) * Math.min(1, hSpeed / 12) * 0.65;
      lLeg.rotation.x = sw; rLeg.rotation.x = -sw;
      lArm.rotation.x = -sw * 0.7; rArm.rotation.x = sw * 0.7;
      lArm.rotation.z = 0.14; rArm.rotation.z = -0.14;
    }

    const windS = Math.min(1.6, 0.35 + hSpeed * 0.045);
    cape.rotation.x = -0.28 - windS * 0.26 + Math.sin(state.elapsed * 5.8) * 0.07;
    for (let i = 0; i < scarfSegs.length; i += 1) {
      scarfSegs[i].rotation.y = Math.sin(state.elapsed * (6.5 + windS * 3.5) - i * 1.15) * 0.22 * windS + p.bank * 0.35;
      scarfSegs[i].rotation.x = -0.18 - windS * 0.16 + Math.cos(state.elapsed * 5.2 - i) * 0.08;
    }

    const ratio = state.thermal / Math.max(1, state.maxThermal);
    const [col, em] = ratio < 0.28 ? [0xff5238, 0xff2a14] : ratio < 0.55 ? [0xffbe3b, 0xff8c1a] : [0x5ef8ff, 0x1ee6ff];
    packCoreMat.color.setHex(col); packCoreMat.emissive.setHex(em);
    shadowDisc.position.set(p.x, p.y - 0.02, p.z);
    shadowDisc.visible = p.grounded && !onSkiff;
  }

  function setGrappleBeam(active, targetPos) {
    grappleLine.visible = active && Boolean(targetPos);
    if (!grappleLine.visible) return;
    grappleGeo.attributes.position.array.set([root.position.x, root.position.y + 1.45, root.position.z, targetPos.x, targetPos.y, targetPos.z]);
    grappleGeo.attributes.position.needsUpdate = true;
  }

  function getWingTips() { leftWing.tipMarker.getWorldPosition(tmpL); rightWing.tipMarker.getWorldPosition(tmpR); return { left: tmpL, right: tmpR }; }
  function getDiegeticAnchorWorld() { return tmpA.set(root.position.x, root.position.y + 1.75, root.position.z); }

  return { root, update, setGrappleBeam, getWingTips, getDiegeticAnchorWorld };
}
