import {
  Database,
  RefreshCw,
  ShieldCheck,
  Activity,
  PanelRightOpen,
  PanelRightClose,
  Layers,
  Zap,
} from "lucide-react";
import type { HealthResponse, PackSummary } from "../api";
import { getPackMeta, PACK_ORDER } from "../packMeta";

interface TopBarProps {
  health: HealthResponse | null;
  healthError: string | null;
  packs: PackSummary[];
  activePack: string;
  onSelectPack: (pack: string) => void;
  onIngestSample: () => void;
  ingesting: boolean;
  railOpen: boolean;
  onToggleRail: () => void;
}

export function TopBar({
  health,
  healthError,
  packs,
  activePack,
  onSelectPack,
  onIngestSample,
  ingesting,
  railOpen,
  onToggleRail,
}: TopBarProps) {
  const orderedPacks =
    packs.length > 0
      ? [...packs].sort((a, b) => {
          const ia = PACK_ORDER.indexOf(a.name as (typeof PACK_ORDER)[number]);
          const ib = PACK_ORDER.indexOf(b.name as (typeof PACK_ORDER)[number]);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        })
      : PACK_ORDER.map((name) => ({
          name,
          title: getPackMeta(name).shortLabel,
          domain: name,
          description: "",
          chunks: 0,
          min_cosine: 0.2,
          categories: [],
          action_tool: "",
          loaded: false,
        }));

  const isHealthy = health?.status === "ok";
  const needsIngest = health !== null && health.chunks === 0;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0d1320]/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-5">
        {/* Brand + live health pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-slate-100">
                  Inaor
                </span>
                <span className="hidden rounded border border-slate-700/80 bg-slate-800/70 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:inline">
                  Governance Command
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Enterprise AI Governance &amp; Command Center
              </p>
            </div>
          </div>

          <div className="h-5 w-px bg-slate-800 hidden md:block" />

          {/* Live /health pill */}
          {healthError ? (
            <div className="flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              <span>API Unreachable</span>
            </div>
          ) : health ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isHealthy ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span className="font-mono uppercase">{health.provider}</span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 sm:flex">
                <Database className="h-3 w-3 text-slate-400" />
                <span>{health.chunks} chunks</span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-400 lg:flex">
                <Zap className="h-3 w-3 text-emerald-400/80" />
                <span>
                  cache {health.cache?.disabled ? "off" : `${health.cache?.entries ?? 0}`}
                </span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-400 lg:flex">
                <Activity className="h-3 w-3 text-sky-400/80" />
                <span>
                  traces {health.tracing?.enabled ? health.tracing.stored : "off"}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400">
              <RefreshCw className="h-3 w-3 animate-spin" />
              <span>Connecting…</span>
            </div>
          )}
        </div>

        {/* Right controls: Ingest Sample Pack + Rail Toggle */}
        <div className="flex items-center gap-2">
          {needsIngest && (
            <button
              type="button"
              onClick={onIngestSample}
              disabled={ingesting}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
            >
              {ingesting ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Database className="h-3.5 w-3.5" />
              )}
              <span>{ingesting ? "Ingesting…" : "Ingest Sample Pack"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleRail}
            aria-label="Toggle governance rail"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white xl:hidden"
          >
            {railOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Telemetry</span>
          </button>
        </div>
      </div>

      {/* Domain Pack Switcher Strip */}
      <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-800/70 bg-[#0b101b] px-4 py-1.5 lg:px-5">
        <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          <Layers className="h-3 w-3" />
          Domain Pack
        </span>
        <div className="flex items-center gap-1.5">
          {orderedPacks.map((pack) => {
            const meta = getPackMeta(pack.name);
            const active = pack.name === activePack;
            return (
              <button
                key={pack.name}
                type="button"
                onClick={() => onSelectPack(pack.name)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-200 shadow-xs"
                    : "border-transparent bg-transparent text-slate-400 hover:border-slate-700/80 hover:bg-slate-800/50 hover:text-slate-200"
                }`}
              >
                <span>{meta.shortLabel}</span>
                <span
                  className={`rounded px-1 py-0 font-mono text-[10px] ${
                    active
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-800 text-slate-500"
                  }`}
                >
                  {meta.complianceTag}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
