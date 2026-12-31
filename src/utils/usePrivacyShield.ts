import { useEffect, useRef, useState } from 'react';
import { isScreenshotShortcut } from './contentProtection';

/**
 * Activates a temporary midnight privacy curtain whenever a user attempts a screenshot
 * shortcut (PrintScreen, Cmd+Shift+3/4/5, Win+Shift+S), switches tabs, or loses window
 * focus while a protected photo or gallery is visible.
 */
export function usePrivacyShield(active: boolean): boolean {
  const [obscured, setObscured] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      setObscured(false);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const triggerTemporaryShield = (durationMs = 1800) => {
      clearTimer();
      setObscured(true);
      // Best-effort clipboard scrub when PrintScreen is pressed
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText('').catch(() => {});
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!document.hidden && document.hasFocus()) {
          setObscured(false);
        }
      }, durationMs);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        triggerTemporaryShield(2200);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isScreenshotShortcut(e)) {
        e.preventDefault();
        triggerTemporaryShield(2200);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimer();
        setObscured(true);
      } else {
        clearTimer();
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setObscured(false);
        }, 250);
      }
    };

    const onWindowBlur = () => {
      clearTimer();
      setObscured(true);
    };

    const onWindowFocus = () => {
      if (document.hidden) return;
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setObscured(false);
      }, 220);
    };

    const onBeforePrint = () => {
      clearTimer();
      setObscured(true);
    };

    const onAfterPrint = () => {
      if (!document.hidden && document.hasFocus()) {
        setObscured(false);
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('focus', onWindowFocus);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);

    return () => {
      clearTimer();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, [active]);

  return obscured;
}
