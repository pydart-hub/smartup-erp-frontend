"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Layers, Undo2, Trash2, MapPin, AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getGfenceMapsConfig } from "@/lib/api/gfence";

export interface GeoPoint {
  lat: number;
  lng: number;
}

interface GoogleGeofenceMapPickerProps {
  lat: number | null;
  lng: number | null;
  radiusMeters?: number;
  boundaryType?: "CIRCLE" | "POLYGON" | "NONE";
  polygon?: GeoPoint[];
  userLat?: number | null;
  userLng?: number | null;
  focusRequest?: { lat: number; lng: number; zoom?: number; key: number } | null;
  readOnly?: boolean;
  lockedLabel?: string;
  height?: number;
  onChangeCoordinates?: (lat: number, lng: number) => void;
  onChangeRadius?: (radiusMeters: number) => void;
  onChangePolygon?: (points: GeoPoint[]) => void;
  onChangeBoundaryType?: (type: "CIRCLE" | "POLYGON") => void;
}

interface GoogleMapsLatLng {
  lat: () => number;
  lng: () => number;
}

interface GoogleMapsEventListener {
  remove: () => void;
}

type MarkerInstance = {
  setPosition: (pos: GeoPoint) => void;
  setMap: (map: unknown) => void;
  setDraggable: (draggable: boolean) => void;
  addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
  getPosition: () => GoogleMapsLatLng | undefined;
};

interface GoogleMapsNamespace {
  maps: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
      setCenter: (pos: GeoPoint) => void;
      setZoom: (z: number) => void;
      setMapTypeId: (id: string) => void;
      fitBounds: (bounds: unknown, padding?: number) => void;
      addListener: (
        event: string,
        cb: (e: { latLng?: GoogleMapsLatLng }) => void,
      ) => GoogleMapsEventListener;
    };
    Marker: new (opts: Record<string, unknown>) => MarkerInstance;
    Circle: new (opts: Record<string, unknown>) => {
      setCenter: (pos: GeoPoint) => void;
      setRadius: (r: number) => void;
      setEditable: (editable: boolean) => void;
      setMap: (map: unknown) => void;
      getCenter: () => GoogleMapsLatLng | undefined;
      getRadius: () => number;
      addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
    };
    Polyline: new (opts: Record<string, unknown>) => {
      setPath: (pts: GeoPoint[]) => void;
      setMap: (map: unknown) => void;
    };
    Polygon: new (opts: Record<string, unknown>) => {
      setPaths: (pts: GeoPoint[]) => void;
      setMap: (map: unknown) => void;
    };
    LatLngBounds: new () => {
      extend: (pos: GeoPoint) => void;
    };
    Geocoder: new () => {
      geocode: (
        req: { address: string },
        cb: (
          results: Array<{ geometry?: { location?: GoogleMapsLatLng } }> | null,
          status: string,
        ) => void,
      ) => void;
    };
    places?: {
      Autocomplete: new (
        input: HTMLInputElement,
        opts?: Record<string, unknown>,
      ) => {
        addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
        getPlace: () => { geometry?: { location?: GoogleMapsLatLng } };
      };
    };
  };
}

declare global {
  interface Window {
    google?: GoogleMapsNamespace;
    gm_authFailure?: () => void;
  }
}

let googleMapsScriptPromise: Promise<GoogleMapsNamespace> | null = null;

function loadGoogleMapsApi(apiKey: string): Promise<GoogleMapsNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser environment required"));
  }
  if (window.google?.maps?.Map) {
    return Promise.resolve(window.google);
  }
  if (googleMapsScriptPromise) {
    return googleMapsScriptPromise;
  }

  googleMapsScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-gfence-google-maps="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.google?.maps?.Map) resolve(window.google);
        else reject(new Error("Google Maps failed to initialize"));
      });
      existing.addEventListener("error", () => {
        googleMapsScriptPromise = null;
        reject(new Error("Failed to load Google Maps script"));
      });
      return;
    }

    const script = document.createElement("script");
    script.dataset.gfenceGoogleMaps = "true";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps?.Map) resolve(window.google);
      else {
        googleMapsScriptPromise = null;
        reject(new Error("Google Maps failed to initialize"));
      }
    };
    script.onerror = () => {
      googleMapsScriptPromise = null;
      reject(new Error("Failed to load Google Maps script"));
    };
    document.head.appendChild(script);
  });

  return googleMapsScriptPromise;
}

const DEFAULT_CENTER: GeoPoint = { lat: 9.9675, lng: 76.2981 };

