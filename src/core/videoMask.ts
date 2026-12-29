// The instrumental was separated from the same video. Keep both on one clock.
export const SHOW_OFFSET_MS = 80;

// Positive offsets delay the first video frame relative to project audio.
export function videoPosition(time: number, offsetMs: number, duration: number) {
  const position = time - offsetMs / 1000;
  return position >= 0 && position < duration ? position : null;
}

export function videoSync(target: number, current: number) {
  const drift = target - current;
  if (Math.abs(drift) > 0.12) return { seek: target, rate: 1 };
  return { seek: null, rate: Math.abs(drift) < 0.02 ? 1 : 1 + drift * 0.75 };
}

export function maskSize(width: number, height: number) {
  const scale = Math.min(1, 960 / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}
