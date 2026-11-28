/**
 * Loads the Three.js snake on demand, so the first screen ("Has someone been bitten?")
 * paints without waiting for ~500 kB of 3D code. Same API as createSnake().
 */
export function mountSnake(container, opts = {}) {
  let inst = null;
  let disposed = false;
  let pendingRecoil = false;
  let pendingPause = null;
  // Wait until the page is idle so the "Has someone been bitten?" buttons respond first.
  const idle = () =>
    new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1200 }) : setTimeout(r, 200)));
  Promise.all([import('./snake.js'), idle()])
    .then(([{ createSnake }]) => {
      if (disposed || !container.isConnected) return;
      inst = createSnake(container, opts);
      if (pendingPause !== null) inst.setPaused(pendingPause);
      if (pendingRecoil) inst.recoil();
    })
    .catch(() => container.classList.add('snake--no-webgl'));
  return {
    recoil() {
      if (inst) inst.recoil();
      else pendingRecoil = true;
    },
    setPaused(p) {
      if (inst) inst.setPaused(p);
      else pendingPause = p;
    },
    dispose() {
      disposed = true;
      inst?.dispose();
      inst = null;
    },
  };
}
