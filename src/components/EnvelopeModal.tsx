import { Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ENVELOPE_LETTER, PUBLIC_CARD, SECRET_UNLOCK } from '../data/letter';
import type { MemoryPhoto } from '../data/memories';
import { isSecretAnswerMatch } from '../state/gameState';

interface EnvelopeModalProps {
  memories: readonly MemoryPhoto[];
  letterClosed: boolean;
  onLetterClose: () => void;
  onEnvelopeOpenSound: () => void;
  onReplayFireworks: () => void;
}

type EnvelopeView = 'sealed' | 'question' | 'opened' | 'closed';

/**
 * Grand Finale flow:
 * 1. Sealed wax envelope with "2027" red seal -> click to open
 * 2. Letter expands to 90% of the display size with a top-right cross button (no buttons underneath)
 * 3. Closing the letter returns to the starry game screen with "Replay Fireworks" & "View 30 Memories"
 */
export function EnvelopeModal({
  memories,
  letterClosed,
  onLetterClose,
  onEnvelopeOpenSound,
  onReplayFireworks,
}: EnvelopeModalProps) {
  const [flapOpen, setFlapOpen] = useState(false);
  const [view, setView] = useState<EnvelopeView>(letterClosed ? 'closed' : 'sealed');
  const [isPublicView, setIsPublicView] = useState(false);
  const [answer, setAnswer] = useState('');
  const [errorText, setErrorText] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedGalleryMemory, setSelectedGalleryMemory] = useState<MemoryPhoto | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (letterClosed && view !== 'closed') {
      setView('closed');
    }
  }, [letterClosed, view]);

  const handleCloseLetter = () => {
    setView('closed');
    onLetterClose();
  };

  // Allow Escape key to close the opened letter or photo gallery
  useEffect(() => {
    if (view !== 'opened' && !galleryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedGalleryMemory) {
        setSelectedGalleryMemory(null);
      } else if (galleryOpen) {
        setGalleryOpen(false);
      } else if (view === 'opened') {
        setView('closed');
        onLetterClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, galleryOpen, selectedGalleryMemory, onLetterClose]);

  const handleSealClick = () => {
    if (flapOpen) return;
    setFlapOpen(true);
    onEnvelopeOpenSound();

    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      if (SECRET_UNLOCK.enabled) {
        setView('question');
      } else {
        setIsPublicView(false);
        setView('opened');
      }
    }, 520);
  };

  const handleUnlockSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSecretAnswerMatch(answer, SECRET_UNLOCK.acceptedAnswers)) {
      setErrorText('');
      setIsPublicView(false);
      setView('opened');
    } else {
      setErrorText('Not quite — try again or continue as a guest.');
    }
  };

  const handleViewAsGuest = () => {
    setErrorText('');
    setIsPublicView(true);
    setView('opened');
  };

  const activeLetter = isPublicView ? PUBLIC_CARD : ENVELOPE_LETTER;

  return (
    <>
      {view === 'sealed' && (
        <main className="fixed inset-0 z-30 flex flex-col items-center justify-center p-5 short-landscape:p-3 overflow-y-auto">
          <div className="flex flex-col items-center text-center animate-gentle-fade">
            <p className="text-xs short-landscape:text-[11px] font-sans-ui tracking-[0.14em] text-[#F4C97A]">
              All 30 memories collected
            </p>
            <h1 className="mt-2 short-landscape:mt-1 font-display text-[clamp(2.1rem,5vw,3.1rem)] short-landscape:text-[1.75rem] font-medium text-[#F7F2E8]">
              {ENVELOPE_LETTER.envelopeLabel}
            </h1>

            {/* Interactive wax-sealed cream-linen envelope with "2027" seal */}
            <button
              type="button"
              onClick={handleSealClick}
              aria-label="Open sealed 2027 New Year envelope"
              className="mt-10 short-landscape:mt-4 group envelope-perspective cursor-pointer focus-visible:rounded-2xl"
            >
              <div className="relative w-[300px] h-[200px] sm:w-[360px] sm:h-[234px] short-landscape:w-[228px] short-landscape:h-[148px] animate-envelope-float rounded-xl paper-grain shadow-[0_28px_75px_rgba(0,0,0,0.68),0_0_55px_rgba(244,201,122,0.18)] border border-[#DFC9A4] overflow-hidden">
                {/* Envelope inner fold lines */}
                <svg
                  viewBox="0 0 360 234"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full pointer-events-none"
                >
                  <path d="M0 234 L180 118 L360 234 Z" fill="#EFE2CA" stroke="#DCC59D" strokeWidth="1" />
                  <path d="M0 0 L158 122 L0 234 Z" fill="#F4E8D2" stroke="#E0CAA5" strokeWidth="1" />
                  <path d="M360 0 L202 122 L360 234 Z" fill="#F1E4CD" stroke="#E0CAA5" strokeWidth="1" />
                </svg>

                {/* Animated top flap */}
                <div
                  className={`envelope-flap absolute inset-x-0 top-0 h-[56%] z-20 ${
                    flapOpen ? 'envelope-flap-open' : ''
                  }`}
                >
                  <svg
                    viewBox="0 0 360 132"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="h-full w-full drop-shadow-[0_6px_12px_rgba(39,31,26,0.16)]"
                  >
                    <path d="M0 0 H360 L180 128 Z" fill="#FBF4E7" stroke="#DAC39C" strokeWidth="1" />
                  </svg>
                </div>

                {/* Crimson wax seal centered on the flap tip displaying "2027" */}
                <div
                  data-testid="envelope-wax-seal"
                  className={`absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-30 flex h-16 w-16 short-landscape:h-14 short-landscape:w-14 items-center justify-center rounded-full bg-[#94343C] shadow-[0_6px_18px_rgba(68,18,22,0.55),inset_0_2px_4px_rgba(255,220,210,0.28)] border-2 border-[#7A272E] transition-opacity duration-300 ${
                    flapOpen ? 'opacity-0' : 'opacity-100 group-hover:scale-105'
                  }`}
                >
                  <span className="font-display text-[17px] short-landscape:text-[15px] font-semibold tracking-[0.04em] text-[#F9E7CB] leading-none">
                    2027
                  </span>
                </div>
              </div>
            </button>

            <p className="mt-8 short-landscape:mt-3.5 text-sm short-landscape:text-xs text-[#C7BFAE]">
              {ENVELOPE_LETTER.envelopePrompt}
            </p>
          </div>
        </main>
      )}

      {view === 'question' && (
        <main className="fixed inset-0 z-30 flex flex-col items-center justify-center p-5 short-landscape:p-3 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-[#0C1226] border border-[#F4C97A]/26 px-6 py-7 sm:px-8 shadow-[0_24px_70px_rgba(0,0,0,0.68)] animate-modal-rise">
            <h2 className="font-display text-3xl font-medium text-[#F7F2E8] text-center">
              A quick secret question
            </h2>
            <p className="mt-3 text-sm text-[#D8D1C5] text-center">
              {SECRET_UNLOCK.question}
            </p>
            {SECRET_UNLOCK.hint && (
              <p className="mt-1.5 text-xs text-[#9E978B] text-center">{SECRET_UNLOCK.hint}</p>
            )}

            <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
              <label className="sr-only" htmlFor="secret-answer">
                Answer
              </label>
              <input
                id="secret-answer"
                type="text"
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  if (errorText) setErrorText('');
                }}
                placeholder="Write your answer..."
                className="w-full min-h-[46px] rounded-xl bg-[#070B1A] border border-[#F7F2E8]/20 px-4 text-sm text-[#F7F2E8] placeholder:text-[#7E786E] focus:border-[#F4C97A]"
              />
              {errorText && <p className="text-xs text-[#F2A89C]">{errorText}</p>}
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-full bg-[#F4C97A] text-[#111014] text-xs sm:text-[13px] font-semibold transition-colors hover:bg-[#F7D799] cursor-pointer"
              >
                Open Letter
              </button>
              <button
                type="button"
                onClick={handleViewAsGuest}
                className="w-full py-2 px-4 rounded-full border border-[#F7F2E8]/18 text-xs font-medium text-[#D8D1C5] transition-colors hover:bg-[#F7F2E8]/8 cursor-pointer"
              >
                Skip & View Public Card
              </button>
            </form>
          </div>
        </main>
      )}

      {/* Full 90%-viewport keepsake letter with cross button and zero buttons below */}
      {view === 'opened' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="letter-heading"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#040712]/72 animate-gentle-fade"
        >
          <div
            data-testid="letter-sheet"
            className="relative w-[90vw] h-[90dvh] rounded-[22px] short-landscape:rounded-2xl paper-grain text-[#271F1A] shadow-[0_32px_90px_rgba(0,0,0,0.78)] border border-[#DFC9A4] overflow-hidden animate-letter-reveal"
          >
            {/* Top-right cross button to close the letter */}
            <button
              type="button"
              data-testid="close-letter-button"
              onClick={handleCloseLetter}
              aria-label="Close letter"
              className="absolute right-3 top-3 sm:right-4 sm:top-4 z-20 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[#271F1A]/10 text-[#271F1A] transition-colors hover:bg-[#271F1A]/20 active:scale-95 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <article className="h-full w-full overflow-y-auto px-6 py-7 sm:px-14 sm:py-12 short-landscape:px-8 short-landscape:py-6">
              <div className="mx-auto max-w-3xl pr-8 sm:pr-0">
                <p className="text-xs font-sans-ui tracking-[0.12em] text-[#7D6C5A]">
                  {activeLetter.date}
                </p>

                <h1
                  id="letter-heading"
                  className="mt-3 short-landscape:mt-1.5 font-display text-[clamp(2rem,4.6vw,3.1rem)] short-landscape:text-[1.85rem] font-semibold leading-[1.15] text-[#221A15] [text-wrap:balance]"
                >
                  {activeLetter.title}
                </h1>

                <div className="mt-6 short-landscape:mt-4 space-y-5 short-landscape:space-y-3.5 font-sans-ui text-[15.5px] sm:text-[17px] short-landscape:text-[14.5px] leading-[1.82] short-landscape:leading-[1.68] text-[#3B3028]">
                  {activeLetter.paragraphs.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>

                <div className="mt-9 short-landscape:mt-6 pt-6 short-landscape:pt-4 border-t border-[#D8C4A0]">
                  <p className="font-display text-xl short-landscape:text-lg text-[#524338]">
                    {activeLetter.signOff}
                  </p>
                  <p className="mt-1 font-display text-2xl short-landscape:text-xl font-semibold text-[#221A15]">
                    {activeLetter.senderName}
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* Post-letter state: buttons centered gracefully in the middle of the sky screen */}
      {view === 'closed' && !galleryOpen && (
        <div
          data-testid="post-letter-actions"
          className="fixed inset-0 z-20 pointer-events-none flex items-center justify-center p-4 animate-gentle-fade"
        >
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onReplayFireworks}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#F4C97A] text-[#111014] text-xs sm:text-[13px] font-semibold tracking-[0.02em] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-colors hover:bg-[#F7D799] active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Replay Fireworks</span>
            </button>
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-[#0C1226]/86 border border-[#F7F2E8]/28 text-xs sm:text-[13px] font-medium tracking-[0.02em] text-[#F7F2E8] shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-colors hover:border-[#F4C97A]/60 active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              View 30 Memories
            </button>
          </div>
        </div>
      )}

      {/* Optional Memories Keepsake Grid */}
      {galleryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Collected memories"
          className="fixed inset-0 z-50 flex flex-col bg-[#050814]/96 p-4 sm:p-8 short-landscape:p-4 pt-safe pb-safe"
        >
          <div className="flex items-center justify-between gap-4 max-w-5xl w-full mx-auto pb-3 sm:pb-4 border-b border-[#F7F2E8]/12">
            <div>
              <h2 className="font-display text-3xl short-landscape:text-2xl font-medium text-[#F7F2E8]">
                Our 30 Memories
              </h2>
              <p className="text-xs text-[#A8A093] tabular-nums">
                {memories.length} moments collected beneath the 2027 sky
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedGalleryMemory(null);
                setGalleryOpen(false);
              }}
              aria-label="Close memories gallery"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-[#F7F2E8]/18 text-[#F7F2E8] hover:border-[#F4C97A]/50 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto max-w-5xl w-full mx-auto mt-4 sm:mt-5 pr-1">
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 sm:gap-4 pb-8">
              {memories.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedGalleryMemory(m)}
                  aria-label={`View memory ${m.id}`}
                  className="group rounded-xl overflow-hidden bg-[#0E152B] border border-[#F7F2E8]/10 transition-transform duration-150 hover:scale-[1.02] cursor-pointer"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#12182D]">
                    <img
                      src={m.url}
                      alt={`Memory ${m.id}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (m.fallbackUrl && img.src !== m.fallbackUrl) {
                          img.src = m.fallbackUrl;
                        }
                      }}
                      className="h-full w-full object-cover block"
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {selectedGalleryMemory && (
            <div
              onClick={() => setSelectedGalleryMemory(null)}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040712]/86 cursor-pointer"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative rounded-[18px] sm:rounded-[22px] short-landscape:rounded-[14px] bg-[#F7EFE0] p-2 sm:p-3 short-landscape:p-1.5 shadow-2xl cursor-default"
              >
                <div className="overflow-hidden rounded-[12px] sm:rounded-[15px] short-landscape:rounded-[10px] bg-[#12182D]">
                  <img
                    src={selectedGalleryMemory.url}
                    alt={`Memory ${selectedGalleryMemory.id}`}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (
                        selectedGalleryMemory.fallbackUrl &&
                        img.src !== selectedGalleryMemory.fallbackUrl
                      ) {
                        img.src = selectedGalleryMemory.fallbackUrl;
                      }
                    }}
                    className="block max-h-[min(68dvh,480px)] short-landscape:max-h-[min(66dvh,245px)] max-w-[min(84vw,640px)] short-landscape:max-w-[72vw] w-auto h-auto object-contain"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
