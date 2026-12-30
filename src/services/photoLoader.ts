import type { MemoryPhoto } from '../data/memories';

/**
 * Pure Fisher-Yates shuffle returning a new array of indices [0..count-1].
 */
export function shuffleIndices(count: number, rng: () => number = Math.random): number[] {
  const deck = Array.from({ length: count }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

/**
 * Pure sliding-window index calculator returning the next `aheadCount` indices
 * starting from `startIndex` (inclusive) without exceeding `total`.
 */
export function getPreloadWindow(startIndex: number, total: number, aheadCount: number): number[] {
  const result: number[] = [];
  const start = Math.max(0, startIndex);
  const end = Math.min(total, start + Math.max(0, aheadCount));
  for (let i = start; i < end; i++) {
    result.push(i);
  }
  return result;
}

/**
 * Shuffles the 30 memories once per session and preloads only a sliding window
 * of upcoming photos so initial load stays tiny while star taps feel instant.
 */
export class PhotoLoader {
  private readonly deck: MemoryPhoto[];
  private readonly preloadedUrls = new Set<string>();
  private readonly preloadAhead: number;

  constructor(memories: readonly MemoryPhoto[], preloadAhead: number, rng: () => number = Math.random) {
    const order = shuffleIndices(memories.length, rng);
    this.deck = order.map((idx) => memories[idx]);
    this.preloadAhead = preloadAhead;
  }

  public get total(): number {
    return this.deck.length;
  }

  public getMemoryAt(index: number): MemoryPhoto | null {
    if (index < 0 || index >= this.deck.length) return null;
    return this.deck[index];
  }

  public getAllInOrder(): readonly MemoryPhoto[] {
    return this.deck;
  }

  /**
   * Preloads the next N photos starting at `startIndex` (for example 0..2 during fireworks,
   * or after collecting photo #k, preloads photo #k+preloadAhead).
   */
  public preloadWindow(startIndex: number): void {
    if (typeof Image === 'undefined') return;
    const indices = getPreloadWindow(startIndex, this.deck.length, this.preloadAhead);
    for (const idx of indices) {
      const url = this.deck[idx]?.url;
      if (!url || this.preloadedUrls.has(url)) continue;
      this.preloadedUrls.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
    }
  }

  /**
   * Preloads the single photo at index `targetIndex` (used as #N + 3 ahead after a reveal).
   */
  public preloadIndex(targetIndex: number): void {
    if (typeof Image === 'undefined') return;
    if (targetIndex < 0 || targetIndex >= this.deck.length) return;
    const url = this.deck[targetIndex]?.url;
    if (!url || this.preloadedUrls.has(url)) return;
    this.preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}
