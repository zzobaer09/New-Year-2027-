/**
 * Mobile YouTube-style fullscreen helpers.
 * Automatically requests edge-to-edge immersive fullscreen when a phone rotates
 * into landscape (and on the first touch gesture if the browser gates Fullscreen
 * API behind user activation), while degrading gracefully on iOS Safari.
 */

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export interface RotationFullscreenCheck {
  wasPortraitBlocked: boolean;
  isPortraitBlocked: boolean;
  isFullscreen: boolean;
  prevOrientationKey: string;
  nextOrientationKey: string;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const shortSide = Math.min(window.innerWidth, window.innerHeight);
  return coarse || shortSide <= 520;
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const docEl = document.documentElement as FullscreenElement;
  const hasRequest =
    typeof docEl.requestFullscreen === 'function' ||
    typeof docEl.webkitRequestFullscreen === 'function';
  if (!hasRequest) return false;
  if (doc.fullscreenEnabled === false && doc.webkitFullscreenEnabled !== true) {
    return false;
  }
  return true;
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function getOrientationKey(): string {
  if (typeof window === 'undefined') return 'landscape-0';
  const screenAngle = window.screen?.orientation?.angle;
  if (typeof screenAngle === 'number') {
    const posture = window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
    return `${posture}-${screenAngle}`;
  }
  const legacyOrientation = (window as Window & { orientation?: number }).orientation;
  if (typeof legacyOrientation === 'number') {
    const posture = window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
    return `${posture}-${legacyOrientation}`;
  }
  return window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
}

export function shouldTriggerRotationFullscreen({
  wasPortraitBlocked,
  isPortraitBlocked,
  isFullscreen,
  prevOrientationKey,
  nextOrientationKey,
}: RotationFullscreenCheck): boolean {
  if (isPortraitBlocked || isFullscreen) return false;
  if (wasPortraitBlocked) return true;
  return prevOrientationKey !== nextOrientationKey;
}

export async function requestImmersiveFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;

  // Gentle scroll nudge helps collapse mobile browser bars on browsers without Fullscreen API
  try {
    window.scrollTo(0, 1);
  } catch {
    // Ignore
  }

  if (isFullscreenActive()) return true;

  const docEl = document.documentElement as FullscreenElement;
  try {
    if (typeof docEl.requestFullscreen === 'function') {
      await docEl.requestFullscreen({ navigationUI: 'hide' });
      return true;
    }
    if (typeof docEl.webkitRequestFullscreen === 'function') {
      await docEl.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Browser may require a direct user gesture; next tap will retry silently
  }
  return false;
}

export async function exitImmersiveFullscreen(): Promise<void> {
  if (typeof document === 'undefined' || !isFullscreenActive()) return;
  const doc = document as FullscreenDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore if browser already exited fullscreen
  }
}

export async function toggleImmersiveFullscreen(): Promise<boolean> {
  if (isFullscreenActive()) {
    await exitImmersiveFullscreen();
    return false;
  }
  return requestImmersiveFullscreen();
}
