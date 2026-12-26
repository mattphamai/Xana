// Typed client for the Inorah Enterprise AI Governance & Command Center API.
// Every function calls real backend endpoints in app/main.py — zero mock data.

const API_BASE: string =
  import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE ?? "";

export interface ApiEnvelope<T> {
  data: T;
  traceId: string | null;
  cacheStatus: string | null;
}

export interface HealthResponse {
  status: string;
  chunks: number;
  provider: string;
  auth_enabled: boolean;
  cache: { entries: number; hits?: number; misses?: number; disabled?: boolean };
  search_cache?: { entries: number; hits?: number; misses?: number; disabled?: boolean };
  tracing: { enabled: boolean; stored: number; langfuse: boolean };
}

export interface PackSummary {
  name: string;
  title: string;
  domain: string;
  description: string;
  chunks: number;
  min_cosine: number;
  categories: string[];
  action_tool: string;
  loaded: boolean;
}

export interface Citation {
  source: string;
  chunk_id: string;
  snippet: string;
  cosine?: number;
  score?: number;
}

export interface AskResponse {
  pack?: string;
  domain?: string;
  question: string;
  answer: string;
  refused: boolean;
  citations: Citation[];
  provider: string | null;
  latency_ms: number | null;
}

export interface SubQuestionResult {
  question: string;
  status: string;
  sources: string[];
  answer?: string;
  snippet?: string;
  gap_reason?: string;
}

export interface ResearchResponse {
  question: string;
  pack: string | null;
  status: string;
  refused: boolean;
  answer: string;
  provider: string | null;
  latency_ms: number | null;
  subquestions: SubQuestionResult[];
  gaps: string[];
  citations: Citation[];
}

export interface VoiceAskResponse {
  pack: string | null;
  transcript: string;
  stt_provider: string | null;
  answer: string;
  spoken_answer: string;
  refused: boolean;
  provider: string | null;
  latency_ms: number | null;
  citations: Citation[];
  audio_wav_base64: string | null;
  audio_meta: Record<string, unknown> | null;
}

export interface TicketResponse {
  pack?: string;
  domain?: string;
  ticket: { title: string; body: string };
  category: string;
  priority: string;
  draft: string;
  sources: string[];
  status: "awaiting_approval" | "acted" | "no_evidence" | string;
  action: Record<string, unknown> | null;
  steps: string[];
}

export interface ComplianceReport {
  passed: boolean;
  reasons?: string[];
  checks?: Record<string, unknown>;
  sources_count?: number;
  gaps_count?: number;
  [key: string]: unknown;
}

export interface AgentHandoff {
  agent: string;
  role?: string;
  status: string;
  summary?: string;
  output?: Record<string, unknown>;
  sources?: string[];
  latency_ms?: number;
  [key: string]: unknown;
}

export interface MultiAgentResponse {
  pack: string | null;
  ticket: { title: string; body: string };
  category: string;
  priority: string;
  status: string;
  draft: string;
  sources: string[];
  gaps: string[];
  compliance: ComplianceReport;
  handoffs: AgentHandoff[];
  action: Record<string, unknown> | null;
}

export interface TraceSpan {
  span_id: string;
  parent_id?: string | null;
  name: string;
  start_ms?: number;
  end_ms?: number;
  duration_ms: number;
  status?: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  children?: TraceSpan[];
}

export interface TraceDetail {
  trace_id: string;
  name: string;
  status: string;
  duration_ms: number;
  started_at?: string;
  metadata?: Record<string, unknown>;
  spans?: TraceSpan[];
  tree?: TraceSpan[];
}

export interface RoutingResponse {
  chain: string[];
  health: Record<
    string,
    {
      failures?: number;
      cooldown_until?: number | null;
      in_cooldown?: boolean;
      last_error?: string;
    }
  >;
  token_budget: number;
  tokens_used: number;
  cooldown_seconds: number;
}

export interface UsageProviderBucket {
  requests: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  errors?: number;
}

export interface UsageResponse {
  providers: Record<string, UsageProviderBucket>;
  total_requests?: number;
  total_tokens?: number;
}

