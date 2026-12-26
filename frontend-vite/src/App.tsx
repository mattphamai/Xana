import { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Command,
  Database,
  GitBranch,
  Layers,
  MessageSquareText,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  getHealth,
  getPacks,
  getRouting,
  getTrace,
  getUsage,
  ingestSamplePack,
  verifyAudit,
  type AuditVerifyResponse,
  type HealthResponse,
  type PackSummary,
  type RoutingResponse,
  type TraceDetail,
  type UsageResponse,
} from "./api";
import { TopBar } from "./components/TopBar";
import { GovernanceRail } from "./components/GovernanceRail";
import { CopilotView } from "./components/CopilotView";
import { OperationsView } from "./components/OperationsView";
import { GovernanceView } from "./components/GovernanceView";
import { getPackMeta, PACK_ORDER } from "./packMeta";

type ViewId = "copilot" | "operations" | "governance" | "telemetry";

const DESKTOP_NAV: {
  id: Exclude<ViewId, "telemetry">;
  label: string;
  sub: string;
  icon: typeof ShieldCheck;
}[] = [
  {
    id: "copilot",
    label: "Citation Copilot",
    sub: "RAG · Research · Voice",
    icon: MessageSquareText,
  },
  {
    id: "operations",
    label: "Governed Ops",
    sub: "Multi-Agent · Approval Gate",
    icon: GitBranch,
  },
  {
    id: "governance",
    label: "Governance & Evals",
    sub: "Audit · Tools · CI Gates",
    icon: ShieldCheck,
  },
];

const MOBILE_NAV: {
  id: ViewId;
  label: string;
  icon: typeof ShieldCheck;
}[] = [
  { id: "copilot", label: "Copilot", icon: MessageSquareText },
  { id: "operations", label: "Ops Gate", icon: GitBranch },
  { id: "governance", label: "Audit", icon: ShieldCheck },
  { id: "telemetry", label: "Telemetry", icon: Activity },
];

