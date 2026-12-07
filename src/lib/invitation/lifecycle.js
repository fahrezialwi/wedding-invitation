// Listener, timer, frame, dan observer yang dibersihkan sekaligus saat komponen dilepas (React).
export function createLifecycle() {
  const controller = new AbortController();
  const timers = new Set(),
    intervals = new Set(),
    frames = new Set(),
    observers = [];
  const listen = (target, type, handler, options = {}) =>
    target.addEventListener(
      type,
      handler,
      typeof options === "boolean"
        ? { capture: options, signal: controller.signal }
        : { ...options, signal: controller.signal },
    );
  const later = (fn, ms) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const every = (fn, ms) => {
    const id = window.setInterval(fn, ms);
    intervals.add(id);
    return id;
  };
  const frame = (fn) => {
    const id = requestAnimationFrame(() => {
      frames.delete(id);
      fn();
    });
    frames.add(id);
    return id;
  };
  const observe = (...args) => {
    const observer = new IntersectionObserver(...args);
    observers.push(observer);
    return observer;
  };
  const dispose = () => {
    controller.abort();
    timers.forEach(clearTimeout);
    intervals.forEach(clearInterval);
    frames.forEach(cancelAnimationFrame);
    observers.forEach((o) => o.disconnect());
  };
  return { listen, later, every, frame, observe, observers, dispose };
}
