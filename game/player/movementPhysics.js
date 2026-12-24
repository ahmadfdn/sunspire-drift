// Weighty third-person movement physics: on-foot sprint/jump, deployable mechanical glider, grapple zip, and Wind-Skiff.
import { MOVE_CONFIG, THERMAL_CONFIG, WORLD_CONFIG } from '../core/config.js';
import { sampleBiome, sampleHeight } from '../world/terrain.js';

function normAng(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createMovementPhysics(state, bus, corridors, relics, anchors) {
  function step(dt, inp, camYaw) {
    const p = state.player;
    const s = state.skiff;
    const px0 = p.x, py0 = p.y, pz0 = p.z;

    state.nearSkiff = !s.occupied && Math.hypot(p.x - s.x, p.z - s.z) <= MOVE_CONFIG.skiffMountRange && Math.abs(p.y - s.y) < 5;
    if (inp.skiffPressed) {
      if (s.occupied) {
        s.occupied = false; p.mode = 'foot'; p.y = s.y + 1.2; p.vy = 7.5;
        bus.emit('skiffToggle', { occupied: false });
      } else if (state.nearSkiff) {
        s.occupied = true; p.mode = 'skiff'; p.grounded = true;
        p.x = s.x; p.y = s.y + 0.5; p.z = s.z; p.yaw = s.yaw;
        bus.emit('skiffToggle', { occupied: true });
      }
    }

    if (inp.grapplePressed && !s.occupied && state.nearestGrappleId && state.thermal >= THERMAL_CONFIG.grappleCost) {
      const perch = relics.getGrappleById(state.nearestGrappleId);
      if (perch) {
        state.thermal = Math.max(0, state.thermal - THERMAL_CONFIG.grappleCost);
        p.mode = 'grapple'; p.grounded = false; p.grappleTargetId = perch.id; p.grappleTimer = 0.52;
        bus.emit('grappleLatch', { perch });
      }
    }

    const updraft = corridors.sampleUpdraft(p.x, p.y, p.z);
    p.onUpdraft = updraft.strength > 0;
    if (p.onUpdraft) state.thermal = Math.min(state.maxThermal, state.thermal + THERMAL_CONFIG.bridgeGainPerSec * dt);

    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
    let wishX = fwdX * inp.moveZ + rightX * inp.moveX;
    let wishZ = fwdZ * inp.moveZ + rightZ * inp.moveX;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-4) { wishX /= wishLen; wishZ /= wishLen; }

    if (p.mode === 'skiff') stepSkiff(dt, inp);
    else if (p.mode === 'grapple') stepGrapple(dt);
    else if (p.mode === 'glide') stepGlider(dt, inp, wishX, wishZ, wishLen, updraft);
    else stepOnFoot(dt, inp, wishX, wishZ, wishLen, updraft);

    const radial = Math.hypot(p.x, p.z);
    if (radial > WORLD_CONFIG.radius - 10) {
      const k = (WORLD_CONFIG.radius - 10) / radial;
      p.x *= k; p.z *= k;
    }

    state.distanceTraveled += Math.hypot(p.x - px0, p.y - py0, p.z - pz0);
    const biome = sampleBiome(p.x, p.z);
    if (biome && biome.id !== state.biomeId) {
      state.biomeId = biome.id; state.biomeName = biome.name;
      bus.emit('biomeChanged', { biome });
    }

    const nearLit = anchors.isNearLitAnchor(p.x, p.z);
    if ((p.grounded && state.biomeId !== 'storm') || nearLit) {
      const rate = nearLit ? THERMAL_CONFIG.groundRegenPerSec * 2.2 : THERMAL_CONFIG.groundRegenPerSec;
      state.thermal = Math.min(state.maxThermal, state.thermal + rate * dt);
    }
  }

  function stepOnFoot(dt, inp, wishX, wishZ, wishLen, updraft) {
    const p = state.player;
    const maxS = inp.sprint ? MOVE_CONFIG.sprintSpeed : MOVE_CONFIG.walkSpeed;
    if (p.grounded) {
      p.coyoteTimer = MOVE_CONFIG.coyoteTime;
      const k = Math.min(1, MOVE_CONFIG.groundAccel * dt * 0.14);
      p.vx += (wishX * maxS - p.vx) * k;
      p.vz += (wishZ * maxS - p.vz) * k;
      if (wishLen < 0.05) {
        const d = Math.exp(-MOVE_CONFIG.groundFriction * dt);
        p.vx *= d; p.vz *= d;
      } else {
        p.yaw += normAng(Math.atan2(-wishX, -wishZ) - p.yaw) * Math.min(1, dt * 12);
        p.walkCycle += dt * (inp.sprint ? 12.5 : 9.0);
      }
      p.bank *= Math.exp(-10 * dt);
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      p.vx += wishX * MOVE_CONFIG.airAccel * dt;
      p.vz += wishZ * MOVE_CONFIG.airAccel * dt;
      if (inp.jumpPressed && p.coyoteTimer <= 0 && state.thermal > 2) {
        p.mode = 'glide'; p.vy = Math.max(p.vy, -1.5);
        if (Math.hypot(p.vx, p.vz) < MOVE_CONFIG.glideMinForward) {
          p.vx = -Math.sin(p.yaw) * MOVE_CONFIG.glideMinForward;
          p.vz = -Math.cos(p.yaw) * MOVE_CONFIG.glideMinForward;
        }
        return;
      }
    }
    p.jumpBufferTimer = inp.jumpPressed ? MOVE_CONFIG.jumpBuffer : Math.max(0, p.jumpBufferTimer - dt);
    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = MOVE_CONFIG.jumpVelocity; p.grounded = false; p.coyoteTimer = 0; p.jumpBufferTimer = 0;
      bus.emit('jump', {});
    }
    p.vy += (updraft.strength - MOVE_CONFIG.gravity) * dt;
    p.x += (p.vx + state.stormShearX * 0.35) * dt;
    p.z += (p.vz + state.stormShearZ * 0.35) * dt;
    p.y += p.vy * dt;
    resolveFloorContact();
  }

  function stepGlider(dt, inp, wishX, wishZ, wishLen, updraft) {
    const p = state.player;
    if (inp.jumpPressed && !p.grounded) { p.mode = 'foot'; return; }
    const boost = inp.sprint && state.thermal > 4;
    const drain = (boost ? THERMAL_CONFIG.boostDrainPerSec : THERMAL_CONFIG.glideDrainPerSec) * (p.onUpdraft ? 0 : 1);
    state.thermal = Math.max(0, state.thermal - drain * dt);

    if (wishLen > 0.05) {
      const diff = normAng(Math.atan2(-wishX, -wishZ) - p.yaw);
      p.yaw += diff * Math.min(1, MOVE_CONFIG.glideTurnRate * dt * 2.2);
      p.bank += (Math.max(-0.55, Math.min(0.55, -diff * 0.8)) - p.bank) * Math.min(1, dt * 8);
    } else p.bank *= Math.exp(-5 * dt);

    const tgtSpd = boost ? MOVE_CONFIG.glideMaxForward : MOVE_CONFIG.glideMinForward + 6;
    p.vx += (-Math.sin(p.yaw) * tgtSpd - p.vx) * Math.min(1, dt * 3.8);
    p.vz += (-Math.cos(p.yaw) * tgtSpd - p.vz) * Math.min(1, dt * 3.8);
    const tgtVy = updraft.strength > 0 ? Math.min(18, updraft.strength * 0.65) : -(MOVE_CONFIG.glideSinkBase + (boost ? -1.4 : 0));
    p.vy += (tgtVy - p.vy) * Math.min(1, dt * 3.5);
    p.pitch = Math.max(-0.45, Math.min(0.45, p.vy * 0.04));
    p.x += (p.vx + state.stormShearX) * dt;
    p.z += (p.vz + state.stormShearZ) * dt;
    p.y += p.vy * dt;
    if (state.thermal <= 0 && !p.onUpdraft) p.mode = 'foot';
    resolveFloorContact();
  }

  function stepGrapple(dt) {
    const p = state.player;
    const perch = relics.getGrappleById(p.grappleTargetId);
    p.grappleTimer -= dt;
    if (!perch || p.grappleTimer <= 0) {
      p.grappleTargetId = null; p.mode = 'glide'; p.vy = Math.max(p.vy, 11.5); return;
    }
    const dx = perch.x - p.x, dy = perch.y + 2.4 - p.y, dz = perch.z - p.z;
    const dist = Math.hypot(dx, dy, dz) || 1;
    p.vx = (dx / dist) * MOVE_CONFIG.grapplePullSpeed;
    p.vy = (dy / dist) * MOVE_CONFIG.grapplePullSpeed;
    p.vz = (dz / dist) * MOVE_CONFIG.grapplePullSpeed;
    p.yaw = Math.atan2(-dx, -dz);
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (dist < 4.5) { p.grappleTargetId = null; p.mode = 'glide'; p.vy = 14.5; }
  }

  function stepSkiff(dt, inp) {
    const p = state.player, s = state.skiff;
    s.yaw -= inp.moveX * MOVE_CONFIG.skiffTurnRate * dt;
    const maxS = inp.sprint ? MOVE_CONFIG.skiffBoostSpeed : MOVE_CONFIG.skiffSpeed;
    s.speed += (inp.moveZ * maxS - s.speed) * Math.min(1, dt * 4.5);
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    s.x += fx * s.speed * dt; s.z += fz * s.speed * dt;
    const rideY = Math.max(WORLD_CONFIG.seaLevel + 0.75, sampleHeight(s.x, s.z, s.y + 3) + 0.45);
    if (rideY - s.y > 4.2) { s.x -= fx * s.speed * dt * 1.1; s.z -= fz * s.speed * dt * 1.1; s.speed *= -0.25; }
    else s.y += (rideY - s.y) * Math.min(1, dt * 9);
    p.x = s.x; p.y = s.y + 0.45; p.z = s.z;
    p.vx = fx * s.speed; p.vy = 0; p.vz = fz * s.speed;
    p.yaw = s.yaw; p.bank = inp.moveX * 0.35; p.grounded = true;
  }

  function resolveFloorContact() {
    const p = state.player;
    const floor = sampleHeight(p.x, p.z, p.y);
    if (p.y <= floor) {
      p.y = floor; p.vy = 0; p.grounded = true;
      if (p.mode === 'glide') p.mode = 'foot';
    } else if (p.y < WORLD_CONFIG.seaLevel + 0.35) {
      p.y = WORLD_CONFIG.seaLevel + 0.35;
      if (state.thermal > 8) { p.vy = 13.5; p.mode = 'glide'; }
      else { p.vy = 0; p.grounded = true; }
    } else p.grounded = false;
  }

  return { step };
}
