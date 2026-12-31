import { HelpCircle, Maximize2, Minimize2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { AppStage } from '../state/gameState';

interface ControlsHUDProps {
  stage: AppStage;
  muted: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  foundCount: number;
  totalMemories: number;
  fireworksSecondsLeft: number;
  showCompletedCounter?: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenHelp: () => void;
  onLaunchFireworks: () => void;
}

export function ControlsHUD({
  stage,
  muted,
  isFullscreen,
  fullscreenSupported,
  foundCount,
  totalMemories,
  fireworksSecondsLeft,
  showCompletedCounter = false,
  onToggleMute,
  onToggleFullscreen,
  onOpenHelp,
  onLaunchFireworks,
}: ControlsHUDProps) {
  if (stage === 'INTRO') return null;

  const progressPct = totalMemories > 0 ? Math.min(100, (foundCount / totalMemories) * 100) : 0;
  const displayCount = showCompletedCounter ? totalMemories : foundCount;
  const displayPct = showCompletedCounter ? 100 : progressPct;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5 short-landscape:p-2.5 pt-safe pb-safe">
      {/* Top perimeter row */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-left: Context-aware subtle status readout */}
        <div>
          {(stage === 'STAR_GAME' || showCompletedCounter) && (
            <div
              aria-label={`Collected ${displayCount} of ${totalMemories} memories`}
              data-testid="memory-counter"
              className="pointer-events-auto inline-flex flex-col gap-1 rounded-xl bg-[#070B1A]/70 backdrop-blur-sm border border-[#F4C97A]/22 px-3 py-1.5 short-landscape:px-2.5 short-landscape:py-1"
            >
              <div className="flex items-center gap-1.5">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 2L13.9 10.1L22 12L13.9 13.9L12 22L10.1 13.9L2 12L10.1 10.1L12 2Z"
                    fill="#F4C97A"
                  />
                </svg>
                <span className="tabular-nums text-xs sm:text-[13px] short-landscape:text-[11px] font-semibold text-[#F7F2E8]">
                  {displayCount}
                  <span className="text-[#A8A093] font-normal"> / {totalMemories}</span>
                </span>
              </div>
              <div className="h-[2px] w-20 short-landscape:w-16 rounded-full bg-[#F7F2E8]/15 overflow-hidden">
                <div
                  className="h-full bg-[#F4C97A] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${displayPct / 100})` }}
                />
              </div>
            </div>
          )}

          {stage === 'FIREWORKS' && (
            <div
              className="inline-flex items-center px-1 py-1 text-[11px] sm:text-xs font-sans-ui font-medium tracking-[0.04em] text-[#EAE2D3]/90 tabular-nums"
              style={{ textShadow: '0 2px 10px rgba(4, 7, 18, 0.9)' }}
            >
              {fireworksSecondsLeft}s remaining
            </div>
          )}
        </div>

        {/* Top-right: Sleek, compact utility icon controls tucked clear of the sky & fireworks */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {stage === 'STAR_GAME' && (
            <>
              <button
                type="button"
                onClick={onLaunchFireworks}
                aria-label="Replay fireworks"
                title="Replay fireworks"
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#070B1A]/70 backdrop-blur-sm border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] active:scale-95 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenHelp}
                aria-label="How to play"
                title="How to play"
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#070B1A]/70 backdrop-blur-sm border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] active:scale-95 cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>
            </>
          )}

          {fullscreenSupported && (
            <button
              type="button"
              data-fullscreen-toggle="true"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              aria-pressed={isFullscreen}
              title={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#070B1A]/70 backdrop-blur-sm border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] active:scale-95 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#070B1A]/70 backdrop-blur-sm border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] active:scale-95 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
