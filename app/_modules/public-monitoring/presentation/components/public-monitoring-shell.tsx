"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Buggy } from "../../domain/entities/buggy";
import { OFFICIAL_ROUTE_PATH } from "../../infrastructure/data/undip-transit-data";
import { GoogleMapsService } from "../../infrastructure/services/google-maps-service";
import { BuggyPanel } from "./buggy-panel";
import { FloatingSidebar } from "./floating-sidebar";
import { LiveSearchBar } from "./live-search-bar";
import { MapCanvas } from "./map-canvas";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { MOCK_HALTES } from "../view-models/mock-halte";
import type { PanelView } from "../view-models/panel-view";

type PublicMonitoringShellProps = {
  initialBuggies: Buggy[];
};

function normalize(input: string): string {
  return input.trim().toLowerCase();
}

function formatUpdateTime(date: Date): string {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  });

  return formatter.format(date).replace(":", ".");
}

function toCrowdLevel(
  passengers: number,
  capacity: number,
): Buggy["crowdLevel"] {
  const ratio = capacity ? passengers / capacity : 0;
  if (ratio >= 0.9) return "PENUH";
  if (ratio >= 0.65) return "HAMPIR_PENUH";
  return "LONGGAR";
}

function findHalteByQuery(query: string) {
  const normalized = normalize(query);
  return (
    MOCK_HALTES.find((halte) => normalize(halte.name).includes(normalized)) ??
    null
  );
}

function distance(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  return Math.hypot(a.lat - b.lat, a.lng - b.lng);
}

