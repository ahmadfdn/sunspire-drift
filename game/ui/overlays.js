// Non-leaking state overlays (World Map, Pause, Thermal Burnout Failure, Summit Victory) + toast notifications.

export function createOverlays(state, _bus, actions) {
  const mapModal = document.getElementById('world-map-modal');
  const pauseModal = document.getElementById('pause-modal');
  const failModal = document.getElementById('fail-modal');
  const victoryModal = document.getElementById('victory-modal');
  const toastEl = document.getElementById('toast-banner');
  const controlsBar = document.getElementById('controls-bar');
  const srEl = document.getElementById('sr-status');

  const btnOpenMap = document.getElementById('btn-open-map');
  const btnCloseMap = document.getElementById('btn-close-map');
  const btnResume = document.getElementById('btn-resume');
  const btnMotion = document.getElementById('btn-toggle-motion');
  const btnAudio = document.getElementById('btn-toggle-audio');
  const btnPauseRestart = document.getElementById('btn-pause-restart');
  const btnRespawn = document.getElementById('btn-respawn');
  const btnFailRestart = document.getElementById('btn-fail-restart');
  const btnContinue = document.getElementById('btn-continue');
  const btnVictoryRestart = document.getElementById('btn-victory-restart');

  const failTitleEl = document.getElementById('fail-title');
  const failCauseEl = document.getElementById('fail-cause');
  const failStatsEl = document.getElementById('fail-stats');
  const victorySummaryEl = document.getElementById('victory-summary');
  const victoryStatsEl = document.getElementById('victory-stats');

  btnOpenMap.addEventListener('click', () => actions.toggleMap());
  btnCloseMap.addEventListener('click', () => actions.toggleMap());
  btnResume.addEventListener('click', () => actions.togglePause());
  btnMotion.addEventListener('click', () => actions.toggleReducedMotion());
  btnAudio.addEventListener('click', () => actions.toggleAudio());
  btnPauseRestart.addEventListener('click', () => actions.restartVoyage());
  btnRespawn.addEventListener('click', () => actions.respawnSafe());
  btnFailRestart.addEventListener('click', () => actions.restartVoyage());
  btnContinue.addEventListener('click', () => actions.continueAfterVictory());
  btnVictoryRestart.addEventListener('click', () => actions.restartVoyage());

  function renderReconciledGrid(targetEl) {
    const items = [
      ['WIND ANCHORS', `${state.ignitedAnchors.size} / 3`],
      ['SKY RELICS', `${state.collectedRelics.size} / 4`],
      ['WIND RINGS', state.ringsPassed.toLocaleString('en-US')],
      ['DISTANCE', `${Math.round(state.distanceTraveled).toLocaleString('en-US')} m`],
      ['SCORE', state.score.toLocaleString('en-US')],
      ['TIME', `${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`],
    ];
    targetEl.replaceChildren();
    for (let i = 0; i < items.length; i += 1) {
      const cell = document.createElement('div');
      cell.className = 'reconcile-item';
      const k = document.createElement('span');
      k.textContent = items[i][0];
      const v = document.createElement('strong');
      v.textContent = items[i][1];
      cell.append(k, v);
      targetEl.appendChild(cell);
    }
  }

  function showToast(msg) {
    state.toastMessage = msg;
    state.toastTimer = 3.2;
    srEl.textContent = msg;
  }

  function sync() {
    mapModal.classList.toggle('hidden', !state.mapOpen);
    pauseModal.classList.toggle('hidden', state.phase !== 'paused');
    failModal.classList.toggle('hidden', state.phase !== 'failed');
    victoryModal.classList.toggle('hidden', state.phase !== 'victory');
    controlsBar.classList.toggle('hidden', state.phase !== 'playing' || state.mapOpen);

    btnMotion.textContent = `Reduced Motion: ${state.reducedMotion ? 'ON' : 'OFF'}`;
    btnAudio.textContent = `Audio: ${state.audioMuted ? 'MUTED' : 'ON'}`;

    if (state.phase === 'failed') {
      failTitleEl.textContent = state.failTitle || 'THERMAL BURNOUT';
      failCauseEl.textContent = state.failCause || 'Thermal Charge reached 0.';
      renderReconciledGrid(failStatsEl);
      srEl.textContent = `${failTitleEl.textContent}. ${failCauseEl.textContent}`;
    } else if (state.phase === 'victory') {
      victorySummaryEl.textContent = `All ${state.ignitedAnchors.size}/3 biome sky-pillars illuminate the archipelago below from Sunspire Summit. Continue free-roaming or start a new voyage.`;
      renderReconciledGrid(victoryStatsEl);
      srEl.textContent = 'Sunspire Summit reached.';
    }
  }

  function updateFrame() {
    if (state.toastTimer > 0 && state.toastMessage) {
      toastEl.textContent = state.toastMessage;
      toastEl.classList.remove('hidden');
    } else {
      toastEl.classList.add('hidden');
    }
  }

  return { sync, showToast, updateFrame };
}
