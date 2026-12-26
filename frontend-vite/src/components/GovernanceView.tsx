import { useEffect, useState, useCallback } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Wrench,
  BarChart3,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Lock,
} from "lucide-react";
import {
  getAudit,
  getEvals,
  getTools,
  verifyAudit,
  type AuditEntry,
  type AuditVerifyResponse,
  type EvalRunSummary,
  type ToolsResponse,
} from "../api";

interface GovernanceViewProps {
  onVerifyChanged: (result: AuditVerifyResponse) => void;
}

export function GovernanceView({ onVerifyChanged }: GovernanceViewProps) {
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditVerify, setAuditVerify] = useState<AuditVerifyResponse | null>(null);
  const [toolsData, setToolsData] = useState<ToolsResponse | null>(null);
  const [evalRuns, setEvalRuns] = useState<EvalRunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [auditRes, verifyRes, toolsRes, evalsRes] = await Promise.all([
        getAudit(50),
        verifyAudit(),
        getTools(),
        getEvals(),
      ]);
      setAuditEntries(auditRes.data.entries);
      setAuditTotal(auditRes.data.total);
      setAuditVerify(verifyRes.data);
      onVerifyChanged(verifyRes.data);
      setToolsData(toolsRes.data);
      setEvalRuns(evalsRes.data.runs);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [onVerifyChanged]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">Workspace / Governance</p>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            Governance, Tools &amp; Evals
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Tamper-evident SHA-256 audit ledger, scoped tool allowlists, and CI
            regression gates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh All</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-[var(--danger-line)] bg-[var(--danger-soft)] p-3 text-xs font-medium text-[var(--danger)]">
          Could not load governance data: {error}
        </div>
      )}

      {loading && auditEntries.length === 0 && (
        <div className="space-y-2" aria-label="Loading governance data">
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-24 w-full" />
          <p className="text-[11px] text-[var(--muted)]">Loading audit ledger, tools, and evals…</p>
        </div>
      )}

      {/* 1. SHA-256 Audit Ledger */}
      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            {auditVerify?.valid === false ? (
              <ShieldAlert className="h-4 w-4 text-[var(--danger)]" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            )}
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              SHA-256 Audit Ledger
            </h2>
            <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
              {auditTotal} total
            </span>
          </div>
          {auditVerify && (
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                auditVerify.valid
                  ? "border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)]"
                  : "border-rose-500/30 bg-rose-500/10 text-[var(--danger)]"
              }`}
            >
              {auditVerify.valid ? "Chain Integrity Valid" : "Chain Broken"}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--line)] bg-[var(--surface-2)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Agent</th>
                <th className="px-4 py-2.5">Event</th>
                <th className="px-4 py-2.5">Decision</th>
                <th className="px-4 py-2.5">prev_hash</th>
                <th className="px-4 py-2.5">entry_hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {auditEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[var(--muted)]">
                    No audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditEntries.slice(0, 25).map((entry, i) => (
                  <tr key={entry.entry_hash ?? i} className="hover:bg-[var(--surface-2)]">
                    <td className="px-4 py-2 font-mono text-[var(--ink)]">
                      {entry.actor}
                    </td>
                    <td className="px-4 py-2 font-mono text-[var(--muted)]">
                      {entry.agent}
                    </td>
                    <td className="px-4 py-2 text-[var(--ink-2)]">{entry.event_type}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          entry.decision === "allow" || entry.decision === "acted"
                            ? "bg-[var(--success-soft)] text-[var(--success)]"
                            : entry.decision === "deny" || entry.decision === "blocked"
                              ? "bg-rose-500/15 text-[var(--danger)]"
                              : "bg-[var(--surface-2)] text-[var(--ink-2)]"
                        }`}
                      >
                        {entry.decision}
                      </span>
                    </td>
                    <td className="px-4 py-2 font-mono text-[10px] text-[var(--muted)]">
                      {entry.prev_hash ? entry.prev_hash.slice(0, 12) : "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[10px] text-[var(--accent)]">
                      {entry.entry_hash ? entry.entry_hash.slice(0, 12) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Scoped Tool Policy Matrix */}
      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[var(--line)] px-4 py-3">
          <Wrench className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Scoped Tool Policy Matrix
          </h2>
        </div>

        <div className="grid gap-4 p-4 lg:grid-cols-2">
          {/* Tools list */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Registered Tools
            </h3>
            {toolsData?.tools.map((tool) => (
              <div
                key={tool.name}
                className="flex items-start justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-medium text-[var(--ink)]">
                      {tool.name}
                    </span>
                    {tool.mutating ? (
                      <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0 font-mono text-[10px] text-[var(--warning)]">
                        mutating
                      </span>
                    ) : (
                      <span className="rounded border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0 font-mono text-[10px] text-[var(--muted)]">
                        read-only
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                    {tool.description}
                  </p>
                </div>
              </div>
            )) ?? <p className="text-xs text-[var(--muted)]">Loading tools…</p>}
          </div>

          {/* Per-agent allowlists */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Per-Agent Allowlists
            </h3>
            {toolsData &&
              Object.entries(toolsData.policies).map(([agentName, allowlist]) => (
                <div
                  key={agentName}
                  className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5"
                >
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
                    <Lock className="h-3 w-3 text-[var(--accent)]" />
                    <span className="font-mono">{agentName}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {allowlist.length > 0 ? (
                      allowlist.map((t) => (
                        <span
                          key={t}
                          className="rounded border border-[var(--accent-line)] bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]"
                        >
                          {t}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-[var(--muted)]">no tools</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* 3. Eval Regression Panel */}
      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Eval Regression Gates
            </h2>
          </div>
          <a
            href="/evals/dashboard"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span>Open /evals/dashboard</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--line)] bg-[var(--surface-2)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
              <tr>
                <th className="px-4 py-2.5">Run ID</th>
                <th className="px-4 py-2.5">Provider</th>
                <th className="px-4 py-2.5">recall@5</th>
                <th className="px-4 py-2.5">MRR</th>
                <th className="px-4 py-2.5">Faithfulness</th>
                <th className="px-4 py-2.5">Latency</th>
                <th className="px-4 py-2.5">CI Gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {evalRuns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-[var(--muted)]">
                    No saved eval runs yet. Run{" "}
                    <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-2)]">
                      python -m evals.run --save
                    </code>{" "}
                    to populate this table.
                  </td>
                </tr>
              ) : (
                evalRuns.map((run) => (
                  <tr key={run.run_id} className="hover:bg-[var(--surface-2)]">
                    <td className="px-4 py-2 font-mono text-[11px] text-[var(--ink)]">
                      {run.run_id}
                    </td>
                    <td className="px-4 py-2 font-mono text-[var(--muted)]">
                      {run.provider ?? "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[var(--ink)]">
                      {run["recall@5"] != null ? run["recall@5"].toFixed(3) : "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[var(--ink)]">
                      {run.mrr != null ? run.mrr.toFixed(3) : "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[var(--ink)]">
                      {run.faithfulness_keywords != null
                        ? run.faithfulness_keywords.toFixed(3)
                        : "—"}
                    </td>
                    <td className="px-4 py-2 font-mono text-[var(--muted)]">
                      {run.avg_latency_ms != null ? `${run.avg_latency_ms} ms` : "—"}
                    </td>
                    <td className="px-4 py-2">
                      {run.gate_pass ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--success-line)] bg-[var(--success-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--success)]">
                          <CheckCircle2 className="h-3 w-3" />
                          PASS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--danger)]">
                          <XCircle className="h-3 w-3" />
                          FAIL
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
