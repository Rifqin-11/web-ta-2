"use client";

import { useEffect, useRef, useState } from "react";
import type { Buggy } from "../../domain/entities/buggy";
import { CENTER_UNDIP } from "../../infrastructure/data/undip-transit-data";
import type { HaltePoint } from "../view-models/mock-halte";

type LatLngLiteral = { lat: number; lng: number };

type MarkerHandle = {
  setMap: (map: unknown | null) => void;
  setPosition: (position: LatLngLiteral) => void;
  setTitle: (title: string) => void;
  setIcon: (icon: unknown) => void;
  addListener: (eventName: string, handler: () => void) => void;
};

type MapHandle = {
  panTo: (position: LatLngLiteral) => void;
};

type InfoWindowHandle = {
  setContent: (content: string) => void;
  open: (options: { map: unknown; anchor?: unknown }) => void;
  close: () => void;
  addListener: (
    eventName: string,
    handler: () => void,
  ) => { remove: () => void };
};

type PolylineHandle = {
  setMap: (map: unknown | null) => void;
};

type MapsApi = {
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => MapHandle;
  Marker: new (options: Record<string, unknown>) => MarkerHandle;
  InfoWindow: new () => InfoWindowHandle;
  Polyline: new (options: Record<string, unknown>) => PolylineHandle;
};

declare global {
  interface Window {
    google?: {
      maps?: MapsApi;
    };
  }
}

type MapCanvasProps = {
  buggies: Buggy[];
  haltes: HaltePoint[];
  routePath: [number, number][];
  directionPath?: [number, number][];
  walkingToHaltePath?: [number, number][];
  walkingFromHaltePath?: [number, number][];
  selectedBuggyId?: string | null;
  selectedHalteId?: string | null;
  onInfoWindowClose?: () => void;
  onBuggyMarkerClick?: (buggyId: string) => void;
  onHalteMarkerClick?: (halteId: string) => void;
  focusHaltes?: boolean;
};

const SCRIPT_ID = "google-maps-script";

function loadGoogleMapsScript(apiKey: string): Promise<MapsApi> {
  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.getElementById(
      SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (window.google?.maps) {
          resolve(window.google.maps);
        }
      });
      existingScript.addEventListener("error", () =>
        reject(new Error("Failed to load Google Maps.")),
      );
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (!window.google?.maps) {
        reject(new Error("Google Maps unavailable after script load."));
        return;
      }
      resolve(window.google.maps);
    };

    script.onerror = () =>
      reject(new Error("Failed to load Google Maps script."));
    document.head.appendChild(script);
  });
}

function crowdDescription(crowdLevel: Buggy["crowdLevel"]): string {
  if (crowdLevel === "LONGGAR") return "Longgar";
  if (crowdLevel === "HAMPIR_PENUH") return "Hampir Penuh";
  return "Penuh";
}

function buildBuggyInfoContent(buggy: Buggy): string {
  return `
    <div style="font-family: system-ui, sans-serif; min-width: 210px; color:#0f172a;">
      <div style="font-size: 14px; font-weight: 700; margin-bottom: 4px;">${buggy.name}</div>
      <div style="font-size: 12px; color: #334155; margin-bottom: 6px;">Rute: ${buggy.routeLabel}</div>
      <div style="font-size: 12px; color: #475569;">ETA ${buggy.etaMinutes} menit • ${buggy.speedKmh} km/h</div>
      <div style="font-size: 12px; color: #475569;">Kepadatan: ${crowdDescription(buggy.crowdLevel)}</div>
      <div style="font-size: 12px; color: #475569;">Penumpang: ${buggy.passengers}/${buggy.capacity}</div>
      <div style="font-size: 12px; color: #64748b;">Update ${buggy.updatedAt}</div>
    </div>
  `;
}

