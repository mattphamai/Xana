import { useState } from "react";
import type { FormEvent } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  GitBranch,
  UserCheck,
  CheckCircle2,
  XCircle,
  Play,
  RefreshCw,
  AlertTriangle,
  FileText,
  ArrowRight,
} from "lucide-react";
import {
  runMultiAgent,
  submitPackTicket,
  type MultiAgentResponse,
  type TicketResponse,
} from "../api";
import { getPackMeta } from "../packMeta";

type WorkflowMode = "multi" | "single";

interface OperationsViewProps {
  activePack: string;
  onTraceCaptured: (traceId: string | null, cacheStatus: string | null) => void;
}

const DEFAULT_STAGES = [
  { key: "triage", label: "Triage Specialist" },
  { key: "research", label: "Research Specialist" },
  { key: "compliance", label: "Compliance Reviewer" },
  { key: "action", label: "Action Executor" },
];

export function OperationsView({
  activePack,
  onTraceCaptured,
}: OperationsViewProps) {
  const [workflow, setWorkflow] = useState<WorkflowMode>("multi");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [approve, setApprove] = useState(false);
  const [strictComplete, setStrictComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [singleResult, setSingleResult] = useState<TicketResponse | null>(null);
  const [multiResult, setMultiResult] = useState<MultiAgentResponse | null>(null);

  const meta = getPackMeta(activePack);

  async function execute(t: string, b: string) {
    if (!t.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (workflow === "single") {
        const env = await submitPackTicket(activePack, t.trim(), b.trim(), approve);
        onTraceCaptured(env.traceId, env.cacheStatus);
        setSingleResult(env.data);
        setMultiResult(null);
      } else {
        const env = await runMultiAgent(
          t.trim(),
          b.trim(),
          activePack,
          approve,
          strictComplete,
        );
        onTraceCaptured(env.traceId, env.cacheStatus);
        setMultiResult(env.data);
        setSingleResult(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void execute(title, body);
  }

  const isVetoed =
    multiResult !== null &&
    (multiResult.status === "blocked_by_compliance" ||
      multiResult.compliance?.passed === false);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* Header + Workflow Toggle */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">Workspace / Operations</p>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            Governed Operations
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Separation of duties with compliance veto and explicit human approval
            gate for <span className="font-medium text-[var(--accent)]">{meta.shortLabel}</span>.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-1">
          <button
            type="button"
            onClick={() => setWorkflow("multi")}
            aria-pressed={workflow === "multi"}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              workflow === "multi"
                ? "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <GitBranch
              className={`h-3.5 w-3.5 ${workflow === "multi" ? "text-[var(--accent)]" : ""}`}
            />
            <span>4-Specialist Multi-Agent</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkflow("single")}
            aria-pressed={workflow === "single"}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              workflow === "single"
                ? "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <ShieldCheck
              className={`h-3.5 w-3.5 ${workflow === "single" ? "text-[var(--accent)]" : ""}`}
            />
            <span>Single Pack Agent</span>
          </button>
        </div>
      </div>

      {/* Incident Composer */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-[var(--muted)]">Sample incidents:</span>
          {meta.incidents.map((inc) => (
            <button
              key={inc.label}
              type="button"
              onClick={() => {
                setTitle(inc.title);
                setBody(inc.body);
              }}
              className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-2)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
            >
              {inc.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident / ticket title"
            aria-label="Ticket title"
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Incident details, customer message, or escalation context…"
            aria-label="Ticket details"
            rows={3}
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
          />

          {/* Explicit Human Approval Gate */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={approve}
                  onChange={(e) => setApprove(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--line)] bg-[var(--surface-2)] accent-[#1D4ED8]"
                />
                <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="font-medium">Human Approval Gate</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                    approve
                      ? "border border-amber-500/40 bg-amber-500/15 text-[var(--warning)]"
                      : "border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]"
                  }`}
                >
                  {approve ? "approve=true (EXECUTE)" : "approve=false (DRY-RUN DRAFT)"}
                </span>
              </label>

              {workflow === "multi" && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={strictComplete}
                    onChange={(e) => setStrictComplete(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#1D4ED8]"
                  />
                  <span>Strict completeness veto</span>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={busy || !title.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {busy ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{workflow === "multi" ? "Run 4-Stage Pipeline" : "Process Ticket"}</span>
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-[var(--danger)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" />
          <span>{error}</span>
        </div>
      )}

      {!multiResult && !singleResult && !error && (
        <div className="rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface)] px-6 py-8 text-center">
          <p className="text-sm font-medium text-[var(--ink-2)]">No pipeline run yet</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--muted)]">
            Pick a sample incident above or write your own, leave the approval
            gate off for a dry-run draft, then run the pipeline. Stage results,
            compliance vetoes, and the draft appear here.
          </p>
        </div>
      )}

      {/* Multi-Agent 4-Stage Pipeline View */}
      {multiResult && (
        <div className="space-y-4">
          {/* Compliance Veto Callout */}
          {isVetoed && (
            <div className="flex items-start gap-3 rounded-lg border border-rose-500/50 bg-rose-500/12 p-4 text-[var(--danger)]">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger)]" />
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--danger)]">
                  Compliance Veto — Action Blocked
                </h2>
                <p className="mt-1 text-xs text-[var(--danger)]">
                  {(multiResult.compliance?.reasons ?? []).join(" · ") ||
                    "Compliance Reviewer blocked downstream tool execution."}
                </p>
              </div>
            </div>
          )}

          {/* 4-Stage Stepper */}
          <div className="grid gap-3 md:grid-cols-4">
            {DEFAULT_STAGES.map((stage, idx) => {
              const handoff =
                multiResult.handoffs.find((h) =>
                  h.agent.toLowerCase().includes(stage.key),
                ) ?? multiResult.handoffs[idx];
              const status = handoff?.status ?? "pending";
              const blocked =
                status.includes("block") ||
                status.includes("veto") ||
                status.includes("fail") ||
                status.includes("reject");
              const passed =
                status.includes("ok") ||
                status.includes("pass") ||
                status.includes("act") ||
                status.includes("complete") ||
                status.includes("done");
              return (
                <div
                  key={stage.key}
                  className={`relative rounded-lg border p-3.5 ${
                    blocked
                      ? "border-rose-500/40 bg-rose-500/10"
                      : passed
                        ? "border-[var(--accent-line)] bg-[var(--surface)]"
                        : "border-[var(--line)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-[var(--muted)]">
                      STAGE {idx + 1}
                    </span>
                    {blocked ? (
                      <XCircle className="h-4 w-4 text-[var(--danger)]" />
                    ) : passed ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--muted)]" />
                    )}
                  </div>
                  <h3 className="text-xs font-semibold text-[var(--ink)]">
                    {stage.label}
                  </h3>
                  <span
                    className={`mt-1 inline-block rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      blocked
                        ? "bg-rose-500/20 text-[var(--danger)]"
                        : passed
                          ? "bg-[var(--success-soft)] text-[var(--success)]"
                          : "bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    {status}
                  </span>
                  {handoff?.summary && (
                    <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-[var(--muted)]">
                      {handoff.summary}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Draft & Evidence Summary */}
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                    isVetoed
                      ? "border-rose-500/40 bg-rose-500/15 text-[var(--danger)]"
                      : multiResult.status === "acted"
                        ? "border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)]"
                        : "border-amber-500/40 bg-amber-500/15 text-[var(--warning)]"
                  }`}
                >
                  {multiResult.status}
                </span>
                <span className="text-xs text-[var(--ink-2)]">
                  {multiResult.category} · priority{" "}
                  <span className="font-mono">{multiResult.priority}</span>
                </span>
              </div>
              {multiResult.sources.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {multiResult.sources.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-2)]"
                    >
                      <FileText className="h-2.5 w-2.5 text-[var(--accent)]" />
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
              {multiResult.draft}
            </p>
            {multiResult.action && (
              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3">
                <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Action Payload
                </h4>
                <pre className="overflow-x-auto font-mono text-[11px] text-[var(--ink-2)]">
                  {JSON.stringify(multiResult.action, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Single Pack Agent Result */}
      {singleResult && (
        <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                  singleResult.status === "acted"
                    ? "border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)]"
                    : singleResult.status === "no_evidence"
                      ? "border-rose-500/40 bg-rose-500/15 text-[var(--danger)]"
                      : "border-amber-500/40 bg-amber-500/15 text-[var(--warning)]"
                }`}
              >
                {singleResult.status}
              </span>
              <span className="text-xs text-[var(--ink-2)]">
                {singleResult.category} · priority{" "}
                <span className="font-mono">{singleResult.priority}</span>
              </span>
            </div>
            {singleResult.sources.length > 0 && (
              <span className="font-mono text-[11px] text-[var(--muted)]">
                {singleResult.sources.join(", ")}
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
            {singleResult.draft}
          </p>
          {singleResult.steps.length > 0 && (
            <ol className="list-inside list-decimal space-y-1 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3 font-mono text-[11px] text-[var(--muted)]">
              {singleResult.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          )}
          {singleResult.action && (
            <pre className="overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3 font-mono text-[11px] text-[var(--ink-2)]">
              {JSON.stringify(singleResult.action, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
