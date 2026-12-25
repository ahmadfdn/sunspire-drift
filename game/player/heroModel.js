// Articulated third-person explorer rig: tunic, flared cape, crimson scarf, swept gull-wing glider, grapple tether.
import * as THREE from 'three';

export function createHeroModel(scene, materials) {
  const root = new THREE.Group(); root.name = 'heroExplorer'; scene.add(root);
  const bodyPivot = new THREE.Group(); root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.05, 8), materials.heroTunic); torso.position.y = 1.18; torso.castShadow = true;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 8), materials.gildedBrass); belt.position.y = 0.84;
  const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.52, 8), materials.heroTunic); mantle.position.y = 1.62; mantle.castShadow = true;
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 1.08), materials.heroTunic); cape.position.set(0, 1.32, 0.62); cape.rotation.x = -0.34; cape.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), materials.heroSkin); head.position.set(0, 1.94, -0.02); head.castShadow = true;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.5, 8), materials.heroTunic); hood.position.set(0, 2.08, 0.08); hood.rotation.x = 0.42;
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.16), materials.gildedBrass); goggles.position.set(0, 1.98, -0.22);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.3), materials.woodBeam); pack.position.set(0, 1.32, 0.34); pack.castShadow = true;

  const packCoreMat = new THREE.MeshStandardMaterial({ color: 0x5ef8ff, emissive: 0x1ee6ff, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.3 });
  const packCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), packCoreMat);
  packCore.rotation.x = Math.PI / 2; packCore.position.set(0, 1.34, 0.51);
  bodyPivot.add(torso, belt, mantle, cape, head, hood, goggles, pack, packCore);

  const legGeo = new THREE.CapsuleGeometry(0.13, 0.55, 4, 6);
  const leftLeg = new THREE.Mesh(legGeo, materials.woodBeam); leftLeg.position.set(-0.2, 0.42, 0); leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, materials.woodBeam); rightLeg.position.set(0.2, 0.42, 0); rightLeg.castShadow = true;
  const armGeo = new THREE.CapsuleGeometry(0.1, 0.5, 4, 6);
  const leftArm = new THREE.Mesh(armGeo, materials.heroTunic); leftArm.position.set(-0.48, 1.34, 0);
  const rightArm = new THREE.Mesh(armGeo, materials.heroTunic); rightArm.position.set(0.48, 1.34, 0);
  bodyPivot.add(leftLeg, rightLeg, leftArm, rightArm);

  const scarfSegs = [];
  let prev = bodyPivot;
  for (let i = 0; i < 4; i += 1) {
    const pv = new THREE.Group(); pv.position.set(0, i === 0 ? 1.66 : 0, i === 0 ? 0.28 : 0.42);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28 - i * 0.03, 0.06, 0.48), materials.heroScarf);
    rib.position.z = 0.22; rib.castShadow = true; pv.add(rib); prev.add(pv); scarfSegs.push(pv); prev = pv;
  }

  // Swept gull-wing arched mechanical glider (inner dihedral + angled swept outer wingtips + brass ribs)
  const gliderRoot = new THREE.Group(); gliderRoot.position.set(0, 1.68, 0.24); bodyPivot.add(gliderRoot);
  function buildWingSide(side) {
    const wing = new THREE.Group();
    const innerSpar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.11, 0.16), materials.gildedBrass);
    innerSpar.position.set(side * 0.88, 0.22, -0.06); innerSpar.rotation.set(0, -side * 0.16, side * 0.22);
    const innerPanel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 1.18), materials.wingCanvas);
    innerPanel.position.set(side * 0.88, 0.2, 0.34); innerPanel.rotation.set(0.16, -side * 0.16, side * 0.22); innerPanel.castShadow = true;
    const innerStripe = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.085, 0.24), materials.heroScarf);
    innerStripe.position.set(side * 0.88, 0.22, 0.56); innerStripe.rotation.set(0.16, -side * 0.16, side * 0.22);

    const outerPanel = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.065, 0.96), materials.wingCanvas);
    outerPanel.position.set(side * 2.48, 0.26, 0.64); outerPanel.rotation.set(0.14, -side * 0.36, -side * 0.14); outerPanel.castShadow = true;
    const outerStripe = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.22), materials.heroScarf);
    outerStripe.position.set(side * 2.48, 0.28, 0.84); outerStripe.rotation.set(0.14, -side * 0.36, -side * 0.14);
    const tipFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.86), materials.gildedBrass);
    tipFin.position.set(side * 3.32, 0.24, 0.98); tipFin.rotation.z = -side * 0.26;
    const tipMarker = new THREE.Object3D(); tipMarker.position.set(side * 3.34, 0.22, 1.05);
    wing.add(innerSpar, innerPanel, innerStripe, outerPanel, outerStripe, tipFin, tipMarker);
    return { wing, tipMarker };
  }
  const leftWing = buildWingSide(-1), rightWing = buildWingSide(1);
  gliderRoot.add(leftWing.wing, rightWing.wing);

  const grappleLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]);
  const grappleLine = new THREE.Line(grappleLineGeo, new THREE.LineBasicMaterial({ color: 0x62f8ff }));
  grappleLine.visible = false; scene.add(grappleLine);

  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.82, 14), new THREE.MeshBasicMaterial({ color: 0x16242b, transparent: true, opacity: 0.32, depthWrite: false }));
  shadowDisc.rotation.x = -Math.PI / 2; scene.add(shadowDisc);
  const tmpL = new THREE.Vector3(), tmpR = new THREE.Vector3(), tmpH = new THREE.Vector3();

  function update(dt, state) {
    const p = state.player;
    root.position.set(p.x, p.y, p.z); root.rotation.y = p.yaw;
    const gliding = p.mode === 'glide', grappling = p.mode === 'grapple', onSkiff = p.mode === 'skiff';
    p.wingDeploy += ((gliding || grappling ? 1 : 0) - p.wingDeploy) * Math.min(1, dt * 11);
    bodyPivot.rotation.x += ((gliding ? -0.42 + p.pitch * 0.35 : onSkiff ? -0.1 : 0) - bodyPivot.rotation.x) * Math.min(1, dt * 10);
    bodyPivot.rotation.z += (p.bank - bodyPivot.rotation.z) * Math.min(1, dt * 10);
    bodyPivot.position.y = onSkiff ? 0.55 : 0;

    gliderRoot.visible = p.wingDeploy > 0.04;
    const ws = 0.25 + p.wingDeploy * 0.85;
    leftWing.wing.scale.set(ws, 1, ws); rightWing.wing.scale.set(ws, 1, ws);
    leftWing.wing.rotation.z = (1 - p.wingDeploy) * 1.15 - p.bank * 0.2;
    rightWing.wing.rotation.z = -(1 - p.wingDeploy) * 1.15 - p.bank * 0.2;

    const hSpd = Math.hypot(p.vx, p.vz);
    if (gliding || grappling) { leftLeg.rotation.x = 0.55; rightLeg.rotation.x = 0.45; leftArm.rotation.z = 0.72; rightArm.rotation.z = -0.72; }
    else if (onSkiff) { leftLeg.rotation.x = -0.35; rightLeg.rotation.x = 0.25; leftArm.rotation.z = 0.35; rightArm.rotation.z = -0.35; }
    else {
      const sw = Math.sin(p.walkCycle) * Math.min(1, hSpd / 12) * 0.65;
      leftLeg.rotation.x = sw; rightLeg.rotation.x = -sw; leftArm.rotation.x = -sw * 0.7; rightArm.rotation.x = sw * 0.7;
      leftArm.rotation.z = 0.14; rightArm.rotation.z = -0.14;
    }

    const windS = Math.min(1.6, 0.35 + hSpd * 0.045);
    cape.rotation.x = -0.28 - windS * 0.26 + Math.sin(state.elapsed * 5.8) * 0.07;
    for (let i = 0; i < scarfSegs.length; i += 1) {
      scarfSegs[i].rotation.y = Math.sin(state.elapsed * (6.5 + windS * 3.5) - i * 1.15) * 0.22 * windS + p.bank * 0.35;
      scarfSegs[i].rotation.x = -0.18 - windS * 0.16 + Math.cos(state.elapsed * 5.2 - i) * 0.08;
    }

    const ratio = state.thermal / Math.max(1, state.maxThermal);
    if (ratio < 0.28) { packCoreMat.color.setHex(0xff5238); packCoreMat.emissive.setHex(0xff2a14); }
    else if (ratio < 0.55) { packCoreMat.color.setHex(0xffbe3b); packCoreMat.emissive.setHex(0xff8c1a); }
    else { packCoreMat.color.setHex(0x5ef8ff); packCoreMat.emissive.setHex(0x1ee6ff); }

    shadowDisc.position.set(p.x, p.y - 0.02, p.z); shadowDisc.visible = p.grounded && !onSkiff;
  }

  function setGrappleBeam(active, targetPos) {
    grappleLine.visible = active && Boolean(targetPos);
    if (!grappleLine.visible) return;
    const a = grappleLineGeo.attributes.position.array;
    a[0] = root.position.x; a[1] = root.position.y + 1.45; a[2] = root.position.z;
    a[3] = targetPos.x; a[4] = targetPos.y; a[5] = targetPos.z;
    grappleLineGeo.attributes.position.needsUpdate = true;
  }

  function getWingTips() { leftWing.tipMarker.getWorldPosition(tmpL); rightWing.tipMarker.getWorldPosition(tmpR); return { left: tmpL, right: tmpR }; }
  function getDiegeticAnchorWorld() { tmpH.set(root.position.x, root.position.y + 1.75, root.position.z); return tmpH; }
  return { root, update, setGrappleBeam, getWingTips, getDiegeticAnchorWorld };
}