export interface AuditEntry {
  seq?: number;
  timestamp?: string;
  actor: string;
  agent: string;
  event_type: string;
  decision: string;
  detail?: Record<string, unknown>;
  tool?: string | null;
  prev_hash?: string;
  entry_hash?: string;
}

export interface AuditListResponse {
  entries: AuditEntry[];
  total: number;
}

export interface AuditVerifyResponse {
  valid: boolean;
  checked?: number;
  entries?: number;
  broken_at?: number | null;
  reason?: string | null;
  head_hash?: string | null;
}

export interface ToolSpec {
  name: string;
  description: string;
  mutating: boolean;
  requires_approval?: boolean;
  domain?: string;
}

export interface ToolsResponse {
  tools: ToolSpec[];
  policies: Record<string, string[]>;
}

export interface EvalRunSummary {
  run_id: string;
  saved_at: string;
  provider: string | null;
  judge_provider: string | null;
  golden: string | null;
  kb: string | null;
  n: number | null;
  "recall@5": number | null;
  mrr: number | null;
  faithfulness_keywords: number | null;
  judge_faithfulness: number | null;
  avg_latency_ms: number | null;
  gate_pass: boolean;
  failures: number;
}

export interface EvalsListResponse {
  runs: EvalRunSummary[];
}

export interface IngestResponse {
  documents: number;
  chunks: number;
  total_chunks: number;
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
): Promise<ApiEnvelope<T>> {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const traceId = res.headers.get("X-Trace-Id");
  const cacheStatus = res.headers.get("X-Cache");
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const json = (await res.json()) as { detail?: string };
      if (json?.detail) detail = json.detail;
    } catch {
      // keep HTTP status text
    }
    throw new Error(`${path}: ${detail}`);
  }
  const data = (await res.json()) as T;
  return { data, traceId, cacheStatus };
}

export const getHealth = () => request<HealthResponse>("GET", "/health");
export const getPacks = () => request<{ packs: PackSummary[] }>("GET", "/packs");
export const getRouting = () => request<RoutingResponse>("GET", "/routing");
export const getUsage = () => request<UsageResponse>("GET", "/usage");
export const getTrace = (traceId: string) =>
  request<TraceDetail>("GET", `/traces/${encodeURIComponent(traceId)}`);
export const getTools = () => request<ToolsResponse>("GET", "/tools");
export const getEvals = () => request<EvalsListResponse>("GET", "/evals");
export const getAudit = (limit = 100) =>
  request<AuditListResponse>("GET", `/audit?limit=${limit}`);
export const verifyAudit = () =>
  request<AuditVerifyResponse>("GET", "/audit/verify");

export const ingestSamplePack = (directory = "data/sample_kb") =>
  request<IngestResponse>("POST", "/ingest", { directory });

export const askPack = (pack: string, question: string, top_k = 5) =>
  request<AskResponse>("POST", `/packs/${encodeURIComponent(pack)}/ask`, {
    question,
    top_k,
  });

export const runResearch = (
  question: string,
  pack: string | null,
  max_subquestions = 4,
) =>
  request<ResearchResponse>("POST", "/agent/research", {
    question,
    pack,
    max_subquestions,
    planner: "rules",
    actor: "command-center",
  });

export const voiceAsk = (
  transcript: string,
  pack: string | null,
  synthesize_audio = true,
) =>
  request<VoiceAskResponse>("POST", "/voice/ask", {
    transcript,
    pack,
    top_k: 5,
    synthesize_audio,
    actor: "command-center",
  });

export const submitPackTicket = (
  pack: string,
  title: string,
  body: string,
  approve: boolean,
) =>
  request<TicketResponse>("POST", `/packs/${encodeURIComponent(pack)}/tickets`, {
    title,
    body,
    approve,
    actor: "command-center",
  });

export const runMultiAgent = (
  title: string,
  body: string,
  pack: string | null,
  approve: boolean,
  strict_complete = false,
) =>
  request<MultiAgentResponse>("POST", "/agent/multi", {
    title,
    body,
    pack,
    approve,
    strict_complete,
    actor: "command-center",
  });
