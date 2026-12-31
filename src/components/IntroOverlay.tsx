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
      className="group fixed inset-0 z-30 flex flex-col items-center justify-center px-6 py-8 short-landscape:pt-12 short-landscape:pb-5 text-center cursor-pointer transition-opacity duration-500 animate-gentle-fade"
      style={{
        background:
          'radial-gradient(ellipse 68% 62% at 50% 50%, rgba(5, 8, 22, 0.56) 0%, rgba(5, 8, 20, 0.34) 55%, rgba(4, 7, 18, 0.18) 100%)',
      }}
    >
      <div className="flex flex-col items-center justify-center w-full">
        <h1
          className="font-display text-[clamp(6.5rem,17vw,13.5rem)] short-landscape:text-[clamp(5.25rem,30vh,7.75rem)] font-medium leading-[0.94] tracking-[0.04em] text-[#F6D58E] select-none"
          style={{
            textShadow:
              '0 12px 44px rgba(4, 7, 18, 0.9), 0 2px 14px rgba(4, 7, 18, 0.78)',
          }}
        >
          2027
        </h1>

        <span className="mt-7 short-landscape:mt-4 inline-flex items-center justify-center px-5 py-2 rounded-full bg-[#F4C97A] text-[#111014] text-xs sm:text-[13px] font-semibold tracking-[0.03em] shadow-[0_8px_28px_rgba(244,201,122,0.28)] transition-all duration-150 group-hover:bg-[#F7D799] group-hover:shadow-[0_10px_32px_rgba(244,201,122,0.38)] group-active:scale-[0.97] whitespace-nowrap">
          Tap to Begin
        </span>
      </div>
    </button>
  );
}