const BUGGY_PIN_ICON = {
  path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z",
  fillColor: "#2563eb",
  fillOpacity: 0.95,
  strokeColor: "#1e40af",
  strokeWeight: 1,
  scale: 1.25,
  labelOrigin: { x: 12, y: 10 },
};

const BUGGY_SELECTED_PIN_ICON = {
  ...BUGGY_PIN_ICON,
  fillColor: "#dc2626",
  strokeColor: "#991b1b",
  scale: 1.35,
};

const HALTE_PIN_ICON = {
  path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z",
  fillColor: "#10b981",
  fillOpacity: 0.95,
  strokeColor: "#047857",
  strokeWeight: 1,
  scale: 1.05,
  labelOrigin: { x: 12, y: 10 },
};

const HALTE_SELECTED_PIN_ICON = {
  ...HALTE_PIN_ICON,
  fillColor: "#f59e0b",
  strokeColor: "#b45309",
  scale: 1.2,
};

export function MapCanvas({
  buggies,
  haltes,
  routePath,
  directionPath = [],
  walkingToHaltePath = [],
  walkingFromHaltePath = [],
  selectedBuggyId,
  selectedHalteId,
  onInfoWindowClose,
  onBuggyMarkerClick,
  onHalteMarkerClick,
  focusHaltes = false,
}: MapCanvasProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const mapInstanceRef = useRef<MapHandle | null>(null);
  const mapsApiRef = useRef<MapsApi | null>(null);
  const buggyMarkersRef = useRef<Map<string, MarkerHandle>>(new Map());
  const halteMarkersRef = useRef<Map<string, MarkerHandle>>(new Map());
  const infoWindowRef = useRef<InfoWindowHandle | null>(null);
  const routePolylineRef = useRef<PolylineHandle | null>(null);
  const directionPolylineRef = useRef<PolylineHandle | null>(null);
  const walkingToHaltePolylineRef = useRef<PolylineHandle | null>(null);
  const walkingFromHaltePolylineRef = useRef<PolylineHandle | null>(null);
  const infoWindowCloseListenerRef = useRef<{ remove: () => void } | null>(
    null,
  );

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const keyErrorMessage = apiKey
    ? null
    : "Isi NEXT_PUBLIC_GOOGLE_MAPS_API_KEY agar peta dapat tampil.";

  useEffect(() => {
    if (!mapRef.current || !apiKey) {
      return;
    }

    let isMounted = true;
    const buggyMarkers = buggyMarkersRef.current;
    const halteMarkers = halteMarkersRef.current;

    loadGoogleMapsScript(apiKey)
      .then((maps) => {
        if (!isMounted || !mapRef.current) {
          return;
        }

        mapsApiRef.current = maps;
        mapInstanceRef.current = new maps.Map(mapRef.current, {
          center: { lat: CENTER_UNDIP[0], lng: CENTER_UNDIP[1] },
          zoom: 15,
          minZoom: 13,
          maxZoom: 19,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          gestureHandling: "greedy",
          zoomControl: true,
          clickableIcons: false,
          styles: [
            {
              featureType: "poi",
              stylers: [{ visibility: "off" }],
            },
          ],
        });

        infoWindowRef.current = new maps.InfoWindow();
        infoWindowCloseListenerRef.current?.remove();
        infoWindowCloseListenerRef.current = infoWindowRef.current.addListener(
          "closeclick",
          () => {
            onInfoWindowClose?.();
          },
        );
        setMapReady(true);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : "Gagal memuat Google Maps.";
        setErrorMessage(message);
      });

    return () => {
      isMounted = false;
      buggyMarkers.forEach((marker) => marker.setMap(null));
      halteMarkers.forEach((marker) => marker.setMap(null));
      buggyMarkers.clear();
      halteMarkers.clear();
      routePolylineRef.current?.setMap(null);
      directionPolylineRef.current?.setMap(null);
      walkingToHaltePolylineRef.current?.setMap(null);
      walkingFromHaltePolylineRef.current?.setMap(null);
      infoWindowCloseListenerRef.current?.remove();
      infoWindowRef.current?.close();
      infoWindowCloseListenerRef.current = null;
      mapInstanceRef.current = null;
      setMapReady(false);
    };
  }, [apiKey, onInfoWindowClose]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !mapsApiRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const maps = mapsApiRef.current;

    routePolylineRef.current?.setMap(null);
    routePolylineRef.current = new maps.Polyline({
      map,
      path: routePath.map(([lat, lng]) => ({ lat, lng })),
      geodesic: true,
      strokeColor: "#1d4ed8",
      strokeOpacity: 0.65,
      strokeWeight: 4,
      clickable: false,
      zIndex: 1,
    });
  }, [mapReady, routePath]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !mapsApiRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const maps = mapsApiRef.current;

    directionPolylineRef.current?.setMap(null);
    if (!directionPath || !directionPath.length) {
      return;
    }

    directionPolylineRef.current = new maps.Polyline({
      map,
      path: directionPath.map(([lat, lng]) => ({ lat, lng })),
      geodesic: true,
      strokeColor: "#f59e0b",
      strokeOpacity: 0.95,
      strokeWeight: 6,
      clickable: false,
      zIndex: 5,
    });
  }, [directionPath, mapReady]);

  // Render walking to halte polyline (dashed line)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !mapsApiRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const maps = mapsApiRef.current;

    walkingToHaltePolylineRef.current?.setMap(null);
    if (!walkingToHaltePath || !walkingToHaltePath.length) {
      return;
    }

    walkingToHaltePolylineRef.current = new maps.Polyline({
      map,
      path: walkingToHaltePath.map(([lat, lng]) => ({ lat, lng })),
      geodesic: true,
      strokeColor: "#059669",
      strokeOpacity: 0,
      strokeWeight: 5,
      clickable: false,
      zIndex: 4,
      icons: [
        {
          icon: {
            path: "M 0,-1 0,1",
            strokeOpacity: 1,
            strokeWeight: 2,
            scale: 3,
          },
          offset: "0",
          repeat: "15px",
        },
      ],
    });
  }, [walkingToHaltePath, mapReady]);

  // Render walking from halte polyline (dashed line)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !mapsApiRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const maps = mapsApiRef.current;

    walkingFromHaltePolylineRef.current?.setMap(null);
    if (!walkingFromHaltePath || !walkingFromHaltePath.length) {
      return;
    }

    walkingFromHaltePolylineRef.current = new maps.Polyline({
      map,
      path: walkingFromHaltePath.map(([lat, lng]) => ({ lat, lng })),
      geodesic: true,
      strokeColor: "#059669",
      strokeOpacity: 0,
      strokeWeight: 5,
      clickable: false,
      zIndex: 4,
      icons: [
        {
          icon: {
            path: "M 0,-1 0,1",
            strokeOpacity: 1,
            strokeWeight: 2,
            scale: 3,
          },
          offset: "0",
          repeat: "15px",
        },
      ],
    });
  }, [walkingFromHaltePath, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !mapsApiRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const maps = mapsApiRef.current;

    const buggyById = new Map(buggies.map((buggy) => [buggy.id, buggy]));

    buggies.forEach((buggy) => {
      const isSelected = selectedBuggyId === buggy.id;
      const existing = buggyMarkersRef.current.get(buggy.id);
      if (existing) {
        existing.setPosition(buggy.position);
        existing.setTitle(`${buggy.name} - ETA ${buggy.etaMinutes} menit`);
        existing.setIcon(isSelected ? BUGGY_SELECTED_PIN_ICON : BUGGY_PIN_ICON);
        return;
      }

      const marker = new maps.Marker({
        map,
        position: buggy.position,
        title: `${buggy.name} - ETA ${buggy.etaMinutes} menit`,
        label: {
          text: buggy.code,
          color: "#ffffff",
          fontWeight: "700",
        },
        icon: isSelected ? BUGGY_SELECTED_PIN_ICON : BUGGY_PIN_ICON,
        zIndex: 20,
      });
      marker.addListener("click", () => {
        onBuggyMarkerClick?.(buggy.id);
      });

      buggyMarkersRef.current.set(buggy.id, marker);
    });

    buggyMarkersRef.current.forEach((marker, id) => {
      if (!buggyById.has(id)) {
        marker.setMap(null);
        buggyMarkersRef.current.delete(id);
      }
    });
  }, [buggies, mapReady, onBuggyMarkerClick, selectedBuggyId]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !mapsApiRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const maps = mapsApiRef.current;

    const halteById = new Map(haltes.map((halte) => [halte.id, halte]));

    haltes.forEach((halte, index) => {
      const isSelected = selectedHalteId === halte.id;
      const existing = halteMarkersRef.current.get(halte.id);
      if (existing) {
        existing.setPosition({ lat: halte.lat, lng: halte.lng });
        existing.setTitle(halte.name);
        existing.setIcon(isSelected ? HALTE_SELECTED_PIN_ICON : HALTE_PIN_ICON);
        return;
      }

      const marker = new maps.Marker({
        map,
        position: { lat: halte.lat, lng: halte.lng },
        title: halte.name,
        label: {
          text: `H${index + 1}`,
          color: "#0f172a",
          fontWeight: "700",
        },
        icon: isSelected ? HALTE_SELECTED_PIN_ICON : HALTE_PIN_ICON,
        zIndex: 10,
      });
      marker.addListener("click", () => {
        onHalteMarkerClick?.(halte.id);
      });

      halteMarkersRef.current.set(halte.id, marker);
    });

    halteMarkersRef.current.forEach((marker, id) => {
      if (!halteById.has(id)) {
        marker.setMap(null);
        halteMarkersRef.current.delete(id);
      }
    });
  }, [haltes, mapReady, onHalteMarkerClick, selectedHalteId]);

  useEffect(() => {
    if (
      !mapReady ||
      !mapInstanceRef.current ||
      !focusHaltes ||
      !haltes.length
    ) {
      return;
    }

    const total = haltes.reduce(
      (acc, halte) => ({ lat: acc.lat + halte.lat, lng: acc.lng + halte.lng }),
      { lat: 0, lng: 0 },
    );

    mapInstanceRef.current.panTo({
      lat: total.lat / haltes.length,
      lng: total.lng / haltes.length,
    });
  }, [focusHaltes, haltes, mapReady]);

  useEffect(() => {
    if (!mapInstanceRef.current || !infoWindowRef.current) {
      return;
    }

    const map = mapInstanceRef.current;
    const infoWindow = infoWindowRef.current;

    if (!selectedBuggyId) {
      infoWindow.close();
      return;
    }

    const selectedBuggy = buggies.find((buggy) => buggy.id === selectedBuggyId);
    const selectedMarker = buggyMarkersRef.current.get(selectedBuggyId);

    if (!selectedBuggy || !selectedMarker) {
      infoWindow.close();
      return;
    }

    infoWindow.setContent(buildBuggyInfoContent(selectedBuggy));
    infoWindow.open({ map, anchor: selectedMarker });
    map.panTo(selectedBuggy.position);
  }, [buggies, selectedBuggyId]);

  return (
    <div className="absolute inset-0 h-full w-full">
      <div ref={mapRef} className="h-full w-full" />
      {(keyErrorMessage ?? errorMessage) ? (
        <div className="pointer-events-none absolute inset-x-4 top-4 rounded-2xl border border-amber-200 bg-amber-50/95 p-3 text-xs font-medium text-amber-800 shadow-lg md:inset-x-auto md:right-6 md:max-w-sm">
          {keyErrorMessage ?? errorMessage}
        </div>
      ) : null}
    </div>
  );
}
