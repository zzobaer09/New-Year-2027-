import { generatePlaceholderArtworkUrl } from './placeholderArtwork';

export interface MemoryPhoto {
  id: number;
  url: string;
  /** Automatic visual fallback if a real photo file hasn't been uploaded yet */
  fallbackUrl?: string;
  caption: string;
  date?: string;
}

/**
 * ============================================================================
 * HOW TO SWAP PLACEHOLDER PHOTOS WITH YOUR REAL PHOTOS (2 QUICK STEPS)
 * ============================================================================
 *
 * Option A (Local files — easiest):
 *   1. Put your 30 photos inside `/public/photos/` named `01.jpg` .. `30.jpg`
 *      (or `.webp` / `.png` — update the `url` strings below if using another extension).
 *   2. Change `USE_PLACEHOLDERS` below from `true` to `false`.
 *
 * Option B (Hosted HTTPS links — Cloudinary, Cloudflare R2, Google Photos CDN, etc.):
 *   1. Replace each `url` in `MEMORY_ENTRIES` below with your direct HTTPS image URL.
 *   2. Change `USE_PLACEHOLDERS` below from `true` to `false`.
 *
 * Bonus: Every entry keeps its placeholder artwork as `fallbackUrl`, so even if
 * you only upload 10 real photos first, the remaining 20 still look lovely!
 * ============================================================================
 */
export const USE_PLACEHOLDERS = false;

interface MemoryEntry {
  id: number;
  /** Path inside /public/photos/ or full https:// image URL */
  url: string;
  caption: string;
  date?: string;
}

export const MEMORY_ENTRIES: MemoryEntry[] = [
  { id: 1, url: '/api/media/photo/1', caption: 'Our first quiet coffee date of the year', date: 'January 2026' },
  { id: 2, url: '/api/media/photo/2', caption: 'Laughing until the rain finally cleared', date: 'January 2026' },
  { id: 3, url: '/api/media/photo/3', caption: 'That golden sunset walk we still talk about', date: 'February 2026' },
  { id: 4, url: '/api/media/photo/4', caption: 'Late-night ice cream run after a long day', date: 'February 2026' },
  { id: 5, url: '/api/media/photo/5', caption: 'The evening we stayed out watching the moonrise', date: 'February 2026' },
  { id: 6, url: '/api/media/photo/6', caption: 'Trading playlists on a slow Sunday morning', date: 'March 2026' },
  { id: 7, url: '/api/media/photo/7', caption: 'Spring breeze and the warmest cup of tea', date: 'March 2026' },
  { id: 8, url: '/api/media/photo/8', caption: 'Getting happily lost on the scenic route home', date: 'March 2026' },
  { id: 9, url: '/api/media/photo/9', caption: 'A sky full of soft clouds and easy silence', date: 'April 2026' },
  { id: 10, url: '/api/media/photo/10', caption: 'Our favorite corner table by the window', date: 'April 2026' },
  { id: 11, url: '/api/media/photo/11', caption: 'Sharing headphones on the evening train', date: 'May 2026' },
  { id: 12, url: '/api/media/photo/12', caption: 'That unplanned rooftop dinner under string lights', date: 'May 2026' },
  { id: 13, url: '/api/media/photo/13', caption: 'Your laugh when the cake leaned to the side', date: 'May 2026' },
  { id: 14, url: '/api/media/photo/14', caption: 'Early morning mist along the waterfront', date: 'June 2026' },
  { id: 15, url: '/api/media/photo/15', caption: 'Monsoon rain tapping on the café glass', date: 'June 2026' },
  { id: 16, url: '/api/media/photo/16', caption: 'Paper lanterns floating over the quiet pond', date: 'July 2026' },
  { id: 17, url: '/api/media/photo/17', caption: 'Our midnight walk when the streets were empty', date: 'July 2026' },
  { id: 18, url: '/api/media/photo/18', caption: 'The view from the ridge that took our breath away', date: 'July 2026' },
  { id: 19, url: '/api/media/photo/19', caption: 'Finding the best bakery purely by accident', date: 'August 2026' },
  { id: 20, url: '/api/media/photo/20', caption: 'Reading side by side while thunder rolled past', date: 'August 2026' },
  { id: 21, url: '/api/media/photo/21', caption: 'Dancing softly to the kitchen radio', date: 'September 2026' },
  { id: 22, url: '/api/media/photo/22', caption: 'First crisp autumn evening in cozy sweaters', date: 'September 2026' },
  { id: 23, url: '/api/media/photo/23', caption: 'Watching city lights blink on from the hill', date: 'October 2026' },
  { id: 24, url: '/api/media/photo/24', caption: 'Golden leaves everywhere and warm cinnamon air', date: 'October 2026' },
  { id: 25, url: '/api/media/photo/25', caption: 'A tiny inside joke that still makes me smile', date: 'October 2026' },
  { id: 26, url: '/api/media/photo/26', caption: 'Stargazing from the balcony wrapped in one blanket', date: 'November 2026' },
  { id: 27, url: '/api/media/photo/27', caption: 'Late dinner and plans for a hundred future trips', date: 'November 2026' },
  { id: 28, url: '/api/media/photo/28', caption: 'Winter fog rolling slowly across the park', date: 'December 2026' },
  { id: 29, url: '/api/media/photo/29', caption: 'Holiday lights reflected in your eyes', date: 'December 2026' },
  { id: 30, url: '/api/media/photo/30', caption: 'One last quiet moment before entering 2027 together', date: 'December 2026' },
];

export const MEMORIES: MemoryPhoto[] = MEMORY_ENTRIES.map((entry) => {
  const placeholderUrl = generatePlaceholderArtworkUrl(entry.id);
  return {
    id: entry.id,
    url: USE_PLACEHOLDERS ? placeholderUrl : entry.url,
    fallbackUrl: placeholderUrl,
    caption: entry.caption,
    date: entry.date,
  };
});
