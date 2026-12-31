import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chooseStarKind,
  computeFireworksWishAlpha,
  computeStarOpacity,
  findHitStar,
  getMemoryStarProbability,
  pickTargetActiveStars,
} from '../canvas/starMath';
import { CONFIG } from '../config';
import { BGM_TRACK, BGM_TRACK_URL } from '../data/audio';
import { MEMORIES, USE_PLACEHOLDERS } from '../data/memories';
import { AudioManager } from '../services/audioManager';
import { getPreloadWindow, shuffleIndices } from '../services/photoLoader';
import {
  getStageAfterIntro,
  isSecretAnswerMatch,
  parseCountdownOverrideSeconds,
  parseFireworksDurationOverride,
  parseInitialStageFromSearch,
} from '../state/gameState';
import {
  formatTwoDigits,
  getCountdownParts,
  hasReachedTarget,
  resolveTargetTimestampMs,
} from './countdown';
import crypto from 'node:crypto';
import path from 'node:path';
import {
  SlidingWindowRateLimiter,
  isAllowedMediaRequest,
  parseAllowedPhotoId,
  resolveConfinedPhotoPath,
  signMediaToken,
  verifyMediaToken,
} from '../server/mediaSecurity';
import {
  isScreenshotShortcut,
  shouldBlockProtectedShortcut,
} from './contentProtection';
import { shouldTriggerRotationFullscreen } from './fullscreen';
import { shouldDismissModalOnBackdropClick } from './modalDismiss';
import { shouldRequireLandscape } from './orientation';

test('countdown math breaks remaining milliseconds into days/hours/minutes/seconds', () => {
  const target = new Date('2027-01-01T00:00:00+06:00').getTime();
  const oneDayTwoHours = (1 * 86400 + 2 * 3600 + 3 * 60 + 4) * 1000;
  const parts = getCountdownParts(target - oneDayTwoHours, target);

  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 2);
  assert.equal(parts.minutes, 3);
  assert.equal(parts.seconds, 4);
  assert.equal(parts.isComplete, false);
  assert.equal(formatTwoDigits(parts.seconds), '04');
});

test('countdown completes cleanly at or past target midnight', () => {
  const target = new Date('2027-01-01T00:00:00+06:00').getTime();
  assert.equal(hasReachedTarget(target - 1, target), false);
  assert.equal(hasReachedTarget(target, target), true);
  assert.equal(hasReachedTarget(target + 5000, target), true);

  const done = getCountdownParts(target + 1000, target);
  assert.equal(done.days, 0);
  assert.equal(done.seconds, 0);
  assert.equal(done.isComplete, true);
});

test('Fisher-Yates shuffle returns a unique permutation of all 30 indices', () => {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const shuffled = shuffleIndices(30, rng);
  assert.equal(shuffled.length, 30);
  const unique = new Set(shuffled);
  assert.equal(unique.size, 30);
  assert.equal(Math.min(...shuffled), 0);
  assert.equal(Math.max(...shuffled), 29);
});

test('sliding-window preloader fetches only ahead count and clamps at total', () => {
  assert.deepEqual(getPreloadWindow(0, 30, 3), [0, 1, 2]);
  assert.deepEqual(getPreloadWindow(12, 30, 3), [12, 13, 14]);
  assert.deepEqual(getPreloadWindow(28, 30, 3), [28, 29]);
  assert.deepEqual(getPreloadWindow(30, 30, 3), []);
});

test('dynamic memory star probability starts at 90% and drops progressively down to 40% floor', () => {
  const p0 = getMemoryStarProbability(0, 30, 0.9, 0.4);
  const p1 = getMemoryStarProbability(1, 30, 0.9, 0.4);
  const p15 = getMemoryStarProbability(15, 30, 0.9, 0.4);
  const p29 = getMemoryStarProbability(29, 30, 0.9, 0.4);
  const p35 = getMemoryStarProbability(35, 30, 0.9, 0.4);

  assert.equal(p0, 0.9);
  assert.ok(p1 < p0, 'probability must drop after collecting the first memory star');
  assert.ok(p15 < p1 && p15 > 0.4, 'mid-game probability should sit smoothly between 90% and 40%');
  assert.ok(Math.abs(p29 - 0.4) < 1e-9, 'final memory should reach the 40% floor');
  assert.equal(p35, 0.4, 'probability must never drop below the 40% floor');
});

