import { X } from 'lucide-react';
import { useEffect } from 'react';

interface HowToPlayModalProps {
  isMidGame: boolean;
  onStartOrClose: () => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Watch the sky',
    description: 'Glowing stars softly fade in and out across the midnight sky.',
  },
  {
    number: '02',
    title: 'Catch Memory Stars',
    description:
      'Tap glowing stars to reveal 30 memories — blank stars fade into stardust and grow trickier as you go.',
  },
  {
    number: '03',
    title: 'No rush at all',
    description:
      'No time limit. Collect all 30 memories to unlock your sealed New Year envelope.',
  },
];

export function HowToPlayModal({ isMidGame, onStartOrClose }: HowToPlayModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        onStartOrClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartOrClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 short-landscape:p-3 bg-[#040712]/76 animate-gentle-fade"
    >
      <div
        data-testid="how-to-play-card"
        className="relative w-full max-w-md short-landscape:max-w-[640px] max-h-[92dvh] overflow-y-auto rounded-3xl short-landscape:rounded-2xl bg-[#0C1226] border border-[#F4C97A]/26 px-6 py-7 sm:px-8 sm:py-8 short-landscape:px-5 short-landscape:py-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)] animate-modal-rise"
      >
        {isMidGame && (
          <button
            type="button"
            onClick={onStartOrClose}
            aria-label="Close instructions"
            className="absolute right-3.5 top-3.5 short-landscape:right-2.5 short-landscape:top-2.5 flex h-11 w-11 items-center justify-center rounded-full text-[#C7BFAE] transition-colors hover:bg-[#F7F2E8]/10 hover:text-[#F7F2E8] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        <div className="text-center">
          <p className="text-xs short-landscape:text-[11px] font-sans-ui tracking-[0.12em] text-[#F4C97A]">
            Before we begin
          </p>
          <h2
            id="how-to-play-title"
            className="mt-1.5 short-landscape:mt-0.5 font-display text-4xl short-landscape:text-[26px] short-landscape:leading-tight font-medium text-[#F7F2E8]"
          >
            How to Play
          </h2>
        </div>

        {/* Desktop vertical list; rotated mobile uses a crisp 3-column horizontal layout so nothing clips */}
        <ol className="mt-7 divide-y divide-[#F7F2E8]/10 short-landscape:mt-3.5 short-landscape:grid short-landscape:grid-cols-3 short-landscape:gap-4 short-landscape:divide-y-0">
          {STEPS.map((step) => (
            <li
              key={step.number}
              className="flex items-start gap-4 py-4 first:pt-0 last:pb-0 short-landscape:flex-col short-landscape:gap-1 short-landscape:py-0 short-landscape:border-l short-landscape:first:border-l-0 short-landscape:border-[#F7F2E8]/10 short-landscape:pl-3.5 short-landscape:first:pl-0"
            >
              <span className="font-display tabular-nums text-2xl short-landscape:text-lg font-semibold leading-none text-[#F4C97A] pt-0.5 shrink-0">
                {step.number}
              </span>
              <div>
                <h3 className="font-sans-ui text-sm short-landscape:text-[13px] font-semibold text-[#F7F2E8]">
                  {step.title}
                </h3>
                <p className="mt-1 short-landscape:mt-0.5 font-sans-ui text-[13px] short-landscape:text-[11.5px] leading-relaxed short-landscape:leading-snug text-[#C7BFAE]">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 short-landscape:mt-4 flex justify-center">
          <button
            type="button"
            data-start="true"
            onClick={onStartOrClose}
            className="w-full short-landscape:w-auto short-landscape:min-w-[230px] min-h-[48px] short-landscape:min-h-[44px] px-7 py-3 short-landscape:py-2 rounded-full bg-[#F4C97A] text-[#111014] text-sm font-semibold tracking-[0.02em] transition-colors duration-150 hover:bg-[#F7D799] active:scale-[0.98] whitespace-nowrap cursor-pointer"
          >
            {isMidGame ? 'Back to the Sky' : 'Start Catching Stars'}
          </button>
        </div>
      </div>
    </div>
  );
}
