// Non-leaking state overlays (World Map, Pause, Thermal Burnout Failure, Summit Victory) + toast notifications.
export function createOverlays(state, _bus, actions) {
  const $ = (id) => document.getElementById(id);
  const mapModal = $('world-map-modal'), pauseModal = $('pause-modal'), failModal = $('fail-modal'), victoryModal = $('victory-modal');
  const toastEl = $('toast-banner'), controlsBar = $('controls-bar'), srEl = $('sr-status');
  const hudTop = $('hud-top'), telemetryPill = $('telemetry-pill');
  const btnMotion = $('btn-toggle-motion'), btnAudio = $('btn-toggle-audio');
  const failTitleEl = $('fail-title'), failCauseEl = $('fail-cause'), failStatsEl = $('fail-stats');
  const victorySummaryEl = $('victory-summary'), victoryStatsEl = $('victory-stats');
  [['btn-open-map', 'toggleMap'], ['btn-close-map', 'toggleMap'], ['btn-resume', 'togglePause'], ['btn-toggle-motion', 'toggleReducedMotion'], ['btn-toggle-audio', 'toggleAudio'], ['btn-pause-restart', 'restartVoyage'], ['btn-respawn', 'respawnSafe'], ['btn-fail-restart', 'restartVoyage'], ['btn-continue', 'continueAfterVictory'], ['btn-victory-restart', 'restartVoyage']].forEach(([id, fn]) => $(id).addEventListener('click', () => actions[fn]()));
  function renderReconciledGrid(targetEl) {
    const items = [['WIND ANCHORS', `${state.ignitedAnchors.size} / 4`], ['SKY RELICS', `${state.collectedRelics.size} / 6`], ['LANDMARKS', `${state.discoveredLandmarks.size} / 12`], ['DISTANCE', `${Math.round(state.distanceTraveled).toLocaleString('en-US')} m`], ['SCORE', state.score.toLocaleString('en-US')], ['TIME', `${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`]];
    targetEl.replaceChildren();
    for (const [label, val] of items) {
      const cell = document.createElement('div'); cell.className = 'reconcile-item';
      const k = document.createElement('span'); k.textContent = label;
      const v = document.createElement('strong'); v.textContent = val;
      cell.append(k, v); targetEl.appendChild(cell);
    }
  }
  function showToast(msg) { state.toastMessage = msg; state.toastTimer = 3.2; srEl.textContent = msg; }
  function sync() {
    const isOutcome = state.phase === 'failed' || state.phase === 'victory';
    mapModal.classList.toggle('hidden', !state.mapOpen); pauseModal.classList.toggle('hidden', state.phase !== 'paused');
    failModal.classList.toggle('hidden', state.phase !== 'failed'); victoryModal.classList.toggle('hidden', state.phase !== 'victory');
    controlsBar.classList.toggle('hidden', state.phase !== 'playing' || state.mapOpen);
    hudTop.classList.toggle('hidden', isOutcome); telemetryPill.classList.toggle('hidden', isOutcome);
    btnMotion.textContent = `Reduced Motion: ${state.reducedMotion ? 'ON' : 'OFF'}`;
    btnAudio.textContent = `Audio: ${state.audioMuted ? 'MUTED' : 'ON'}`;
    if (state.phase === 'failed') {
      failTitleEl.textContent = state.failTitle || 'THERMAL BURNOUT'; failCauseEl.textContent = state.failCause || 'Thermal Charge reached 0.';
      renderReconciledGrid(failStatsEl); srEl.textContent = `${failTitleEl.textContent}. ${failCauseEl.textContent}`;
    } else if (state.phase === 'victory') {
      victorySummaryEl.textContent = `All ${state.ignitedAnchors.size}/4 biome sky-pillars illuminate the calmed archipelago below from Sunspire Summit. Continue free-roaming or start a new voyage.`;
      renderReconciledGrid(victoryStatsEl); srEl.textContent = 'Sunspire Summit reached.';
    }
  }
  function updateFrame() {
    const show = state.phase === 'playing' && state.toastTimer > 0 && Boolean(state.toastMessage);
    if (show) toastEl.textContent = state.toastMessage;
    toastEl.classList.toggle('hidden', !show);
  }
  return { sync, showToast, updateFrame };
}
