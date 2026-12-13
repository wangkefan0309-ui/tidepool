/** Schedule a timeout and return a function that cancels it in the same runtime. */
export function scheduleTimeout(callback: () => void, milliseconds: number): () => void {
  if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
    const timerWindow = window;
    const id = timerWindow.setTimeout(callback, milliseconds);
    return () => timerWindow.clearTimeout(id);
  }

  // Node and the XML worker expose timers without a Window.
  const schedule = setTimeout;
  const cancel = clearTimeout;
  const id = schedule(callback, milliseconds);
  return () => cancel(id);
}
