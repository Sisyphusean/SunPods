export function clampUnitRange(rawValue) {
  if (!Number.isFinite(rawValue)) return 0;
  return Math.min(1, Math.max(0, rawValue));
}
