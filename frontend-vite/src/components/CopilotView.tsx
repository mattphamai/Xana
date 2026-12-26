import { useState, useRef } from "react";
import type { FormEvent } from "react";
import {
  Search,
  Sparkles,
  Mic,
  AlertTriangle,
  FileText,
  Send,
  Volume2,
  CheckCircle2,
  RefreshCw,
  HelpCircle,
} from "lucide-react";
import {
  askPack,
  runResearch,
  voiceAsk,
  type ApiEnvelope,
  type AskResponse,
  type Citation,
  type ResearchResponse,
  type VoiceAskResponse,
} from "../api";
import { getPackMeta } from "../packMeta";

type CopilotMode = "ask" | "research" | "voice";

interface CopilotViewProps {
  activePack: string;
  onTraceCaptured: (traceId: string | null, cacheStatus: string | null) => void;
}

interface CopilotEntry {
  id: string;
  mode: CopilotMode;
  pack: string;
  question: string;
  ask?: AskResponse;
  research?: ResearchResponse;
  voice?: VoiceAskResponse;
  error?: string;
}

function CitationChip({
  index,
  citation,
  selected,
  onClick,
}: {
  index: number;
  citation: Citation;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={`Inspect citation ${index + 1}: ${citation.source}`}
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] transition ${
        selected
          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)]"
          : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink-2)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
      }`}
    >
      <span className="text-[var(--accent)]">[{index + 1}]</span>
      <span className="max-w-[160px] truncate">{citation.source}</span>
      {typeof citation.cosine === "number" && (
        <span className="text-[10px] text-[var(--muted)]">
          {citation.cosine.toFixed(2)}
        </span>
      )}
    </button>
  );
}

export function CopilotView({ activePack, onTraceCaptured }: CopilotViewProps) {
  const [mode, setMode] = useState<CopilotMode>("ask");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState<CopilotEntry[]>([]);
  const [selectedCitation, setSelectedCitation] = useState<{
    entryId: string;
    index: number;
  } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const meta = getPackMeta(activePack);

  async function submitQuestion(raw: string) {
    const question = raw.trim();
    if (!question || busy) return;
    setInput("");
    setBusy(true);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      if (mode === "ask") {
        const env: ApiEnvelope<AskResponse> = await askPack(activePack, question);
        onTraceCaptured(env.traceId, env.cacheStatus);
        setEntries((prev) => [
          { id, mode, pack: activePack, question, ask: env.data },
          ...prev,
        ]);
        if (env.data.citations.length > 0) {
          setSelectedCitation({ entryId: id, index: 0 });
        }
      } else if (mode === "research") {
        const env: ApiEnvelope<ResearchResponse> = await runResearch(
          question,
          activePack,
        );
        onTraceCaptured(env.traceId, env.cacheStatus);
        setEntries((prev) => [
          { id, mode, pack: activePack, question, research: env.data },
          ...prev,
        ]);
        if (env.data.citations.length > 0) {
          setSelectedCitation({ entryId: id, index: 0 });
        }
      } else {
        const env: ApiEnvelope<VoiceAskResponse> = await voiceAsk(
          question,
          activePack,
          true,
        );
        onTraceCaptured(env.traceId, env.cacheStatus);
        setEntries((prev) => [
          { id, mode, pack: activePack, question, voice: env.data },
          ...prev,
        ]);
        if (env.data.citations.length > 0) {
          setSelectedCitation({ entryId: id, index: 0 });
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setEntries((prev) => [
        { id, mode, pack: activePack, question, error: msg },
        ...prev,
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(input);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      {/* Section Header + Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">Workspace / Copilot</p>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
            Citation Copilot
          </h1>
          <p className="text-xs text-[var(--muted)]">
            Scoped to{" "}
            <span className="font-medium text-[var(--accent)]">{meta.shortLabel}</span>{" "}
            — grounded RAG with automatic refusal below similarity floor.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-1">
          {(
            [
              { id: "ask", label: "Grounded Ask", icon: Search },
              { id: "research", label: "Deep Research", icon: Sparkles },
              { id: "voice", label: "Voice Ask", icon: Mic },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-[var(--accent)]" : ""}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt Composer Card */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 shadow-sm">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === "ask"
                  ? `Ask a grounded question against ${meta.shortLabel} policy docs…`
                  : mode === "research"
                    ? "Ask a multi-part question to decompose and synthesize with gap tracking…"
                    : "Enter a spoken transcript to synthesize a 16 kHz WAV voice response…"
              }
              aria-label="Question"
              className="flex-1 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent-ring)]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{mode === "ask" ? "Ask" : mode === "research" ? "Research" : "Speak"}</span>
            </button>
          </div>

          {/* 3 Sample Questions per Domain Pack */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-[11px] text-[var(--muted)]">Try:</span>
            {meta.questions.map((sq) => (
              <button
                key={sq.label}
                type="button"
                disabled={busy}
                onClick={() => void submitQuestion(sq.question)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition disabled:opacity-50 ${
                  sq.outOfScope
                    ? "border-amber-500/30 bg-amber-500/10 text-[var(--warning)] hover:bg-amber-500/20"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                }`}
              >
                {sq.outOfScope && <AlertTriangle className="h-3 w-3" />}
                <span>{sq.label}</span>
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* Results Feed */}
      <div className="space-y-4">
        {busy && (
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5" aria-label="Waiting for answer">
            <div className="skeleton mb-3 h-4 w-1/3" />
            <div className="skeleton mb-2 h-3.5 w-full" />
            <div className="skeleton h-3.5 w-2/3" />
            <p className="mt-3 text-[11px] text-[var(--muted)]">Retrieving evidence and composing a grounded answer…</p>
          </div>
        )}
        {entries.length === 0 && !busy && (
          <div className="rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface-2)] px-6 py-10 text-center">
            <FileText className="mx-auto mb-2.5 h-6 w-6 text-[var(--muted)]" />
            <p className="text-sm font-medium text-[var(--ink-2)]">
              No queries run yet in this session
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Pick one of the sample prompts above — try the amber{" "}
              <span className="text-[var(--warning)]">Out-of-scope test</span> to see
              hallucination refusal live.
            </p>
          </div>
        )}

        {entries.map((entry) => {
          const payload = entry.ask ?? entry.research ?? entry.voice;
          const citations = payload?.citations ?? [];
          const activeIdx =
            selectedCitation?.entryId === entry.id ? selectedCitation.index : null;
          const activeCit = activeIdx !== null ? citations[activeIdx] : null;

          return (
            <article
              key={entry.id}
              className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5"
            >
              {/* Meta header */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ink-2)]">
                    {entry.mode}
                  </span>
                  <span className="rounded border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                    {entry.pack}
                  </span>
                  <h2 className="text-sm font-medium text-[var(--ink)]">
                    {entry.question}
                  </h2>
                </div>
                {payload && (
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                    <span>{payload.provider ?? "—"}</span>
                    {payload.latency_ms != null && (
                      <span className="text-[var(--muted)]">· {payload.latency_ms} ms</span>
                    )}
                  </div>
                )}
              </div>

              {entry.error ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-[var(--danger)]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]" />
                  <span>{entry.error}</span>
                </div>
              ) : payload ? (
                <div className="space-y-4">
                  {/* Unmistakable Amber Evidence Refusal Banner */}
                  {payload.refused && (
                    <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/12 p-3.5 text-[var(--warning)]">
                      <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--warning)]" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--warning)]">
                          Refused — insufficient policy evidence
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--warning)]">
                          Retrieved chunks scored below the pack similarity floor.
                          Inorah declined to synthesize an ungrounded answer.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Main Answer */}
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                    {payload.answer}
                  </div>

                  {/* Voice Audio Player + Spoken Citations */}
                  {entry.voice && (
                    <div className="space-y-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
                          <Volume2 className="h-3.5 w-3.5" />
                          16 kHz Mono WAV Output
                        </span>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          stt: {entry.voice.stt_provider ?? "transcript"}
                        </span>
                      </div>
                      {entry.voice.audio_wav_base64 && (
                        <audio
                          ref={audioRef}
                          controls
                          className="h-9 w-full"
                          src={`data:audio/wav;base64,${entry.voice.audio_wav_base64}`}
                        />
                      )}
                      {entry.voice.spoken_answer && (
                        <p className="text-xs italic text-[var(--muted)]">
                          Spoken: &ldquo;{entry.voice.spoken_answer}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {/* Deep Research: Decomposed Sub-Questions & Unanswered Gaps */}
                  {entry.research && (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3">
                        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Sub-Questions ({entry.research.subquestions.length})
                        </h3>
                        <ul className="space-y-2">
                          {entry.research.subquestions.map((sq, i) => (
                            <li
                              key={i}
                              className="flex items-start justify-between gap-2 text-xs"
                            >
                              <div className="flex items-start gap-2">
                                {sq.status === "answered" ? (
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                                ) : (
                                  <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
                                )}
                                <span className="text-[var(--ink-2)]">{sq.question}</span>
                              </div>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                  sq.status === "answered"
                                    ? "bg-[var(--success-soft)] text-[var(--success)]"
                                    : "bg-amber-500/10 text-[var(--warning)]"
                                }`}
                              >
                                {sq.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3">
                        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--warning)]">
                          Unanswered Gaps ({entry.research.gaps.length})
                        </h3>
                        {entry.research.gaps.length > 0 ? (
                          <ul className="space-y-1.5 text-xs text-[var(--warning)]">
                            {entry.research.gaps.map((g, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
                                <span>{g}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs font-medium text-[var(--success)]">
                            All sub-questions backed by policy evidence.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Clickable Citations */}
                  {citations.length > 0 && (
                    <div className="space-y-2 border-t border-[var(--line)] pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[11px] font-medium text-[var(--muted)]">
                          Citations:
                        </span>
                        {citations.map((c, j) => (
                          <CitationChip
                            key={`${c.chunk_id}-${j}`}
                            index={j}
                            citation={c}
                            selected={activeIdx === j}
                            onClick={() =>
                              setSelectedCitation({ entryId: entry.id, index: j })
                            }
                          />
                        ))}
                      </div>
                      {activeCit && (
                        <div className="rounded-lg border border-[var(--accent-line)] bg-[var(--surface-2)] p-3 text-xs">
                          <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                            <span className="font-medium text-[var(--accent)]">
                              [{activeIdx! + 1}] {activeCit.source}
                            </span>
                            <span className="text-[var(--muted)]">
                              chunk: {activeCit.chunk_id}
                              {typeof activeCit.cosine === "number"
                                ? ` · cosine ${activeCit.cosine.toFixed(4)}`
                                : ""}
                            </span>
                          </div>
                          <p className="leading-relaxed text-[var(--ink-2)]">
                            {activeCit.snippet}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
