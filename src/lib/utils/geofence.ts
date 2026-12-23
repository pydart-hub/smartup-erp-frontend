export interface GeoCoordinate {
  lat: number;
  lng: number;
}

export interface GeofenceShapeInput {
  boundaryType?: "CIRCLE" | "POLYGON" | "NONE" | null;
  polygon?: GeoCoordinate[] | null;
  radiusMeters?: number | null;
  centerLat?: number | null;
  centerLng?: number | null;
}

export const DEFAULT_PUNCH_TOLERANCE_METERS = 50;
export const MIN_PUNCH_TOLERANCE_METERS = 10;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Compute great-circle Haversine distance in meters between two coordinates. */
export function haversineDistance(a: GeoCoordinate, b: GeoCoordinate): number {
  const R = 6_371_000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Determine whether a coordinate lies inside a closed polygon via ray casting. */
export function isPointInPolygon(point: GeoCoordinate, polygon: GeoCoordinate[]): boolean {
  if (!polygon || polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.lat;
    const yi = polygon[i]!.lng;
    const xj = polygon[j]!.lat;
    const yj = polygon[j]!.lng;
    const intersect =
      yi > point.lng !== yj > point.lng &&
      point.lat < ((xj - xi) * (point.lng - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distanceToSegmentMeters(
  point: GeoCoordinate,
  a: GeoCoordinate,
  b: GeoCoordinate,
): number {
  const cosLat = Math.cos(toRad(point.lat));
  const ax = a.lng * cosLat;
  const ay = a.lat;
  const bx = b.lng * cosLat;
  const by = b.lat;
  const px = point.lng * cosLat;
  const py = point.lat;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return haversineDistance(point, a);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return haversineDistance(point, {
    lat: ay + t * dy,
    lng: (ax + t * dx) / cosLat,
  });
}

/** Return shortest distance in meters from a coordinate to a polygon boundary edge. */
export function distanceToPolygonBoundary(
  point: GeoCoordinate,
  polygon: GeoCoordinate[],
): number {
  if (polygon.length < 2) return Infinity;
  let min = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % polygon.length]!;
    min = Math.min(min, distanceToSegmentMeters(point, a, b));
  }
  return min;
}

/**
 * Compute distance in meters from `point` to the branch geofence perimeter.
 * Returns `0` when inside the polygon or circle, or `null` when no geometry is configured.
 */
export function distanceToGeofenceMeters(
  point: GeoCoordinate,
  geofence: GeofenceShapeInput | null | undefined,
): number | null {
  if (!geofence || geofence.boundaryType === "NONE") return null;

  if (
    (geofence.boundaryType === "POLYGON" || !geofence.boundaryType) &&
    Array.isArray(geofence.polygon) &&
    geofence.polygon.length >= 3
  ) {
    if (isPointInPolygon(point, geofence.polygon)) return 0;
    return distanceToPolygonBoundary(point, geofence.polygon);
  }

  if (
    geofence.radiusMeters != null &&
    geofence.centerLat != null &&
    geofence.centerLng != null
  ) {
    const d = haversineDistance(point, {
      lat: geofence.centerLat,
      lng: geofence.centerLng,
    });
    return Math.max(0, d - geofence.radiusMeters);
  }

  return null;
}

/** Format distance cleanly in meters (`12 m`) or kilometers (`1.4 km`). */
export function formatDistanceMeters(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  if (meters < 10_000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters / 1000)} km`;
}

/** Resolve a representative anchor coordinate for a branch (pin -> circle center -> centroid). */
export function getBranchAnchorPoint(branch: {
  lat?: number | null;
  lng?: number | null;
  geofence?: GeofenceShapeInput | null;
}): GeoCoordinate | null {
  if (branch.lat != null && branch.lng != null) {
    return { lat: branch.lat, lng: branch.lng };
  }
  const fence = branch.geofence;
  if (!fence) return null;

  if (fence.centerLat != null && fence.centerLng != null) {
    return { lat: fence.centerLat, lng: fence.centerLng };
  }
  if (Array.isArray(fence.polygon) && fence.polygon.length > 0) {
    let lat = 0;
    let lng = 0;
    for (const pt of fence.polygon) {
      lat += pt.lat;
      lng += pt.lng;
    }
    return { lat: lat / fence.polygon.length, lng: lng / fence.polygon.length };
  }
  return null;
}