function computeCentroid(points: GeoPoint[]): GeoPoint | null {
  if (points.length === 0) return null;
  const lat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
  const lng = points.reduce((sum, p) => sum + p.lng, 0) / points.length;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

export function GoogleGeofenceMapPicker({
  lat,
  lng,
  radiusMeters = 150,
  boundaryType = "POLYGON",
  polygon = [],
  userLat,
  userLng,
  focusRequest,
  readOnly = false,
  lockedLabel,
  height = 380,
  onChangeCoordinates,
  onChangeRadius,
  onChangePolygon,
  onChangeBoundaryType,
}: GoogleGeofenceMapPickerProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mapRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Map"]> | null>(null);
  const markerRef = useRef<MarkerInstance | null>(null);
  const userMarkerRef = useRef<MarkerInstance | null>(null);
  const circleRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Circle"]> | null>(null);
  const polylineRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Polyline"]> | null>(null);
  const polygonRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Polygon"]> | null>(null);
  const polygonMarkersRef = useRef<MarkerInstance[]>([]);
  const didFitReadOnlyRef = useRef<string | null>(null);

  const [mapsReady, setMapsReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);

  const latestCallbacksRef = useRef({
    readOnly,
    boundaryType,
    polygon,
    onChangeCoordinates,
    onChangeRadius,
    onChangePolygon,
  });
  latestCallbacksRef.current = {
    readOnly,
    boundaryType,
    polygon,
    onChangeCoordinates,
    onChangeRadius,
    onChangePolygon,
  };

  const {
    data: mapsConfig,
    isLoading: configLoading,
    error: configError,
  } = useQuery({
    queryKey: ["gfence-maps-config"],
    queryFn: getGfenceMapsConfig,
    staleTime: 10 * 60_000,
    retry: false,
  });

  // Load Google Maps JS SDK when key is available
  useEffect(() => {
    if (!mapsConfig?.enabled || !mapsConfig.apiKey) return;
    let cancelled = false;
    window.gm_authFailure = () => {
      if (!cancelled) {
        setMapError(
          "Google Maps API key rejected for this domain. Check Maps JavaScript API & HTTP referrer settings in Google Cloud Console.",
        );
      }
    };
    loadGoogleMapsApi(mapsConfig.apiKey)
      .then(() => {
        if (!cancelled) {
          setMapError(null);
          setMapsReady(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMapError((err as Error).message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [mapsConfig]);

  // Initialize Google Map once
  useEffect(() => {
    if (!mapsReady || !mapElRef.current || !window.google?.maps || mapRef.current) return;
    const gm = window.google.maps;
    const initialCenter: GeoPoint =
      lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)
        ? { lat, lng }
        : DEFAULT_CENTER;

    const map = new gm.Map(mapElRef.current, {
      center: initialCenter,
      zoom: 17,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      mapTypeId: satellite ? "hybrid" : "roadmap",
    });
    mapRef.current = map;

    map.addListener("click", (e) => {
      if (!e.latLng || latestCallbacksRef.current.readOnly) return;
      const clickLat = Number(e.latLng.lat().toFixed(6));
      const clickLng = Number(e.latLng.lng().toFixed(6));
      const cb = latestCallbacksRef.current;

      if (cb.boundaryType === "POLYGON" && cb.onChangePolygon) {
        const next = [...cb.polygon, { lat: clickLat, lng: clickLng }];
        cb.onChangePolygon(next);
        const centroid = computeCentroid(next);
        if (centroid) {
          cb.onChangeCoordinates?.(centroid.lat, centroid.lng);
        }
      } else {
        cb.onChangeCoordinates?.(clickLat, clickLng);
      }
    });
  }, [mapsReady, satellite, lat, lng]);

  // Attach Places Autocomplete when search input is mounted in edit mode
  useEffect(() => {
    if (!mapsReady || readOnly || !mapRef.current || !searchInputRef.current) return;
    const gm = window.google?.maps;
    if (!gm?.places?.Autocomplete) return;
    const map = mapRef.current;
    const ac = new gm.places.Autocomplete(searchInputRef.current, {
      fields: ["geometry", "name", "formatted_address"],
    });
    const listener = ac.addListener("place_changed", () => {
      const place = ac.getPlace();
      const loc = place.geometry?.location;
      if (!loc) return;
      const pLat = Number(loc.lat().toFixed(6));
      const pLng = Number(loc.lng().toFixed(6));
      map.setCenter({ lat: pLat, lng: pLng });
      map.setZoom(18);
      latestCallbacksRef.current.onChangeCoordinates?.(pLat, pLng);
      setSearchFeedback(null);
    });
    return () => listener.remove();
  }, [mapsReady, readOnly]);

  // Toggle satellite / street view
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setMapTypeId(satellite ? "hybrid" : "roadmap");
  }, [satellite]);

  // Sync shapes (branch pin, polygon corner markers, polyline preview, polygon, circle, user pin)
  useEffect(() => {
    if (!mapsReady || !mapRef.current || !window.google?.maps) return;
    const gm = window.google.maps;
    const map = mapRef.current;
    const hasCoords =
      lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng);
    const centerPos: GeoPoint | null = hasCoords ? { lat: lat!, lng: lng! } : null;

    // Clear previous polygon corner markers cleanly
    polygonMarkersRef.current.forEach((m) => m.setMap(null));
    polygonMarkersRef.current = [];

    // 1. Center / branch marker (CIRCLE / NONE mode)
    if (centerPos && boundaryType !== "POLYGON") {
      if (!markerRef.current) {
        markerRef.current = new gm.Marker({
          map,
          position: centerPos,
          draggable: !readOnly,
          title: readOnly ? "Branch Center" : "Drag to move branch pin",
        });
        markerRef.current.addListener("dragend", () => {
          if (latestCallbacksRef.current.readOnly) return;
          const p = markerRef.current?.getPosition();
          if (!p) return;
          latestCallbacksRef.current.onChangeCoordinates?.(
            Number(p.lat().toFixed(6)),
            Number(p.lng().toFixed(6)),
          );
        });
      } else {
        markerRef.current.setMap(map);
        markerRef.current.setPosition(centerPos);
        markerRef.current.setDraggable(!readOnly);
      }
    } else if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    // 2. Circle overlay (CIRCLE mode)
    if (centerPos && boundaryType === "CIRCLE") {
      const safeRadius = Math.max(10, Number(radiusMeters) || 150);
      if (!circleRef.current) {
        circleRef.current = new gm.Circle({
          map,
          center: centerPos,
          radius: safeRadius,
          editable: !readOnly,
          clickable: false,
          strokeColor: "#0D9488",
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: "#0D9488",
          fillOpacity: 0.16,
        });
        circleRef.current.addListener("radius_changed", () => {
          if (latestCallbacksRef.current.readOnly) return;
          const r = circleRef.current?.getRadius();
          if (r && Number.isFinite(r)) {
            latestCallbacksRef.current.onChangeRadius?.(Math.max(10, Math.round(r)));
          }
        });
        circleRef.current.addListener("center_changed", () => {
          if (latestCallbacksRef.current.readOnly) return;
          const c = circleRef.current?.getCenter();
          if (!c) return;
          latestCallbacksRef.current.onChangeCoordinates?.(
            Number(c.lat().toFixed(6)),
            Number(c.lng().toFixed(6)),
          );
        });
      } else {
        circleRef.current.setMap(map);
        circleRef.current.setCenter(centerPos);
        circleRef.current.setEditable(!readOnly);
        if (Math.abs(circleRef.current.getRadius() - safeRadius) > 0.5) {
          circleRef.current.setRadius(safeRadius);
        }
      }
    } else if (circleRef.current) {
      circleRef.current.setMap(null);
    }

    // 3. Polygon corner markers + Polyline (for 2 points) + Polygon (for 3+ points)
    if (boundaryType === "POLYGON" && polygon.length > 0) {
      if (!readOnly) {
        polygonMarkersRef.current = polygon.map((pt, idx) => {
          const cornerMarker = new gm.Marker({
            map,
            position: pt,
            draggable: true,
            label: {
              text: String(idx + 1),
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: "700",
            },
            title: `Point ${idx + 1} (drag to adjust, right-click to remove)`,
          });

          cornerMarker.addListener("dragend", () => {
            const pos = cornerMarker.getPosition();
            if (!pos) return;
            const current = latestCallbacksRef.current.polygon;
            const updated = current.map((item, i) =>
              i === idx
                ? {
                    lat: Number(pos.lat().toFixed(6)),
                    lng: Number(pos.lng().toFixed(6)),
                  }
                : item,
            );
            latestCallbacksRef.current.onChangePolygon?.(updated);
            const centroid = computeCentroid(updated);
            if (centroid) {
              latestCallbacksRef.current.onChangeCoordinates?.(centroid.lat, centroid.lng);
            }
          });

          cornerMarker.addListener("rightclick", () => {
            const updated = latestCallbacksRef.current.polygon.filter((_, i) => i !== idx);
            latestCallbacksRef.current.onChangePolygon?.(updated);
            const centroid = computeCentroid(updated);
            if (centroid) {
              latestCallbacksRef.current.onChangeCoordinates?.(centroid.lat, centroid.lng);
            }
          });

          return cornerMarker;
        });
      }

      // Draw Polyline while fewer than 3 points have been placed
      if (polygon.length === 2) {
        if (!polylineRef.current) {
          polylineRef.current = new gm.Polyline({
            map,
            path: polygon,
            clickable: false,
            strokeColor: "#0D9488",
            strokeOpacity: 0.9,
            strokeWeight: 2,
          });
        } else {
          polylineRef.current.setMap(map);
          polylineRef.current.setPath(polygon);
        }
      } else if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }

      // Draw Polygon when 3+ points exist
      if (polygon.length >= 3) {
        if (!polygonRef.current) {
          polygonRef.current = new gm.Polygon({
            map,
            paths: polygon,
            clickable: false,
            editable: false,
            draggable: false,
            strokeColor: "#0D9488",
            strokeOpacity: 0.95,
            strokeWeight: 2,
            fillColor: "#0D9488",
            fillOpacity: 0.18,
          });
        } else {
          polygonRef.current.setMap(map);
          polygonRef.current.setPaths(polygon);
        }
      } else if (polygonRef.current) {
        polygonRef.current.setMap(null);
      }
    } else {
      if (polylineRef.current) polylineRef.current.setMap(null);
      if (polygonRef.current) polygonRef.current.setMap(null);
    }

    // 4. Optional Staff live GPS marker (used on punch screen)
    const hasUserPos =
      userLat != null && userLng != null && Number.isFinite(userLat) && Number.isFinite(userLng);
    if (hasUserPos) {
      const userPos = { lat: userLat!, lng: userLng! };
      if (!userMarkerRef.current) {
        userMarkerRef.current = new gm.Marker({
          map,
          position: userPos,
          title: "Your Current GPS Location",
          icon: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png",
        });
      } else {
        userMarkerRef.current.setMap(map);
        userMarkerRef.current.setPosition(userPos);
      }
    } else if (userMarkerRef.current) {
      userMarkerRef.current.setMap(null);
    }

    // Fit bounds cleanly in readOnly preview mode once per branch shape (avoid fighting user zoom/pan on GPS ticks)
    const shapeKey = `${boundaryType}:${lat ?? ""}:${lng ?? ""}:${radiusMeters}:${polygon.length}`;
    if (readOnly && (centerPos || polygon.length > 0 || hasUserPos)) {
      if (didFitReadOnlyRef.current !== shapeKey) {
        const bounds = new gm.LatLngBounds();
        let count = 0;
        if (centerPos) {
          bounds.extend(centerPos);
          count++;
        }
        polygon.forEach((p) => {
          bounds.extend(p);
          count++;
        });
        if (hasUserPos) {
          bounds.extend({ lat: userLat!, lng: userLng! });
          count++;
        }
        if (count > 1) {
          map.fitBounds(bounds, 48);
        } else if (centerPos) {
          map.setCenter(centerPos);
        }
        didFitReadOnlyRef.current = shapeKey;
      }
    } else if (!readOnly && centerPos && boundaryType !== "POLYGON") {
      map.setCenter(centerPos);
    }
  }, [mapsReady, lat, lng, radiusMeters, boundaryType, polygon, userLat, userLng, readOnly]);

  // Explicit pan/zoom trigger (e.g. "Use Current GPS" or switching branches in Polygon or Circle mode)
  const lastFocusKeyRef = useRef<number | null>(null);
  useEffect(() => {
    if (!mapsReady || !mapRef.current || !focusRequest) return;
    if (lastFocusKeyRef.current === focusRequest.key) return;
    lastFocusKeyRef.current = focusRequest.key;
    mapRef.current.setCenter({ lat: focusRequest.lat, lng: focusRequest.lng });
    mapRef.current.setZoom(focusRequest.zoom ?? 18);
  }, [mapsReady, focusRequest]);

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !window.google?.maps?.Geocoder || !mapRef.current) return;
    setSearchFeedback(null);
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ address: searchQuery.trim() }, (results, status) => {
      if (status !== "OK" || !results?.[0]?.geometry?.location) {
        setSearchFeedback("Location not found. Try adding city/state (e.g. Kochi, Kerala).");
        return;
      }
      const loc = results[0].geometry.location;
      const gLat = Number(loc.lat().toFixed(6));
      const gLng = Number(loc.lng().toFixed(6));
      mapRef.current?.setCenter({ lat: gLat, lng: gLng });
      mapRef.current?.setZoom(18);
      onChangeCoordinates?.(gLat, gLng);
    });
  };

  if (configLoading) {
    return (
      <div
        className="rounded-[12px] border border-border-light bg-app-bg flex items-center justify-center text-xs text-text-secondary"
        style={{ height }}
      >
        Loading Google Maps configuration…
      </div>
    );
  }

  if (configError || !mapsConfig?.enabled || !mapsConfig.apiKey || mapError) {
    return (
      <div
        className="rounded-[12px] border border-warning/30 bg-warning/5 p-4 flex flex-col items-center justify-center text-center gap-2"
        style={{ height: Math.min(height, 220) }}
      >
        <AlertTriangle className="h-5 w-5 text-warning" />
        <p className="text-xs font-medium text-text-primary">
          {mapError ||
            (configError as Error | null)?.message ||
            "Google Maps key is not configured yet."}
        </p>
        <p className="text-[11px] text-text-tertiary max-w-md">
          You can still enter Latitude / Longitude manually or click Use Current GPS above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleManualSearch} className="flex-1 min-w-[200px] flex gap-1.5">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search branch address or landmark on Google Maps…"
                className="w-full h-9 pl-8 pr-3 rounded-[8px] border border-border-input bg-surface text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              Find
            </Button>
          </form>

          {onChangeBoundaryType && (
            <div className="inline-flex rounded-[8px] border border-border-input bg-surface p-0.5">
              <button
                type="button"
                onClick={() => onChangeBoundaryType("POLYGON")}
                className={`px-2.5 h-8 rounded-[6px] text-xs font-medium transition-colors ${
                  boundaryType === "POLYGON"
                    ? "bg-primary text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                Choose Points ({polygon.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeBoundaryType("CIRCLE")}
                className={`px-2.5 h-8 rounded-[6px] text-xs font-medium transition-colors ${
                  boundaryType === "CIRCLE"
                    ? "bg-primary text-white"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                Circle Radius
              </button>
            </div>
          )}

          {boundaryType === "POLYGON" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const next = polygon.slice(0, -1);
                  onChangePolygon?.(next);
                  const c = computeCentroid(next);
                  if (c) onChangeCoordinates?.(c.lat, c.lng);
                }}
                disabled={polygon.length === 0}
              >
                <Undo2 className="h-3.5 w-3.5 mr-1" /> Undo Point
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onChangePolygon?.([])}
                disabled={polygon.length === 0}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Clear Points
              </Button>
            </>
          )}
        </div>
      )}

      {searchFeedback && <p className="text-[11px] text-warning">{searchFeedback}</p>}

      <div
        className="relative rounded-[12px] overflow-hidden border border-border-light bg-app-bg"
        style={{ height }}
      >
        <div ref={mapElRef} className="w-full h-full" />

        <div className="absolute top-2.5 right-2.5 z-10 flex gap-1.5">
          <button
            type="button"
            onClick={() => setSatellite((s) => !s)}
            className="h-8 px-2.5 rounded-[8px] bg-surface/95 border border-border-light shadow-sm text-[11px] font-medium text-text-primary inline-flex items-center gap-1 hover:border-primary/40"
          >
            <Layers className="h-3.5 w-3.5 text-primary" />
            {satellite ? "Street Map" : "Satellite"}
          </button>
        </div>

        {!readOnly ? (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-[8px] bg-surface/90 backdrop-blur px-2.5 py-1.5 border border-border-light shadow-sm text-[11px] text-text-secondary flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary flex-shrink-0" />
            {boundaryType === "POLYGON"
              ? `Click map to add corner points (${polygon.length} selected · min 3 · drag pin to adjust)`
              : "Click map or drag pin / circle edges to set center & radius"}
          </div>
        ) : lockedLabel ? (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-[8px] bg-surface/90 backdrop-blur px-2.5 py-1.5 border border-border-light shadow-sm text-[11px] text-text-secondary flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-success flex-shrink-0" />
            {lockedLabel}
          </div>
        ) : null}
      </div>

      {!readOnly && boundaryType === "POLYGON" && polygon.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {polygon.map((pt, idx) => (
            <span
              key={`${idx}-${pt.lat}-${pt.lng}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border-light bg-app-bg px-2 py-1 text-[11px] text-text-secondary font-mono"
            >
              <span className="font-sans font-semibold text-primary">P{idx + 1}:</span>
              {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}
              <button
                type="button"
                aria-label={`Remove point ${idx + 1}`}
                onClick={() => {
                  const next = polygon.filter((_, i) => i !== idx);
                  onChangePolygon?.(next);
                  const c = computeCentroid(next);
                  if (c) onChangeCoordinates?.(c.lat, c.lng);
                }}
                className="text-text-tertiary hover:text-error"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
