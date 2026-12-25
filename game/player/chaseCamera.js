// Distance-framing third-person chase camera with FOV punch, trauma-squared screenshake, and terrain clearance.
import * as THREE from 'three';
import { sampleHeight } from '../world/terrain.js';

const pseudoNoise = (t, s) => { const x = Math.sin(t * 12.9898 + s * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

export function createChaseCamera(camera, state) {
  let yaw = state.player.yaw, pitch = 0.24, distance = 14.5, fovPunch = 0, trauma = 0, shakeClock = 0;
  const baseFov = 56, cur = new THREE.Vector3(), des = new THREE.Vector3(), look = new THREE.Vector3();

  function addTrauma(a) { if (!state.reducedMotion) trauma = Math.min(1, trauma + a); }
  function punchFov(d) { if (!state.reducedMotion) fovPunch = Math.min(10, fovPunch + d); }
  function setManualAngles(y, p = 0.22, d = 14.5) { yaw = y; pitch = Math.max(-0.22, Math.min(0.82, p)); distance = d; snapToPlayer(); }
  function getYaw() { return yaw; }

  function computeDesired() {
    const p = state.player;
    const d = p.mode === 'glide' ? distance + 2.4 : p.mode === 'skiff' ? distance + 3.2 : distance;
    des.set(p.x + Math.sin(yaw) * Math.cos(pitch) * d, p.y + 3.2 + Math.sin(pitch) * d, p.z + Math.cos(yaw) * Math.cos(pitch) * d);
    const floorY = sampleHeight(des.x, des.z, des.y) + 1.8;
    if (des.y < floorY) des.y = floorY;
    look.set(p.x - Math.sin(yaw) * 18, p.y + (p.mode === 'glide' ? 2.4 : 3.4), p.z - Math.cos(yaw) * 18);
  }

  function snapToPlayer() { computeDesired(); cur.copy(des); camera.position.copy(cur); camera.lookAt(look); }

  function update(dt, lookDelta) {
    yaw -= lookDelta.dx; pitch = Math.max(-0.18, Math.min(0.78, pitch + lookDelta.dy));
    if (Math.abs(lookDelta.dx) < 1e-4 && (state.player.mode === 'glide' || state.player.mode === 'skiff')) {
      let diff = state.player.yaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * Math.min(1, dt * 1.45);
    }
    computeDesired();
    cur.lerp(des, Math.min(1, dt * 7.5));
    camera.position.copy(cur);
    shakeClock += dt; trauma = Math.max(0, trauma - 1.5 * dt);
    if (trauma > 0.001 && !state.reducedMotion) {
      const s = trauma * trauma, f = shakeClock * 30;
      camera.position.x += 0.55 * s * pseudoNoise(f, 1);
      camera.position.y += 0.55 * s * pseudoNoise(f, 2);
    }
    camera.lookAt(look);
    if (fovPunch > 0.01) { fovPunch *= Math.exp(-dt / 0.24); if (fovPunch < 0.01) fovPunch = 0; }
    const nextFov = baseFov + (state.player.mode === 'glide' ? 3.5 : state.player.mode === 'skiff' ? 2.0 : 0) + fovPunch;
    if (Math.abs(camera.fov - nextFov) > 0.05) { camera.fov = nextFov; camera.updateProjectionMatrix(); }
  }
  return { update, snapToPlayer, addTrauma, punchFov, setManualAngles, getYaw };
}