test('star kind honors 90% start and 40% floor thresholds', () => {
  assert.equal(chooseStarKind(0.0, 0.9), 'memory');
  assert.equal(chooseStarKind(0.899, 0.9), 'memory');
  assert.equal(chooseStarKind(0.9, 0.9), 'decoy');
  assert.equal(chooseStarKind(0.39, 0.4), 'memory');
  assert.equal(chooseStarKind(0.41, 0.4), 'decoy');
});

test('Happy New Year message stays hidden during main fireworks and appears only just before fireworks end', () => {
  const durationMs = 30000;
  const wishLastMs = 6500;

  assert.equal(computeFireworksWishAlpha(0, durationMs, wishLastMs), 0);
  assert.equal(computeFireworksWishAlpha(10000, durationMs, wishLastMs), 0);
  assert.equal(computeFireworksWishAlpha(23400, durationMs, wishLastMs), 0);

  const earlyFade = computeFireworksWishAlpha(24200, durationMs, wishLastMs);
  const peak = computeFireworksWishAlpha(27000, durationMs, wishLastMs);
  assert.ok(earlyFade > 0.1 && earlyFade < 1, 'should fade in smoothly at start of finale window');
  assert.equal(peak, 1, 'should be fully visible during the finale window before ending');
});

test('star opacity smoothly fades in, holds at 1, and fades out to 0', () => {
  assert.equal(computeStarOpacity(0, 4000), 0);
  assert.ok(computeStarOpacity(440, 4000) > 0.3 && computeStarOpacity(440, 4000) < 0.7);
  assert.equal(computeStarOpacity(2000, 4000), 1);
  assert.ok(computeStarOpacity(3500, 4000) > 0.1 && computeStarOpacity(3500, 4000) < 0.8);
  assert.equal(computeStarOpacity(4000, 4000), 0);
});

test('target active star count always stays within [MIN, MAX]', () => {
  assert.equal(pickTargetActiveStars(4, 9, 0), 4);
  assert.equal(pickTargetActiveStars(4, 9, 0.9999), 9);
  assert.equal(pickTargetActiveStars(4, 9, 0.5), 7);
});

test('hit-testing picks closest visible star and ignores invisible or distant stars', () => {
  const stars = [
    { id: 1, x: 100, y: 100, kind: 'memory' as const, opacity: 0.9 },
    { id: 2, x: 112, y: 102, kind: 'decoy' as const, opacity: 0.9 },
    { id: 3, x: 200, y: 200, kind: 'memory' as const, opacity: 0.05 },
  ];

  assert.equal(findHitStar(stars, 108, 100, 38)?.id, 1);
  assert.equal(findHitStar(stars, 200, 200, 38), null);
  assert.equal(findHitStar(stars, 500, 500, 38), null);
});

test('state transitions skip straight to FIREWORKS when past midnight and parse query stages', () => {
  const target = new Date('2027-01-01T00:00:00+06:00').getTime();
  assert.equal(getStageAfterIntro(target - 1000, target), 'COUNTDOWN');
  assert.equal(getStageAfterIntro(target, target), 'FIREWORKS');

  assert.equal(parseInitialStageFromSearch('?autostart=1'), 'COUNTDOWN');
  assert.equal(parseInitialStageFromSearch('?test=1'), 'COUNTDOWN');
  assert.equal(parseInitialStageFromSearch('?stage=fireworks'), 'FIREWORKS');
  assert.equal(parseInitialStageFromSearch('?stage=howtoplay'), 'HOW_TO_PLAY');
  assert.equal(parseInitialStageFromSearch('?stage=game'), 'STAR_GAME');
  assert.equal(parseInitialStageFromSearch('?stage=envelope'), 'ENVELOPE');
  assert.equal(parseInitialStageFromSearch(''), null);

  assert.equal(parseFireworksDurationOverride('?fireworksMs=8000'), 8000);
  assert.equal(parseFireworksDurationOverride('?fireworksMs=100'), null);
});

