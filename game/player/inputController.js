// Keyboard + mouse orbit input handler with one-shot edge triggers and deterministic synthetic test overrides.

export function createInputController(canvas, state, bus) {
  const keys = new Set();
  let jumpPressed = false;
  let interactPressed = false;
  let grapplePressed = false;
  let skiffPressed = false;
  let dragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let lookDeltaX = 0;
  let lookDeltaY = 0;
  let synthetic = null;
  let actions = null;

  function bindActions(actionMap) {
    actions = actionMap;
  }

  function onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (state.mapOpen && actions) actions.toggleMap();
      else if (actions) actions.togglePause();
      return;
    }
    if (code === 'KeyM' && actions) {
      actions.toggleMap();
      return;
    }
    if (code === 'KeyR' && actions) {
      if (state.phase === 'failed' || state.phase === 'playing') actions.respawnSafe();
      return;
    }
    if (code === 'KeyV' && actions) {
      actions.toggleAudio();
      return;
    }
    if (!keys.has(code)) {
      if (code === 'Space') jumpPressed = true;
      if (code === 'KeyE') interactPressed = true;
      if (code === 'KeyQ') grapplePressed = true;
      if (code === 'KeyF') skiffPressed = true;
    }
    keys.add(code);
    bus.emit('userGesture', {});
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onMouseDown(e) {
    bus.emit('userGesture', {});
    if (e.button === 2) {
      grapplePressed = true;
      return;
    }
    if (e.button === 0 && e.target === canvas) {
      dragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  }

  function onMouseMove(e) {
    if (!dragging && document.pointerLockElement !== canvas) return;
    if (document.pointerLockElement === canvas) {
      lookDeltaX += e.movementX * 0.004;
      lookDeltaY += e.movementY * 0.003;
    } else if (dragging) {
      lookDeltaX += (e.clientX - lastMouseX) * 0.0065;
      lookDeltaY += (e.clientY - lastMouseY) * 0.0045;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  }

  function onMouseUp() {
    dragging = false;
  }

  function onContextMenu(e) {
    if (e.target === canvas) e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('contextmenu', onContextMenu);

  function setSynthetic(override) {
    synthetic = override;
  }

  function sample() {
    if (synthetic) {
      const out = {
        moveX: synthetic.moveX || 0,
        moveZ: synthetic.moveZ || 0,
        sprint: Boolean(synthetic.sprint),
        jumpHeld: Boolean(synthetic.jumpHeld),
        jumpPressed: Boolean(synthetic.jumpPressed),
        interactPressed: Boolean(synthetic.interactPressed),
        grapplePressed: Boolean(synthetic.grapplePressed),
        skiffPressed: Boolean(synthetic.skiffPressed),
      };
      synthetic.jumpPressed = false;
      synthetic.interactPressed = false;
      synthetic.grapplePressed = false;
      synthetic.skiffPressed = false;
      return out;
    }

    const forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const out = {
      moveX: strafe,
      moveZ: forward,
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      jumpHeld: keys.has('Space'),
      jumpPressed,
      interactPressed,
      grapplePressed,
      skiffPressed,
    };
    jumpPressed = false;
    interactPressed = false;
    grapplePressed = false;
    skiffPressed = false;
    return out;
  }

  function consumeLookDelta() {
    const dx = lookDeltaX;
    const dy = lookDeltaY;
    lookDeltaX = 0;
    lookDeltaY = 0;
    return { dx, dy };
  }

  return { bindActions, setSynthetic, sample, consumeLookDelta };
}
