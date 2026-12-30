/**
 * Pure orientation check for the mobile portrait rotation gate.
 * Returns true when the viewport is a mobile/phone/portrait-narrow screen
 * held vertically (height > width), blocking the app until rotated sideways.
 */
export function shouldRequireLandscape(
  viewportWidth: number,
  viewportHeight: number,
  isCoarsePointer = false,
): boolean {
  if (viewportWidth <= 0 || viewportHeight <= 0) return false;
  const isPortrait = viewportHeight > viewportWidth;
  if (!isPortrait) return false;
  return isCoarsePointer || viewportWidth < 900;
}

export function detectCoarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}
