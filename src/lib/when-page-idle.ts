/**
 * Runs `cb` once the page has finished loading, an optional minimum delay has
 * passed, and the browser is idle. Used to start heavy, decorative work
 * (3D scenes, WebGL backgrounds) without competing with the first paint and
 * hydration. Returns a cleanup function.
 */
export function whenPageIdle(cb: () => void, { minDelay = 0, timeout = 2500 } = {}): () => void {
  let cancelled = false;
  let idleId: number | undefined;
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const runWhenIdle = () => {
    if (cancelled) return;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(() => !cancelled && cb(), { timeout });
    } else {
      timerId = setTimeout(() => !cancelled && cb(), 300);
    }
  };

  const onLoad = () => {
    if (cancelled) return;
    timerId = setTimeout(runWhenIdle, minDelay);
  };

  if (document.readyState === 'complete') {
    onLoad();
  } else {
    window.addEventListener('load', onLoad, { once: true });
  }

  return () => {
    cancelled = true;
    window.removeEventListener('load', onLoad);
    if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    if (timerId !== undefined) clearTimeout(timerId);
  };
}
