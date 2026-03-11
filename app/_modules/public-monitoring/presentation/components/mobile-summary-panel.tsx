import type { Buggy } from "../../domain/entities/buggy";
import type { PanelView } from "../view-models/panel-view";
import { MOCK_HALTES } from "../view-models/mock-halte";
import { toCrowdConfig } from "../view-models/public-monitoring-view-model";

type MobileSummaryPanelProps = {
  buggies: Buggy[];
  activeView: PanelView;
};

export function MobileSummaryPanel({ buggies, activeView }: MobileSummaryPanelProps) {
  const firstBuggy = buggies[0];

  if (!firstBuggy) {
    return null;
  }

  if (activeView === "rute") {
    return (
      <section className="absolute left-3 top-20 z-20 w-[calc(100%-1.5rem)] rounded-3xl border border-white/40 bg-white/70 p-4 shadow-[0_10px_35px_rgba(15,23,42,0.18)] backdrop-blur-xl xl:hidden">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Smart Mobility UNDIP</p>
        <h1 className="text-2xl font-bold text-slate-900">Rute Aktif</h1>
        <div className="mt-3 space-y-2">
          {buggies.map((buggy) => (
            <article key={buggy.id} className="rounded-2xl border border-slate-200 bg-white/95 p-3">
              <p className="text-sm font-semibold text-slate-900">{buggy.name}</p>
              <p className="text-sm text-slate-600">{buggy.routeLabel}</p>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (activeView === "halte") {
    return (
      <section className="absolute left-3 top-20 z-20 w-[calc(100%-1.5rem)] rounded-3xl border border-white/40 bg-white/70 p-4 shadow-[0_10px_35px_rgba(15,23,42,0.18)] backdrop-blur-xl xl:hidden">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Smart Mobility UNDIP</p>
        <h1 className="text-2xl font-bold text-slate-900">Halte</h1>
        <div className="mt-3 space-y-2">
          {MOCK_HALTES.map((halte) => (
            <article key={halte.id} className="rounded-2xl border border-slate-200 bg-white/95 p-3">
              <p className="text-sm font-semibold text-slate-900">{halte.name}</p>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (activeView === "info") {
    return (
      <section className="absolute left-3 top-20 z-20 w-[calc(100%-1.5rem)] rounded-3xl border border-white/40 bg-white/70 p-4 shadow-[0_10px_35px_rgba(15,23,42,0.18)] backdrop-blur-xl xl:hidden">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Smart Mobility UNDIP</p>
        <h1 className="text-2xl font-bold text-slate-900">Informasi Sistem</h1>
        <p className="mt-3 rounded-2xl border border-slate-200 bg-white/95 p-3 text-sm text-slate-700">
          Monitoring posisi buggy, ETA, crowd level, dan titik halte secara realtime untuk pengguna umum.
        </p>
      </section>
    );
  }

  const crowd = toCrowdConfig(firstBuggy.crowdLevel);

  return (
    <section className="absolute left-3 top-20 z-20 w-[calc(100%-1.5rem)] rounded-3xl border border-white/40 bg-white/70 p-4 shadow-[0_10px_35px_rgba(15,23,42,0.18)] backdrop-blur-xl lg:hidden">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Smart Mobility UNDIP</p>
          <h1 className="text-2xl font-bold text-slate-900">Buggy Monitoring</h1>
        </div>
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Live</span>
      </div>

      <article className="mt-3 rounded-2xl border border-slate-200 bg-white/95 p-3">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {firstBuggy.name} <span className="font-medium text-slate-500">→ {firstBuggy.routeLabel}</span>
          </h2>
          <span className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${crowd.badgeClassName}`}>
            <span className={`h-2 w-2 rounded-full ${crowd.dotClassName}`} />
            {crowd.label}
          </span>
        </div>

        <div className="mt-2 flex items-end justify-between">
          <p className="text-base font-semibold text-slate-900">ETA {firstBuggy.etaMinutes} min</p>
          <p className="text-sm font-semibold text-slate-600">{firstBuggy.speedKmh} km/h</p>
        </div>
      </article>
    </section>
  );
}
