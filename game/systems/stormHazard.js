// Storm Spire active hazard system: lateral wind-shear gusts, Thermal drain, lightning strikes, and burnout recovery.

import { THERMAL_CONFIG } from '../core/config.js';
import { getBiomeById } from '../world/biomes.js';

export function createStormHazardSystem(state, bus) {
  const stormBiome = getBiomeById('storm');
  let lightningCooldown = 2.2;

  function step(dt) {
    const p = state.player;
    const dist = Math.hypot(p.x - stormBiome.cx, p.z - stormBiome.cz);
    const inStorm = dist <= stormBiome.radius * 1.08;

    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.8);

    if (inStorm && !p.onUpdraft) {
      const intensity = Math.max(0.25, 1 - dist / (stormBiome.radius * 1.15));
      state.stormExposure = Math.min(1, state.stormExposure + dt * 1.4);

      // Lateral swirling wind-shear gusts
      const gustAngle = state.elapsed * 0.9 + Math.sin(state.elapsed * 2.2) * 0.6;
      const shearMag = 11.5 * intensity;
      state.stormShearX = Math.cos(gustAngle) * shearMag;
      state.stormShearZ = Math.sin(gustAngle) * shearMag;

      // Rapid Thermal Charge drain while exposed to storm shear
      const drain = THERMAL_CONFIG.stormDrainPerSec * (0.65 + intensity * 0.65);
      state.thermal = Math.max(0, state.thermal - drain * dt);

      lightningCooldown -= dt;
      if (lightningCooldown <= 0) {
        lightningCooldown = 1.6 + state.rng() * 1.8;
        state.lightningFlash = 1.0;
        bus.emit('stormHazard', {
          x: p.x + (state.rng() - 0.5) * 28,
          y: p.y + 4,
          z: p.z + (state.rng() - 0.5) * 28,
          intensity,
        });
      }

      if (state.thermal <= 0) {
        triggerBurnout(
          'LOST LIFT IN STORM SPIRE',
          `Thermal Charge depleted to 0 inside Storm Spire wind-shear (${state.ignitedAnchors.size}/3 Anchors lit). Ignite Wind Anchors for permanent updraft bridges or chain cyan Wind Rings before diving into Storm Spire.`,
        );
      }
    } else {
      state.stormExposure = Math.max(0, state.stormExposure - dt * 1.8);
      state.stormShearX *= Math.exp(-6 * dt);
      state.stormShearZ *= Math.exp(-6 * dt);
    }
  }

  function triggerBurnout(title, cause) {
    if (state.phase !== 'playing') return;
    state.phase = 'failed';
    state.failCount += 1;
    state.failTitle = title;
    state.failCause = cause;
    state.ringStreak = 0;
    bus.emit('thermalDepleted', { title, cause });
  }

  function respawnAtSafeAnchor() {
    const rp = state.respawnPoint;
    state.phase = 'playing';
    state.player.x = rp.x;
    state.player.y = rp.y;
    state.player.z = rp.z;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.vz = 0;
    state.player.yaw = rp.yaw;
    state.player.mode = 'foot';
    state.player.grounded = true;
    state.skiff.occupied = false;
    state.thermal = state.maxThermal;
    state.stormExposure = 0;
    state.stormShearX = 0;
    state.stormShearZ = 0;
    state.failTitle = '';
    state.failCause = '';
    bus.emit('respawn', { label: rp.label });
  }

  return { step, triggerBurnout, respawnAtSafeAnchor };
}
