import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import type { MemoryPhoto } from '../data/memories';
import { shouldDismissModalOnBackdropClick } from '../utils/modalDismiss';

interface PhotoModalProps {
  memory: MemoryPhoto;
  foundCount: number;
  totalCount: number;
  onClose: () => void;
}

/**
 * Clean keepsake photo modal:
 * - Contains ONLY the photo (zero text below it, zero close cross button)
 * - Compact and comfortably sized on rotated mobile screens
 * - Tapping anywhere outside the photo closes it and returns to the star sky
 * - Guards against mobile synthetic click events from the tap that opened the star
 */
export function PhotoModal({ memory, foundCount, totalCount, onClose }: PhotoModalProps) {
  const [srcUrl, setSrcUrl] = useState(memory.url);
  const [imageFailed, setImageFailed] = useState(false);
  const mountedAtRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : Date.now());
  const startedOnBackdropRef = useRef<boolean>(false);

  useEffect(() => {
    setSrcUrl(memory.url);
    setImageFailed(false);
    mountedAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    startedOnBackdropRef.current = false;
  }, [memory.id, memory.url]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleImageError = () => {
    if (memory.fallbackUrl && srcUrl !== memory.fallbackUrl) {
      setSrcUrl(memory.fallbackUrl);
    } else {
      setImageFailed(true);
    }
  };

  const handleBackdropPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    startedOnBackdropRef.current = e.target === e.currentTarget;
  };

  const handleBackdropTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    startedOnBackdropRef.current = e.target === e.currentTarget;
  };

  const handleBackdropCancel = () => {
    startedOnBackdropRef.current = false;
  };

  const handleBackdropClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const isBackdropTarget = e.target === e.currentTarget;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const shouldClose = shouldDismissModalOnBackdropClick({
      isBackdropTarget,
      startedOnBackdrop: startedOnBackdropRef.current,
      elapsedSinceMountMs: now - mountedAtRef.current,
      clickDetail: e.detail,
    });
    startedOnBackdropRef.current = false;
    if (shouldClose) {
      e.stopPropagation();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Memory photo ${foundCount} of ${totalCount}`}
      data-testid="photo-modal-backdrop"
      onPointerDown={handleBackdropPointerDown}
      onTouchStart={handleBackdropTouchStart}
      onPointerCancel={handleBackdropCancel}
      onTouchCancel={handleBackdropCancel}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#040712]/78 animate-gentle-fade cursor-pointer touch-manipulation"
    >
      <div
        data-testid="photo-modal-card"
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="relative rounded-[18px] sm:rounded-[22px] short-landscape:rounded-[14px] bg-[#F7EFE0] p-2 sm:p-3 short-landscape:p-1.5 shadow-[0_24px_72px_rgba(0,0,0,0.72)] animate-modal-rise cursor-default"
      >
        {/* Photo-only keepsake frame — adapts cleanly to portrait, landscape, and square photos */}
        <div className="relative overflow-hidden rounded-[12px] sm:rounded-[15px] short-landscape:rounded-[10px] bg-[#12182D]">
          {!imageFailed ? (
            <img
              src={srcUrl}
              alt={`Memory ${foundCount} of ${totalCount}`}
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="block max-h-[min(68dvh,480px)] short-landscape:max-h-[min(66dvh,245px)] max-w-[min(84vw,640px)] short-landscape:max-w-[72vw] w-auto h-auto object-contain"
            />
          ) : (
            <div className="flex h-[min(60dvh,360px)] short-landscape:h-[min(60dvh,220px)] aspect-[3/4] items-center justify-center bg-gradient-to-b from-[#111936] via-[#212948] to-[#8f6753]">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 2L13.9 10.1L22 12L13.9 13.9L12 22L10.1 13.9L2 12L10.1 10.1L12 2Z"
                  fill="#F4C97A"
                />
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
