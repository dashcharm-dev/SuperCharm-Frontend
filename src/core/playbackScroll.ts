interface Bounds { top: number; bottom: number }

// Rows are in document order. Prefer the largest group containing the lead.
export function playbackScrollDelta(rows: Bounds[], lead: number, viewport: Bounds): number {
  const height = viewport.bottom - viewport.top;
  if (!rows.length || height <= 0) return 0;
  let first = lead;
  let last = lead;
  let left = 0;
  for (let right = lead; right < rows.length; right++) {
    while (left <= lead && rows[right].bottom - rows[left].top > height) left++;
    if (left > lead) break;
    if (right - left > last - first) {
      first = left;
      last = right;
    }
  }
  const top = rows[first].top;
  const bottom = rows[last].bottom;
  if (top >= viewport.top && bottom <= viewport.bottom) return 0;
  const spare = Math.max(0, height - (bottom - top));
  return top - viewport.top - spare * 0.25;
}

export function slidePlayback(delta: number) {
  const start = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const distance = Math.max(0, Math.min(start + delta, max)) - start;
  if (Math.abs(distance) < 1) return;
  const move = (y: number) => window.scrollTo({ top: y, behavior: 'instant' });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    move(start + distance);
    return;
  }
  const duration = Math.min(420, 190 + Math.abs(distance) * 0.28);
  const began = performance.now();
  let frame: number;
  let previous = start;
  function tick(now: number) {
    // Let a manual scroll interrupt the animation.
    if (Math.abs(window.scrollY - previous) > 1) return;
    const t = Math.min(1, Math.max(0, (now - began) / duration));
    move(start + distance * t * (2 - t));
    previous = window.scrollY;
    if (t < 1) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
