export type GameStarKind = 'memory' | 'decoy';

export interface HitTestableStar {
  id: number;
  x: number;
  y: number;
  kind: GameStarKind;
  opacity: number;
}

/**
 * Dynamic memory star probability:
 * Starts at `startProb` (0.90 -> 90% memory stars, 10% blank stars) when `foundCount === 0`,
 * and drops smoothly with each collected memory star down to `minProb` (0.40 floor).
 */
export function getMemoryStarProbability(
  foundCount: number,
  totalMemories: number,
  startProb = 0.9,
  minProb = 0.4,
): number {
  const safeStart = Math.min(1, Math.max(0, startProb));
  const safeMin = Math.min(safeStart, Math.max(0, minProb));
  const safeFound = Math.max(0, foundCount);
  const steps = Math.max(1, totalMemories - 1);
  const ratio = Math.min(1, safeFound / steps);
  const value = safeStart - ratio * (safeStart - safeMin);
  return Math.max(safeMin, Math.min(safeStart, value));
}

export function chooseStarKind(randomValue: number, memoryProbability: number): GameStarKind {
  return randomValue < memoryProbability ? 'memory' : 'decoy';
}

/**
 * Computes opacity [0..1] for the "Happy New Year" finale message shown ONLY
 * just before the fireworks end (within the final `wishLastMs` milliseconds).
 */
export function computeFireworksWishAlpha(
  elapsedMs: number,
  durationMs: number,
  wishLastMs: number,
): number {
  if (durationMs <= 0 || wishLastMs <= 0) return 0;
  const triggerStartMs = Math.max(0, durationMs - wishLastMs);
  if (elapsedMs < triggerStartMs) return 0;

  const sinceTriggerMs = elapsedMs - triggerStartMs;
  const fadeInMs = Math.min(1400, wishLastMs * 0.25);
  const remainingMs = Math.max(0, durationMs - elapsedMs);
  const fadeOutMs = Math.min(700, wishLastMs * 0.14);

  let alpha = 1;
  if (sinceTriggerMs < fadeInMs && fadeInMs > 0) {
    const p = sinceTriggerMs / fadeInMs;
    alpha = p * p * (3 - 2 * p);
  }
  if (remainingMs < fadeOutMs && fadeOutMs > 0) {
    const p = remainingMs / fadeOutMs;
    alpha = Math.min(alpha, p * p * (3 - 2 * p));
  }
  return Math.max(0, Math.min(1, alpha));
}

/**
 * Smooth fade-in (first 22%), luminous plateau (middle 50%), smooth fade-out (final 28%).
 */
export function computeStarOpacity(ageMs: number, lifeMs: number): number {
  if (lifeMs <= 0 || ageMs <= 0 || ageMs >= lifeMs) {
    return 0;
  }
  const t = ageMs / lifeMs;
  if (t < 0.22) {
    const p = t / 0.22;
    return p * p * (3 - 2 * p); // smoothstep in
  }
  if (t > 0.72) {
    const p = (1 - t) / 0.28;
    return p * p * (3 - 2 * p); // smoothstep out
  }
  return 1;
}

export function pickTargetActiveStars(minStars: number, maxStars: number, randomValue: number): number {
  const safeMin = Math.max(1, Math.floor(minStars));
  const safeMax = Math.max(safeMin, Math.floor(maxStars));
  return safeMin + Math.floor(randomValue * (safeMax - safeMin + 1));
}

export function findHitStar<T extends HitTestableStar>(
  stars: readonly T[],
  tapX: number,
  tapY: number,
  hitRadiusPx: number,
  minOpacity = 0.2,
): T | null {
  const maxDistSq = hitRadiusPx * hitRadiusPx;
  let closest: T | null = null;
  let closestDist = Infinity;
  let closestMemory: T | null = null;
  let closestMemoryDist = Infinity;

  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    if (star.opacity < minOpacity) continue;
    const dx = star.x - tapX;
    const dy = star.y - tapY;
    const distSq = dx * dx + dy * dy;
    if (distSq > maxDistSq) continue;

    const dist = Math.sqrt(distSq);
    if (dist < closestDist) {
      closestDist = dist;
      closest = star;
    }
    if (star.kind === 'memory' && dist < closestMemoryDist) {
      closestMemoryDist = dist;
      closestMemory = star;
    }
  }

  // When a blank star and memory star nearly overlap, kindly favor the memory star
  if (closestMemory && closestMemoryDist <= closestDist + 10) {
    return closestMemory;
  }
  return closest;
}
