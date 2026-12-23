import { haversineDistance } from "@/lib/utils/geofence";

export interface BrowserLocationResult {
  lat: number;
  lng: number;
  accuracyMeters: number;
  source: "high-accuracy" | "network-fallback";
}

function requestPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function formatGeolocationError(err: unknown): string {
  const geoErr = err as { code?: number; message?: string } | undefined;
  if (geoErr?.code === 1) {
    return "Location permission denied. Click the lock/site icon next to the browser address bar to allow Location, then retry.";
  }
  if (geoErr?.code === 2 || geoErr?.code === 3) {
    return "Device GPS/Location timed out or is unavailable. Check Windows Settings → Privacy & security → Location (or mobile GPS), or search & pick on the map.";
  }
  return geoErr?.message || "Unable to retrieve current GPS location.";
}

function toResult(
  pos: GeolocationPosition,
  source: "high-accuracy" | "network-fallback",
): BrowserLocationResult {
  return {
    lat: Number(pos.coords.latitude.toFixed(6)),
    lng: Number(pos.coords.longitude.toFixed(6)),
    accuracyMeters: Math.round(pos.coords.accuracy),
    source,
  };
}

/**
 * Listen briefly with watchPosition so GPS hardware / Wi-Fi triangulation
 * can sharpen a coarse initial fix (e.g. > 80m) before returning.
 */
function refineLocationBriefly(
  initial: BrowserLocationResult,
  windowMs = 2200,
): Promise<BrowserLocationResult> {
  if (initial.accuracyMeters <= 80 || typeof navigator === "undefined" || !navigator.geolocation.watchPosition) {
    return Promise.resolve(initial);
  }
  return new Promise((resolve) => {
    let best = initial;
    let settled = false;
    let watchId = 0;

    const finish = () => {
      if (settled) return;
      settled = true;
      navigator.geolocation.clearWatch(watchId);
      resolve(best);
    };

    const timer = setTimeout(finish, windowMs);
    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const candidate = toResult(pos, "high-accuracy");
        if (candidate.accuracyMeters < best.accuracyMeters) {
          best = candidate;
        }
        if (best.accuracyMeters <= 65) {
          clearTimeout(timer);
          finish();
        }
      },
      () => {
        // Keep the initial fix if refinement watch errors out.
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: windowMs },
    );
  });
}

/**
 * Two-stage browser geolocation helper:
 * 1. Tries high-accuracy GPS first (short 6s timeout) and briefly refines coarse fixes.
 * 2. Falls back to network/Wi-Fi positioning on desktop/laptop browsers when GPS hardware is absent or times out.
 */
export async function getBrowserLocation(options?: { forceFresh?: boolean }): Promise<BrowserLocationResult> {
  if (typeof window === "undefined" || typeof navigator === "undefined" || !navigator.geolocation) {
    throw new Error("Geolocation is not supported in this browser.");
  }

  if (!window.isSecureContext) {
    throw new Error("Browser location requires HTTPS (secure context).");
  }

  try {
    const pos = await requestPosition({
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: options?.forceFresh ? 0 : 10_000,
    });
    return await refineLocationBriefly(toResult(pos, "high-accuracy"));
  } catch (err) {
    const code = (err as { code?: number } | undefined)?.code;
    // Permission denied cannot succeed on fallback
    if (code === 1) {
      throw new Error(formatGeolocationError(err));
    }
    try {
      const pos = await requestPosition({
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: options?.forceFresh ? 0 : 30_000,
      });
      return toResult(pos, "network-fallback");
    } catch (fallbackErr) {
      throw new Error(formatGeolocationError(fallbackErr));
    }
  }
}

/**
 * Watch browser geolocation changes throttled by time and distance, mirroring `staff-liv`.
 * Returns an unsubscribe cleanup callback.
 */
export function watchBrowserLocation(
  onUpdate: (fix: BrowserLocationResult) => void,
  onError?: (errMessage: string, permissionDenied: boolean) => void,
  options?: { minIntervalMs?: number; minMoveMeters?: number },
): () => void {
  if (
    typeof window === "undefined" ||
    typeof navigator === "undefined" ||
    !navigator.geolocation ||
    !window.isSecureContext
  ) {
    return () => undefined;
  }

  const minIntervalMs = options?.minIntervalMs ?? 3000;
  const minMoveMeters = options?.minMoveMeters ?? 8;
  let lastEmittedAt = 0;
  let lastPoint: { lat: number; lng: number } | null = null;

  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const fix = toResult(pos, "high-accuracy");
      const now = Date.now();
      const moved = lastPoint
        ? haversineDistance(lastPoint, { lat: fix.lat, lng: fix.lng })
        : Number.POSITIVE_INFINITY;
      if (now - lastEmittedAt >= minIntervalMs || moved >= minMoveMeters) {
        lastEmittedAt = now;
        lastPoint = { lat: fix.lat, lng: fix.lng };
        onUpdate(fix);
      }
    },
    (err) => {
      onError?.(formatGeolocationError(err), err.code === 1);
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
  );

  return () => navigator.geolocation.clearWatch(watchId);
}
