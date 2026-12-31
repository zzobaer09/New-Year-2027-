import { Shield } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MemoryPhoto } from '../data/memories';
import {
  getCachedProtectedPhoto,
  getDecodedPhotoDimensions,
  loadProtectedPhoto,
  type DecodedPhotoSource,
} from '../services/protectedMediaClient';

interface ProtectedPhotoProps {
  memory: MemoryPhoto;
  alt: string;
  fit: 'contain' | 'cover';
  obscured?: boolean;
  className?: string;
  canvasClassName?: string;
}

/**
 * Renders a private memory photo onto a crisp HiDPI HTML5 <canvas> covered by an
 * invisible interaction shield instead of a raw <img src>, preventing:
 * - Direct URL discovery ("Open image in new tab" / "Copy image address")
 * - Desktop right-click "Save Image As..." and drag-to-desktop
 * - Mobile iOS/Android long-press "Save to Photos / Download Image" menus
 * - Casual screenshots / focus-stealing snipping tools when `obscured` is active
 */
export function ProtectedPhoto({
  memory,
  alt,
  fit,
  obscured = false,
  className = '',
  canvasClassName = '',
}: ProtectedPhotoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [source, setSource] = useState<DecodedPhotoSource | null>(() =>
    getCachedProtectedPhoto(memory.id),
  );
  const [aspectRatio, setAspectRatio] = useState<number>(() => {
    const cached = getCachedProtectedPhoto(memory.id);
    if (!cached) return 3 / 4;
    const dims = getDecodedPhotoDimensions(cached);
    return dims.width / dims.height;
  });
  const [failed, setFailed] = useState(false);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 },
  );

  useEffect(() => {
    if (fit !== 'contain') return;
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fit]);

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedProtectedPhoto(memory.id);
    if (cached) {
      const dims = getDecodedPhotoDimensions(cached);
      setSource(cached);
      setAspectRatio(dims.width / dims.height);
      setFailed(false);
      return;
    }

    setSource(null);
    setFailed(false);

    loadProtectedPhoto(memory.id)
      .then((decoded) => {
        if (cancelled) return;
        const dims = getDecodedPhotoDimensions(decoded);
        setSource(decoded);
        setAspectRatio(dims.width / dims.height);
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [memory.id]);

  // Draw crisp HiDPI image into canvas whenever source, size, or obscured state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const pixelW = Math.max(1, Math.round(cssW * dpr));
      const pixelH = Math.max(1, Math.round(cssH * dpr));

      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pixelW, pixelH);

      // When privacy shield is active, clear canvas pixels completely so screenshots cannot read them
      if (obscured || !source) {
        ctx.fillStyle = '#0D1326';
        ctx.fillRect(0, 0, pixelW, pixelH);
        return;
      }

      const { width: srcW, height: srcH } = getDecodedPhotoDimensions(source);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (fit === 'cover') {
        const dstRatio = pixelW / pixelH;
        const srcRatio = srcW / srcH;
        let sx = 0;
        let sy = 0;
        let sw = srcW;
        let sh = srcH;
        if (dstRatio > srcRatio) {
          sh = srcW / dstRatio;
          sy = (srcH - sh) * 0.5;
        } else {
          sw = srcH * dstRatio;
          sx = (srcW - sw) * 0.5;
        }
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, pixelW, pixelH);
      } else {
        // Contain inside the exact canvas bounds preserving full crisp aspect ratio
        const scale = Math.min(pixelW / srcW, pixelH / srcH);
        const drawW = Math.round(srcW * scale);
        const drawH = Math.round(srcH * scale);
        const dx = Math.round((pixelW - drawW) * 0.5);
        const dy = Math.round((pixelH - drawH) * 0.5);
        ctx.fillStyle = '#12182D';
        ctx.fillRect(0, 0, pixelW, pixelH);
        ctx.drawImage(source, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
      }
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [source, fit, obscured]);

  if (failed) {
    return (
      <div
        data-protected-media="true"
        onContextMenu={(e) => e.preventDefault()}
        className={`flex items-center justify-center bg-gradient-to-b from-[#111936] via-[#212948] to-[#8f6753] ${
          fit === 'cover'
            ? 'h-full w-full'
            : 'h-[min(60dvh,360px)] short-landscape:h-[min(60dvh,220px)] aspect-[3/4]'
        } ${className}`}
      >
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2L13.9 10.1L22 12L13.9 13.9L12 22L10.1 13.9L2 12L10.1 10.1L12 2Z"
            fill="#F4C97A"
          />
        </svg>
      </div>
    );
  }

  // Compute exact contain box dimensions matching natural photo aspect ratio
  const containStyle = (() => {
    if (fit !== 'contain') return undefined;
    const isShort = viewport.h <= 520;
    const maxH = isShort ? Math.min(viewport.h * 0.66, 245) : Math.min(viewport.h * 0.68, 480);
    const maxW = isShort ? viewport.w * 0.72 : Math.min(viewport.w * 0.84, 640);
    const safeRatio = Number.isFinite(aspectRatio) && aspectRatio > 0.1 ? aspectRatio : 3 / 4;
    const boxH = Math.max(120, Math.min(maxH, maxW / safeRatio));
    const boxW = Math.max(120, Math.round(boxH * safeRatio));
    return {
      width: `${boxW}px`,
      height: `${Math.round(boxH)}px`,
    };
  })();

  return (
    <div
      data-protected-media="true"
      data-photo-loaded={source ? 'true' : 'false'}
      data-photo-obscured={obscured ? 'true' : 'false'}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={containStyle}
      className={`relative select-none overflow-hidden bg-[#12182D] ${className}`}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={alt}
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`block h-full w-full pointer-events-none select-none ${canvasClassName}`}
      />

      {/* Transparent protective shield intercepts right-click, long-press save, and drag */}
      <div
        aria-hidden="true"
        draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className="absolute inset-0 z-10 select-none bg-transparent"
      />

      {/* Loading shimmer while in-memory authenticated fetch completes */}
      {!source && !obscured && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#10162B]"
        >
          <div className="h-5 w-5 rounded-full border-2 border-[#F4C97A]/25 border-t-[#F4C97A] animate-spin" />
        </div>
      )}

      {/* Privacy curtain when screenshot shortcut, print, or focus loss is detected */}
      {obscured && (
        <div
          data-testid="photo-privacy-shield"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-[#070B1A] text-[#EAE2D3] px-4 text-center"
        >
          <Shield className="h-6 w-6 text-[#F4C97A]" aria-hidden="true" />
          <p className="font-sans-ui text-xs font-medium tracking-[0.06em] text-[#EAE2D3]">
            Protected Memory
          </p>
        </div>
      )}
    </div>
  );
}
