import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { CONFIG } from '../config';
import type { AppStage } from '../state/gameState';
import { FireworkEngine } from './fireworkEngine';
import { StarEngine } from './starEngine';
import { computeFireworksWishAlpha } from './starMath';

interface SkyCanvasProps {
  stage: AppStage;
  gamePaused: boolean;
  foundCount: number;
  totalMemories: number;
  fireworksEndAtMs: number;
  fireworksDurationMs: number;
  onMemoryStarHit: () => void;
  onDecoyStarHit: () => void;
  onFireworkLaunch?: () => void;
  onFireworkBurst?: (intensity: number) => void;
  fireworkRestartKey?: number;
}

/**
 * Isolated full-screen HTML5 Canvas loop driving the night-sky photograph,
 * photographic diffraction stars, dynamic 90%->40% memory spawning,
 * multi-launch realistic fireworks with lake reflections, and finale wish.
 * Zero React re-renders occur inside requestAnimationFrame.
 */
export function SkyCanvas({
  stage,
  gamePaused,
  foundCount,
  totalMemories,
  fireworksEndAtMs,
  fireworksDurationMs,
  onMemoryStarHit,
  onDecoyStarHit,
  onFireworkLaunch,
  onFireworkBurst,
  fireworkRestartKey = 0,
}: SkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const starEngineRef = useRef<StarEngine | null>(null);
  const fireworkEngineRef = useRef<FireworkEngine | null>(null);
  const suppressNextTouchEndRef = useRef<boolean>(false);
  const lastRestartKeyRef = useRef<number>(fireworkRestartKey);

  const stageRef = useRef<AppStage>(stage);
  const pausedRef = useRef<boolean>(gamePaused);
  const fireworksTimingRef = useRef({
    endAtMs: fireworksEndAtMs,
    durationMs: fireworksDurationMs,
  });
  const callbacksRef = useRef({
    onMemoryStarHit,
    onDecoyStarHit,
    onFireworkLaunch,
    onFireworkBurst,
  });

  useEffect(() => {
    fireworksTimingRef.current = {
      endAtMs: fireworksEndAtMs,
      durationMs: fireworksDurationMs,
    };
  }, [fireworksEndAtMs, fireworksDurationMs]);

  useEffect(() => {
    starEngineRef.current?.setProgress(foundCount, totalMemories);
  }, [foundCount, totalMemories]);

  useEffect(() => {
    callbacksRef.current = {
      onMemoryStarHit,
      onDecoyStarHit,
      onFireworkLaunch,
      onFireworkBurst,
    };
    fireworkEngineRef.current?.setCallbacks({
      onLaunch: () => callbacksRef.current.onFireworkLaunch?.(),
      onBurst: (intensity) => callbacksRef.current.onFireworkBurst?.(intensity),
    });
  }, [onMemoryStarHit, onDecoyStarHit, onFireworkLaunch, onFireworkBurst]);

  useEffect(() => {
    const prevStage = stageRef.current;
    stageRef.current = stage;
    pausedRef.current = gamePaused;

    const fw = fireworkEngineRef.current;
    const se = starEngineRef.current;
    const restartIncremented = fireworkRestartKey !== lastRestartKeyRef.current;
    lastRestartKeyRef.current = fireworkRestartKey;

    if (stage === 'FIREWORKS') {
      se?.clearGameStars();
      if (prevStage !== 'FIREWORKS' || restartIncremented) {
        fw?.start();
      }
    } else {
      fw?.stopSpawning();
    }

    if (stage === 'STAR_GAME' && prevStage !== 'STAR_GAME') {
      se?.setProgress(foundCount, totalMemories);
      se?.seedInitialGameStars();
    } else if (stage !== 'STAR_GAME' && stage !== 'HOW_TO_PLAY') {
      se?.clearGameStars();
    }
  }, [stage, gamePaused, foundCount, totalMemories, fireworkRestartKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const starEngine = new StarEngine();
    starEngine.setProgress(foundCount, totalMemories);

    const fireworkEngine = new FireworkEngine({
      onLaunch: () => callbacksRef.current.onFireworkLaunch?.(),
      onBurst: (intensity) => callbacksRef.current.onFireworkBurst?.(intensity),
    });
    starEngineRef.current = starEngine;
    fireworkEngineRef.current = fireworkEngine;

    let cssW = 1280;
    let cssH = 720;
    let lastBgLoaded = false;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      // Honor full HiDPI / Retina displays (up to 3x, capped at 3840px backing edge for 4K clarity)
      const rawDpr = Math.min(window.devicePixelRatio || 1, 3);
      const maxEdge = Math.max(cssW, cssH);
      const dpr = maxEdge * rawDpr > 3840 ? 3840 / maxEdge : rawDpr;
      const pixelW = Math.max(1, Math.round(cssW * dpr));
      const pixelH = Math.max(1, Math.round(cssH * dpr));
      const scaleX = pixelW / cssW;
      const scaleY = pixelH / cssH;

      canvas.width = pixelW;
      canvas.height = pixelH;
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      starEngine.resize(cssW, cssH, pixelW, pixelH);
      const layout = starEngine.getSceneLayout();
      fireworkEngine.resize(cssW, cssH, layout.horizonY, layout.lakeTopY);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    // Sync initial state cleanly if loaded directly via ?stage=...
    if (stageRef.current === 'FIREWORKS') {
      fireworkEngine.start();
    } else if (stageRef.current === 'STAR_GAME') {
      starEngine.seedInitialGameStars();
    }

    let rafId = 0;
    let lastTime = performance.now();
    let lastActiveStars = -1;
    let lastFireworksAttr = '';
    let lastWishVisible = '';
    let lastMemProb = '';

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      // Re-sync horizon layout into FireworkEngine the instant the background photograph finishes decoding
      const bgNowLoaded = starEngine.isBackgroundLoaded();
      if (bgNowLoaded !== lastBgLoaded) {
        lastBgLoaded = bgNowLoaded;
        const layout = starEngine.getSceneLayout();
        fireworkEngine.resize(cssW, cssH, layout.horizonY, layout.lakeTopY);
        canvas.dataset.bgLoaded = bgNowLoaded ? 'true' : 'false';
      }

      const currentStage = stageRef.current;
      const isGameStage = currentStage === 'STAR_GAME';
      const isFireworksStage = currentStage === 'FIREWORKS';

      // Compute exact finale wish visibility from real fireworks schedule
      let wishAlpha = 0;
      let isFinale = false;
      if (isFireworksStage) {
        const { endAtMs, durationMs } = fireworksTimingRef.current;
        const remainingMs = endAtMs > 0 ? Math.max(0, endAtMs - Date.now()) : durationMs;
        const elapsedMs = Math.max(0, durationMs - remainingMs);
        const wishWindowMs = Math.min(CONFIG.FIREWORKS_WISH_LAST_MS, durationMs * 0.45);
        wishAlpha = computeFireworksWishAlpha(elapsedMs, durationMs, wishWindowMs);
        isFinale = remainingMs <= wishWindowMs + 2500;
      }

      starEngine.update(dt, isGameStage, pausedRef.current);
      fireworkEngine.update(dt, isFinale);

      starEngine.renderBackground(ctx, isGameStage);
      fireworkEngine.render(ctx, wishAlpha);
      starEngine.renderGameStarsAndFx(ctx, isGameStage);

      // Update lightweight DOM attributes only when values change
      const activeCount = starEngine.getActiveGameStarCount();
      if (activeCount !== lastActiveStars) {
        lastActiveStars = activeCount;
        canvas.dataset.activeStars = String(activeCount);
      }
      const fwState = fireworkEngine.isActive() ? 'active' : 'idle';
      if (fwState !== lastFireworksAttr) {
        lastFireworksAttr = fwState;
        canvas.dataset.fireworks = fwState;
      }
      const wishFlag = wishAlpha > 0.08 ? 'true' : 'false';
      if (wishFlag !== lastWishVisible) {
        lastWishVisible = wishFlag;
        canvas.dataset.wishVisible = wishFlag;
      }
      const memProbStr = starEngine.getCurrentMemoryProbability().toFixed(2);
      if (memProbStr !== lastMemProb) {
        lastMemProb = memProbStr;
        canvas.dataset.memoryProb = memProbStr;
      }

      if (typeof window !== 'undefined') {
        (window as unknown as { __MIDNIGHT_STARS__?: unknown }).__MIDNIGHT_STARS__ =
          isGameStage ? starEngine.getGameStarPositions() : [];
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    const onTouchEnd = (event: TouchEvent) => {
      if (!suppressNextTouchEndRef.current) return;
      suppressNextTouchEndRef.current = false;
      if (event.cancelable) {
        event.preventDefault();
      }
    };
    const onTouchCancel = () => {
      suppressNextTouchEndRef.current = false;
    };
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', onTouchCancel);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchCancel);
      starEngineRef.current = null;
      fireworkEngineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (stageRef.current === 'FIREWORKS') {
      fireworkEngineRef.current?.burstAt(x, y);
      return;
    }

    if (stageRef.current !== 'STAR_GAME' || pausedRef.current) return;

    const hit = starEngineRef.current?.handleTap(x, y, e.pointerType === 'touch');
    if (hit === 'memory') {
      if (e.pointerType === 'touch') {
        suppressNextTouchEndRef.current = true;
      }
      callbacksRef.current.onMemoryStarHit();
    } else if (hit === 'decoy') {
      callbacksRef.current.onDecoyStarHit();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="sky-canvas"
      aria-label="Interactive midnight sky"
      onPointerDown={handlePointerDown}
      style={{ fontVariantNumeric: 'lining-nums' }}
      className={`fixed inset-0 h-full w-full block touch-none ${
        stage === 'STAR_GAME' && !gamePaused ? 'cursor-pointer' : 'cursor-default'
      }`}
    />
  );
}
