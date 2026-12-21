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
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] transition ${
        selected
          ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-200"
          : "border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-600 hover:text-white"
      }`}
    >
      <span className="text-emerald-400">[{index + 1}]</span>
      <span className="max-w-[160px] truncate">{citation.source}</span>
      {typeof citation.cosine === "number" && (
        <span className="text-[10px] text-slate-400">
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
          <h1 className="text-lg font-semibold tracking-tight text-slate-100">
            Citation Copilot
          </h1>
          <p className="text-xs text-slate-400">
            Scoped to{" "}
            <span className="font-medium text-emerald-300">{meta.shortLabel}</span>{" "}
            — grounded RAG with automatic refusal below similarity floor.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-800 bg-[#0d1320] p-1">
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
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-slate-800 text-slate-100 shadow-xs"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? "text-emerald-400" : ""}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt Composer Card */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-4 shadow-sm">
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
              className="flex-1 rounded-lg border border-slate-700/80 bg-[#0b0f17] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
            <span className="text-[11px] text-slate-500">Try:</span>
            {meta.questions.map((sq) => (
              <button
                key={sq.label}
                type="button"
                disabled={busy}
                onClick={() => void submitQuestion(sq.question)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition disabled:opacity-50 ${
                  sq.outOfScope
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                    : "border-slate-700/80 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white"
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
        {entries.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#0d1320]/60 px-6 py-10 text-center">
            <FileText className="mx-auto mb-2.5 h-6 w-6 text-slate-600" />
            <p className="text-sm font-medium text-slate-300">
              No queries run yet in this session
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Pick one of the sample prompts above — try the amber{" "}
              <span className="text-amber-300">Out-of-scope test</span> to see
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
              className="rounded-xl border border-slate-800 bg-[#111827] p-5"
            >
              {/* Meta header */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                    {entry.mode}
                  </span>
                  <span className="rounded border border-slate-800 bg-[#0b0f17] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    {entry.pack}
                  </span>
                  <h2 className="text-sm font-medium text-slate-100">
                    {entry.question}
                  </h2>
                </div>
                {payload && (
                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
                    <span>{payload.provider ?? "—"}</span>
                    {payload.latency_ms != null && (
                      <span className="text-slate-500">· {payload.latency_ms} ms</span>
                    )}
                  </div>
                )}
              </div>

              {entry.error ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{entry.error}</span>
                </div>
              ) : payload ? (
                <div className="space-y-4">
                  {/* Unmistakable Amber Evidence Refusal Banner */}
                  {payload.refused && (
                    <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/12 p-3.5 text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-400" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                          Refused — insufficient policy evidence
                        </p>
                        <p className="mt-0.5 text-xs text-amber-200/80">
                          Retrieved chunks scored below the pack similarity floor.
                          Inaor declined to synthesize an ungrounded answer.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Main Answer */}
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                    {payload.answer}
                  </div>

                  {/* Voice Audio Player + Spoken Citations */}
                  {entry.voice && (
                    <div className="space-y-2.5 rounded-lg border border-slate-800 bg-[#0b0f17] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                          <Volume2 className="h-3.5 w-3.5" />
                          16 kHz Mono WAV Output
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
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
                        <p className="text-xs italic text-slate-400">
                          Spoken: &ldquo;{entry.voice.spoken_answer}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {/* Deep Research: Decomposed Sub-Questions & Unanswered Gaps */}
                  {entry.research && (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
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
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                ) : (
                                  <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                                )}
                                <span className="text-slate-300">{sq.question}</span>
                              </div>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                  sq.status === "answered"
                                    ? "bg-emerald-500/10 text-emerald-300"
                                    : "bg-amber-500/10 text-amber-300"
                                }`}
                              >
                                {sq.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-lg border border-slate-800 bg-[#0b0f17] p-3">
                        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-400/90">
                          Unanswered Gaps ({entry.research.gaps.length})
                        </h3>
                        {entry.research.gaps.length > 0 ? (
                          <ul className="space-y-1.5 text-xs text-amber-200/90">
                            {entry.research.gaps.map((g, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                                <span>{g}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-emerald-400/80">
                            All sub-questions backed by policy evidence.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Clickable Citations */}
                  {citations.length > 0 && (
                    <div className="space-y-2 border-t border-slate-800/80 pt-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[11px] font-medium text-slate-500">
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
                        <div className="rounded-lg border border-emerald-500/25 bg-[#0b0f17] p-3 text-xs">
                          <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                            <span className="font-medium text-emerald-300">
                              [{activeIdx! + 1}] {activeCit.source}
                            </span>
                            <span className="text-slate-500">
                              chunk: {activeCit.chunk_id}
                              {typeof activeCit.cosine === "number"
                                ? ` · cosine ${activeCit.cosine.toFixed(4)}`
                                : ""}
                            </span>
                          </div>
                          <p className="leading-relaxed text-slate-300">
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
