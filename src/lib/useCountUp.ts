import { useEffect, useState } from 'react';

/** Counts from 0 to `target` with an ease-out curve; jumps straight to it when motion is reduced. */
export function useCountUp(target: number, reduced: boolean, ms = 900) {
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced) { setValue(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => { const t = Math.min(1, (now - start) / ms); setValue(Math.round(target * (1 - Math.pow(1 - t, 3)))); if (t < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced, ms]);
  return value;
}
