import {
  Activity,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from "lucide-react";
import type {
  AuditVerifyResponse,
  RoutingResponse,
  TraceDetail,
  TraceSpan,
  UsageResponse,
} from "../api";

interface GovernanceRailProps {
  trace: TraceDetail | null;
  lastTraceId: string | null;
  lastCacheStatus: string | null;
  traceLoading: boolean;
  routing: RoutingResponse | null;
  usage: UsageResponse | null;
  auditVerify: AuditVerifyResponse | null;
  verifying: boolean;
  onVerifyAudit: () => void;
  onRefreshTelemetry: () => void;
}

interface FlatSpan {
  span: TraceSpan;
  depth: number;
}

function flattenTrace(trace: TraceDetail): FlatSpan[] {
  if (trace.tree && trace.tree.length > 0) {
    const out: FlatSpan[] = [];
    const walk = (nodes: TraceSpan[], depth: number) => {
      for (const n of nodes) {
        out.push({ span: n, depth });
        if (n.children && n.children.length > 0) {
          walk(n.children, depth + 1);
        }
      }
    };
    walk(trace.tree, 0);
    return out;
  }
  const spans = trace.spans ?? [];
  const depthMap = new Map<string, number>();
  return spans.map((s) => {
    const d = s.parent_id ? (depthMap.get(s.parent_id) ?? 0) + 1 : 0;
    depthMap.set(s.span_id, d);
    return { span: s, depth: d };
  });
}

export function GovernanceRail({
  trace,
  lastTraceId,
  lastCacheStatus,
  traceLoading,
  routing,
  usage,
  auditVerify,
  verifying,
  onVerifyAudit,
  onRefreshTelemetry,
}: GovernanceRailProps) {
  const flatSpans = trace ? flattenTrace(trace) : [];
  const totalMs = Math.max(trace?.duration_ms ?? 1, 1);

  const budgetMax = routing?.token_budget ?? 0;
  const tokensUsed = routing?.tokens_used ?? 0;
  const budgetPct =
    budgetMax > 0 ? Math.min(100, Math.round((tokensUsed / budgetMax) * 100)) : 0;

  return (
    <aside aria-label="Governance telemetry" className="flex h-full w-full flex-col gap-4 border-l border-[var(--line)] bg-[var(--rail)] p-4 xl:w-[340px] xl:shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="eyebrow">Governance telemetry</span>
        <button
          type="button"
          onClick={onRefreshTelemetry}
          className="inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-[11px] text-[var(--ink-2)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Sync</span>
        </button>
      </div>

      {/* 1. Tamper-Evident Audit Chain Status */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {auditVerify?.valid === false ? (
              <ShieldAlert className="h-4 w-4 text-[var(--danger)]" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            )}
            <h3 className="text-xs font-semibold text-[var(--ink)]">
              Audit Hash Chain
            </h3>
          </div>
          {auditVerify && (
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                auditVerify.valid
                  ? "border border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)]"
                  : "border border-rose-500/30 bg-rose-500/10 text-[var(--danger)]"
              }`}
            >
              {auditVerify.valid ? "SHA-256 Valid" : "TAMPERED"}
            </span>
          )}
        </div>
        <div className="mb-3 flex items-center justify-between text-[11px] text-[var(--muted)]">
          <span>Verified entries</span>
          <span className="font-mono text-[var(--ink)]">
            {auditVerify?.checked ?? auditVerify?.entries ?? "—"}
          </span>
        </div>
        {auditVerify?.head_hash && (
          <div className="mb-3 rounded border border-[var(--line)] bg-[var(--surface-2)] px-2 py-1 font-mono text-[10px] text-[var(--muted)]">
            head: <span className="text-[var(--ink-2)]">{auditVerify.head_hash.slice(0, 18)}…</span>
          </div>
        )}
        <button
          type="button"
          onClick={onVerifyAudit}
          disabled={verifying}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)] disabled:opacity-50"
        >
          {verifying ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
          <span>{verifying ? "Verifying SHA-256…" : "Verify Chain"}</span>
        </button>
      </div>

      {/* 2. Model Router & Budget */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-xs font-semibold text-[var(--ink)]">
              Model Router &amp; Budget
            </h3>
          </div>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {routing ? `${routing.cooldown_seconds}s cd` : "—"}
          </span>
        </div>

        {/* Provider Chain */}
        <div className="space-y-1.5">
          {routing?.chain && routing.chain.length > 0 ? (
            routing.chain.map((name, idx) => {
              const h = routing.health?.[name];
              const inCooldown = Boolean(h?.in_cooldown);
              const bucket = usage?.providers?.[name];
              return (
                <div
                  key={`${name}-${idx}`}
                  className="flex items-center justify-between rounded border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        inCooldown ? "bg-amber-400" : "bg-emerald-400"
                      }`}
                    />
                    <span className="font-mono font-medium text-[var(--ink)]">
                      {name}
                    </span>
                    {idx === 0 && (
                      <span className="rounded bg-[var(--surface-2)] px-1 py-0 text-[9px] uppercase text-[var(--muted)]">
                        primary
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--muted)]">
                    {inCooldown ? (
                      <span className="inline-flex items-center gap-0.5 text-[var(--warning)]">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        cooldown
                      </span>
                    ) : (
                      <span>{bucket?.total_tokens ?? 0} tok</span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <p className="rounded-md border border-dashed border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2 text-[11px] text-[var(--muted)]">
              No routing telemetry yet. It appears after the first request.
            </p>
          )}
        </div>

        {/* Budget Bar */}
        <div className="mt-3 border-t border-[var(--line)] pt-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-[var(--muted)]">Tokens used</span>
            <span className="font-mono text-[var(--ink)]">
              {tokensUsed.toLocaleString()}
              {budgetMax > 0 ? ` / ${budgetMax.toLocaleString()}` : " (unlimited)"}
            </span>
          </div>
          {budgetMax > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className={`h-full rounded-full transition-all ${
                  budgetPct > 85
                    ? "bg-rose-500"
                    : budgetPct > 65
                      ? "bg-amber-400"
                      : "bg-emerald-400"
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 3. Live Trace Waterfall */}
      <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-xs font-semibold text-[var(--ink)]">
              Live Trace Waterfall
            </h3>
          </div>
          {lastCacheStatus && (
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                lastCacheStatus === "HIT"
                  ? "border border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)]"
                  : "border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-2)]"
              }`}
            >
              cache {lastCacheStatus}
            </span>
          )}
        </div>

        {lastTraceId ? (
          <div className="mb-2 flex items-center justify-between rounded border border-[var(--line)] bg-[var(--surface-2)] px-2 py-1 font-mono text-[10px] text-[var(--muted)]">
            <span className="truncate pr-2" title={lastTraceId}>
              id: {lastTraceId}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[var(--ink-2)]">
              <Clock className="h-2.5 w-2.5" />
              {trace ? `${Math.round(trace.duration_ms)} ms` : "…"}
            </span>
          </div>
        ) : (
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">
            Run a query, research task, voice turn, or governed ticket to
            inspect its nested span waterfall and fallback hops.
          </p>
        )}

        {traceLoading ? (
          <div className="space-y-2 py-2" aria-label="Loading trace spans">
            <div className="skeleton h-3.5 w-3/4" />
            <div className="skeleton h-3.5 w-1/2" />
            <div className="skeleton h-3.5 w-2/3" />
            <p className="pt-1 text-[11px] text-[var(--muted)]">Loading trace spans…</p>
          </div>
        ) : flatSpans.length > 0 ? (
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {flatSpans.map(({ span, depth }) => {
              const widthPct = Math.max(
                4,
                Math.min(100, Math.round((span.duration_ms / totalMs) * 100)),
              );
              const isError = span.status === "error";
              return (
                <div
                  key={span.span_id}
                  style={{ paddingLeft: `${Math.min(depth, 4) * 10}px` }}
                  className="space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`truncate font-mono ${
                        isError ? "text-[var(--danger)]" : "text-[var(--ink-2)]"
                      }`}
                      title={span.name}
                    >
                      {depth > 0 ? "└ " : ""}
                      {span.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">
                      {Math.round(span.duration_ms)} ms
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div
                      className={`h-full rounded-full ${
                        isError
                          ? "bg-rose-500"
                          : depth === 0
                            ? "bg-emerald-500"
                            : "bg-[var(--accent)]"
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
