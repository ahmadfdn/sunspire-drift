// Keyboard + mouse orbit input handler with one-shot edge triggers and synthetic test overrides.
export function createInputController(canvas, state, bus) {
  const keys = new Set();
  const edge = { jump: false, act: false, grap: false, skiff: false };
  let drag = false; let mx = 0; let my = 0; let dx = 0; let dy = 0; let syn = null; let acts = null;

  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault();
    if (c === 'Escape' || c === 'KeyP') { state.mapOpen ? acts?.toggleMap() : acts?.togglePause(); return; }
    if (c === 'KeyM') { acts?.toggleMap(); return; }
    if (c === 'KeyR') { if (state.phase === 'failed' || state.phase === 'playing') acts?.respawnSafe(); return; }
    if (c === 'KeyV') { acts?.toggleAudio(); return; }
    if (!keys.has(c)) {
      if (c === 'Space') edge.jump = true;
      if (c === 'KeyE') edge.act = true;
      if (c === 'KeyQ') edge.grap = true;
      if (c === 'KeyF') edge.skiff = true;
    }
    keys.add(c); bus.emit('userGesture', {});
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('mousedown', (e) => {
    bus.emit('userGesture', {});
    if (e.button === 2) { edge.grap = true; return; }
    if (e.button === 0 && e.target === canvas) { drag = true; mx = e.clientX; my = e.clientY; }
  });
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) { dx += e.movementX * 0.004; dy += e.movementY * 0.003; }
    else if (drag) { dx += (e.clientX - mx) * 0.0065; dy += (e.clientY - my) * 0.0045; mx = e.clientX; my = e.clientY; }
  });
  window.addEventListener('mouseup', () => { drag = false; });
  window.addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });

  function sample() {
    if (syn) {
      const out = {
        moveX: syn.moveX || 0, moveZ: syn.moveZ || 0, sprint: Boolean(syn.sprint), jumpHeld: Boolean(syn.jumpHeld),
        jumpPressed: Boolean(syn.jumpPressed), interactPressed: Boolean(syn.interactPressed),
        grapplePressed: Boolean(syn.grapplePressed), skiffPressed: Boolean(syn.skiffPressed),
      };
      syn.jumpPressed = syn.interactPressed = syn.grapplePressed = syn.skiffPressed = false;
      return out;
    }
    const out = {
      moveX: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
      moveZ: (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'), jumpHeld: keys.has('Space'),
      jumpPressed: edge.jump, interactPressed: edge.act, grapplePressed: edge.grap, skiffPressed: edge.skiff,
    };
    edge.jump = edge.act = edge.grap = edge.skiff = false;
    return out;
  }

  return {
    bindActions: (m) => { acts = m; },
    setSynthetic: (o) => { syn = o; },
    sample,
    consumeLookDelta: () => { const o = { dx, dy }; dx = 0; dy = 0; return o; },
  };
}
