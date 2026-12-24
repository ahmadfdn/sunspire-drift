// Diegetic screen-space SVG Thermal Charge Ring projected beside the hero + contextual action prompt.

import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';

const CIRCUMFERENCE = 2 * Math.PI * 32;

export function createThermalRing(camera, state, anchorsSystem, _relicsSystem) {
  const anchorEl = document.getElementById('diegetic-anchor');
  const arcEl = document.getElementById('thermal-arc');
  const pctEl = document.getElementById('thermal-pct');
  const tickEl = document.getElementById('anchor-cost-tick');
  const promptEl = document.getElementById('context-prompt');

  arcEl.style.strokeDasharray = `${CIRCUMFERENCE.toFixed(1)}`;
  const projected = new THREE.Vector3();

  function update(hero) {
    if (state.phase === 'victory' || state.mapOpen) {
      anchorEl.style.opacity = '0';
      return;
    }
    anchorEl.style.opacity = '1';

    // Project beside hero in screen space, clamped to comfortable viewport bounds
    projected.copy(hero.getDiegeticAnchorWorld()).project(camera);
    const sx = (projected.x * 0.5 + 0.5) * window.innerWidth + 58;
    const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight - 10;
    const clampedX = Math.max(92, Math.min(window.innerWidth - 260, sx));
    const clampedY = Math.max(108, Math.min(window.innerHeight - 96, sy));
    anchorEl.style.left = `${clampedX.toFixed(1)}px`;
    anchorEl.style.top = `${clampedY.toFixed(1)}px`;

    // Update radial arc & 35-Thermal Anchor ignition cost tick
    const maxT = Math.max(1, state.maxThermal);
    const ratio = Math.max(0, Math.min(1, state.thermal / maxT));
    const offset = CIRCUMFERENCE * (1 - ratio);
    arcEl.style.strokeDashoffset = offset.toFixed(1);
    pctEl.textContent = String(Math.round(state.thermal));

    arcEl.classList.remove('mid', 'low');
    if (state.thermal <= THERMAL_CONFIG.lowWarningThreshold) {
      arcEl.classList.add('low');
    } else if (ratio < 0.65) {
      arcEl.classList.add('mid');
    }

    const costDeg = (THERMAL_CONFIG.anchorCost / maxT) * 360;
    tickEl.setAttribute('transform', `rotate(${costDeg.toFixed(1)} 42 42)`);

    // Contextual action prompt beside the diegetic ring
    let promptText = '';
    if (state.phase === 'playing') {
      if (state.canIgniteAnchor && state.nearestAnchorId) {
        const a = anchorsSystem.getById(state.nearestAnchorId);
        if (a) {
          const afford = state.thermal >= THERMAL_CONFIG.anchorCost;
          promptText = afford
            ? `[E] Ignite ${a.name} (-${THERMAL_CONFIG.anchorCost} Thermal)`
            : `Need ${THERMAL_CONFIG.anchorCost} Thermal for ${a.name}`;
        }
      } else if (state.nearSkiff) {
        promptText = '[F] Board Solar Wind-Skiff';
      } else if (state.nearestGrappleId && state.player.mode !== 'skiff') {
        promptText = `[Q] Grapple Perch (-${THERMAL_CONFIG.grappleCost} Thermal)`;
      } else if (state.player.onUpdraft) {
        promptText = 'UPDRAFT BRIDGE · +THERMAL LIFT';
      } else if (state.biomeId === 'storm') {
        promptText = 'STORM SHEAR · THERMAL DRAIN!';
      }
    }

    if (promptText) {
      promptEl.textContent = promptText;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }
  }

  return { update };
}
