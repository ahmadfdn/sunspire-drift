// Non-leaking state overlays (Side-Docked World Chart, Pause, Thermal Burnout Failure, Summit Victory) & toasts.
export function createOverlays(state, _bus, actions) {
  const $ = (id) => document.getElementById(id);
  const toastEl = $('toast-banner'); const srEl = $('sr-status');
  const clicks = [
    ['btn-open-map', 'toggleMap'], ['btn-close-map', 'toggleMap'], ['btn-resume', 'togglePause'],
    ['btn-toggle-motion', 'toggleReducedMotion'], ['btn-toggle-audio', 'toggleAudio'],
    ['btn-pause-restart', 'restartVoyage'], ['btn-respawn', 'respawnSafe'], ['btn-fail-restart', 'restartVoyage'],
    ['btn-continue', 'continueAfterVictory'], ['btn-victory-restart', 'restartVoyage'],
  ];
  for (const [id, fn] of clicks) $(id).addEventListener('click', () => actions[fn]());

  function renderReconciledGrid(el) {
    const t = `${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`;
    const items = [
      ['WIND ANCHORS', `${state.ignitedAnchors.size} / 4`], ['SKY RELICS', `${state.collectedRelics.size} / 6`],
      ['LANDMARKS', `${state.discoveredLandmarks.size} / 12`], ['DISTANCE', `${Math.round(state.distanceTraveled).toLocaleString('en-US')} m`],
      ['SCORE', state.score.toLocaleString('en-US')], ['TIME', t],
    ];
    el.replaceChildren();
    for (const [label, val] of items) {
      const cell = document.createElement('div'); cell.className = 'reconcile-item';
      const k = document.createElement('span'); k.textContent = label;
      const v = document.createElement('strong'); v.textContent = val;
      cell.append(k, v); el.appendChild(cell);
    }
  }

  function showToast(msg) { state.toastMessage = msg; state.toastTimer = 3.2; srEl.textContent = msg; }

  function sync() {
    const out = state.phase === 'failed' || state.phase === 'victory';
    $('world-map-modal').classList.toggle('hidden', !state.mapOpen);
    $('pause-modal').classList.toggle('hidden', state.phase !== 'paused');
    $('fail-modal').classList.toggle('hidden', state.phase !== 'failed');
    $('victory-modal').classList.toggle('hidden', state.phase !== 'victory');
    $('controls-bar').classList.toggle('hidden', state.phase !== 'playing' || state.mapOpen);
    $('hud-top').classList.toggle('hidden', out);
    $('telemetry-pill').classList.toggle('hidden', out);
    $('minimap-panel')?.classList.toggle('hidden', state.mapOpen);

    $('btn-toggle-motion').textContent = `Reduced Motion: ${state.reducedMotion ? 'ON' : 'OFF'}`;
    $('btn-toggle-audio').textContent = `Audio: ${state.audioMuted ? 'MUTED' : 'ON'}`;

    if (state.phase === 'failed') {
      $('fail-title').textContent = state.failTitle || 'THERMAL BURNOUT';
      $('fail-cause').textContent = state.failCause || 'Thermal Charge reached 0.';
      renderReconciledGrid($('fail-stats'));
      srEl.textContent = `${$('fail-title').textContent}. ${$('fail-cause').textContent}`;
    } else if (state.phase === 'victory') {
      $('victory-summary').textContent = `All ${state.ignitedAnchors.size}/4 biome sky-pillars illuminate the calmed archipelago below from Sunspire Summit. Continue free-roaming or start a new voyage.`;
      renderReconciledGrid($('victory-stats'));
      srEl.textContent = 'Sunspire Summit reached.';
    }
  }

  function updateFrame() {
    const show = state.phase === 'playing' && state.toastTimer > 0 && Boolean(state.toastMessage);
    if (show) toastEl.textContent = state.toastMessage;
    toastEl.classList.toggle('hidden', !show);
  }

  return { sync, showToast, updateFrame };
}
