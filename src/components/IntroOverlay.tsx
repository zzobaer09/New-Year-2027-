import { Headphones } from 'lucide-react';

interface IntroOverlayProps {
  onEnter: () => void;
}

export function IntroOverlay({ onEnter }: IntroOverlayProps) {
  return (
    <button
      type="button"
      data-start="true"
      onClick={onEnter}
      aria-label="Enter 2027"
      className="fixed inset-0 z-30 flex flex-col items-center justify-center px-6 py-8 short-landscape:py-4 text-center bg-[#040712]/48 cursor-pointer transition-opacity duration-500 animate-gentle-fade"
    >
      {/* Subtle bespoke celestial star emblem */}
      <svg
        width="56"
        height="56"
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        className="mb-8 short-landscape:mb-3 short-landscape:h-10 short-landscape:w-10"
      >
        <circle cx="28" cy="28" r="24" stroke="#F4C97A" strokeOpacity="0.28" strokeWidth="1" />
        <path
          d="M28 7L30.8 25.2L49 28L30.8 30.8L28 49L25.2 30.8L7 28L25.2 25.2L28 7Z"
          fill="#F4C97A"
        />
        <circle cx="28" cy="28" r="3" fill="#FFFDF6" />
      </svg>

      <h1
        className="font-display text-[clamp(2.5rem,7vw,4.6rem)] short-landscape:text-[2.15rem] font-medium leading-[1.06] tracking-[0.02em] text-[#F7F2E8] max-w-2xl [text-wrap:balance]"
        style={{ textShadow: '0 6px 32px rgba(4, 7, 18, 0.85)' }}
      >
        Midnight Sky <span className="text-[#F4C97A]">2027</span>
      </h1>

      <p
        className="mt-5 short-landscape:mt-2.5 font-sans-ui text-[15px] sm:text-base short-landscape:text-[13px] leading-relaxed text-[#E5DEC9] max-w-xl inline-flex flex-wrap items-center justify-center gap-2"
        style={{ textShadow: '0 2px 16px rgba(4, 7, 18, 0.9)' }}
      >
        <Headphones className="h-4 w-4 text-[#F4C97A] shrink-0" aria-hidden="true" />
        <span>Put your headphones on and tap anywhere to enter 2027</span>
      </p>

      <span className="mt-10 short-landscape:mt-5 inline-flex items-center justify-center min-h-[48px] short-landscape:min-h-[44px] px-8 py-3 short-landscape:py-2 rounded-full border border-[#F4C97A]/60 bg-[#0A1024]/65 text-[#FBF4E4] text-sm font-medium tracking-[0.03em] transition-colors duration-200 hover:bg-[#F4C97A]/20 whitespace-nowrap">
        Tap to Begin
      </span>

      <span className="mt-6 short-landscape:mt-3 text-xs short-landscape:text-[11px] text-[#A7A094] tracking-[0.02em]">
        Sound unlocks on first tap · Press Enter or Space
      </span>
    </button>
  );
}
