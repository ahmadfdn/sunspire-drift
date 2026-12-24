// Thin top compass ribbon (N/E/S/W + non-overlapping landmark markers) and outcome-synced status strip.
const CARDINALS = [
  { label: 'N', angle: 0, cardinal: true }, { label: 'NE', angle: -Math.PI * 0.25, cardinal: false },
  { label: 'E', angle: -Math.PI * 0.5, cardinal: true }, { label: 'SE', angle: -Math.PI * 0.75, cardinal: false },
  { label: 'S', angle: Math.PI, cardinal: true }, { label: 'SW', angle: Math.PI * 0.75, cardinal: false },
  { label: 'W', angle: Math.PI * 0.5, cardinal: true }, { label: 'NW', angle: Math.PI * 0.25, cardinal: false },
];

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createCompassBar(anchorsSystem, relicsSystem, state) {
  const trackEl = document.getElementById('compass-track');
  const taskStripEl = document.getElementById('task-strip');
  const biomeEl = document.getElementById('biome-pill');
  const taskEl = document.getElementById('task-text');
  const modeEl = document.getElementById('mode-pill');
  const statAnchors = document.getElementById('stat-anchors');
  const statRelics = document.getElementById('stat-relics');
  const statAlt = document.getElementById('stat-alt');
  const statStreak = document.getElementById('stat-streak');

  const tickNodes = CARDINALS.map((c) => {
    const span = document.createElement('span');
    span.className = c.cardinal ? 'compass-tick cardinal' : 'compass-tick';
    span.textContent = c.label;
    trackEl.appendChild(span);
    return { ...c, el: span };
  });

  const markerNodes = [];
  function ensureMarker(id, cls, label) {
    let found = markerNodes.find((m) => m.id === id);
    if (!found) {
      const el = document.createElement('span');
      el.className = `compass-marker ${cls}`;
      el.textContent = label;
      trackEl.appendChild(el);
      found = { id, el };
      markerNodes.push(found);
    }
    return found.el;
  }

  function update(camYaw) {
    const p = state.player;
    const fovHalf = 1.15;
    const usedSlots = [];

    function placeMarker(el, relAngle) {
      if (Math.abs(relAngle) > fovHalf) { el.style.display = 'none'; return; }
      const pct = 50 - (relAngle / fovHalf) * 46;
      if (usedSlots.some((u) => Math.abs(u - pct) < 14.5)) { el.style.display = 'none'; return; }
      usedSlots.push(pct);
      el.style.display = '';
      el.style.left = `${pct.toFixed(1)}%`;
    }

    // Place landmark pills first, then hide/fade cardinal ticks within ~38px (9.5%) of any pill
    const summitEl = ensureMarker('summit', 'summit', 'SPIRE');
    placeMarker(summitEl, wrapAngle(Math.atan2(p.x, p.z) - camYaw));

    const anchorList = anchorsSystem.list();
    for (let i = 0; i < anchorList.length; i += 1) {
      const a = anchorList[i];
      const el = ensureMarker(a.id, a.lit ? 'anchor-lit' : 'anchor', a.lit ? 'LIT' : 'ANCHOR');
      el.className = a.lit ? 'compass-marker anchor-lit' : 'compass-marker anchor';
      el.textContent = a.lit ? 'LIT' : 'ANCHOR';
      placeMarker(el, wrapAngle(Math.atan2(-(a.x - p.x), -(a.z - p.z)) - camYaw));
    }

    const relicList = relicsSystem.list();
    for (let i = 0; i < relicList.length; i += 1) {
      const r = relicList[i];
      const el = ensureMarker(r.id, 'relic', 'RELIC');
      if (r.collected) el.style.display = 'none';
      else placeMarker(el, wrapAngle(Math.atan2(-(r.x - p.x), -(r.z - p.z)) - camYaw));
    }

    for (let i = 0; i < tickNodes.length; i += 1) {
      const t = tickNodes[i];
      const rel = wrapAngle(t.angle - camYaw);
      if (Math.abs(rel) > fovHalf) { t.el.style.display = 'none'; continue; }
      const pct = 50 - (rel / fovHalf) * 46;
      const occluded = usedSlots.some((u) => Math.abs(u - pct) < 10.5);
      t.el.style.display = occluded ? 'none' : '';
      t.el.style.left = `${pct.toFixed(1)}%`;
    }

    // Isolate active objective/mode strip cleanly on failure & victory outcomes (design.md §3)
    const isOutcome = state.phase === 'failed' || state.phase === 'victory';
    taskStripEl.classList.toggle('hidden', isOutcome);

    biomeEl.textContent = state.biomeName.toUpperCase();
    biomeEl.classList.toggle('storm', state.biomeId === 'storm');

    const modeLabels = { foot: 'ON FOOT', glide: 'GLIDING', grapple: 'GRAPPLE', skiff: 'WIND-SKIFF' };
    if (state.phase === 'failed') {
      modeEl.textContent = 'BURNOUT';
      modeEl.className = 'pill pill-danger';
    } else if (state.phase === 'victory') {
      modeEl.textContent = 'AWAKENED';
      modeEl.className = 'pill pill-gold';
    } else {
      modeEl.textContent = modeLabels[p.mode] || 'ON FOOT';
      modeEl.className = 'pill pill-mode';
    }

    const aCount = state.ignitedAnchors.size;
    const rCount = state.collectedRelics.size;
    if (state.phase === 'victory') taskEl.textContent = 'SUNSPIRE AWAKENED';
    else if (state.phase === 'failed') taskEl.textContent = 'THERMAL BURNOUT — RESPAWN READY';
    else if (aCount < 3) taskEl.textContent = `Ignite Wind Anchors ${aCount}/3 · Relics ${rCount}/4 · Ascend Sunspire`;
    else if (state.freeRoamAfterVictory) taskEl.textContent = `Sunspire Awakened · Free-Roam (${rCount}/4 Relics)`;
    else taskEl.textContent = 'All Anchors Lit (3/3) · Ride Golden Beam to Sunspire Summit';

    statAnchors.textContent = `${aCount}/3`;
    statRelics.textContent = `${rCount}/4`;
    statAlt.textContent = `${Math.max(0, Math.round(p.y)).toLocaleString('en-US')}m`;
    statStreak.textContent = state.ringStreak.toLocaleString('en-US');
  }

  return { update };
}
