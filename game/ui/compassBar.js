// Thin top compass ribbon (N/E/S/W + non-overlapping landmark markers) and outcome-synced status strip.
const CARDINALS = [
  { label: 'N', angle: 0, cardinal: true }, { label: 'NE', angle: -Math.PI * 0.25, cardinal: false },
  { label: 'E', angle: -Math.PI * 0.5, cardinal: true }, { label: 'SE', angle: -Math.PI * 0.75, cardinal: false },
  { label: 'S', angle: Math.PI, cardinal: true }, { label: 'SW', angle: Math.PI * 0.75, cardinal: false },
  { label: 'W', angle: Math.PI * 0.5, cardinal: true }, { label: 'NW', angle: Math.PI * 0.25, cardinal: false },
];
const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export function createCompassBar(anchorsSystem, relicsSystem, state) {
  const $ = (id) => document.getElementById(id);
  const trackEl = $('compass-track'), taskStripEl = $('task-strip'), biomeEl = $('biome-pill'), taskEl = $('task-text'), modeEl = $('mode-pill');
  const statAnchors = $('stat-anchors'), statRelics = $('stat-relics'), statAlt = $('stat-alt'), statStreak = $('stat-streak');
  const tickNodes = CARDINALS.map((c) => { const s = document.createElement('span'); s.className = c.cardinal ? 'compass-tick cardinal' : 'compass-tick'; s.textContent = c.label; trackEl.appendChild(s); return { ...c, el: s }; });
  const markerNodes = [];
  function ensureMarker(id, cls, label) {
    let found = markerNodes.find((m) => m.id === id);
    if (!found) { const el = document.createElement('span'); el.className = `compass-marker ${cls}`; el.textContent = label; trackEl.appendChild(el); found = { id, el }; markerNodes.push(found); }
    return found.el;
  }
  function update(camYaw) {
    const p = state.player, fovHalf = 1.15, usedSlots = [];
    function placeMarker(el, relAngle) {
      if (Math.abs(relAngle) > fovHalf) { el.style.display = 'none'; return; }
      const pct = 50 - (relAngle / fovHalf) * 46;
      if (usedSlots.some((u) => Math.abs(u - pct) < 14.5)) { el.style.display = 'none'; return; }
      usedSlots.push(pct); el.style.display = ''; el.style.left = `${pct.toFixed(1)}%`;
    }
    placeMarker(ensureMarker('summit', 'summit', 'SPIRE'), wrapAngle(Math.atan2(p.x, p.z) - camYaw));
    for (const a of anchorsSystem.list()) {
      const el = ensureMarker(a.id, a.lit ? 'anchor-lit' : 'anchor', a.lit ? 'LIT' : 'ANCHOR');
      el.className = a.lit ? 'compass-marker anchor-lit' : 'compass-marker anchor'; el.textContent = a.lit ? 'LIT' : 'ANCHOR';
      placeMarker(el, wrapAngle(Math.atan2(-(a.x - p.x), -(a.z - p.z)) - camYaw));
    }
    for (const r of relicsSystem.list()) {
      const el = ensureMarker(r.id, 'relic', 'RELIC');
      if (r.collected) el.style.display = 'none'; else placeMarker(el, wrapAngle(Math.atan2(-(r.x - p.x), -(r.z - p.z)) - camYaw));
    }
    for (const t of tickNodes) {
      const rel = wrapAngle(t.angle - camYaw);
      if (Math.abs(rel) > fovHalf) { t.el.style.display = 'none'; continue; }
      const pct = 50 - (rel / fovHalf) * 46;
      t.el.style.display = usedSlots.some((u) => Math.abs(u - pct) < 10.5) ? 'none' : ''; t.el.style.left = `${pct.toFixed(1)}%`;
    }
    taskStripEl.classList.toggle('hidden', state.phase === 'failed' || state.phase === 'victory');
    biomeEl.textContent = state.biomeName.toUpperCase(); biomeEl.classList.toggle('storm', state.biomeId === 'storm');
    const modeLabels = { foot: 'ON FOOT', glide: 'GLIDING', grapple: 'GRAPPLE', skiff: 'WIND-SKIFF' };
    if (state.phase === 'failed') { modeEl.textContent = 'BURNOUT'; modeEl.className = 'pill pill-danger'; }
    else if (state.phase === 'victory') { modeEl.textContent = 'AWAKENED'; modeEl.className = 'pill pill-gold'; }
    else { modeEl.textContent = modeLabels[p.mode] || 'ON FOOT'; modeEl.className = 'pill pill-mode'; }
    const aCount = state.ignitedAnchors.size, rCount = state.collectedRelics.size;
    if (state.phase === 'victory') taskEl.textContent = 'SUNSPIRE AWAKENED';
    else if (state.phase === 'failed') taskEl.textContent = 'THERMAL BURNOUT — RESPAWN READY';
    else if (aCount < 4) taskEl.textContent = `Ignite Wind Anchors ${aCount}/4 · Relics ${rCount}/6 · Ascend Sunspire`;
    else if (state.freeRoamAfterVictory) taskEl.textContent = `Sunspire Awakened · Free-Roam (${rCount}/6 Relics)`;
    else taskEl.textContent = 'All Anchors Lit (4/4) · Ride Golden Beam to Sunspire Summit';
    statAnchors.textContent = `${aCount}/4`; statRelics.textContent = `${rCount}/6`;
    statAlt.textContent = `${Math.max(0, Math.round(p.y)).toLocaleString('en-US')}m`; statStreak.textContent = state.ringStreak.toLocaleString('en-US');
  }
  return { update };
}
