import { useState, useRef, useEffect } from "react";
import type { Buggy } from "../../domain/entities/buggy";
import { SCHEDULE_TEMPLATE } from "../../infrastructure/data/undip-transit-data";
import {
  activeFleetLabel,
  toCrowdConfig,
} from "../view-models/public-monitoring-view-model";
import type { PanelView } from "../view-models/panel-view";
import { DESKTOP_LAYOUT } from "../view-models/layout-metrics";
import { MOCK_HALTES } from "../view-models/mock-halte";

type DrawerState = "closed" | "peek" | "half" | "full";

type BuggyPanelProps = {
  buggies: Buggy[];
  panelOpen: boolean;
  activeView: PanelView;
  onClose: () => void;
  buggyViewMode: "list" | "detail";
  onBackToBuggyList: () => void;
  halteViewMode: "list" | "detail";
  selectedHalteId: string | null;
  onSelectHalte: (halteId: string) => void;
  onBackToHalteList: () => void;
  selectedBuggyId: string | null;
  onFocusBuggy: (buggyId: string) => void;
  onSelectBuggy: (buggyId: string) => void;
  directionResult: {
    originName: string;
    destinationName: string;
    routeStopNames: string[];
    nearestBuggyName: string;
    walkingToHalte?: {
      originHalteName: string;
      distance: string;
      duration: string;
    };
    walkingFromHalte?: {
      destinationHalteName: string;
      distance: string;
      duration: string;
    };
  } | null;
};

function PanelHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="mb-4 flex items-start justify-between">
      <div>
        <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Smart Mobility UNDIP
        </p>
        <h1 className="text-[22px] font-bold leading-[0.95] text-slate-900">
          Buggy Monitoring
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          Live
        </span>
        <button
          type="button"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
          aria-label="Tutup panel"
        >
          X
        </button>
      </div>
    </div>
  );
}

function MobileDrawerHandle() {
  return (
    <div className="flex w-full justify-center py-3">
      <div className="h-1.5 w-16 rounded-full bg-slate-400" />
    </div>
  );
}

function MobileDrawerHeader({
  activeView,
  onClose,
}: {
  activeView: PanelView;
  onClose: () => void;
}) {
  const titles: Record<PanelView, string> = {
    buggy: "Pilih Armada",
    halte: "Daftar Halte",
    rute: "Rute Aktif",
    info: "Informasi",
  };

  return (
    <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3">
      <h2 className="text-[17px] font-bold text-slate-900">
        {titles[activeView]}
      </h2>
      <button
        type="button"
        onClick={onClose}
        className="grid h-7 w-7 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
        aria-label="Tutup"
      >
        ✕
      </button>
    </div>
  );
}

function formatClock(date: Date): string {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  });
  return formatter.format(date).replace(":", ".");
}

