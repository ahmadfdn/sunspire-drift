// Diegetic screen-space SVG Thermal Charge Ring projected beside the hero + contextual action prompt.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
const CIRCUMFERENCE = 2 * Math.PI * 32;
export function createThermalRing(camera, state, anchorsSystem, _relics, wayfarers) {
  const $ = (id) => document.getElementById(id);
  const anchorEl = $('diegetic-anchor'), arcEl = $('thermal-arc'), pctEl = $('thermal-pct'), unitEl = anchorEl.querySelector('.ring-unit');
  const tickEl = $('anchor-cost-tick'), promptEl = $('context-prompt');
  arcEl.style.strokeDasharray = `${CIRCUMFERENCE.toFixed(1)}`;
  const projected = new THREE.Vector3();
  function update(hero) {
    if (state.phase === 'victory' || state.mapOpen) { anchorEl.style.opacity = '0'; return; }
    anchorEl.style.opacity = '1';
    projected.copy(hero.getDiegeticAnchorWorld()).project(camera);
    const sx = (projected.x * 0.5 + 0.5) * window.innerWidth + 58, sy = (-projected.y * 0.5 + 0.5) * window.innerHeight - 10;
    anchorEl.style.left = `${Math.max(92, Math.min(window.innerWidth - 260, sx)).toFixed(1)}px`;
    anchorEl.style.top = `${Math.max(108, Math.min(window.innerHeight - 96, sy)).toFixed(1)}px`;
    const maxT = Math.max(1, state.maxThermal), rounded = Math.round(state.thermal), overcharged = rounded > THERMAL_CONFIG.baseMax;
    const ratio = Math.max(0, Math.min(1, state.thermal / maxT));
    arcEl.style.strokeDashoffset = (CIRCUMFERENCE * (1 - ratio)).toFixed(1);
    pctEl.textContent = String(rounded); if (unitEl) unitEl.textContent = overcharged ? 'OVERCHARGE' : 'THERMAL';
    arcEl.classList.remove('overcharge', 'mid', 'low');
    if (state.thermal <= THERMAL_CONFIG.lowWarningThreshold) arcEl.classList.add('low');
    else if (overcharged) arcEl.classList.add('overcharge');
    else if (ratio < 0.65) arcEl.classList.add('mid');
    tickEl.setAttribute('transform', `rotate(${((THERMAL_CONFIG.anchorCost / maxT) * 360).toFixed(1)} 42 42)`);
    let promptText = '';
    if (state.phase === 'playing') {
      if (state.canIgniteAnchor && state.nearestAnchorId) {
        const a = anchorsSystem.getById(state.nearestAnchorId);
        if (a) promptText = state.thermal >= THERMAL_CONFIG.anchorCost ? `[E] Ignite ${a.name} (-${THERMAL_CONFIG.anchorCost} Thermal)` : `Need ${THERMAL_CONFIG.anchorCost} Thermal for ${a.name}`;
      } else if (state.nearestWayfarerId && wayfarers) {
        const w = wayfarers.getById(state.nearestWayfarerId);
        if (w) promptText = `[E] Talk to ${w.name} (+25 Thermal)`;
      } else if (state.nearSkiff) promptText = '[F] Board Solar Wind-Skiff';
      else if (state.nearestGrappleId && state.player.mode !== 'skiff') promptText = `[Q] Grapple Perch (-${THERMAL_CONFIG.grappleCost} Thermal)`;
      else if (state.player.onUpdraft) promptText = 'UPDRAFT BRIDGE · +THERMAL LIFT';
      else if (state.biomeId === 'storm') promptText = 'STORM SHEAR · THERMAL DRAIN!';
    }
    promptEl.textContent = promptText; promptEl.classList.toggle('hidden', !promptText);
  }
  return { update };
}
