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
  onSkipFireworks: () => void;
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
  onSkipFireworks,
}: ControlsHUDProps) {
  if (stage === 'INTRO') return null;

  const progressPct = totalMemories > 0 ? Math.min(100, (foundCount / totalMemories) * 100) : 0;
  const displayCount = showCompletedCounter ? totalMemories : foundCount;
  const displayPct = showCompletedCounter ? 100 : progressPct;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 short-landscape:p-3 pt-safe pb-safe">
      {/* Top perimeter row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-left: Context-aware subtle status readout */}
        <div>
          {(stage === 'STAR_GAME' || showCompletedCounter) && (
            <div
              aria-label={`Collected ${displayCount} of ${totalMemories} memories`}
              data-testid="memory-counter"
              className="pointer-events-auto inline-flex flex-col gap-1.5 short-landscape:gap-1 rounded-2xl short-landscape:rounded-xl bg-[#070B1A]/78 border border-[#F4C97A]/22 px-4 py-2.5 short-landscape:px-3 short-landscape:py-1.5"
            >
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 2L13.9 10.1L22 12L13.9 13.9L12 22L10.1 13.9L2 12L10.1 10.1L12 2Z"
                    fill="#F4C97A"
                  />
                </svg>
                <span className="tabular-nums text-sm sm:text-[15px] short-landscape:text-xs font-semibold text-[#F7F2E8]">
                  {displayCount}
                  <span className="text-[#A8A093] font-normal"> / {totalMemories}</span>
                </span>
              </div>
              <div className="h-[2px] w-24 short-landscape:w-20 rounded-full bg-[#F7F2E8]/15 overflow-hidden">
                <div
                  className="h-full bg-[#F4C97A] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${displayPct / 100})` }}
                />
              </div>
            </div>
          )}

          {stage === 'FIREWORKS' && (
            <div className="inline-flex items-center rounded-full bg-[#070B1A]/72 border border-[#F7F2E8]/14 px-3.5 py-2 short-landscape:px-3 short-landscape:py-1.5 text-xs text-[#E4DCCE] tabular-nums">
              {fireworksSecondsLeft}s remaining
            </div>
          )}
        </div>

        {/* Top-right: Compact 44x44 utility controls tucked clear of the sky & fireworks */}
        <div className="pointer-events-auto flex items-center gap-2">
          {stage === 'STAR_GAME' && (
            <>
              <button
                type="button"
                onClick={onLaunchFireworks}
                aria-label="Replay fireworks"
                title="Replay fireworks"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#070B1A]/78 border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] cursor-pointer"
              >
                <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenHelp}
                aria-label="How to play"
                title="How to play"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#070B1A]/78 border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] cursor-pointer"
              >
                <HelpCircle className="h-[18px] w-[18px]" aria-hidden="true" />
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
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#070B1A]/78 border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#070B1A]/78 border border-[#F7F2E8]/16 text-[#E4DCCE] transition-colors duration-150 hover:border-[#F4C97A]/50 hover:text-[#F4C97A] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Bottom perimeter row */}
      <div className="flex items-end justify-between gap-4">
        <div className="text-xs text-[#C7BFAE]/80">
          {stage === 'FIREWORKS' && (
            <span className="hidden sm:inline">Tap anywhere in the sky to burst another spark</span>
          )}
          {stage === 'STAR_GAME' && (
            <span>Tap glowing stars in the sky to collect memories</span>
          )}
        </div>

        {stage === 'FIREWORKS' && (
          <button
            type="button"
            onClick={onSkipFireworks}
            className="pointer-events-auto inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full bg-[#070B1A]/78 border border-[#F4C97A]/40 text-xs sm:text-sm font-medium text-[#F7F2E8] transition-colors duration-150 hover:bg-[#F4C97A]/18 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Continue to Game
          </button>
        )}
      </div>
    </div>
  );
}
