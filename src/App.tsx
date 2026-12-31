import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SkyCanvas } from './canvas/SkyCanvas';
import { ControlsHUD } from './components/ControlsHUD';
import { CountdownHUD } from './components/CountdownHUD';
import { EnvelopeModal } from './components/EnvelopeModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { IntroOverlay } from './components/IntroOverlay';
import { PhotoModal } from './components/PhotoModal';
import { RotatePhoneOverlay } from './components/RotatePhoneOverlay';
import { CONFIG } from './config';
import { MEMORIES, type MemoryPhoto } from './data/memories';
import { AudioManager } from './services/audioManager';
import { PhotoLoader } from './services/photoLoader';
import {
  getStageAfterIntro,
  parseCountdownOverrideSeconds,
  parseFireworksDurationOverride,
  parseInitialStageFromSearch,
  stageToBodyState,
  type AppStage,
} from './state/gameState';
import {
  isEditableElement,
  shouldBlockProtectedShortcut,
} from './utils/contentProtection';
import { getCountdownParts, hasReachedTarget, resolveTargetTimestampMs } from './utils/countdown';
import {
  exitImmersiveFullscreen,
  getOrientationKey,
  isFullscreenActive,
  isFullscreenSupported,
  isMobileViewport,
  requestImmersiveFullscreen,
  shouldTriggerRotationFullscreen,
  toggleImmersiveFullscreen,
} from './utils/fullscreen';
import { detectCoarsePointer, shouldRequireLandscape } from './utils/orientation';

function computeRequiresLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  return shouldRequireLandscape(window.innerWidth, window.innerHeight, detectCoarsePointer());
}

