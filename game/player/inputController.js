// Keyboard + mouse orbit input handler with one-shot edge triggers and deterministic synthetic test overrides.
export function createInputController(canvas, state, bus) {
  const keys = new Set();
  let jumpP = false, actP = false, grapP = false, skiffP = false, drag = false, mx = 0, my = 0, dx = 0, dy = 0;
  let synthetic = null, actions = null;

  function bindActions(map) { actions = map; }

  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault();
    if (c === 'Escape' || c === 'KeyP') { if (state.mapOpen && actions) actions.toggleMap(); else if (actions) actions.togglePause(); return; }
    if (c === 'KeyM' && actions) { actions.toggleMap(); return; }
    if (c === 'KeyR' && actions) { if (state.phase === 'failed' || state.phase === 'playing') actions.respawnSafe(); return; }
    if (c === 'KeyV' && actions) { actions.toggleAudio(); return; }
    if (!keys.has(c)) {
      if (c === 'Space') jumpP = true;
      if (c === 'KeyE') actP = true;
      if (c === 'KeyQ') grapP = true;
      if (c === 'KeyF') skiffP = true;
    }
    keys.add(c); bus.emit('userGesture', {});
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('mousedown', (e) => {
    bus.emit('userGesture', {});
    if (e.button === 2) { grapP = true; return; }
    if (e.button === 0 && e.target === canvas) { drag = true; mx = e.clientX; my = e.clientY; }
  });
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) { dx += e.movementX * 0.004; dy += e.movementY * 0.003; }
    else if (drag) { dx += (e.clientX - mx) * 0.0065; dy += (e.clientY - my) * 0.0045; mx = e.clientX; my = e.clientY; }
  });
  window.addEventListener('mouseup', () => { drag = false; });
  window.addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });

  function setSynthetic(o) { synthetic = o; }
  function sample() {
    if (synthetic) {
      const out = { moveX: synthetic.moveX || 0, moveZ: synthetic.moveZ || 0, sprint: Boolean(synthetic.sprint), jumpHeld: Boolean(synthetic.jumpHeld), jumpPressed: Boolean(synthetic.jumpPressed), interactPressed: Boolean(synthetic.interactPressed), grapplePressed: Boolean(synthetic.grapplePressed), skiffPressed: Boolean(synthetic.skiffPressed) };
      synthetic.jumpPressed = synthetic.interactPressed = synthetic.grapplePressed = synthetic.skiffPressed = false;
      return out;
    }
    const out = {
      moveX: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
      moveZ: (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'), jumpHeld: keys.has('Space'),
      jumpPressed: jumpP, interactPressed: actP, grapplePressed: grapP, skiffPressed: skiffP,
    };
    jumpP = actP = grapP = skiffP = false;
    return out;
  }
  function consumeLookDelta() { const out = { dx, dy }; dx = 0; dy = 0; return out; }
  return { bindActions, setSynthetic, sample, consumeLookDelta };
}
