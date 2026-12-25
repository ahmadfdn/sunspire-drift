// Weighty third-person movement physics: on-foot sprint/jump, deployable glider, grapple zip & Wind-Skiff.
import { MOVE_CONFIG as MC, THERMAL_CONFIG as TC, WORLD_CONFIG as WC } from '../core/config.js';
import { sampleBiome, sampleHeight } from '../world/terrain.js';
const nAng = (a) => { while (a > Math.PI) a -= 6.283185; while (a < -Math.PI) a += 6.283185; return a; };
export function createMovementPhysics(st, bus, cor, rel, anc) {
  function floorFix() {
    const p = st.player, fl = sampleHeight(p.x, p.z, p.y);
    if (p.y <= fl) { p.y = fl; p.vy = 0; p.grounded = true; if (p.mode === 'glide') p.mode = 'foot'; }
    else if (p.y < WC.seaLevel + 0.35) { p.y = WC.seaLevel + 0.35; if (st.thermal > 8) { p.vy = 13.5; p.mode = 'glide'; } else { p.vy = 0; p.grounded = true; } }
    else p.grounded = false;
  }
  function step(dt, inp, cYaw) {
    const p = st.player, s = st.skiff, x0 = p.x, y0 = p.y, z0 = p.z;
    st.nearSkiff = !s.occupied && Math.hypot(p.x - s.x, p.z - s.z) <= MC.skiffMountRange && Math.abs(p.y - s.y) < 5;
    if (inp.skiffPressed) {
      if (s.occupied) { s.occupied = false; p.mode = 'foot'; p.y = s.y + 1.2; p.vy = 7.5; bus.emit('skiffToggle', { occupied: false }); }
      else if (st.nearSkiff) { s.occupied = true; p.mode = 'skiff'; p.grounded = true; p.x = s.x; p.y = s.y + 0.5; p.z = s.z; p.yaw = s.yaw; bus.emit('skiffToggle', { occupied: true }); }
    }
    if (inp.grapplePressed && !s.occupied && st.nearestGrappleId && st.thermal >= TC.grappleCost) {
      const pr = rel.getGrappleById(st.nearestGrappleId);
      if (pr) { st.thermal = Math.max(0, st.thermal - TC.grappleCost); p.mode = 'grapple'; p.grounded = false; p.grappleTargetId = pr.id; p.grappleTimer = 0.52; bus.emit('grappleLatch', { perch: pr }); }
    }
    const up = cor.sampleUpdraft(p.x, p.y, p.z); p.onUpdraft = up.strength > 0;
    if (p.onUpdraft) st.thermal = Math.min(st.maxThermal, st.thermal + TC.bridgeGainPerSec * dt);
    let wx = -Math.sin(cYaw) * inp.moveZ + Math.cos(cYaw) * inp.moveX, wz = -Math.cos(cYaw) * inp.moveZ - Math.sin(cYaw) * inp.moveX;
    const wl = Math.hypot(wx, wz); if (wl > 1e-4) { wx /= wl; wz /= wl; }
    if (p.mode === 'skiff') {
      s.yaw -= inp.moveX * MC.skiffTurnRate * dt; s.speed += (inp.moveZ * (inp.sprint ? MC.skiffBoostSpeed : MC.skiffSpeed) - s.speed) * Math.min(1, dt * 4.5);
      const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw); s.x += fx * s.speed * dt; s.z += fz * s.speed * dt;
      const rY = Math.max(WC.seaLevel + 0.75, sampleHeight(s.x, s.z, s.y + 3) + 0.45);
      if (rY - s.y > 4.2) { s.x -= fx * s.speed * dt * 1.1; s.z -= fz * s.speed * dt * 1.1; s.speed *= -0.25; } else s.y += (rY - s.y) * Math.min(1, dt * 9);
      Object.assign(p, { x: s.x, y: s.y + 0.45, z: s.z, vx: fx * s.speed, vy: 0, vz: fz * s.speed, yaw: s.yaw, bank: inp.moveX * 0.35, grounded: true });
    } else if (p.mode === 'grapple') {
      const pr = rel.getGrappleById(p.grappleTargetId); p.grappleTimer -= dt;
      if (!pr || p.grappleTimer <= 0) { p.grappleTargetId = null; p.mode = 'glide'; p.vy = Math.max(p.vy, 11.5); }
      else { const dx = pr.x - p.x, dy = pr.y + 2.4 - p.y, dz = pr.z - p.z, ds = Math.hypot(dx, dy, dz) || 1; p.vx = (dx / ds) * MC.grapplePullSpeed; p.vy = (dy / ds) * MC.grapplePullSpeed; p.vz = (dz / ds) * MC.grapplePullSpeed; p.yaw = Math.atan2(-dx, -dz); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (ds < 4.5) { p.grappleTargetId = null; p.mode = 'glide'; p.vy = 14.5; } }
    } else if (p.mode === 'glide') {
      if (inp.jumpPressed && !p.grounded) p.mode = 'foot';
      else {
        const b = inp.sprint && st.thermal > 4; st.thermal = Math.max(0, st.thermal - (b ? TC.boostDrainPerSec : TC.glideDrainPerSec) * (p.onUpdraft ? 0 : 1) * dt);
        if (wl > 0.05) { const df = nAng(Math.atan2(-wx, -wz) - p.yaw); p.yaw += df * Math.min(1, MC.glideTurnRate * dt * 2.2); p.bank += (Math.max(-0.55, Math.min(0.55, -df * 0.8)) - p.bank) * Math.min(1, dt * 8); } else p.bank *= Math.exp(-5 * dt);
        const ts = b ? MC.glideMaxForward : MC.glideMinForward + 6, tv = up.strength > 0 ? Math.min(18, up.strength * 0.65) : -(MC.glideSinkBase + (b ? -1.4 : 0));
        p.vx += (-Math.sin(p.yaw) * ts - p.vx) * Math.min(1, dt * 3.8); p.vz += (-Math.cos(p.yaw) * ts - p.vz) * Math.min(1, dt * 3.8); p.vy += (tv - p.vy) * Math.min(1, dt * 3.5);
        p.pitch = Math.max(-0.45, Math.min(0.45, p.vy * 0.04)); p.x += (p.vx + st.stormShearX) * dt; p.z += (p.vz + st.stormShearZ) * dt; p.y += p.vy * dt;
        if (st.thermal <= 0 && !p.onUpdraft) p.mode = 'foot'; floorFix();
      }
    } else {
      const ms = inp.sprint ? MC.sprintSpeed : MC.walkSpeed;
      if (p.grounded) {
        p.coyoteTimer = MC.coyoteTime; const k = Math.min(1, MC.groundAccel * dt * 0.14); p.vx += (wx * ms - p.vx) * k; p.vz += (wz * ms - p.vz) * k;
        if (wl < 0.05) { const d = Math.exp(-MC.groundFriction * dt); p.vx *= d; p.vz *= d; } else { p.yaw += nAng(Math.atan2(-wx, -wz) - p.yaw) * Math.min(1, dt * 12); p.walkCycle += dt * (inp.sprint ? 12.5 : 9); }
        p.bank *= Math.exp(-10 * dt);
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt); p.vx += wx * MC.airAccel * dt; p.vz += wz * MC.airAccel * dt;
        if (inp.jumpPressed && p.coyoteTimer <= 0 && st.thermal > 2) { p.mode = 'glide'; p.vy = Math.max(p.vy, -1.5); if (Math.hypot(p.vx, p.vz) < MC.glideMinForward) { p.vx = -Math.sin(p.yaw) * MC.glideMinForward; p.vz = -Math.cos(p.yaw) * MC.glideMinForward; } }
      }
      if (p.mode === 'foot') {
        p.jumpBufferTimer = inp.jumpPressed ? MC.jumpBuffer : Math.max(0, p.jumpBufferTimer - dt);
        if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) { p.vy = MC.jumpVelocity; p.grounded = false; p.coyoteTimer = p.jumpBufferTimer = 0; bus.emit('jump', {}); }
        p.vy += (up.strength - MC.gravity) * dt; p.x += (p.vx + st.stormShearX * 0.35) * dt; p.z += (p.vz + st.stormShearZ * 0.35) * dt; p.y += p.vy * dt; floorFix();
      }
    }
    const rad = Math.hypot(p.x, p.z); if (rad > WC.radius - 10) { const k = (WC.radius - 10) / rad; p.x *= k; p.z *= k; }
    st.distanceTraveled += Math.hypot(p.x - x0, p.y - y0, p.z - z0);
    const bm = sampleBiome(p.x, p.z); if (bm && bm.id !== st.biomeId) { st.biomeId = bm.id; st.biomeName = bm.name; bus.emit('biomeChanged', { biome: bm }); }
    const nL = anc.isNearLitAnchor(p.x, p.z);
    if ((p.grounded && st.biomeId !== 'storm') || nL) st.thermal = Math.min(st.maxThermal, st.thermal + (nL ? TC.groundRegenPerSec * 2.2 : TC.groundRegenPerSec) * dt);
  }
  return { step };
}