export default function App() {
  const [view, setView] = useState<ViewId>("copilot");
  const [activePack, setActivePack] = useState<string>("support");
  const [railOpen, setRailOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [packs, setPacks] = useState<PackSummary[]>([]);
  const [routing, setRouting] = useState<RoutingResponse | null>(null);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [auditVerify, setAuditVerify] = useState<AuditVerifyResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [ingesting, setIngesting] = useState(false);

  const [lastTraceId, setLastTraceId] = useState<string | null>(null);
  const [lastCacheStatus, setLastCacheStatus] = useState<string | null>(null);
  const [trace, setTrace] = useState<TraceDetail | null>(null);
  const [traceLoading, setTraceLoading] = useState(false);

  // Global Cmd+K / Ctrl+K shortcut for Quick Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const refreshTelemetry = useCallback(async () => {
    try {
      const h = await getHealth();
      setHealth(h.data);
      setHealthError(null);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : "Unreachable");
    }

    const [packsRes, routingRes, usageRes, verifyRes] = await Promise.allSettled([
      getPacks(),
      getRouting(),
      getUsage(),
      verifyAudit(),
    ]);
    if (packsRes.status === "fulfilled") {
      setPacks(packsRes.value.data.packs);
      if (
        packsRes.value.data.packs.length > 0 &&
        !packsRes.value.data.packs.some((p) => p.name === activePack)
      ) {
        setActivePack(packsRes.value.data.packs[0].name);
      }
    }
    if (routingRes.status === "fulfilled") setRouting(routingRes.value.data);
    if (usageRes.status === "fulfilled") setUsage(usageRes.value.data);
    if (verifyRes.status === "fulfilled") setAuditVerify(verifyRes.value.data);
  }, [activePack]);

  useEffect(() => {
    void refreshTelemetry();
    const timer = window.setInterval(() => {
      void refreshTelemetry();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [refreshTelemetry]);

  const handleTraceCaptured = useCallback(
    async (traceId: string | null, cacheStatus: string | null) => {
      setLastTraceId(traceId);
      setLastCacheStatus(cacheStatus);
      void refreshTelemetry();
      if (!traceId) return;
      setTraceLoading(true);
      try {
        const res = await getTrace(traceId);
        setTrace(res.data);
      } catch {
        setTrace(null);
      } finally {
        setTraceLoading(false);
      }
    },
    [refreshTelemetry],
  );

  const handleVerifyAudit = useCallback(async () => {
    setVerifying(true);
    try {
      const res = await verifyAudit();
      setAuditVerify(res.data);
    } finally {
      setVerifying(false);
    }
  }, []);

  const handleIngestSample = useCallback(async () => {
    setIngesting(true);
    try {
      const res = await ingestSamplePack("data/sample_kb");
      void handleTraceCaptured(res.traceId, res.cacheStatus);
      await refreshTelemetry();
    } finally {
      setIngesting(false);
    }
  }, [handleTraceCaptured, refreshTelemetry]);

  const activeDesktopView = view === "telemetry" ? "copilot" : view;

  return (
    <div className="flex min-h-screen flex-col pb-20 xl:pb-0">
      <TopBar
        view={activeDesktopView}
        onSelectView={setView}
        health={health}
        healthError={healthError}
        packs={packs}
        activePack={activePack}
        onSelectPack={setActivePack}
        onIngestSample={() => void handleIngestSample()}
        ingesting={ingesting}
        railOpen={railOpen}
        onToggleRail={() => setRailOpen((v) => !v)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
      />

      <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
        {/* Main Command Workspace */}
        <main className="min-w-0 flex-1 overflow-y-auto bg-[var(--canvas)] p-3.5 sm:p-5 lg:p-6">
          {view === "copilot" && (
            <CopilotView
              activePack={activePack}
              onTraceCaptured={(tid, cache) => void handleTraceCaptured(tid, cache)}
            />
          )}
          {view === "operations" && (
            <OperationsView
              activePack={activePack}
              onTraceCaptured={(tid, cache) => void handleTraceCaptured(tid, cache)}
            />
          )}
          {view === "governance" && (
            <GovernanceView onVerifyChanged={setAuditVerify} />
          )}
          {view === "telemetry" && (
            <div className="xl:hidden">
              <GovernanceRail
                trace={trace}
                lastTraceId={lastTraceId}
                lastCacheStatus={lastCacheStatus}
                traceLoading={traceLoading}
                routing={routing}
                usage={usage}
                auditVerify={auditVerify}
                verifying={verifying}
                onVerifyAudit={() => void handleVerifyAudit()}
                onRefreshTelemetry={() => void refreshTelemetry()}
              />
            </div>
          )}
        </main>

        {/* Persistent Right Governance & Trace Rail (Desktop) */}
        <div className={`${railOpen ? "block" : "hidden"} xl:block`}>
          <GovernanceRail
            trace={trace}
            lastTraceId={lastTraceId}
            lastCacheStatus={lastCacheStatus}
            traceLoading={traceLoading}
            routing={routing}
            usage={usage}
            auditVerify={auditVerify}
            verifying={verifying}
            onVerifyAudit={() => void handleVerifyAudit()}
            onRefreshTelemetry={() => void refreshTelemetry()}
          />
        </div>
      </div>

      {/* Native iOS & Android Frosted-Glass Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--surface)] px-2 pt-2 xl:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Cmd+K Quick Command Palette */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--scrim)] p-4 pt-20"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="inorah-elevated w-full max-w-lg overflow-hidden rounded-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                <Command className="h-4 w-4 text-[var(--accent)]" />
                Inorah Quick Command
              </div>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close quick command palette"
                className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-[var(--line)] p-3 text-xs">
              <div className="pb-2.5">
                <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Switch Workspace
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {DESKTOP_NAV.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setView(item.id);
                          setPaletteOpen(false);
                        }}
                        className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 font-semibold text-[var(--ink)] hover:border-[var(--accent-line)] hover:text-[var(--ink)]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="py-2.5">
                <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Switch Domain Pack
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PACK_ORDER.map((name) => {
                    const meta = getPackMeta(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setActivePack(name);
                          setPaletteOpen(false);
                        }}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 font-semibold transition ${
                          activePack === name
                            ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--line)]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                          {meta.shortLabel}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {meta.complianceTag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    void handleVerifyAudit();
                    setPaletteOpen(false);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-2.5 font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify SHA-256 Audit Chain
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleIngestSample();
                    setPaletteOpen(false);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 font-semibold text-[var(--ink)] transition hover:border-[var(--line-strong)]"
                >
                  <Database className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Re-Ingest Sample KB
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