test('optional secret answer matcher normalizes whitespace and casing', () => {
  assert.equal(isSecretAnswerMatch('  Coffee   Shop ', ['coffee shop', 'cafe']), true);
  assert.equal(isSecretAnswerMatch('CAFE', ['coffee shop', 'cafe']), true);
  assert.equal(isSecretAnswerMatch('park', ['coffee shop', 'cafe']), false);
  assert.equal(isSecretAnswerMatch('   ', ['coffee shop', 'cafe']), false);
});

test('soundtrack uses Constellations.mp3 exclusively', () => {
  assert.equal(BGM_TRACK.id, 'constellations');
  assert.equal(BGM_TRACK.title, 'Constellations');
  assert.equal(BGM_TRACK_URL, '/assets/aistudio/Constellations_4c11b5e6.mp3');
});

test('portrait rotation gate blocks portrait phones and allows rotated mobile and desktop', () => {
  assert.equal(shouldRequireLandscape(390, 844, true), true);
  assert.equal(shouldRequireLandscape(375, 667, false), true);
  assert.equal(shouldRequireLandscape(768, 1024, true), true);

  assert.equal(shouldRequireLandscape(844, 390, true), false);
  assert.equal(shouldRequireLandscape(667, 375, true), false);

  assert.equal(shouldRequireLandscape(1440, 900, false), false);
  assert.equal(shouldRequireLandscape(1280, 720, false), false);
});

test('rotation fullscreen re-entry triggers on portrait->landscape and 180deg landscape flip after exit', () => {
  // Rotated from portrait to landscape while not fullscreen -> re-enter
  assert.equal(
    shouldTriggerRotationFullscreen({
      wasPortraitBlocked: true,
      isPortraitBlocked: false,
      isFullscreen: false,
      prevOrientationKey: 'portrait-0',
      nextOrientationKey: 'landscape-90',
    }),
    true,
  );

  // Exited fullscreen and flipped phone 180deg in landscape -> re-enter
  assert.equal(
    shouldTriggerRotationFullscreen({
      wasPortraitBlocked: false,
      isPortraitBlocked: false,
      isFullscreen: false,
      prevOrientationKey: 'landscape-90',
      nextOrientationKey: 'landscape-270',
    }),
    true,
  );

  // No rotation happened after exiting fullscreen -> do not hijack
  assert.equal(
    shouldTriggerRotationFullscreen({
      wasPortraitBlocked: false,
      isPortraitBlocked: false,
      isFullscreen: false,
      prevOrientationKey: 'landscape-90',
      nextOrientationKey: 'landscape-90',
    }),
    false,
  );

  // Already fullscreen or currently in portrait -> do not trigger
  assert.equal(
    shouldTriggerRotationFullscreen({
      wasPortraitBlocked: true,
      isPortraitBlocked: false,
      isFullscreen: true,
      prevOrientationKey: 'portrait-0',
      nextOrientationKey: 'landscape-90',
    }),
    false,
  );
  assert.equal(
    shouldTriggerRotationFullscreen({
      wasPortraitBlocked: false,
      isPortraitBlocked: true,
      isFullscreen: false,
      prevOrientationKey: 'landscape-90',
      nextOrientationKey: 'portrait-0',
    }),
    false,
  );
});

