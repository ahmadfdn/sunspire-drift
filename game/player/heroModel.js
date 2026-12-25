// Articulated third-person explorer rig: tunic, flared cape, crimson scarf, swept gull-wing glider & grapple tether.
import * as THREE from 'three';
export function createHeroModel(sc, mat) {
  const root = new THREE.Group(); root.name = 'heroExplorer'; sc.add(root);
  const bp = new THREE.Group(); root.add(bp);
  const add = (g, m, x, y, z, rx = 0, sh = false) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; if (sh) o.castShadow = true; bp.add(o); return o; };
  add(new THREE.CylinderGeometry(0.36, 0.52, 1.05, 8), mat.heroTunic, 0, 1.18, 0, 0, true);
  add(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 8), mat.gildedBrass, 0, 0.84, 0);
  add(new THREE.ConeGeometry(0.66, 0.52, 8), mat.heroTunic, 0, 1.62, 0, 0, true);
  const cape = add(new THREE.BoxGeometry(0.74, 0.08, 1.08), mat.heroTunic, 0, 1.32, 0.62, -0.34, true);
  add(new THREE.SphereGeometry(0.28, 10, 8), mat.heroSkin, 0, 1.94, -0.02, 0, true);
  add(new THREE.ConeGeometry(0.36, 0.5, 8), mat.heroTunic, 0, 2.08, 0.08, 0.42);
  add(new THREE.BoxGeometry(0.36, 0.12, 0.16), mat.gildedBrass, 0, 1.98, -0.22);
  add(new THREE.BoxGeometry(0.52, 0.64, 0.3), mat.woodBeam, 0, 1.32, 0.34, 0, true);
  const coreM = new THREE.MeshStandardMaterial({ color: 0x5ef8ff, emissive: 0x1ee6ff, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.3 });
  add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), coreM, 0, 1.34, 0.51, Math.PI / 2);
  const lgG = new THREE.CapsuleGeometry(0.13, 0.55, 4, 6), amG = new THREE.CapsuleGeometry(0.1, 0.5, 4, 6);
  const lL = add(lgG, mat.woodBeam, -0.2, 0.42, 0, 0, true), rL = add(lgG, mat.woodBeam, 0.2, 0.42, 0, 0, true);
  const lA = add(amG, mat.heroTunic, -0.48, 1.34, 0), rA = add(amG, mat.heroTunic, 0.48, 1.34, 0);
  const scarf = []; let prev = bp;
  for (let i = 0; i < 4; i += 1) { const pv = new THREE.Group(); pv.position.set(0, i === 0 ? 1.66 : 0, i === 0 ? 0.28 : 0.42); const rb = new THREE.Mesh(new THREE.BoxGeometry(0.28 - i * 0.03, 0.06, 0.48), mat.heroScarf); rb.position.z = 0.22; rb.castShadow = true; pv.add(rb); prev.add(pv); scarf.push(pv); prev = pv; }
  const gRoot = new THREE.Group(); gRoot.position.set(0, 1.68, 0.24); bp.add(gRoot);
  function mkW(sd) {
    const w = new THREE.Group(), mk = (g, m, x, y, z, rx, ry, rz, sh) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (sh) o.castShadow = true; w.add(o); };
    mk(new THREE.BoxGeometry(1.75, 0.11, 0.16), mat.gildedBrass, sd * 0.88, 0.22, -0.06, 0, -sd * 0.16, sd * 0.22);
    mk(new THREE.BoxGeometry(1.7, 0.07, 1.18), mat.wingCanvas, sd * 0.88, 0.2, 0.34, 0.16, -sd * 0.16, sd * 0.22, true);
    mk(new THREE.BoxGeometry(1.72, 0.085, 0.24), mat.heroScarf, sd * 0.88, 0.22, 0.56, 0.16, -sd * 0.16, sd * 0.22);
    mk(new THREE.BoxGeometry(1.85, 0.065, 0.96), mat.wingCanvas, sd * 2.48, 0.26, 0.64, 0.14, -sd * 0.36, -sd * 0.14, true);
    mk(new THREE.BoxGeometry(1.86, 0.08, 0.22), mat.heroScarf, sd * 2.48, 0.28, 0.84, 0.14, -sd * 0.36, -sd * 0.14);
    mk(new THREE.BoxGeometry(0.1, 0.48, 0.86), mat.gildedBrass, sd * 3.32, 0.24, 0.98, 0, 0, -sd * 0.26);
    const tip = new THREE.Object3D(); tip.position.set(sd * 3.34, 0.22, 1.05); w.add(tip); return { w, tip };
  }
  const lw = mkW(-1), rw = mkW(1); gRoot.add(lw.w, rw.w);
  const gGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]);
  const gLine = new THREE.Line(gGeo, new THREE.LineBasicMaterial({ color: 0x62f8ff })); gLine.visible = false; sc.add(gLine);
  const shDisc = new THREE.Mesh(new THREE.CircleGeometry(0.82, 14), new THREE.MeshBasicMaterial({ color: 0x16242b, transparent: true, opacity: 0.32, depthWrite: false })); shDisc.rotation.x = -Math.PI / 2; sc.add(shDisc);
  const tL = new THREE.Vector3(), tR = new THREE.Vector3(), tH = new THREE.Vector3();
  return {
    root,
    update(dt, st) {
      const p = st.player; root.position.set(p.x, p.y, p.z); root.rotation.y = p.yaw;
      const gl = p.mode === 'glide', gr = p.mode === 'grapple', sk = p.mode === 'skiff';
      p.wingDeploy += ((gl || gr ? 1 : 0) - p.wingDeploy) * Math.min(1, dt * 11);
      bp.rotation.x += ((gl ? -0.42 + p.pitch * 0.35 : sk ? -0.1 : 0) - bp.rotation.x) * Math.min(1, dt * 10);
      bp.rotation.z += (p.bank - bp.rotation.z) * Math.min(1, dt * 10); bp.position.y = sk ? 0.55 : 0;
      gRoot.visible = p.wingDeploy > 0.04; const ws = 0.25 + p.wingDeploy * 0.85;
      lw.w.scale.set(ws, 1, ws); rw.w.scale.set(ws, 1, ws); lw.w.rotation.z = (1 - p.wingDeploy) * 1.15 - p.bank * 0.2; rw.w.rotation.z = -(1 - p.wingDeploy) * 1.15 - p.bank * 0.2;
      const hs = Math.hypot(p.vx, p.vz);
      if (gl || gr) { lL.rotation.x = 0.55; rL.rotation.x = 0.45; lA.rotation.z = 0.72; rA.rotation.z = -0.72; }
      else if (sk) { lL.rotation.x = -0.35; rL.rotation.x = 0.25; lA.rotation.z = 0.35; rA.rotation.z = -0.35; }
      else { const sw = Math.sin(p.walkCycle) * Math.min(1, hs / 12) * 0.65; lL.rotation.x = sw; rL.rotation.x = -sw; lA.rotation.x = -sw * 0.7; rA.rotation.x = sw * 0.7; lA.rotation.z = 0.14; rA.rotation.z = -0.14; }
      const wd = Math.min(1.6, 0.35 + hs * 0.045); cape.rotation.x = -0.28 - wd * 0.26 + Math.sin(st.elapsed * 5.8) * 0.07;
      for (let i = 0; i < scarf.length; i += 1) { scarf[i].rotation.y = Math.sin(st.elapsed * (6.5 + wd * 3.5) - i * 1.15) * 0.22 * wd + p.bank * 0.35; scarf[i].rotation.x = -0.18 - wd * 0.16 + Math.cos(st.elapsed * 5.2 - i) * 0.08; }
      const r = st.thermal / Math.max(1, st.maxThermal);
      if (r < 0.28) { coreM.color.setHex(0xff5238); coreM.emissive.setHex(0xff2a14); } else if (r < 0.55) { coreM.color.setHex(0xffbe3b); coreM.emissive.setHex(0xff8c1a); } else { coreM.color.setHex(0x5ef8ff); coreM.emissive.setHex(0x1ee6ff); }
      shDisc.position.set(p.x, p.y - 0.02, p.z); shDisc.visible = p.grounded && !sk;
    },
    setGrappleBeam(on, tgt) { gLine.visible = on && Boolean(tgt); if (!gLine.visible) return; const a = gGeo.attributes.position.array; a[0] = root.position.x; a[1] = root.position.y + 1.45; a[2] = root.position.z; a[3] = tgt.x; a[4] = tgt.y; a[5] = tgt.z; gGeo.attributes.position.needsUpdate = true; },
    getWingTips() { lw.tip.getWorldPosition(tL); rw.tip.getWorldPosition(tR); return { left: tL, right: tR }; },
    getDiegeticAnchorWorld() { tH.set(root.position.x, root.position.y + 1.75, root.position.z); return tH; },
  };
}
