/**
 * Central configuration for Midnight Sky 2027.
 * Adjust timings, probabilities, background image, and target midnight here.
 */
export const CONFIG = {
  // Target midnight: January 1, 2027, 00:00:00 UTC+6 (Bangladesh Standard Time)
  TARGET_DATE_ISO: '2027-01-01T00:00:00+06:00',

  // Live New Year 2027 countdown (set a number of seconds only for temporary testing)
  TEST_COUNTDOWN_SECONDS: null as number | null,

  // Main background photograph (crystal-clear 4K UHD 3840x2160 4:4:4 from the 10.8K master, with original fallback)
  BACKGROUND_IMAGE_URL: '/assets/midnight_lake_bg.jpg',
  BACKGROUND_IMAGE_FALLBACK_URL:
    '/assets/aistudio/Generated_Image_December_30__2026_-_8_43PM_ac5cbdd9.jpg',

  // Normalized landmarks in the background image (0..1) for accurate framing, moon avoidance, and lake reflections
  BG_LAKE_HORIZON_RATIO: 0.822,
  BG_MOON_CENTER_X_RATIO: 0.545,
  BG_MOON_CENTER_Y_RATIO: 0.145,

  // Duration of the celebration fireworks before "How to Play" appears
  FIREWORKS_DURATION_MS: 30000,

  // Show the "Happy New Year" sky message only during the final seconds just before fireworks end
  FIREWORKS_WISH_LAST_MS: 6500,

  // Star Game Tuning
  MIN_GLOWING_STARS: 4,
  MAX_GLOWING_STARS: 9,
  // Starts at 90% memory stars (10% blank stars) and drops progressively down to 40% as memories are collected
  MEMORY_STAR_START_PROBABILITY: 0.9,
  MEMORY_STAR_MIN_PROBABILITY: 0.4,
  STAR_MIN_GLOW_MS: 3000,
  STAR_MAX_GLOW_MS: 6000,
  STAR_HIT_RADIUS_PX: 38, // Generous mobile tap target radius (CSS px)
  STAR_HIT_RADIUS_TOUCH_BONUS_PX: 8,

  // Media & Sliding-Window Preloading
  TOTAL_PHOTOS: 30,
  PRELOAD_AHEAD_COUNT: 3,

  // Gentle floating whispers shown when tapping a blank star
  DECOY_WHISPERS: [
    'Just a quiet star — try another!',
    'That one was empty stardust.',
    'A wandering spark — keep looking across the sky.',
    'Make a wish and tap the next glowing star!',
    'Only starlight here — another memory is nearby.',
  ],
} as const;
