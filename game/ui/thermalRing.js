// Diegetic screen-space SVG Thermal Charge Ring projected beside the hero + contextual prompt.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';

const CIRC = 2 * Math.PI * 32;

export function createThermalRing(camera, state, anchors, _relics, wayfarers) {
  const $ = (id) => document.getElementById(id);
  const anchorEl = $('diegetic-anchor'); const arcEl = $('thermal-arc');
  const pctEl = $('thermal-pct'); const unitEl = anchorEl.querySelector('.ring-unit');
  const tickEl = $('anchor-cost-tick'); const promptEl = $('context-prompt');
  arcEl.style.strokeDasharray = `${CIRC.toFixed(1)}`;
  const proj = new THREE.Vector3();

  function update(hero) {
    if (state.phase === 'victory' || state.mapOpen) { anchorEl.style.opacity = '0'; return; }
    anchorEl.style.opacity = '1';
    proj.copy(hero.getDiegeticAnchorWorld()).project(camera);
    const sx = (proj.x * 0.5 + 0.5) * window.innerWidth + 58;
    const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight - 10;
    anchorEl.style.left = `${Math.max(92, Math.min(window.innerWidth - 260, sx)).toFixed(1)}px`;
    anchorEl.style.top = `${Math.max(108, Math.min(window.innerHeight - 96, sy)).toFixed(1)}px`;

    const maxT = Math.max(1, state.maxThermal);
    const rounded = Math.round(state.thermal);
    const over = rounded > THERMAL_CONFIG.baseMax;
    const ratio = Math.max(0, Math.min(1, state.thermal / maxT));
    arcEl.style.strokeDashoffset = (CIRC * (1 - ratio)).toFixed(1);
    pctEl.textContent = String(rounded);
    if (unitEl) unitEl.textContent = over ? 'OVERCHARGE' : 'THERMAL';
    arcEl.classList.remove('overcharge', 'mid', 'low');
    if (state.thermal <= THERMAL_CONFIG.lowWarningThreshold) arcEl.classList.add('low');
    else if (over) arcEl.classList.add('overcharge');
    else if (ratio < 0.65) arcEl.classList.add('mid');
    tickEl.setAttribute('transform', `rotate(${((THERMAL_CONFIG.anchorCost / maxT) * 360).toFixed(1)} 42 42)`);

    let text = '';
    if (state.phase === 'playing') {
      if (state.canIgniteAnchor && state.nearestAnchorId) {
        const a = anchors.getById(state.nearestAnchorId);
        if (a) text = state.thermal >= THERMAL_CONFIG.anchorCost ? `[E] Ignite ${a.name} (-${THERMAL_CONFIG.anchorCost} Thermal)` : `Need ${THERMAL_CONFIG.anchorCost} Thermal for ${a.name}`;
      } else if (state.nearestWayfarerId && wayfarers) {
        const w = wayfarers.getById(state.nearestWayfarerId);
        if (w) text = `[E] Talk to ${w.name} (+25 Thermal)`;
      } else if (state.nearSkiff) text = '[F] Board Solar Wind-Skiff';
      else if (state.nearestGrappleId && state.player.mode !== 'skiff') text = `[Q] Grapple Perch (-${THERMAL_CONFIG.grappleCost} Thermal)`;
      else if (state.player.onUpdraft) text = 'UPDRAFT BRIDGE · +THERMAL LIFT';
      else if (state.biomeId === 'storm') text = 'STORM SHEAR · THERMAL DRAIN!';
    }
    promptEl.textContent = text;
    promptEl.classList.toggle('hidden', !text);
  }

  return { update };
}
