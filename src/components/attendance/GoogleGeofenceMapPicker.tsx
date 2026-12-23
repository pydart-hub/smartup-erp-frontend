"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Layers, Undo2, Trash2, MapPin, AlertTriangle } from "lucide-react";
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
  readOnly?: boolean;
  height?: number;
  onChangeCoordinates?: (lat: number, lng: number) => void;
  onChangeRadius?: (radiusMeters: number) => void;
  onChangePolygon?: (points: GeoPoint[]) => void;
}

interface GoogleMapsLatLng {
  lat: () => number;
  lng: () => number;
}

interface GoogleMapsEventListener {
  remove: () => void;
}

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
    Marker: new (opts: Record<string, unknown>) => {
      setPosition: (pos: GeoPoint) => void;
      setMap: (map: unknown) => void;
      addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
      getPosition: () => GoogleMapsLatLng | undefined;
    };
    Circle: new (opts: Record<string, unknown>) => {
      setCenter: (pos: GeoPoint) => void;
      setRadius: (r: number) => void;
      setMap: (map: unknown) => void;
      getCenter: () => GoogleMapsLatLng | undefined;
      getRadius: () => number;
      addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
    };
    Polygon: new (opts: Record<string, unknown>) => {
      setPaths: (pts: GeoPoint[]) => void;
      setMap: (map: unknown) => void;
      getPath: () => {
        getArray: () => GoogleMapsLatLng[];
        addListener: (event: string, cb: () => void) => GoogleMapsEventListener;
      };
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

export function GoogleGeofenceMapPicker({
  lat,
  lng,
  radiusMeters = 150,
  boundaryType = "CIRCLE",
  polygon = [],
  userLat,
  userLng,
  readOnly = false,
  height = 360,
  onChangeCoordinates,
  onChangeRadius,
  onChangePolygon,
}: GoogleGeofenceMapPickerProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mapRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Map"]> | null>(null);
  const markerRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Marker"]> | null>(null);
  const userMarkerRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Marker"]> | null>(null);
  const circleRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Circle"]> | null>(null);
  const polygonRef = useRef<InstanceType<GoogleMapsNamespace["maps"]["Polygon"]> | null>(null);

  const [mapsReady, setMapsReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);

  const latestCallbacksRef = useRef({
    boundaryType,
    polygon,
    onChangeCoordinates,
    onChangeRadius,
    onChangePolygon,
  });
  latestCallbacksRef.current = {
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

    if (!readOnly) {
      map.addListener("click", (e) => {
        if (!e.latLng) return;
        const clickLat = Number(e.latLng.lat().toFixed(6));
        const clickLng = Number(e.latLng.lng().toFixed(6));
        const cb = latestCallbacksRef.current;

        if (cb.boundaryType === "POLYGON" && cb.onChangePolygon) {
          const next = [...cb.polygon, { lat: clickLat, lng: clickLng }];
          cb.onChangePolygon(next);
          if (cb.polygon.length === 0) {
            cb.onChangeCoordinates?.(clickLat, clickLng);
          }
        } else {
          cb.onChangeCoordinates?.(clickLat, clickLng);
        }
      });

      if (searchInputRef.current && gm.places?.Autocomplete) {
        const ac = new gm.places.Autocomplete(searchInputRef.current, {
          fields: ["geometry", "name", "formatted_address"],
        });
        ac.addListener("place_changed", () => {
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
      }
    }
  }, [mapsReady, readOnly, satellite, lat, lng]);

  // Toggle satellite / street view
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setMapTypeId(satellite ? "hybrid" : "roadmap");
  }, [satellite]);

  // Sync shapes (branch pin, user GPS pin, circle, polygon)
  useEffect(() => {
    if (!mapsReady || !mapRef.current || !window.google?.maps) return;
    const gm = window.google.maps;
    const map = mapRef.current;
    const hasCoords =
      lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng);
    const centerPos: GeoPoint | null = hasCoords ? { lat: lat!, lng: lng! } : null;

    // 1. Center / branch marker
    if (centerPos && boundaryType !== "POLYGON") {
      if (!markerRef.current) {
        markerRef.current = new gm.Marker({
          map,
          position: centerPos,
          draggable: !readOnly,
          title: readOnly ? "Branch Center" : "Drag to move branch pin",
        });
        if (!readOnly) {
          markerRef.current.addListener("dragend", () => {
            const p = markerRef.current?.getPosition();
            if (!p) return;
            latestCallbacksRef.current.onChangeCoordinates?.(
              Number(p.lat().toFixed(6)),
              Number(p.lng().toFixed(6)),
            );
          });
        }
      } else {
        markerRef.current.setMap(map);
        markerRef.current.setPosition(centerPos);
      }
    } else if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    // 2. Circle overlay
    if (centerPos && boundaryType === "CIRCLE") {
      const safeRadius = Math.max(10, Number(radiusMeters) || 150);
      if (!circleRef.current) {
        circleRef.current = new gm.Circle({
          map,
          center: centerPos,
          radius: safeRadius,
          editable: !readOnly,
          strokeColor: "#0D9488",
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: "#0D9488",
          fillOpacity: 0.16,
        });
        if (!readOnly) {
          circleRef.current.addListener("radius_changed", () => {
            const r = circleRef.current?.getRadius();
            if (r && Number.isFinite(r)) {
              latestCallbacksRef.current.onChangeRadius?.(Math.max(10, Math.round(r)));
            }
          });
          circleRef.current.addListener("center_changed", () => {
            const c = circleRef.current?.getCenter();
            if (!c) return;
            latestCallbacksRef.current.onChangeCoordinates?.(
              Number(c.lat().toFixed(6)),
              Number(c.lng().toFixed(6)),
            );
          });
        }
      } else {
        circleRef.current.setMap(map);
        circleRef.current.setCenter(centerPos);
        if (Math.abs(circleRef.current.getRadius() - safeRadius) > 0.5) {
          circleRef.current.setRadius(safeRadius);
        }
      }
    } else if (circleRef.current) {
      circleRef.current.setMap(null);
    }

    // 3. Polygon overlay
    if (boundaryType === "POLYGON" && polygon.length > 0) {
      if (!polygonRef.current) {
        polygonRef.current = new gm.Polygon({
          map,
          paths: polygon,
          editable: !readOnly,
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

      if (!readOnly && polygonRef.current) {
        const path = polygonRef.current.getPath();
        const syncPolygonVertices = () => {
          const updated = path.getArray().map((pt) => ({
            lat: Number(pt.lat().toFixed(6)),
            lng: Number(pt.lng().toFixed(6)),
          }));
          latestCallbacksRef.current.onChangePolygon?.(updated);
          if (updated.length > 0) {
            const avgLat =
              updated.reduce((acc, p) => acc + p.lat, 0) / updated.length;
            const avgLng =
              updated.reduce((acc, p) => acc + p.lng, 0) / updated.length;
            latestCallbacksRef.current.onChangeCoordinates?.(
              Number(avgLat.toFixed(6)),
              Number(avgLng.toFixed(6)),
            );
          }
        };
        const l1 = path.addListener("set_at", syncPolygonVertices);
        const l2 = path.addListener("insert_at", syncPolygonVertices);
        return () => {
          l1.remove();
          l2.remove();
        };
      }
    } else if (polygonRef.current) {
      polygonRef.current.setMap(null);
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

    // Auto-center / fit bounds nicely in readOnly preview mode or when branch pin moves significantly
    if (readOnly && (centerPos || polygon.length > 0 || hasUserPos)) {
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
    } else if (!readOnly && centerPos && boundaryType !== "POLYGON") {
      map.setCenter(centerPos);
    }
  }, [mapsReady, lat, lng, radiusMeters, boundaryType, polygon, userLat, userLng, readOnly]);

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
          <form onSubmit={handleManualSearch} className="flex-1 min-w-[220px] flex gap-1.5">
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

          {boundaryType === "POLYGON" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onChangePolygon?.(polygon.slice(0, -1))}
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
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Clear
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

        {!readOnly && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-[8px] bg-surface/90 backdrop-blur px-2.5 py-1.5 border border-border-light shadow-sm text-[11px] text-text-secondary flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary flex-shrink-0" />
            {boundaryType === "POLYGON"
              ? `Click map to drop boundary corners (${polygon.length} point${polygon.length === 1 ? "" : "s"}, min 3)`
              : "Click map or drag pin / circle edges to set branch location & radius"}
          </div>
        )}
      </div>
    </div>
  );
}
