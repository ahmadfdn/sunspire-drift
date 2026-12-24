// Distance-framing third-person chase camera with FOV speed punch, trauma-squared screenshake, and terrain clearance.

import * as THREE from 'three';
import { sampleHeight } from '../world/terrain.js';

function pseudoNoise(t, seed) {
  const x = Math.sin(t * 12.9898 + seed * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function createChaseCamera(camera, state) {
  let yaw = state.player.yaw;
  let pitch = 0.24;
  let distance = 14.5;
  const baseFov = 56;
  let fovPunch = 0;
  let trauma = 0;
  let shakeClock = 0;

  const currentPos = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  function addTrauma(amount) {
    if (state.reducedMotion) return;
    trauma = Math.min(1, trauma + amount);
  }

  function punchFov(degrees) {
    if (state.reducedMotion) return;
    fovPunch = Math.min(10, fovPunch + degrees);
  }

  function setManualAngles(nextYaw, nextPitch = 0.22, nextDist = 14.5) {
    yaw = nextYaw;
    pitch = Math.max(-0.22, Math.min(0.82, nextPitch));
    distance = nextDist;
    snapToPlayer();
  }

  function getYaw() {
    return yaw;
  }

  function computeDesired() {
    const p = state.player;
    const activeDist = p.mode === 'glide' ? distance + 2.4 : p.mode === 'skiff' ? distance + 3.2 : distance;
    const horiz = Math.cos(pitch) * activeDist;
    const vert = Math.sin(pitch) * activeDist;

    // Camera sits behind hero (+sin(yaw), +cos(yaw)) looking forward toward horizon & landmarks
    desiredPos.set(
      p.x + Math.sin(yaw) * horiz,
      p.y + 3.2 + vert,
      p.z + Math.cos(yaw) * horiz,
    );

    const floorY = sampleHeight(desiredPos.x, desiredPos.z, desiredPos.y) + 1.8;
    if (desiredPos.y < floorY) desiredPos.y = floorY;

    // Look ahead of hero toward the distant horizon so Sunspire & landmarks sit cleanly in upper frame
    lookTarget.set(
      p.x - Math.sin(yaw) * 18,
      p.y + (p.mode === 'glide' ? 2.4 : 3.4),
      p.z - Math.cos(yaw) * 18,
    );
  }

  function snapToPlayer() {
    computeDesired();
    currentPos.copy(desiredPos);
    camera.position.copy(currentPos);
    camera.lookAt(lookTarget);
  }

  function update(dt, lookDelta) {
    yaw -= lookDelta.dx;
    pitch = Math.max(-0.18, Math.min(0.78, pitch + lookDelta.dy));

    // Gently follow player heading while gliding or riding Skiff when user isn't dragging mouse
    if (Math.abs(lookDelta.dx) < 0.0001 && (state.player.mode === 'glide' || state.player.mode === 'skiff')) {
      let diff = state.player.yaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * Math.min(1, dt * 1.45);
    }

    computeDesired();
    currentPos.lerp(desiredPos, Math.min(1, dt * 7.5));
    camera.position.copy(currentPos);

    // Trauma-squared screenshake
    shakeClock += dt;
    trauma = Math.max(0, trauma - 1.5 * dt);
    if (trauma > 0.001 && !state.reducedMotion) {
      const s = trauma * trauma;
      const freq = shakeClock * 30;
      camera.position.x += 0.55 * s * pseudoNoise(freq, 1);
      camera.position.y += 0.55 * s * pseudoNoise(freq, 2);
    }

    camera.lookAt(lookTarget);

    // Dynamic FOV punch decay
    if (fovPunch > 0.01) {
      fovPunch *= Math.exp(-dt / 0.24);
      if (fovPunch < 0.01) fovPunch = 0;
    }
    const modeFov = state.player.mode === 'glide' ? 3.5 : state.player.mode === 'skiff' ? 2.0 : 0;
    const nextFov = baseFov + modeFov + fovPunch;
    if (Math.abs(camera.fov - nextFov) > 0.05) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  return { update, snapToPlayer, addTrauma, punchFov, setManualAngles, getYaw };
}
