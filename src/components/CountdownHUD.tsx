import { Sparkles } from 'lucide-react';
import { formatTwoDigits, type CountdownParts } from '../utils/countdown';

interface CountdownHUDProps {
  countdown: CountdownParts;
}

export function CountdownHUD({ countdown }: CountdownHUDProps) {
  const units = [
    { label: 'Days', value: formatTwoDigits(countdown.days) },
    { label: 'Hours', value: formatTwoDigits(countdown.hours) },
    { label: 'Minutes', value: formatTwoDigits(countdown.minutes) },
    { label: 'Seconds', value: formatTwoDigits(countdown.seconds) },
  ];

  return (
    <main className="fixed inset-0 z-10 pointer-events-none flex flex-col items-center justify-center px-4 sm:px-6 short-landscape:pt-10 short-landscape:pb-4 text-center">
      <div className="w-full max-w-[520px] short-landscape:max-w-[470px] rounded-2xl bg-transparent border border-[#F4C97A]/26 overflow-hidden animate-gentle-fade">
        {/* Transparent main countdown area — Milky Way & stars shine straight through */}
        <div className="px-5 pt-5 pb-4 sm:px-8 sm:pt-7 sm:pb-5 short-landscape:px-5 short-landscape:pt-3.5 short-landscape:pb-3">
          <div className="flex items-center justify-center gap-3 text-[#EAE0CE]">
            <span className="h-px w-6 sm:w-9 bg-gradient-to-r from-transparent to-[#F4C97A]/60" aria-hidden="true" />
            <p
              className="font-sans-ui text-[10.5px] sm:text-[11.5px] short-landscape:text-[10px] font-medium tracking-[0.16em]"
              style={{ textShadow: '0 2px 12px rgba(4, 7, 18, 0.95)' }}
            >
              Counting down to midnight
            </p>
            <span className="h-px w-6 sm:w-9 bg-gradient-to-l from-transparent to-[#F4C97A]/60" aria-hidden="true" />
          </div>

          <h1
            className="mt-1.5 short-landscape:mt-1 font-display text-[clamp(1.7rem,3.8vw,2.45rem)] short-landscape:text-[1.45rem] font-medium tracking-[0.01em] text-[#FBF6EC] [text-wrap:balance]"
            style={{ textShadow: '0 4px 24px rgba(4, 7, 18, 0.95)' }}
          >
            Waiting for <span className="text-[#F4C97A]">2027</span>
          </h1>

          {/* Hairline-divided chronometer digits floating cleanly over the open sky */}
          <div
            aria-live="off"
            aria-label={`${countdown.days} ${countdown.days === 1 ? 'day' : 'days'}, ${countdown.hours} ${countdown.hours === 1 ? 'hour' : 'hours'}, ${countdown.minutes} ${countdown.minutes === 1 ? 'minute' : 'minutes'}, ${countdown.seconds} ${countdown.seconds === 1 ? 'second' : 'seconds'} until 2027`}
            className="mt-5 short-landscape:mt-2.5 grid grid-cols-4 divide-x divide-[#F4C97A]/22 border-y border-[#F4C97A]/20 py-3.5 short-landscape:py-2"
          >
            {units.map((unit) => (
              <div key={unit.label} className="flex flex-col items-center px-1.5 sm:px-3">
                <span
                  className="font-display text-[clamp(1.95rem,5.6vw,3.35rem)] short-landscape:text-[1.95rem] font-medium leading-none text-[#FFFDF8]"
                  style={{
                    fontVariantNumeric: 'lining-nums tabular-nums',
                    textShadow: '0 4px 22px rgba(4, 7, 18, 0.95), 0 1px 4px rgba(4, 7, 18, 0.9)',
                  }}
                >
                  {unit.value}
                </span>
                <span
                  className="mt-1.5 short-landscape:mt-1 text-[10.5px] sm:text-[11px] short-landscape:text-[9.5px] font-sans-ui font-medium text-[#DED6C6] tracking-[0.06em]"
                  style={{ textShadow: '0 2px 10px rgba(4, 7, 18, 0.95)' }}
                >
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          <p
            className="mt-3.5 short-landscape:mt-2 text-[11px] sm:text-xs short-landscape:text-[10px] font-sans-ui text-[#D5CCBC] tracking-[0.04em]"
            style={{ textShadow: '0 2px 12px rgba(4, 7, 18, 0.95)' }}
          >
            January 1, 2027 · 00:00 UTC+6
          </p>
        </div>

        {/* High-visibility interactive fireworks notice strip */}
        <div
          data-testid="countdown-fireworks-tip"
          className="flex items-center justify-center gap-2 sm:gap-2.5 bg-[#050814]/38 border-t border-[#F4C97A]/32 px-4 py-2.5 sm:px-6 sm:py-3 short-landscape:px-4 short-landscape:py-2"
        >
          <Sparkles
            className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#F4C97A] shrink-0"
            aria-hidden="true"
          />
          <p
            className="font-sans-ui text-[11.5px] sm:text-[13px] short-landscape:text-[11px] leading-snug text-[#FFFBF2]"
            style={{ textShadow: '0 1px 8px rgba(4, 7, 18, 0.95)' }}
          >
            <span className="text-[#F4C97A] font-semibold">During the fireworks: </span>
            <span>Tap anywhere in the sky to burst another spark</span>
          </p>
        </div>
      </div>
    </main>
  );
}