export default function App() {
  const countdownOverrideSec = useMemo<number | null>(() => {
    if (typeof window === 'undefined') return CONFIG.TEST_COUNTDOWN_SECONDS;
    const fromQuery = parseCountdownOverrideSeconds(window.location.search);
    return fromQuery !== null ? fromQuery : CONFIG.TEST_COUNTDOWN_SECONDS;
  }, []);

  const [targetTimestampMs, setTargetTimestampMs] = useState<number>(() =>
    resolveTargetTimestampMs(Date.now(), CONFIG.TARGET_DATE_ISO, countdownOverrideSec),
  );

  const initialStage = useMemo<AppStage>(() => {
    if (typeof window === 'undefined') return 'INTRO';
    const parsed = parseInitialStageFromSearch(window.location.search);
    if (parsed === 'COUNTDOWN' && hasReachedTarget(Date.now(), targetTimestampMs)) {
      return 'FIREWORKS';
    }
    return parsed ?? 'INTRO';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fireworksDurationMs = useMemo<number>(() => {
    if (typeof window === 'undefined') return CONFIG.FIREWORKS_DURATION_MS;
    return parseFireworksDurationOverride(window.location.search) ?? CONFIG.FIREWORKS_DURATION_MS;
  }, []);

  const [requiresLandscape, setRequiresLandscape] = useState<boolean>(() =>
    computeRequiresLandscape(),
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());
  const fullscreenSupported = useMemo(() => isFullscreenSupported(), []);
  const [stage, setStage] = useState<AppStage>(initialStage);
  const [muted, setMuted] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [fireworksEndAtMs, setFireworksEndAtMs] = useState<number>(() =>
    initialStage === 'FIREWORKS' ? Date.now() + fireworksDurationMs : 0,
  );
  const [fireworksSecondsLeft, setFireworksSecondsLeft] = useState(
    Math.ceil(fireworksDurationMs / 1000),
  );
  const [fireworkRestartKey, setFireworkRestartKey] = useState(0);
  const [returnStageAfterFireworks, setReturnStageAfterFireworks] = useState<AppStage>('HOW_TO_PLAY');

  // Star game & finale envelope state
  const [foundCount, setFoundCount] = useState(0);
  const [activeMemory, setActiveMemory] = useState<MemoryPhoto | null>(null);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [letterClosed, setLetterClosed] = useState(false);

  const audioRef = useRef<AudioManager | null>(null);
  const photoLoaderRef = useRef<PhotoLoader | null>(null);
  const foundCountRef = useRef(0);
  const activeMemoryRef = useRef<MemoryPhoto | null>(null);
  const prevRequiresLandscapeRef = useRef<boolean>(requiresLandscape);
  const prevOrientationKeyRef = useRef<string>(getOrientationKey());
  const pendingRotationFullscreenRef = useRef<boolean>(false);
  const fireworksEndAtRef = useRef<number>(
    initialStage === 'FIREWORKS' ? Date.now() + fireworksDurationMs : 0,
  );
  const pausedFireworksRemainingRef = useRef<number | null>(null);

  // Monitor mobile portrait vs landscape orientation and re-enter fullscreen on every rotation after exit
  useEffect(() => {
    const syncOrientation = () => {
      const nextRequiresLandscape = computeRequiresLandscape();
      const nextOrientationKey = getOrientationKey();
      const wasPortraitBlocked = prevRequiresLandscapeRef.current;
      const prevOrientationKey = prevOrientationKeyRef.current;

      prevRequiresLandscapeRef.current = nextRequiresLandscape;
      prevOrientationKeyRef.current = nextOrientationKey;
      setRequiresLandscape(nextRequiresLandscape);

      if (nextRequiresLandscape) {
        pendingRotationFullscreenRef.current = false;
        void exitImmersiveFullscreen();
        return;
      }

      if (
        isMobileViewport() &&
        shouldTriggerRotationFullscreen({
          wasPortraitBlocked,
          isPortraitBlocked: nextRequiresLandscape,
          isFullscreen: isFullscreenActive(),
          prevOrientationKey,
          nextOrientationKey,
        })
      ) {
        pendingRotationFullscreenRef.current = true;
        void requestImmersiveFullscreen().then((entered) => {
          if (entered) {
            pendingRotationFullscreenRef.current = false;
          }
        });
      }
    };

    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    const orientationObj = window.screen?.orientation;
    orientationObj?.addEventListener?.('change', syncOrientation);

    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      orientationObj?.removeEventListener?.('change', syncOrientation);
    };
  }, []);

  // Track fullscreen status live and complete rotation-triggered fullscreen on next tap if browser gated it
  useEffect(() => {
    const syncFullscreenState = () => {
      const active = isFullscreenActive();
      setIsFullscreen(active);
      document.body.dataset.fullscreen = active ? 'true' : 'false';
      if (active) {
        pendingRotationFullscreenRef.current = false;
      }
    };
    syncFullscreenState();
    document.addEventListener('fullscreenchange', syncFullscreenState);
    document.addEventListener('webkitfullscreenchange', syncFullscreenState);

    const onPointerGesture = (event: PointerEvent) => {
      if (
        !pendingRotationFullscreenRef.current ||
        requiresLandscape ||
        isFullscreenActive()
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-fullscreen-toggle="true"]')) {
        pendingRotationFullscreenRef.current = false;
        return;
      }
      pendingRotationFullscreenRef.current = false;
      void requestImmersiveFullscreen();
    };
    window.addEventListener('pointerdown', onPointerGesture, { passive: true, capture: true });

    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreenState);
      document.removeEventListener('webkitfullscreenchange', syncFullscreenState);
      window.removeEventListener('pointerdown', onPointerGesture, true);
    };
  }, [requiresLandscape]);

  // Lazy-initialize singletons once on mount
  useEffect(() => {
    const audio = new AudioManager();
    const loader = new PhotoLoader(MEMORIES, CONFIG.PRELOAD_AHEAD_COUNT);
    audioRef.current = audio;
    photoLoaderRef.current = loader;
    setMuted(audio.isMuted());
    audio.setBlocked(computeRequiresLandscape());

    if (initialStage === 'FIREWORKS' || initialStage === 'HOW_TO_PLAY' || initialStage === 'STAR_GAME') {
      loader.preloadWindow(0);
    }

    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, [initialStage]);

  // Mirror stage & orientation gate status to body dataset for clean state tracking
  useEffect(() => {
    document.body.dataset.state = stageToBodyState(stage);
  }, [stage]);

  useEffect(() => {
    document.body.dataset.orientation = requiresLandscape ? 'portrait-blocked' : 'ready';
    audioRef.current?.setBlocked(requiresLandscape);
  }, [requiresLandscape]);

  // Global deterrence against casual image saving, dragging, printing, and screenshot shortcuts
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };
    const onDragStart = (e: DragEvent) => {
      e.preventDefault();
    };
    const onCopy = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const isMediaVisible = Boolean(activeMemoryRef.current) || stage === 'ENVELOPE';
      if (
        shouldBlockProtectedShortcut(e, {
          isEditableTarget: isEditableElement(e.target),
          isMediaVisible,
        })
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('contextmenu', onContextMenu, true);
    window.addEventListener('dragstart', onDragStart, true);
    window.addEventListener('copy', onCopy, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('contextmenu', onContextMenu, true);
      window.removeEventListener('dragstart', onDragStart, true);
      window.removeEventListener('copy', onCopy, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [stage]);

  useEffect(() => {
    foundCountRef.current = foundCount;
  }, [foundCount]);

  const startFireworks = useCallback(
    (returnTo: AppStage) => {
      const endAt = Date.now() + fireworksDurationMs;
      setReturnStageAfterFireworks(returnTo);
      setFireworksSecondsLeft(Math.ceil(fireworksDurationMs / 1000));
      fireworksEndAtRef.current = endAt;
      pausedFireworksRemainingRef.current = null;
      setFireworksEndAtMs(endAt);
      setFireworkRestartKey((k) => k + 1);
      setStage('FIREWORKS');

      photoLoaderRef.current?.preloadWindow(0);
    },
    [fireworksDurationMs],
  );

  const handleEnterApp = useCallback(() => {
    if (requiresLandscape) return;
    pendingRotationFullscreenRef.current = false;
    // Start audible music synchronously inside the Tap-to-Begin user gesture BEFORE fullscreen
    audioRef.current?.beginWithMusic();
    setMuted(false);
    // Always request fullscreen on "Tap to Begin" (both desktop & mobile) within user activation
    void requestImmersiveFullscreen();
    (document.activeElement as HTMLElement | null)?.blur?.();

    const currentMs = Date.now();
    const effectiveTargetMs = resolveTargetTimestampMs(
      currentMs,
      CONFIG.TARGET_DATE_ISO,
      countdownOverrideSec,
    );
    setTargetTimestampMs(effectiveTargetMs);

    const nextStage = getStageAfterIntro(currentMs, effectiveTargetMs);
    if (nextStage === 'FIREWORKS') {
      startFireworks('HOW_TO_PLAY');
    } else {
      setNowMs(currentMs);
      setStage('COUNTDOWN');
    }
  }, [requiresLandscape, countdownOverrideSec, startFireworks]);

  useEffect(() => {
    if (stage !== 'INTRO' || requiresLandscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnterApp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, requiresLandscape, handleEnterApp]);

  useEffect(() => {
    if (stage !== 'COUNTDOWN' || requiresLandscape) return;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (hasReachedTarget(current, targetTimestampMs)) {
        startFireworks('HOW_TO_PLAY');
      }
    };

    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [stage, requiresLandscape, targetTimestampMs, startFireworks]);

  useEffect(() => {
    if (stage !== 'FIREWORKS') return;

    if (requiresLandscape) {
      if (fireworksEndAtRef.current > Date.now()) {
        pausedFireworksRemainingRef.current = Math.max(1000, fireworksEndAtRef.current - Date.now());
      }
      return;
    }

    if (pausedFireworksRemainingRef.current !== null) {
      const resumedEnd = Date.now() + pausedFireworksRemainingRef.current;
      pausedFireworksRemainingRef.current = null;
      fireworksEndAtRef.current = resumedEnd;
      setFireworksEndAtMs(resumedEnd);
    } else if (fireworksEndAtRef.current <= Date.now()) {
      const endAt = Date.now() + fireworksDurationMs;
      fireworksEndAtRef.current = endAt;
      setFireworksEndAtMs(endAt);
    }

    const tick = () => {
      const remainingMs = Math.max(0, fireworksEndAtRef.current - Date.now());
      setFireworksSecondsLeft(Math.ceil(remainingMs / 1000));
      if (remainingMs <= 0) {
        fireworksEndAtRef.current = 0;
        setFireworksEndAtMs(0);
        setStage(returnStageAfterFireworks);
      }
    };

    tick();
    const interval = window.setInterval(tick, 150);
    return () => window.clearInterval(interval);
  }, [stage, requiresLandscape, returnStageAfterFireworks, fireworksDurationMs]);

  const handleToggleMute = useCallback(() => {
    if (!audioRef.current) return;
    const nextMuted = audioRef.current.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    pendingRotationFullscreenRef.current = false;
    void toggleImmersiveFullscreen().then((active) => {
      setIsFullscreen(active);
      document.body.dataset.fullscreen = active ? 'true' : 'false';
    });
  }, []);

  const handleMemoryStarHit = useCallback(() => {
    if (requiresLandscape) return;
    if (activeMemoryRef.current) return;

    const loader = photoLoaderRef.current;
    if (!loader) return;

    const currentIndex = foundCountRef.current;
    if (currentIndex >= loader.total) return;

    const memory = loader.getMemoryAt(currentIndex);
    if (!memory) return;

    audioRef.current?.playMemoryStarCatch(currentIndex);

    const nextCount = currentIndex + 1;
    foundCountRef.current = nextCount;
    activeMemoryRef.current = memory;
    setFoundCount(nextCount);
    setActiveMemory(memory);

    loader.preloadIndex(currentIndex + CONFIG.PRELOAD_AHEAD_COUNT);
  }, [requiresLandscape]);

  const handleDecoyStarHit = useCallback(() => {
    audioRef.current?.playDecoyTap();
  }, []);

  const handleClosePhotoModal = useCallback(() => {
    activeMemoryRef.current = null;
    setActiveMemory(null);
    if (foundCountRef.current >= (photoLoaderRef.current?.total ?? CONFIG.TOTAL_PHOTOS)) {
      setLetterClosed(false);
      setStage('ENVELOPE');
    }
  }, []);

  const handleStartFromHowToPlay = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    photoLoaderRef.current?.preloadWindow(foundCountRef.current);
    setStage('STAR_GAME');
  }, []);

  const handleFireworkLaunch = useCallback(() => {
    audioRef.current?.playFireworkLaunch();
  }, []);

  const handleFireworkBurst = useCallback((intensity: number) => {
    audioRef.current?.playFireworkBurst(intensity);
  }, []);

  const handleEnvelopeOpenSound = useCallback(() => {
    audioRef.current?.playEnvelopeOpen();
  }, []);

  const handleReplayFireworksFromHUD = useCallback(() => {
    if (stage === 'STAR_GAME') {
      startFireworks('STAR_GAME');
    } else if (stage === 'ENVELOPE') {
      startFireworks('ENVELOPE');
    } else {
      startFireworks('HOW_TO_PLAY');
    }
  }, [stage, startFireworks]);

  const countdown = useMemo(
    () => getCountdownParts(nowMs, targetTimestampMs),
    [nowMs, targetTimestampMs],
  );

  const gamePaused = requiresLandscape || Boolean(activeMemory) || helpModalOpen;
  const totalMemories = MEMORIES.length;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050814]">
      {/* Isolated single-rAF HTML5 Canvas midnight sky & realistic fireworks engine */}
      <SkyCanvas
        stage={requiresLandscape ? 'INTRO' : stage}
        gamePaused={gamePaused}
        foundCount={foundCount}
        totalMemories={totalMemories}
        fireworksEndAtMs={fireworksEndAtMs}
        fireworksDurationMs={fireworksDurationMs}
        fireworkRestartKey={fireworkRestartKey}
        onMemoryStarHit={handleMemoryStarHit}
        onDecoyStarHit={handleDecoyStarHit}
        onFireworkLaunch={handleFireworkLaunch}
        onFireworkBurst={handleFireworkBurst}
      />

      {/* Block app startup & interaction completely when mobile phone is not rotated */}
      {requiresLandscape ? (
        <RotatePhoneOverlay />
      ) : (
        <>
          {/* Minimal corner utility HUD */}
          <ControlsHUD
            stage={stage}
            muted={muted}
            isFullscreen={isFullscreen}
            fullscreenSupported={fullscreenSupported}
            foundCount={foundCount}
            totalMemories={totalMemories}
            fireworksSecondsLeft={fireworksSecondsLeft}
            showCompletedCounter={stage === 'ENVELOPE' && letterClosed}
            onToggleMute={handleToggleMute}
            onToggleFullscreen={handleToggleFullscreen}
            onOpenHelp={() => setHelpModalOpen(true)}
            onLaunchFireworks={handleReplayFireworksFromHUD}
          />

          {/* Stage 1: Intro & Mobile Audio Unlock */}
          {stage === 'INTRO' && <IntroOverlay onEnter={handleEnterApp} />}

          {/* Stage 2: Live Countdown to 2027 (auto-launches fireworks when timer reaches 0) */}
          {stage === 'COUNTDOWN' && <CountdownHUD countdown={countdown} />}

          {/* Stage 4: Compact How to Play Popup (also reachable mid-game via ?) */}
          {(stage === 'HOW_TO_PLAY' || helpModalOpen) && (
            <HowToPlayModal
              isMidGame={stage !== 'HOW_TO_PLAY'}
              onStartOrClose={() => {
                if (stage === 'HOW_TO_PLAY') {
                  handleStartFromHowToPlay();
                } else {
                  setHelpModalOpen(false);
                }
              }}
            />
          )}

          {/* Stage 5 Modal: Revealed Memory Photo (photo only, click outside to dismiss) */}
          {activeMemory && (
            <PhotoModal
              memory={activeMemory}
              foundCount={foundCount}
              totalCount={totalMemories}
              onClose={handleClosePhotoModal}
            />
          )}

          {/* Stage 6: Grand Finale Wax-Sealed 2027 Envelope -> 90% Letter -> Post-Letter Sky Buttons */}
          {stage === 'ENVELOPE' && (
            <EnvelopeModal
              memories={photoLoaderRef.current?.getAllInOrder() ?? MEMORIES}
              letterClosed={letterClosed}
              onLetterClose={() => setLetterClosed(true)}
              onEnvelopeOpenSound={handleEnvelopeOpenSound}
              onReplayFireworks={() => startFireworks('ENVELOPE')}
            />
          )}
        </>
      )}
    </div>
  );
}