test('photo modal backdrop ignores mobile ghost clicks from opening tap and closes on fresh outside taps', () => {
  // Mobile synthetic click right after pointerdown on canvas opened the modal -> must NOT dismiss
  assert.equal(
    shouldDismissModalOnBackdropClick({
      isBackdropTarget: true,
      startedOnBackdrop: false,
      elapsedSinceMountMs: 65,
      clickDetail: 1,
    }),
    false,
  );

  // Even a delayed 300ms ghost click with detail 0 -> must NOT dismiss
  assert.equal(
    shouldDismissModalOnBackdropClick({
      isBackdropTarget: true,
      startedOnBackdrop: false,
      elapsedSinceMountMs: 320,
      clickDetail: 0,
    }),
    false,
  );

  // User presses inside the photo card and releases on backdrop -> must NOT dismiss
  assert.equal(
    shouldDismissModalOnBackdropClick({
      isBackdropTarget: true,
      startedOnBackdrop: false,
      elapsedSinceMountMs: 1200,
      clickDetail: 1,
    }),
    false,
  );

  // User taps/clicks inside the photo card itself -> must NOT dismiss
  assert.equal(
    shouldDismissModalOnBackdropClick({
      isBackdropTarget: false,
      startedOnBackdrop: true,
      elapsedSinceMountMs: 1200,
      clickDetail: 1,
    }),
    false,
  );

  // Fresh tap/click that starts on the backdrop outside the card -> dismisses immediately
  assert.equal(
    shouldDismissModalOnBackdropClick({
      isBackdropTarget: true,
      startedOnBackdrop: true,
      elapsedSinceMountMs: 90,
      clickDetail: 1,
    }),
    true,
  );

  // Keyboard / screen-reader synthesized click after mount grace -> dismisses
  assert.equal(
    shouldDismissModalOnBackdropClick({
      isBackdropTarget: true,
      startedOnBackdrop: false,
      elapsedSinceMountMs: 600,
      clickDetail: 0,
    }),
    true,
  );
});

test('all 30 memory entries route through the protected /api/media/photo/:id endpoint', () => {
  assert.equal(USE_PLACEHOLDERS, false);
  assert.equal(MEMORIES.length, 30);
  MEMORIES.forEach((memory, idx) => {
    assert.equal(memory.url, `/api/media/photo/${idx + 1}`);
  });
});

test('media photo ID parser and path confinement reject traversal and out-of-range inputs', () => {
  assert.equal(parseAllowedPhotoId('1'), 1);
  assert.equal(parseAllowedPhotoId('30'), 30);
  assert.equal(parseAllowedPhotoId('0'), null);
  assert.equal(parseAllowedPhotoId('31'), null);
  assert.equal(parseAllowedPhotoId('01'), null);
  assert.equal(parseAllowedPhotoId('../secret'), null);
  assert.equal(parseAllowedPhotoId('1.jpg'), null);
  assert.equal(parseAllowedPhotoId('%2e%2e'), null);

  const baseDir = path.resolve('/tmp/test_private_photos');
  const resolved = resolveConfinedPhotoPath(baseDir, 7);
  assert.equal(resolved, path.join(baseDir, '07.jpg'));
  assert.equal(resolveConfinedPhotoPath(baseDir, 0), null);
  assert.equal(resolveConfinedPhotoPath(baseDir, 99), null);
});

test('signed media tokens verify valid signatures and reject tampering, wrong secret, or expiry', () => {
  const secret = crypto.randomBytes(32);
  const otherSecret = crypto.randomBytes(32);
  const now = 1_700_000_000_000;

  const token = signMediaToken(secret, now, 60_000);
  assert.equal(verifyMediaToken(token, secret, now + 5_000), true);
  assert.equal(verifyMediaToken(token, secret, now + 60_001), false);
  assert.equal(verifyMediaToken(token, otherSecret, now + 5_000), false);
  assert.equal(verifyMediaToken(`${token}tampered`, secret, now + 5_000), false);
  assert.equal(verifyMediaToken('', secret, now), false);
});

test('media request guard blocks direct navigation, hotlink img tags, missing headers, and cross-site requests', () => {
  assert.equal(
    isAllowedMediaRequest({
      'x-requested-with': 'MidnightSky',
      'sec-fetch-mode': 'cors',
      'sec-fetch-dest': 'empty',
      'sec-fetch-site': 'same-origin',
      origin: 'https://example.app',
      host: 'example.app',
    }).allowed,
    true,
  );

  // Direct browser navigation ("Open image in new tab")
  assert.equal(
    isAllowedMediaRequest({
      'sec-fetch-mode': 'navigate',
      'sec-fetch-dest': 'document',
    }).allowed,
    false,
  );

  // Direct <img src> hotlink even if header spoofed
  assert.equal(
    isAllowedMediaRequest({
      'x-requested-with': 'MidnightSky',
      'sec-fetch-dest': 'image',
    }).allowed,
    false,
  );

  // Cross-site request
  assert.equal(
    isAllowedMediaRequest({
      'x-requested-with': 'MidnightSky',
      'sec-fetch-site': 'cross-site',
    }).allowed,
    false,
  );

  // Mismatched Origin
  assert.equal(
    isAllowedMediaRequest({
      'x-requested-with': 'MidnightSky',
      origin: 'https://evil.example',
      host: 'example.app',
    }).allowed,
    false,
  );
});

