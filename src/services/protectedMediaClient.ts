export type DecodedPhotoSource = ImageBitmap | HTMLImageElement;

interface SessionTokenState {
  token: string;
  expiresAt: number;
}

const APP_HEADER_VALUE = 'MidnightSky';
const TOKEN_REFRESH_BUFFER_MS = 45_000;

let tokenState: SessionTokenState | null = null;
let tokenInFlight: Promise<string> | null = null;

const decodedCache = new Map<number, DecodedPhotoSource>();
const fetchInFlight = new Map<number, Promise<DecodedPhotoSource>>();

async function requestFreshToken(): Promise<string> {
  const res = await fetch('/api/media/token', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'X-Requested-With': APP_HEADER_VALUE,
    },
  });
  if (!res.ok) {
    throw new Error(`Media token request failed (${res.status})`);
  }
  const data = (await res.json()) as { token?: unknown; expiresAt?: unknown };
  if (typeof data.token !== 'string' || typeof data.expiresAt !== 'number') {
    throw new Error('Invalid media token response');
  }
  tokenState = {
    token: data.token,
    expiresAt: data.expiresAt,
  };
  return data.token;
}

async function getValidToken(forceRefresh = false): Promise<string> {
  const now = Date.now();
  if (
    !forceRefresh &&
    tokenState &&
    tokenState.expiresAt - now > TOKEN_REFRESH_BUFFER_MS
  ) {
    return tokenState.token;
  }

  if (!tokenInFlight) {
    tokenInFlight = requestFreshToken().finally(() => {
      tokenInFlight = null;
    });
  }
  return tokenInFlight;
}

async function decodeBlobWithoutPersistingUrl(blob: Blob): Promise<DecodedPhotoSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Fallback below for browsers without createImageBitmap support for this image type
    }
  }

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const tempUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      // Revoke temporary blob URL immediately so no downloadable URL ever persists
      URL.revokeObjectURL(tempUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      reject(new Error('Failed to decode protected photo'));
    };
    img.src = tempUrl;
  });
}

async function fetchProtectedPhotoBinary(photoId: number, retried = false): Promise<Blob> {
  const token = await getValidToken(retried);
  const res = await fetch(`/api/media/photo/${photoId}`, {
    method: 'GET',
    cache: 'no-store',
    credentials: 'same-origin',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Requested-With': APP_HEADER_VALUE,
    },
  });

  if (res.status === 401 && !retried) {
    tokenState = null;
    return fetchProtectedPhotoBinary(photoId, true);
  }

  if (!res.ok) {
    throw new Error(`Protected photo fetch failed (${res.status})`);
  }

  return res.blob();
}

export function getCachedProtectedPhoto(photoId: number): DecodedPhotoSource | null {
  return decodedCache.get(photoId) ?? null;
}

/**
 * Fetches and decodes a protected memory photo purely in memory using an ephemeral
 * Bearer token, leaving zero persistent `/photos/*` or `blob:` URLs in the DOM.
 */
export async function loadProtectedPhoto(photoId: number): Promise<DecodedPhotoSource> {
  const cached = decodedCache.get(photoId);
  if (cached) return cached;

  const existing = fetchInFlight.get(photoId);
  if (existing) return existing;

  const task = (async () => {
    const blob = await fetchProtectedPhotoBinary(photoId);
    const decoded = await decodeBlobWithoutPersistingUrl(blob);
    decodedCache.set(photoId, decoded);
    return decoded;
  })().finally(() => {
    fetchInFlight.delete(photoId);
  });

  fetchInFlight.set(photoId, task);
  return task;
}

export function preloadProtectedPhoto(photoId: number): void {
  if (typeof window === 'undefined') return;
  if (decodedCache.has(photoId) || fetchInFlight.has(photoId)) return;
  void loadProtectedPhoto(photoId).catch(() => {
    // Non-fatal during background preloading; component retries or falls back on render
  });
}

export function getDecodedPhotoDimensions(source: DecodedPhotoSource): {
  width: number;
  height: number;
} {
  if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) {
    return {
      width: source.naturalWidth || source.width || 1,
      height: source.naturalHeight || source.height || 1,
    };
  }
  return {
    width: source.width || 1,
    height: source.height || 1,
  };
}