export function PublicMonitoringShell({
  initialBuggies,
}: PublicMonitoringShellProps) {
  const [activeView, setActiveView] = useState<PanelView>("buggy");
  const [panelOpen, setPanelOpen] = useState(true);
  const [searchStep, setSearchStep] = useState<"destination" | "origin">(
    "destination",
  );
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [buggyViewMode, setBuggyViewMode] = useState<"list" | "detail">("list");
  const [halteViewMode, setHalteViewMode] = useState<"list" | "detail">("list");
  const [selectedHalteId, setSelectedHalteId] = useState<string | null>(
    MOCK_HALTES[0]?.id ?? null,
  );
  const [selectedBuggyId, setSelectedBuggyId] = useState<string | null>(
    initialBuggies[0]?.id ?? null,
  );
  const [mapFollowingBuggyId, setMapFollowingBuggyId] = useState<string | null>(
    initialBuggies[0]?.id ?? null,
  );
  const [directionResult, setDirectionResult] = useState<{
    originName: string;
    destinationName: string;
    routeStopNames: string[];
    nearestBuggyName: string;
    directionPath: [number, number][];
    nearestBuggyId: string;
    walkingToHalte?: {
      originHalteName: string;
      distance: string;
      duration: string;
      path: [number, number][];
    };
    walkingFromHalte?: {
      destinationHalteName: string;
      distance: string;
      duration: string;
      path: [number, number][];
    };
  } | null>(null);
  const [tick, setTick] = useState(0);
  const [isSearching, setIsSearching] = useState(false);

  const handleInfoWindowClose = useCallback(() => {
    setMapFollowingBuggyId(null);
  }, []);

  const handleBuggyMarkerClick = useCallback((buggyId: string) => {
    setPanelOpen(true);
    setActiveView("buggy");
    setSelectedBuggyId(buggyId);
    setMapFollowingBuggyId(buggyId);
    setBuggyViewMode("detail");
  }, []);

  const handleHalteMarkerClick = useCallback((halteId: string) => {
    setPanelOpen(true);
    setActiveView("halte");
    setSelectedHalteId(halteId);
    setHalteViewMode("detail");
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTick((previous) => previous + 1);
    }, 2200);

    return () => window.clearInterval(intervalId);
  }, []);

  const movingBuggies = useMemo(() => {
    const now = formatUpdateTime(new Date());

    return initialBuggies.map((buggy, index) => {
      const step = 1 + (index % 2);
      const nextPathCursor =
        (buggy.pathCursor + tick * step) % OFFICIAL_ROUTE_PATH.length;
      const [lat, lng] = OFFICIAL_ROUTE_PATH[nextPathCursor];

      const nextStopIndex =
        (buggy.currentStopIndex + Math.floor((tick + index) / 4)) %
        buggy.stops.length;
      const routeLabel =
        buggy.stops[(nextStopIndex + 1) % buggy.stops.length] ??
        buggy.routeLabel;

      const passengerShift = Math.round(Math.sin((tick + index) * 0.7));
      const passengers = Math.max(
        0,
        Math.min(buggy.capacity, buggy.passengers + passengerShift),
      );
      const speedKmh = Math.max(8, 16 + ((nextPathCursor + index) % 10));
      const etaMinutes = Math.max(1, Math.round((nextStopIndex % 6) + 1));

      return {
        ...buggy,
        position: { lat, lng },
        pathCursor: nextPathCursor,
        currentStopIndex: nextStopIndex,
        routeLabel,
        passengers,
        speedKmh,
        etaMinutes,
        crowdLevel: toCrowdLevel(passengers, buggy.capacity),
        updatedAt: now,
      };
    });
  }, [initialBuggies, tick]);

  const visibleBuggies = movingBuggies;

  const effectiveSelectedBuggyId = useMemo(() => {
    if (!visibleBuggies.length) {
      return null;
    }

    if (
      selectedBuggyId &&
      visibleBuggies.some((buggy) => buggy.id === selectedBuggyId)
    ) {
      return selectedBuggyId;
    }

    return visibleBuggies[0].id;
  }, [selectedBuggyId, visibleBuggies]);

  const handleSelectView = (view: PanelView) => {
    setActiveView(view);
    setPanelOpen(true);
    if (view === "buggy") {
      setBuggyViewMode("list");
    }
    if (view === "halte") {
      setHalteViewMode("list");
    }
  };

  const buggiesForMap = visibleBuggies.length ? visibleBuggies : movingBuggies;
  const mapBuggies = activeView === "halte" ? [] : buggiesForMap;
  const mapRoutePath = activeView === "buggy" ? OFFICIAL_ROUTE_PATH : [];
  const mapDirectionPath =
    activeView === "buggy" ? (directionResult?.directionPath ?? []) : [];

  const handleDirectionSearch = async () => {
    if (searchStep === "destination") {
      if (!normalize(toInput)) {
        return;
      }
      setSearchStep("origin");
      return;
    }

    setIsSearching(true);

    try {
      // Pastikan Google Maps sudah loaded
      if (!window.google?.maps) {
        alert(
          "Google Maps belum selesai loading. Silakan coba lagi dalam beberapa detik.",
        );
        setIsSearching(false);
        return;
      }

      const mapsService = new GoogleMapsService();

      // 1. Cek apakah origin adalah halte atau lokasi lain
      let originHalte = findHalteByQuery(fromInput);
      let originLocation: { lat: number; lng: number } | null = null;
      let walkingToHalte:
        | {
            originHalteName: string;
            distance: string;
            duration: string;
            path: [number, number][];
          }
        | undefined;

      if (!originHalte) {
        // Geocode lokasi origin
        const geocodedOrigin = await mapsService.geocodePlace(fromInput);
        if (!geocodedOrigin) {
          alert(
            `Lokasi "${fromInput}" tidak ditemukan.\n\n` +
              `Tips:\n` +
              `• Gunakan nama lengkap (contoh: "Fakultas Geologi" bukan "geo")\n` +
              `• Atau gunakan nama halte yang sudah tersedia\n` +
              `• Format: [Nama Tempat] UNDIP atau [Nama Fakultas] UNDIP`,
          );
          setIsSearching(false);
          return;
        }

        originLocation = { lat: geocodedOrigin.lat, lng: geocodedOrigin.lng };

        // Cari halte terdekat dari origin
        originHalte = mapsService.findNearestHalte(originLocation, MOCK_HALTES);
        if (!originHalte) {
          alert("Tidak dapat menemukan halte terdekat dari lokasi asal.");
          setIsSearching(false);
          return;
        }

        // Dapatkan rute jalan kaki ke halte terdekat
        const walkingRoute = await mapsService.getWalkingDirections(
          originLocation,
          {
            lat: originHalte.lat,
            lng: originHalte.lng,
          },
        );

        if (walkingRoute) {
          walkingToHalte = {
            originHalteName: originHalte.name,
            distance: walkingRoute.totalDistance,
            duration: walkingRoute.totalDuration,
            path: walkingRoute.decodedPath,
          };
        }
      }

      // 2. Cek apakah destination adalah halte atau lokasi lain
      let destinationHalte = findHalteByQuery(toInput);
      let destinationLocation: { lat: number; lng: number } | null = null;
      let walkingFromHalte:
        | {
            destinationHalteName: string;
            distance: string;
            duration: string;
            path: [number, number][];
          }
        | undefined;

      if (!destinationHalte) {
        // Geocode lokasi destination
        const geocodedDestination = await mapsService.geocodePlace(toInput);
        if (!geocodedDestination) {
          alert(
            `Lokasi "${toInput}" tidak ditemukan.\n\n` +
              `Tips:\n` +
              `• Gunakan nama lengkap (contoh: "Fakultas Hukum" bukan "hukum")\n` +
              `• Atau gunakan nama halte yang sudah tersedia\n` +
              `• Format: [Nama Tempat] UNDIP atau [Nama Fakultas] UNDIP`,
          );
          setIsSearching(false);
          return;
        }

        destinationLocation = {
          lat: geocodedDestination.lat,
          lng: geocodedDestination.lng,
        };

        // Cari halte terdekat ke destination
        destinationHalte = mapsService.findNearestHalte(
          destinationLocation,
          MOCK_HALTES,
        );
        if (!destinationHalte) {
          alert("Tidak dapat menemukan halte terdekat ke lokasi tujuan.");
          setIsSearching(false);
          return;
        }

        // Dapatkan rute jalan kaki dari halte ke destination
        const walkingRoute = await mapsService.getWalkingDirections(
          {
            lat: destinationHalte.lat,
            lng: destinationHalte.lng,
          },
          destinationLocation,
        );

        if (walkingRoute) {
          walkingFromHalte = {
            destinationHalteName: destinationHalte.name,
            distance: walkingRoute.totalDistance,
            duration: walkingRoute.totalDuration,
            path: walkingRoute.decodedPath,
          };
        }
      }

      // 3. Hitung rute bus antar halte
      const originIndex = MOCK_HALTES.findIndex(
        (halte) => halte.id === originHalte?.id,
      );
      const destinationIndex = MOCK_HALTES.findIndex(
        (halte) => halte.id === destinationHalte?.id,
      );

      if (originIndex < 0 || destinationIndex < 0) {
        setDirectionResult(null);
        setIsSearching(false);
        return;
      }

      const routeStopNames: string[] = [];
      const busRoutePath: [number, number][] = [];
      const halteCount = MOCK_HALTES.length;
      let cursor = originIndex;

      while (true) {
        const halte = MOCK_HALTES[cursor];
        routeStopNames.push(halte.name);
        busRoutePath.push([halte.lat, halte.lng]);
        if (cursor === destinationIndex) break;
        cursor = (cursor + 1) % halteCount;
      }

      // 4. Cari bus terdekat
      const nearestBuggy = buggiesForMap.reduce((nearest, buggy) => {
        if (!nearest) return buggy;
        return distance(buggy.position, originHalte!) <
          distance(nearest.position, originHalte!)
          ? buggy
          : nearest;
      }, buggiesForMap[0]);

      if (!nearestBuggy) {
        setDirectionResult(null);
        setIsSearching(false);
        return;
      }

      setDirectionResult({
        originName: fromInput,
        destinationName: toInput,
        routeStopNames,
        nearestBuggyName: nearestBuggy.name,
        nearestBuggyId: nearestBuggy.id,
        directionPath: busRoutePath, // Only bus route, not walking
        walkingToHalte,
        walkingFromHalte,
      });

      setSelectedBuggyId(nearestBuggy.id);
      setMapFollowingBuggyId(nearestBuggy.id);
      setActiveView("buggy");
      setPanelOpen(true);
      setBuggyViewMode("list");
    } catch (error) {
      console.error("Error during direction search:", error);
      alert("Terjadi kesalahan saat mencari rute. Silakan coba lagi.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-100">
      <MapCanvas
        buggies={mapBuggies}
        haltes={MOCK_HALTES}
        routePath={mapRoutePath}
        directionPath={mapDirectionPath}
        walkingToHaltePath={directionResult?.walkingToHalte?.path}
        walkingFromHaltePath={directionResult?.walkingFromHalte?.path}
        selectedBuggyId={mapFollowingBuggyId}
        selectedHalteId={selectedHalteId}
        onInfoWindowClose={handleInfoWindowClose}
        onBuggyMarkerClick={handleBuggyMarkerClick}
        onHalteMarkerClick={handleHalteMarkerClick}
        focusHaltes={activeView === "halte"}
      />

      <div className="absolute right-4 top-4 z-20 rounded-full border border-emerald-200 bg-emerald-100/90 px-3 py-1 text-sm font-semibold text-emerald-700 shadow-sm backdrop-blur-sm">
        Realtime aktif
      </div>

      <FloatingSidebar
        activeView={activeView}
        onSelectView={handleSelectView}
      />
      <LiveSearchBar
        fromValue={fromInput}
        toValue={toInput}
        onFromChange={setFromInput}
        onToChange={(value) => {
          setToInput(value);
          setDirectionResult(null);
        }}
        onSubmit={handleDirectionSearch}
        showOriginField={searchStep === "origin"}
        onBackToDestination={() => {
          setSearchStep("destination");
          setFromInput("");
          setDirectionResult(null);
        }}
        panelOpen={panelOpen}
        fromSuggestions={MOCK_HALTES.map((halte) => halte.name)}
        toSuggestions={MOCK_HALTES.map((halte) => halte.name)}
        isSearching={isSearching}
      />
      <BuggyPanel
        buggies={visibleBuggies}
        panelOpen={panelOpen}
        activeView={activeView}
        onClose={() => setPanelOpen(false)}
        buggyViewMode={buggyViewMode}
        onBackToBuggyList={() => setBuggyViewMode("list")}
        halteViewMode={halteViewMode}
        selectedHalteId={selectedHalteId}
        onSelectHalte={(halteId) => {
          setSelectedHalteId(halteId);
          setHalteViewMode("detail");
        }}
        onBackToHalteList={() => setHalteViewMode("list")}
        selectedBuggyId={effectiveSelectedBuggyId}
        onFocusBuggy={(buggyId) => {
          setSelectedBuggyId(buggyId);
          setMapFollowingBuggyId(buggyId);
        }}
        onSelectBuggy={(buggyId) => {
          setSelectedBuggyId(buggyId);
          setMapFollowingBuggyId(buggyId);
          setBuggyViewMode("detail");
        }}
        directionResult={
          directionResult
            ? {
                originName: directionResult.originName,
                destinationName: directionResult.destinationName,
                routeStopNames: directionResult.routeStopNames,
                nearestBuggyName: directionResult.nearestBuggyName,
                walkingToHalte: directionResult.walkingToHalte,
                walkingFromHalte: directionResult.walkingFromHalte,
              }
            : null
        }
      />
      <MobileBottomNav
        activeView={activeView}
        onSelectView={handleSelectView}
      />
    </main>
  );
}
