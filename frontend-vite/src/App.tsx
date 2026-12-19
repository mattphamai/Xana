import { useState, useEffect, useCallback } from "react";
import { MessageSquareText, GitBranch, ShieldCheck } from "lucide-react";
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

type ViewId = "copilot" | "operations" | "governance";

const NAV_ITEMS: { id: ViewId; label: string; sub: string; icon: typeof ShieldCheck }[] = [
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

export default function App() {
  const [view, setView] = useState<ViewId>("copilot");
  const [activePack, setActivePack] = useState<string>("support");
  const [railOpen, setRailOpen] = useState(false);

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

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0f17] text-slate-100">
      <TopBar
        health={health}
        healthError={healthError}
        packs={packs}
        activePack={activePack}
        onSelectPack={setActivePack}
        onIngestSample={() => void handleIngestSample()}
        ingesting={ingesting}
        railOpen={railOpen}
        onToggleRail={() => setRailOpen((v) => !v)}
      />

      <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
        {/* Left Navigation Rail */}
        <nav
          aria-label="Workspace navigation"
          className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-slate-800/90 bg-[#0d1320] p-2 xl:w-56 xl:flex-col xl:border-b-0 xl:border-r xl:p-3"
        >
          <span className="hidden px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 xl:block">
            Workspace
          </span>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? "border-emerald-500/35 bg-emerald-500/12 text-slate-100"
                    : "border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-emerald-400" : "text-slate-500"
                  }`}
                />
                <div className="leading-tight">
                  <div className="text-xs font-medium whitespace-nowrap">
                    {item.label}
                  </div>
                  <div className="hidden text-[10px] text-slate-500 xl:block">
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 lg:p-6">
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
        </main>

        {/* Persistent Right Governance Rail (desktop always visible, narrow collapsible) */}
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
    </div>
  );
}
