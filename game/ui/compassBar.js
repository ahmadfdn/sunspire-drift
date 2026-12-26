// Thin top compass ribbon (N/E/S/W + non-overlapping landmark markers) and outcome-synced status strip.
const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((label, i) => ({
  label, angle: [0, -0.25, -0.5, -0.75, 1, 0.75, 0.5, 0.25][i] * Math.PI, cardinal: i % 2 === 0,
}));

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createCompassBar(anchorsSystem, relicsSystem, state) {
  const $ = (id) => document.getElementById(id);
  const track = $('compass-track'); const taskStrip = $('task-strip');
  const biomeEl = $('biome-pill'); const taskEl = $('task-text'); const modeEl = $('mode-pill');
  const tickNodes = CARDINALS.map((c) => {
    const el = document.createElement('span');
    el.className = c.cardinal ? 'compass-tick cardinal' : 'compass-tick';
    el.textContent = c.label; track.appendChild(el);
    return { ...c, el };
  });
  const markerMap = new Map();

  function ensureMarker(id, cls, label) {
    let el = markerMap.get(id);
    if (!el) { el = document.createElement('span'); track.appendChild(el); markerMap.set(id, el); }
    el.className = `compass-marker ${cls}`;
    el.textContent = label;
    return el;
  }

  function update(camYaw) {
    const p = state.player; const fovHalf = 1.15; const used = [];
    const place = (el, rel) => {
      if (Math.abs(rel) > fovHalf) { el.style.display = 'none'; return; }
      const pct = 50 - (rel / fovHalf) * 46;
      if (used.some((u) => Math.abs(u - pct) < 14.5)) { el.style.display = 'none'; return; }
      used.push(pct); el.style.display = ''; el.style.left = `${pct.toFixed(1)}%`;
    };
    place(ensureMarker('summit', 'summit', 'SPIRE'), wrapAngle(Math.atan2(p.x, p.z) - camYaw));
    for (const a of anchorsSystem.list()) {
      place(ensureMarker(a.id, a.lit ? 'anchor-lit' : 'anchor', a.lit ? 'LIT' : 'ANCHOR'), wrapAngle(Math.atan2(-(a.x - p.x), -(a.z - p.z)) - camYaw));
    }
    for (const r of relicsSystem.list()) {
      const el = ensureMarker(r.id, 'relic', 'RELIC');
      if (r.collected) el.style.display = 'none';
      else place(el, wrapAngle(Math.atan2(-(r.x - p.x), -(r.z - p.z)) - camYaw));
    }
    for (const t of tickNodes) {
      const rel = wrapAngle(t.angle - camYaw);
      if (Math.abs(rel) > fovHalf) { t.el.style.display = 'none'; continue; }
      const pct = 50 - (rel / fovHalf) * 46;
      t.el.style.display = used.some((u) => Math.abs(u - pct) < 10.5) ? 'none' : '';
      t.el.style.left = `${pct.toFixed(1)}%`;
    }

    taskStrip.classList.toggle('hidden', state.phase === 'failed' || state.phase === 'victory');
    biomeEl.textContent = state.biomeName.toUpperCase();
    biomeEl.classList.toggle('storm', state.biomeId === 'storm');
    const modes = { foot: 'ON FOOT', glide: 'GLIDING', grapple: 'GRAPPLE', skiff: 'WIND-SKIFF' };
    if (state.phase === 'failed') { modeEl.textContent = 'BURNOUT'; modeEl.className = 'pill pill-danger'; }
    else if (state.phase === 'victory') { modeEl.textContent = 'AWAKENED'; modeEl.className = 'pill pill-gold'; }
    else { modeEl.textContent = modes[p.mode] || 'ON FOOT'; modeEl.className = 'pill pill-mode'; }

    const aCnt = state.ignitedAnchors.size; const rCnt = state.collectedRelics.size;
    taskEl.textContent = state.phase === 'victory' ? 'SUNSPIRE AWAKENED'
      : state.phase === 'failed' ? 'THERMAL BURNOUT — RESPAWN READY'
      : aCnt < 4 ? `Ignite Wind Anchors ${aCnt}/4 · Relics ${rCnt}/6 · Ascend Sunspire`
      : state.freeRoamAfterVictory ? `Sunspire Awakened · Free-Roam (${rCnt}/6 Relics)`
      : 'All Anchors Lit (4/4) · Ride Golden Beam to Sunspire Summit';

    $('stat-anchors').textContent = `${aCnt}/4`;
    $('stat-relics').textContent = `${rCnt}/6`;
    $('stat-alt').textContent = `${Math.max(0, Math.round(p.y)).toLocaleString('en-US')}m`;
    $('stat-streak').textContent = state.ringStreak.toLocaleString('en-US');
  }

  return { update };
}
