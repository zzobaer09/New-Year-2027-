import { useEffect, useState } from 'react';
import type { MemoryPhoto } from '../data/memories';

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
 */
export function PhotoModal({ memory, foundCount, totalCount, onClose }: PhotoModalProps) {
  const [srcUrl, setSrcUrl] = useState(memory.url);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setSrcUrl(memory.url);
    setImageFailed(false);
  }, [memory.url]);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Memory photo ${foundCount} of ${totalCount}`}
      data-testid="photo-modal-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#040712]/78 animate-gentle-fade cursor-pointer"
    >
      <div
        data-testid="photo-modal-card"
        onClick={(e) => e.stopPropagation()}
        className="relative rounded-[18px] sm:rounded-[22px] short-landscape:rounded-[14px] bg-[#F7EFE0] p-2 sm:p-3 short-landscape:p-1.5 shadow-[0_24px_72px_rgba(0,0,0,0.72)] animate-modal-rise cursor-default"
      >
        {/* Photo-only keepsake frame — compact on mobile, zero text below */}
        <div className="relative h-[min(68dvh,470px)] short-landscape:h-[min(64dvh,235px)] max-w-[78vw] aspect-[3/4] overflow-hidden rounded-[12px] sm:rounded-[15px] short-landscape:rounded-[10px] bg-[#12182D]">
          {!imageFailed ? (
            <img
              src={srcUrl}
              alt={`Memory ${foundCount} of ${totalCount}`}
              referrerPolicy="no-referrer"
              onError={handleImageError}
              className="h-full w-full object-cover block"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#111936] via-[#212948] to-[#8f6753]">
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
