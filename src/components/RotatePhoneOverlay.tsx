/**
 * Full-screen orientation gate shown on mobile devices held in portrait mode.
 * Prevents the app from starting or advancing until the phone is rotated sideways.
 */
export function RotatePhoneOverlay() {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="rotate-phone-title"
      aria-describedby="rotate-phone-desc"
      data-testid="rotate-phone-overlay"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-8 py-10 text-center bg-[#050814]/94 animate-gentle-fade select-none"
    >
      {/* Minimal rotating smartphone illustration */}
      <div className="relative flex h-24 w-24 items-center justify-center mb-7">
        <svg
          width="88"
          height="88"
          viewBox="0 0 88 88"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 text-[#F4C97A]/28"
        >
          <path
            d="M22 44A22 22 0 0 1 60 28"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="3 4"
          />
          <path
            d="M55 24L61 28.5L56.5 34.5"
            stroke="#F4C97A"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <svg
          width="44"
          height="68"
          viewBox="0 0 44 68"
          fill="none"
          aria-hidden="true"
          className="animate-phone-rotate"
        >
          <rect
            x="2"
            y="2"
            width="40"
            height="64"
            rx="8"
            fill="#0C1329"
            stroke="#F4C97A"
            strokeWidth="2"
          />
          <rect x="6" y="10" width="32" height="46" rx="3" fill="#141F3E" />
          <path
            d="M22 23L23.5 30.5L31 32L23.5 33.5L22 41L20.5 33.5L13 32L20.5 30.5L22 23Z"
            fill="#F4C97A"
          />
          <rect x="17" y="5.5" width="10" height="2" rx="1" fill="#F4C97A" fillOpacity="0.45" />
          <circle cx="22" cy="61" r="1.8" fill="#F4C97A" fillOpacity="0.55" />
        </svg>
      </div>

      <p className="text-xs font-sans-ui tracking-[0.14em] text-[#F4C97A]">
        Landscape view required
      </p>

      <h1
        id="rotate-phone-title"
        className="mt-2.5 font-display text-[2.35rem] font-medium leading-[1.1] text-[#F7F2E8] max-w-xs [text-wrap:balance]"
      >
        Rotate Your Phone
      </h1>

      <p
        id="rotate-phone-desc"
        className="mt-4 font-sans-ui text-sm leading-relaxed text-[#CFC8B9] max-w-[280px]"
      >
        Please turn your phone sideways into landscape orientation to open Midnight Sky 2027.
      </p>

      <p className="mt-7 text-xs text-[#9D968A] tracking-[0.02em]">
        The sky will begin automatically once rotated
      </p>
    </div>
  );
}
