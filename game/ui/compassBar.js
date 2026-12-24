// Thin top compass ribbon (N/E/S/W + live landmark markers) and compact task/biome/mode status strip.

const CARDINALS = [
  { label: 'N', angle: 0, cardinal: true },
  { label: 'NE', angle: -Math.PI * 0.25, cardinal: false },
  { label: 'E', angle: -Math.PI * 0.5, cardinal: true },
  { label: 'SE', angle: -Math.PI * 0.75, cardinal: false },
  { label: 'S', angle: Math.PI, cardinal: true },
  { label: 'SW', angle: Math.PI * 0.75, cardinal: false },
  { label: 'W', angle: Math.PI * 0.5, cardinal: true },
  { label: 'NW', angle: Math.PI * 0.25, cardinal: false },
];

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createCompassBar(anchorsSystem, relicsSystem, state) {
  const trackEl = document.getElementById('compass-track');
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

  function placeByBearing(el, relAngle) {
    const fovHalf = 1.15;
    if (Math.abs(relAngle) > fovHalf) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    // Positive relAngle means target is to the left (counter-clockwise yaw); invert so right is +X
    const pct = 50 - (relAngle / fovHalf) * 48;
    el.style.left = `${pct.toFixed(1)}%`;
  }

  function update(camYaw) {
    const p = state.player;
    for (let i = 0; i < tickNodes.length; i += 1) {
      const t = tickNodes[i];
      placeByBearing(t.el, wrapAngle(t.angle - camYaw));
    }

    // Track placed badge slots so compass labels never overlap
    const usedSlots = [];
    function placeNonOverlapping(el, relAngle) {
      const fovHalf = 1.15;
      if (Math.abs(relAngle) > fovHalf) {
        el.style.display = 'none';
        return;
      }
      const pct = 50 - (relAngle / fovHalf) * 46;
      if (usedSlots.some((u) => Math.abs(u - pct) < 13.5)) {
        el.style.display = 'none';
        return;
      }
      usedSlots.push(pct);
      el.style.display = '';
      el.style.left = `${pct.toFixed(1)}%`;
    }

    // Sunspire Tower summit bearing
    const summitAngle = Math.atan2(-(-p.x), -(-p.z));
    const summitEl = ensureMarker('summit', 'summit', 'SPIRE');
    placeNonOverlapping(summitEl, wrapAngle(summitAngle - camYaw));

    // Wind Anchors
    const anchorList = anchorsSystem.list();
    for (let i = 0; i < anchorList.length; i += 1) {
      const a = anchorList[i];
      const el = ensureMarker(a.id, a.lit ? 'anchor-lit' : 'anchor', a.lit ? 'LIT' : 'ANCHOR');
      el.className = a.lit ? 'compass-marker anchor-lit' : 'compass-marker anchor';
      el.textContent = a.lit ? 'LIT' : 'ANCHOR';
      const ang = Math.atan2(-(a.x - p.x), -(a.z - p.z));
      placeNonOverlapping(el, wrapAngle(ang - camYaw));
    }

    // Uncollected Sky Relics
    const relicList = relicsSystem.list();
    for (let i = 0; i < relicList.length; i += 1) {
      const r = relicList[i];
      const el = ensureMarker(r.id, 'relic', 'RELIC');
      if (r.collected) {
        el.style.display = 'none';
      } else {
        const ang = Math.atan2(-(r.x - p.x), -(r.z - p.z));
        placeNonOverlapping(el, wrapAngle(ang - camYaw));
      }
    }

    // Update biome, mode, task & telemetry pills from authoritative state
    biomeEl.textContent = state.biomeName.toUpperCase();
    biomeEl.classList.toggle('storm', state.biomeId === 'storm');

    const modeLabels = { foot: 'ON FOOT', glide: 'GLIDING', grapple: 'GRAPPLE', skiff: 'WIND-SKIFF' };
    modeEl.textContent = modeLabels[p.mode] || 'ON FOOT';

    const aCount = state.ignitedAnchors.size;
    const rCount = state.collectedRelics.size;
    if (aCount < 3) {
      taskEl.textContent = `Ignite Wind Anchors ${aCount}/3 · Relics ${rCount}/4 · Ascend Sunspire`;
    } else if (state.freeRoamAfterVictory) {
      taskEl.textContent = `Sunspire Awakened · Free-Roam (${rCount}/4 Relics)`;
    } else {
      taskEl.textContent = `All Anchors Lit (3/3) · Ride Golden Beam to Sunspire Summit`;
    }

    statAnchors.textContent = `${aCount}/3`;
    statRelics.textContent = `${rCount}/4`;
    statAlt.textContent = `${Math.max(0, Math.round(p.y)).toLocaleString('en-US')}m`;
    statStreak.textContent = state.ringStreak.toLocaleString('en-US');
  }

  return { update };
}
