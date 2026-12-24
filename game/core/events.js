// Lightweight typed event bus decoupling gameplay simulation from VFX, audio, and UI.

export function createEventBus() {
  const listeners = new Map();

  function on(eventName, handler) {
    let list = listeners.get(eventName);
    if (!list) {
      list = [];
      listeners.set(eventName, list);
    }
    list.push(handler);
    return () => {
      const idx = list.indexOf(handler);
      if (idx !== -1) list.splice(idx, 1);
    };
  }

  function emit(eventName, payload) {
    const list = listeners.get(eventName);
    if (!list || list.length === 0) return;
    for (let i = 0; i < list.length; i += 1) {
      list[i](payload);
    }
  }

  function clear() {
    listeners.clear();
  }

  return { on, emit, clear };
}