function RealtimeBuggyDetail({
  buggy,
  onBack,
}: {
  buggy: Buggy;
  onBack: () => void;
}) {
  const now = new Date();
  const stops = buggy.stops ?? [];

  if (!stops.length) {
    return null;
  }

  const currentIndex =
    ((buggy.currentStopIndex % stops.length) + stops.length) % stops.length;
  const orderedStops = stops.map((stopName, index) => {
    const diff = (index - currentIndex + stops.length) % stops.length;
    const minuteOffset = diff * 2;
    return {
      stopName,
      minuteOffset,
      isCurrent: index === currentIndex,
      timeLabel: formatClock(new Date(now.getTime() + minuteOffset * 60_000)),
    };
  });

  const capacityPercent = buggy.capacity
    ? Math.min(100, (buggy.passengers / buggy.capacity) * 100)
    : 0;

  return (
    <section className="mt-4 rounded-3xl border border-slate-200/80 bg-white/80 p-3">
      <div className="mb-3 flex items-start gap-3 rounded-2xl bg-slate-100 p-3">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-500 text-sm font-bold text-white">
          B
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[20px] font-bold text-slate-900">
            {buggy.name}
          </h3>
          <p className="truncate text-[13px] text-slate-600">
            From {stops[currentIndex]}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
        >
          Kembali
        </button>
      </div>

      <div className="relative pl-7">
        <div className="absolute bottom-3 left-2 top-2 w-1 rounded-full bg-amber-400" />
        <div className="space-y-2">
          {orderedStops.map((stop, index) => (
            <article
              key={`${buggy.id}-${stop.stopName}-${index}`}
              className={`relative rounded-xl border p-3 ${stop.isCurrent ? "border-slate-300 bg-slate-100" : "border-slate-200 bg-white"}`}
            >
              <span
                className={`absolute -left-[23px] top-5 h-2.5 w-2.5 rounded-full ${stop.isCurrent ? "bg-slate-700" : "bg-sky-500"}`}
              />
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-slate-900">
                    {stop.stopName}
                  </p>
                  <p className="text-[12px] text-slate-500">
                    {stop.minuteOffset === 0
                      ? "Scheduled · now"
                      : `Scheduled · in ${stop.minuteOffset} min`}
                  </p>
                </div>
                <p className="text-[16px] font-bold text-slate-700">
                  {stop.timeLabel}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] text-slate-600">Capacity</p>
          <p className="text-[13px] font-semibold text-slate-700">
            {buggy.passengers}/{buggy.capacity} Seats
          </p>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-blue-500 transition-all"
            style={{ width: `${capacityPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}

type BuggySectionProps = {
  buggies: Buggy[];
  buggyViewMode: "list" | "detail";
  onBackToBuggyList: () => void;
  selectedBuggyId: string | null;
  onFocusBuggy: (buggyId: string) => void;
  onSelectBuggy: (buggyId: string) => void;
  directionResult: BuggyPanelProps["directionResult"];
};

function BuggySection({
  buggies,
  selectedBuggyId,
  onFocusBuggy,
  onSelectBuggy,
  buggyViewMode,
  onBackToBuggyList,
  directionResult,
}: BuggySectionProps) {
  const selectedBuggy = selectedBuggyId
    ? (buggies.find((buggy) => buggy.id === selectedBuggyId) ?? null)
    : null;

  if (buggyViewMode === "detail" && selectedBuggy) {
    return (
      <RealtimeBuggyDetail buggy={selectedBuggy} onBack={onBackToBuggyList} />
    );
  }

  return (
    <>
      {directionResult ? (
        <div className="mb-4 rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-200 to-blue-300 p-4 xl:mb-3 xl:border xl:p-3">
          <div className="mb-3 flex items-center gap-2 xl:mb-2 xl:gap-1.5">
            <svg
              className="h-5 w-5 shrink-0 text-blue-600 xl:h-4 xl:w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
              <path d="M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0z" />
            </svg>
            <h3 className="text-[14px] font-bold text-slate-800 xl:text-[13px]">
              Rute Perjalanan
            </h3>
          </div>

          <div className="space-y-3 xl:space-y-2.5">
            {/* Origin */}
            <div className="flex items-start gap-2.5 xl:gap-2">
              <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500 xl:mt-0.5 xl:h-4 xl:w-4">
                <div className="h-2.5 w-2.5 rounded-full bg-white xl:h-2 xl:w-2" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-slate-800 xl:text-[12px]">
                  {directionResult.originName}
                </p>
                <p className="text-[11px] text-slate-600 xl:text-[10px]">Titik awal</p>
              </div>
            </div>

            {/* Walking to Halte */}
            {directionResult.walkingToHalte ? (
              <div className="ml-2.5 border-l-2 border-dashed border-emerald-400 pl-3 py-1 xl:ml-2 xl:py-0.5">
                <div className="rounded-lg bg-white/90 p-2.5 border border-emerald-200 xl:p-2">
                  <div className="flex items-center gap-2 mb-1.5 xl:gap-1.5 xl:mb-1">
                    <svg
                      className="h-4 w-4 shrink-0 text-emerald-600 xl:h-3.5 xl:w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M13 4v4C13 9.10457 13.8954 10 15 10h4" />
                      <path d="M13 20v-6" />
                      <path d="M10 20H7c-1.10457 0-2-.8954-2-2V6c0-1.10457.89543-2 2-2h7l5 5v11c0 1.1046-.8954 2-2 2h-3" />
                      <path d="M10 17l3 3l3-3" />
                    </svg>
                    <p className="text-[12px] font-semibold text-emerald-700 xl:text-[11px]">
                      Jalan kaki ke halte
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-700 truncate xl:text-[10px]">
                    Menuju:{" "}
                    <span className="font-semibold">
                      {directionResult.walkingToHalte.originHalteName}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 xl:text-[10px]">
                    {directionResult.walkingToHalte.distance} •{" "}
                    {directionResult.walkingToHalte.duration}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Bus Route */}
            <div className="ml-2.5 border-l-2 border-blue-500 pl-3 py-1 xl:ml-2 xl:py-0.5">
              <div className="rounded-lg bg-white/90 p-2.5 border border-blue-200 xl:p-2">
                <div className="flex items-center gap-2 mb-1.5 xl:gap-1.5 xl:mb-1">
                  <svg
                    className="h-4 w-4 shrink-0 text-blue-600 xl:h-3.5 xl:w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="5" y="4" width="14" height="16" rx="2" />
                    <path d="M8 4v-2" />
                    <path d="M16 4v-2" />
                    <path d="M5 9h14" />
                    <path d="M8 17v.01" />
                    <path d="M16 17v.01" />
                  </svg>
                  <p className="text-[12px] font-semibold text-blue-700 xl:text-[11px]">
                    Naik bus UNDIP Transit
                  </p>
                </div>
                <p className="text-[11px] text-slate-700 truncate xl:text-[10px]">
                  Bus terdekat:{" "}
                  <span className="font-semibold">
                    {directionResult.nearestBuggyName}
                  </span>
                </p>
                <details className="mt-1.5 xl:mt-1">
                  <summary className="cursor-pointer text-[11px] text-blue-600 active:text-blue-700 xl:text-[10px] xl:hover:text-blue-700">
                    Lihat {directionResult.routeStopNames.length} halte yang
                    dilalui
                  </summary>
                  <div className="mt-1.5 max-h-32 overflow-y-auto rounded-lg bg-blue-50 p-2 text-[10px] text-slate-700 xl:mt-1 xl:p-1.5 xl:text-[9px]">
                    {directionResult.routeStopNames.map((stop, idx) => (
                      <div key={idx} className="flex items-start gap-1">
                        <span className="font-mono text-blue-600 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="break-words">{stop}</span>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            </div>

            {/* Walking from Halte */}
            {directionResult.walkingFromHalte ? (
              <div className="ml-2.5 border-l-2 border-dashed border-emerald-400 pl-3 py-1 xl:ml-2 xl:py-0.5">
                <div className="rounded-lg bg-white/90 p-2.5 border border-emerald-200 xl:p-2">
                  <div className="flex items-center gap-2 mb-1.5 xl:gap-1.5 xl:mb-1">
                    <svg
                      className="h-4 w-4 shrink-0 text-emerald-600 xl:h-3.5 xl:w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M13 4v4C13 9.10457 13.8954 10 15 10h4" />
                      <path d="M13 20v-6" />
                      <path d="M10 20H7c-1.10457 0-2-.8954-2-2V6c0-1.10457.89543-2 2-2h7l5 5v11c0 1.1046-.8954 2-2 2h-3" />
                      <path d="M10 17l3 3l3-3" />
                    </svg>
                    <p className="text-[12px] font-semibold text-emerald-700 xl:text-[11px]">
                      Jalan kaki ke tujuan
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-700 truncate xl:text-[10px]">
                    Dari:{" "}
                    <span className="font-semibold">
                      {directionResult.walkingFromHalte.destinationHalteName}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 xl:text-[10px]">
                    {directionResult.walkingFromHalte.distance} •{" "}
                    {directionResult.walkingFromHalte.duration}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Destination */}
            <div className="flex items-start gap-2.5 xl:gap-2">
              <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 xl:mt-0.5 xl:h-4 xl:w-4">
                <svg
                  className="h-3 w-3 text-white xl:h-2.5 xl:w-2.5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
                  <path d="M17.657 16.657l-4.243 4.243a2 2 0 0 1 -2.827 0l-4.244 -4.243a8 8 0 1 1 11.314 0z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-slate-800 xl:text-[12px]">
                  {directionResult.destinationName}
                </p>
                <p className="text-[11px] text-slate-600 xl:text-[10px]">Tujuan akhir</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="rounded-3xl border border-slate-200/80 bg-white/70 p-3 xl:p-3">
        <div className="mb-3 flex items-center justify-between xl:mb-2.5">
          <h2 className="text-[17px] font-semibold text-slate-900 xl:text-[16px]">
            Pilih Armada
          </h2>
          <span className="rounded-full bg-[#0f1a3b] px-2.5 py-1 text-[10px] font-semibold text-white xl:px-2 xl:py-0.5">
            {activeFleetLabel(buggies)}
          </span>
        </div>

        <div className="space-y-3 xl:space-y-2.5">
          {buggies.length ? (
            buggies.map((buggy) => {
              const crowd = toCrowdConfig(buggy.crowdLevel);
              const isActive = selectedBuggyId === buggy.id;

              return (
                <article
                  key={buggy.id}
                  role="button"
                  tabIndex={0}
                  className={`flex w-full min-h-[150px] flex-col rounded-3xl border-2 p-3 text-left transition-all active:scale-[0.98] xl:min-h-[140px] xl:border xl:p-2.5 ${
                    isActive
                      ? "border-[#0f1a3b] bg-slate-50 shadow-md"
                      : "border-slate-200 bg-white hover:border-slate-300 active:border-slate-400"
                  }`}
                  onClick={() => onFocusBuggy(buggy.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onFocusBuggy(buggy.id);
                    }
                  }}
                >
                  <div className="mb-2 flex items-start justify-between gap-2 xl:mb-1.5">
                    <h3 className="text-[15px] font-semibold text-slate-900 xl:text-[14px]">
                      {buggy.name}{" "}
                      <span className="font-medium text-slate-500">
                        → {buggy.routeLabel}
                      </span>
                    </h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold xl:px-2 xl:py-0.5 ${crowd.badgeClassName}`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full xl:h-1.5 xl:w-1.5 ${crowd.dotClassName}`}
                      />
                      {crowd.label}
                    </span>
                  </div>

                  <p className="text-[13px] text-slate-500 xl:text-[12px]">
                    Trip {buggy.tripId}
                  </p>
                  <div className="mt-2 flex items-end justify-between xl:mt-1.5">
                    <div>
                      <p className="text-[16px] font-semibold text-slate-900 xl:text-[14px]">
                        ETA {buggy.etaMinutes} min
                      </p>
                      <p className="text-[13px] text-slate-500 xl:text-[12px]">
                        Update {buggy.updatedAt}
                      </p>
                    </div>
                    <p className="text-[15px] font-semibold text-slate-600 xl:text-[13px]">
                      {buggy.speedKmh} km/h
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectBuggy(buggy.id);
                    }}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-[#0f1a3b] px-4 py-2.5 text-[13px] font-semibold text-white transition-all active:scale-[0.98] active:bg-[#1a2f68] xl:mt-2 xl:py-1.5 xl:text-[11px] xl:hover:bg-[#1a2f68]"
                  >
                    Lihat detail perjalanan
                  </button>
                </article>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-4 text-sm text-slate-600">
              Tidak ada buggy sesuai pencarian.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function HalteScheduleDetail({
  halteId,
  onBack,
}: {
  halteId: string | null;
  onBack: () => void;
}) {
  const halte =
    MOCK_HALTES.find((item) => item.id === halteId) ?? MOCK_HALTES[0];

  if (!halte) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/70 p-3 xl:p-3">
      <div className="mb-3 flex items-center justify-between gap-2 xl:mb-2.5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] font-semibold text-slate-900 xl:text-[16px]">
            {halte.name}
          </h2>
          <p className="text-[12px] text-slate-500 xl:text-[11px]">
            Jadwal keberangkatan halte
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600 transition-all active:scale-95 active:bg-slate-50 xl:px-2 xl:py-1 xl:text-[10px] xl:hover:bg-slate-50"
        >
          Kembali
        </button>
      </div>

      <div className="space-y-2.5 xl:space-y-2">
        {SCHEDULE_TEMPLATE.map((time, index) => (
          <div
            key={`${halte.id}-${time}`}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 xl:p-2.5"
          >
            <p className="text-[13px] font-medium text-slate-700 xl:text-[12px]">
              Keberangkatan {index + 1}
            </p>
            <p className="text-[15px] font-bold text-slate-800 xl:text-[14px]">{time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function HalteSection({
  halteViewMode,
  selectedHalteId,
  onSelectHalte,
  onBackToHalteList,
}: Pick<
  BuggyPanelProps,
  "halteViewMode" | "selectedHalteId" | "onSelectHalte" | "onBackToHalteList"
>) {
  if (halteViewMode === "detail") {
    return (
      <HalteScheduleDetail
        halteId={selectedHalteId}
        onBack={onBackToHalteList}
      />
    );
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/70 p-3 xl:p-3">
      <h2 className="mb-3 text-[17px] font-semibold text-slate-900 xl:mb-2.5 xl:text-[16px]">
        Daftar Halte
      </h2>
      <div className="space-y-2.5 xl:space-y-2">
        {MOCK_HALTES.map((halte, index) => (
          <button
            key={halte.id}
            type="button"
            onClick={() => onSelectHalte(halte.id)}
            className="w-full rounded-2xl border-2 border-slate-200 bg-white p-3 text-left transition-all active:scale-[0.98] active:border-slate-400 xl:border xl:p-2.5 xl:hover:border-slate-300"
          >
            <p className="text-[14px] font-semibold text-slate-900 xl:text-[13px]">
              {halte.name}
            </p>
            <p className="text-[12px] text-slate-500 xl:text-[11px]">
              Titik H{index + 1} • {halte.lat.toFixed(4)},{" "}
              {halte.lng.toFixed(4)}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function RuteSection({ buggies }: { buggies: Buggy[] }) {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/70 p-3 xl:p-3">
      <h2 className="mb-3 text-[17px] font-semibold text-slate-900 xl:mb-2.5 xl:text-[16px]">
        Rute Aktif
      </h2>
      <div className="space-y-2.5 xl:space-y-2">
        {buggies.map((buggy) => (
          <div
            key={buggy.id}
            className="rounded-2xl border-2 border-slate-200 bg-white p-3 xl:border xl:p-2.5"
          >
            <p className="text-[14px] font-semibold text-slate-900 xl:text-[13px]">
              {buggy.name}
            </p>
            <p className="text-[13px] text-slate-600 xl:text-[12px]">
              Tujuan: {buggy.routeLabel}
            </p>
            <p className="text-[12px] text-slate-500 xl:text-[11px]">
              ETA {buggy.etaMinutes} menit • {buggy.speedKmh} km/h
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function InfoSection() {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/70 p-3 xl:p-3">
      <h2 className="mb-3 text-[17px] font-semibold text-slate-900 xl:mb-2.5 xl:text-[16px]">
        Informasi Sistem
      </h2>
      <div className="space-y-2.5 text-[13px] text-slate-700 xl:space-y-2 xl:text-[12px]">
        <p className="rounded-2xl border-2 border-slate-200 bg-white p-3 xl:border xl:p-2.5">
          Monitoring posisi buggy realtime berbasis GPS + Google Maps.
        </p>
        <p className="rounded-2xl border-2 border-slate-200 bg-white p-3 xl:border xl:p-2.5">
          Estimasi ETA halte dihitung dari kecepatan dan posisi kendaraan.
        </p>
        <p className="rounded-2xl border-2 border-slate-200 bg-white p-3 xl:border xl:p-2.5">
          Crowd level berasal dari pengolahan citra kamera (longgar, hampir
          penuh, penuh).
        </p>
      </div>
    </div>
  );
}

export function BuggyPanel({
  buggies,
  panelOpen,
  activeView,
  onClose,
  buggyViewMode,
  onBackToBuggyList,
  halteViewMode,
  selectedHalteId,
  onSelectHalte,
  onBackToHalteList,
  selectedBuggyId,
  onFocusBuggy,
  onSelectBuggy,
  directionResult,
}: BuggyPanelProps) {
  const [drawerState, setDrawerState] = useState<DrawerState>("peek");
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [currentTranslate, setCurrentTranslate] = useState(0);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Reset drawer state when panel opens/closes
  useEffect(() => {
    if (panelOpen) {
      setDrawerState("peek");
    } else {
      setDrawerState("closed");
    }
  }, [panelOpen]);

  const getDrawerHeight = (state: DrawerState) => {
    switch (state) {
      case "closed":
        return "0%";
      case "peek":
        return "30%"; // Show handle and preview content
      case "half":
        return "60%";
      case "full":
        return "92%"; // Leave space for search bar at top
      default:
        return "30%";
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setDragStart(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragStart === null) return;

    const currentY = e.touches[0].clientY;
    const diff = dragStart - currentY;
    setCurrentTranslate(diff);
  };

  const handleTouchEnd = () => {
    if (dragStart === null) return;

    const threshold = 50;

    if (currentTranslate > threshold) {
      // Swiped up
      if (drawerState === "peek") setDrawerState("half");
      else if (drawerState === "half") setDrawerState("full");
    } else if (currentTranslate < -threshold) {
      // Swiped down
      if (drawerState === "full") setDrawerState("half");
      else if (drawerState === "half") setDrawerState("peek");
      else if (drawerState === "peek") {
        setDrawerState("closed");
        onClose();
      }
    }

    setDragStart(null);
    setCurrentTranslate(0);
  };

  const handleDrawerClick = () => {
    if (drawerState === "peek") {
      setDrawerState("half");
    }
  };

  if (!panelOpen && drawerState === "closed") {
    return null;
  }

  return (
    <>
      {/* Desktop Panel */}
      <section
        className="absolute z-20 hidden overflow-y-auto rounded-[30px] border border-white/40 bg-white/60 p-4 shadow-[0_16px_50px_rgba(15,23,42,0.14)] backdrop-blur-xl xl:block"
        style={{
          left: `calc(${DESKTOP_LAYOUT.sideOffset} + ${DESKTOP_LAYOUT.sidebarWidth} + ${DESKTOP_LAYOUT.gap})`,
          top: DESKTOP_LAYOUT.topOffset,
          width: DESKTOP_LAYOUT.panelWidth,
          height: `calc(100vh - (${DESKTOP_LAYOUT.topOffset} * 2))`,
        }}
      >
        <PanelHeader onClose={onClose} />

        {activeView === "buggy" ? (
          <BuggySection
            buggies={buggies}
            buggyViewMode={buggyViewMode}
            onBackToBuggyList={onBackToBuggyList}
            selectedBuggyId={selectedBuggyId}
            onFocusBuggy={onFocusBuggy}
            onSelectBuggy={onSelectBuggy}
            directionResult={directionResult}
          />
        ) : null}
        {activeView === "halte" ? (
          <HalteSection
            halteViewMode={halteViewMode}
            selectedHalteId={selectedHalteId}
            onSelectHalte={onSelectHalte}
            onBackToHalteList={onBackToHalteList}
          />
        ) : null}
        {activeView === "rute" ? <RuteSection buggies={buggies} /> : null}
        {activeView === "info" ? <InfoSection /> : null}
      </section>

      {/* Mobile Drawer Backdrop */}
      {(drawerState === "half" || drawerState === "full") && (
        <div
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm xl:hidden"
          onClick={() => setDrawerState("peek")}
        />
      )}

      {/* Mobile Drawer */}
      <div
        ref={drawerRef}
        className="fixed bottom-0 left-0 right-0 z-40 transition-[height] duration-300 ease-out xl:hidden"
        style={{
          height: getDrawerHeight(drawerState),
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative h-full rounded-t-3xl border-t-2 border-slate-200 bg-white shadow-[0_-8px_40px_rgba(15,23,42,0.2)]">
          {/* Drawer Handle */}
          <button
            type="button"
            onClick={handleDrawerClick}
            className="w-full cursor-grab active:cursor-grabbing touch-none"
            aria-label="Drag to resize drawer"
          >
            <MobileDrawerHandle />
          </button>

          {/* Drawer Content */}
          <div className="h-[calc(100%-40px)] overflow-y-auto px-4 pb-24">
            <MobileDrawerHeader
              activeView={activeView}
              onClose={() => {
                setDrawerState("closed");
                onClose();
              }}
            />

            {activeView === "buggy" ? (
              <BuggySection
                buggies={buggies}
                buggyViewMode={buggyViewMode}
                onBackToBuggyList={onBackToBuggyList}
                selectedBuggyId={selectedBuggyId}
                onFocusBuggy={onFocusBuggy}
                onSelectBuggy={onSelectBuggy}
                directionResult={directionResult}
              />
            ) : null}
            {activeView === "halte" ? (
              <HalteSection
                halteViewMode={halteViewMode}
                selectedHalteId={selectedHalteId}
                onSelectHalte={onSelectHalte}
                onBackToHalteList={onBackToHalteList}
              />
            ) : null}
            {activeView === "rute" ? <RuteSection buggies={buggies} /> : null}
            {activeView === "info" ? <InfoSection /> : null}
          </div>
        </div>
      </div>
    </>
  );
}
