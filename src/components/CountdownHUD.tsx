import { Sparkles } from 'lucide-react';
import { formatTwoDigits, type CountdownParts } from '../utils/countdown';

interface CountdownHUDProps {
  countdown: CountdownParts;
  onLaunchFireworks: () => void;
}

export function CountdownHUD({ countdown, onLaunchFireworks }: CountdownHUDProps) {
  const units = [
    { label: 'Days', value: formatTwoDigits(countdown.days) },
    { label: 'Hours', value: formatTwoDigits(countdown.hours) },
    { label: 'Minutes', value: formatTwoDigits(countdown.minutes) },
    { label: 'Seconds', value: formatTwoDigits(countdown.seconds) },
  ];

  return (
    <main className="fixed inset-0 z-10 pointer-events-none flex flex-col items-center justify-center px-5 short-landscape:py-3 text-center">
      <div className="max-w-3xl w-full flex flex-col items-center">
        <p className="font-sans-ui text-xs sm:text-[13px] short-landscape:text-[11px] tracking-[0.14em] text-[#D8D1C5]/85">
          Counting down to midnight
        </p>

        <h1 className="mt-2 short-landscape:mt-1 font-display text-[clamp(2rem,4.6vw,3.1rem)] short-landscape:text-[1.85rem] font-medium tracking-[0.02em] text-[#F7F2E8] [text-wrap:balance]">
          Waiting for <span className="text-[#F4C97A]">2027</span>
        </h1>

        {/* Poetic tabular countdown digits floating directly over the live sky */}
        <div
          aria-live="off"
          aria-label={`${countdown.days} ${countdown.days === 1 ? 'day' : 'days'}, ${countdown.hours} ${countdown.hours === 1 ? 'hour' : 'hours'}, ${countdown.minutes} ${countdown.minutes === 1 ? 'minute' : 'minutes'}, ${countdown.seconds} ${countdown.seconds === 1 ? 'second' : 'seconds'} until 2027`}
          className="mt-8 short-landscape:mt-3.5 grid grid-cols-4 gap-3 sm:gap-7 short-landscape:gap-4 items-end w-full max-w-xl short-landscape:max-w-md"
        >
          {units.map((unit) => (
            <div key={unit.label} className="flex flex-col items-center">
              <span
                className="font-display text-[clamp(2.4rem,8vw,4.75rem)] short-landscape:text-[2.5rem] font-medium leading-none text-[#FBF4E4]"
                style={{
                  fontVariantNumeric: 'lining-nums tabular-nums',
                  textShadow: '0 4px 24px rgba(5, 8, 20, 0.85)',
                }}
              >
                {unit.value}
              </span>
              <span className="mt-2.5 short-landscape:mt-1 text-[11px] sm:text-xs short-landscape:text-[10.5px] font-sans-ui text-[#C7BFAE] tracking-[0.08em]">
                {unit.label}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-8 short-landscape:mt-3.5 text-xs sm:text-[13px] short-landscape:text-[11.5px] text-[#AEA79B] tracking-[0.03em]">
          January 1, 2027 · 00:00 UTC+6
        </p>

        <button
          type="button"
          onClick={onLaunchFireworks}
          className="pointer-events-auto mt-9 short-landscape:mt-4 inline-flex items-center justify-center gap-2 min-h-[48px] short-landscape:min-h-[44px] px-7 py-3 short-landscape:py-2 rounded-full bg-[#F4C97A] text-[#111014] text-sm font-semibold tracking-[0.02em] shadow-[0_8px_28px_rgba(244,201,122,0.28)] transition-transform duration-150 hover:bg-[#F7D799] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Launch Fireworks</span>
        </button>

        <p className="mt-5 short-landscape:mt-2.5 text-xs short-landscape:text-[11px] text-[#9C9589]">
          Enjoy the quiet sky — the stars will awaken at midnight.
        </p>
      </div>
    </main>
  );
}