test('sliding window rate limiter throttles burst scraping and resets after window', () => {
  const limiter = new SlidingWindowRateLimiter(3, 10_000);
  assert.equal(limiter.allow('1.2.3.4', 1000), true);
  assert.equal(limiter.allow('1.2.3.4', 2000), true);
  assert.equal(limiter.allow('1.2.3.4', 3000), true);
  assert.equal(limiter.allow('1.2.3.4', 4000), false);
  assert.equal(limiter.allow('1.2.3.4', 11_001), true);
});

test('content protection blocks save, print, DevTools, and screenshot shortcuts while preserving inputs', () => {
  assert.equal(isScreenshotShortcut({ key: 'PrintScreen' }), true);
  assert.equal(isScreenshotShortcut({ key: '4', metaKey: true, shiftKey: true }), true);
  assert.equal(isScreenshotShortcut({ key: 'S', metaKey: true, shiftKey: true }), true);
  assert.equal(isScreenshotShortcut({ key: 'Escape' }), false);

  assert.equal(
    shouldBlockProtectedShortcut(
      { key: 's', ctrlKey: true },
      { isEditableTarget: false, isMediaVisible: true },
    ),
    true,
  );
  assert.equal(
    shouldBlockProtectedShortcut(
      { key: 'p', metaKey: true },
      { isEditableTarget: false, isMediaVisible: false },
    ),
    true,
  );
  assert.equal(
    shouldBlockProtectedShortcut(
      { key: 'c', ctrlKey: true },
      { isEditableTarget: false, isMediaVisible: true },
    ),
    true,
  );
  // Editable text inputs keep normal copy/shortcuts working
  assert.equal(
    shouldBlockProtectedShortcut(
      { key: 'c', ctrlKey: true },
      { isEditableTarget: true, isMediaVisible: true },
    ),
    false,
  );
});

test('target timestamp resolves 10s test countdown, post-timer arrival, and real ISO midnight', () => {
  const now = 1_700_000_000_000;
  const iso = '2027-01-01T00:00:00+06:00';

  assert.equal(resolveTargetTimestampMs(now, iso, 10), now + 10_000);
  assert.equal(resolveTargetTimestampMs(now, iso, 0), now);
  assert.equal(resolveTargetTimestampMs(now, iso, null), new Date(iso).getTime());

  // When visiting after timer ends (or 0s override), app skips countdown straight to FIREWORKS
  const pastTarget = resolveTargetTimestampMs(now, iso, 0);
  assert.equal(getStageAfterIntro(now, pastTarget), 'FIREWORKS');

  assert.equal(parseCountdownOverrideSeconds('?countdownSec=10'), 10);
  assert.equal(parseCountdownOverrideSeconds('?countdownSec=0'), 0);
  assert.equal(parseCountdownOverrideSeconds('?countdownSec=-5'), null);
  assert.equal(parseCountdownOverrideSeconds(''), null);
});

test('live New Year 2027 countdown config targets January 1, 2027 00:00 UTC+6 with no test override', () => {
  assert.equal(CONFIG.TEST_COUNTDOWN_SECONDS, null);
  assert.equal(CONFIG.TARGET_DATE_ISO, '2027-01-01T00:00:00+06:00');
});

test('AudioManager.beginWithMusic always clears muted state and prepares audible playback', () => {
  const mgr = new AudioManager();
  mgr.setMuted(true);
  assert.equal(mgr.isMuted(), true);
  mgr.beginWithMusic();
  assert.equal(mgr.isMuted(), false);
  assert.equal(mgr.getDebugSnapshot().muted, false);
  mgr.dispose();
});
