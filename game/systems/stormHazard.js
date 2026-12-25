// Storm Spire active hazard system: lateral wind-shear gusts, Thermal drain, lightning strikes, and Tempest Anchor calming.
import { THERMAL_CONFIG } from '../core/config.js';
import { getBiomeById } from '../world/biomes.js';

export function createStormHazardSystem(state, bus) {
  const stormBiome = getBiomeById('storm');
  let lightningCooldown = 2.0;

  function step(dt) {
    const p = state.player;
    const dist = Math.hypot(p.x - stormBiome.cx, p.z - stormBiome.cz);
    const stormCalmed = state.ignitedAnchors.has('anchor-storm');
    const inActiveStorm = !stormCalmed && dist <= stormBiome.radius * 1.08;
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.8);

    if (inActiveStorm && !p.onUpdraft) {
      const intensity = Math.max(0.25, 1 - dist / (stormBiome.radius * 1.15));
      state.stormExposure = Math.min(1, state.stormExposure + dt * 1.4);
      const gustAngle = state.elapsed * 0.9 + Math.sin(state.elapsed * 2.2) * 0.6;
      state.stormShearX = Math.cos(gustAngle) * 11.5 * intensity;
      state.stormShearZ = Math.sin(gustAngle) * 11.5 * intensity;

      const drain = THERMAL_CONFIG.stormDrainPerSec * (0.65 + intensity * 0.65);
      state.thermal = Math.max(0, state.thermal - drain * dt);

      lightningCooldown -= dt;
      if (lightningCooldown <= 0) {
        lightningCooldown = 1.5 + state.rng() * 1.6;
        state.lightningFlash = 1.0;
        bus.emit('stormHazard', { x: p.x + (state.rng() - 0.5) * 28, y: p.y + 4, z: p.z + (state.rng() - 0.5) * 28, intensity });
      }
      if (state.thermal <= 0) {
        triggerBurnout(
          'LOST LIFT IN STORM SPIRE',
          `Thermal Charge depleted to 0 inside Storm Spire wind-shear (${state.ignitedAnchors.size}/4 Anchors lit). Ignite Wind Anchors for permanent sky-bridges or light Tempest Anchor to calm the storm.`,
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
    state.phase = 'failed'; state.failCount += 1; state.failTitle = title; state.failCause = cause; state.ringStreak = 0;
    bus.emit('thermalDepleted', { title, cause });
  }

  function respawnAtSafeAnchor() {
    const rp = state.respawnPoint;
    state.phase = 'playing';
    Object.assign(state.player, { x: rp.x, y: rp.y, z: rp.z, vx: 0, vy: 0, vz: 0, yaw: rp.yaw, mode: 'foot', grounded: true });
    state.skiff.occupied = false; state.thermal = state.maxThermal;
    state.stormExposure = state.stormShearX = state.stormShearZ = 0;
    state.failTitle = state.failCause = '';
    bus.emit('respawn', { label: rp.label });
  }

  return { step, triggerBurnout, respawnAtSafeAnchor };
}
