import { useEffect, useState } from "react";
import {
  Activity,
  Check,
  Command,
  Copy,
  Database,
  GitBranch,
  Layers,
  MessageSquareText,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  X,
  Zap,
} from "lucide-react";
import type { HealthResponse, PackSummary } from "../api";
import { getPackMeta, PACK_ORDER } from "../packMeta";

export type TopBarView = "copilot" | "operations" | "governance";

const VIEW_TABS: { id: TopBarView; label: string; icon: typeof ShieldCheck }[] = [
  { id: "copilot", label: "Copilot", icon: MessageSquareText },
  { id: "operations", label: "Operations", icon: GitBranch },
  { id: "governance", label: "Governance", icon: ShieldCheck },
];

interface TopBarProps {
  view: TopBarView;
  onSelectView: (view: TopBarView) => void;
  health: HealthResponse | null;
  healthError: string | null;
  packs: PackSummary[];
  activePack: string;
  onSelectPack: (pack: string) => void;
  onIngestSample: () => void;
  ingesting: boolean;
  railOpen: boolean;
  onToggleRail: () => void;
  onOpenCommandPalette: () => void;
}

export function TopBar({
  view,
  onSelectView,
  health,
  healthError,
  packs,
  activePack,
  onSelectPack,
  onIngestSample,
  ingesting,
  railOpen,
  onToggleRail,
  onOpenCommandPalette,
}: TopBarProps) {
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dark, setDark] = useState<boolean>(
    () =>
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("inorah-theme", dark ? "dark" : "light");
    } catch {
      /* storage unavailable */
    }
  }, [dark]);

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
  const currentOrigin =
    typeof window !== "undefined" ? window.location.origin : "";

  function copyOrigin() {
    if (typeof navigator !== "undefined" && navigator.clipboard && currentOrigin) {
      navigator.clipboard.writeText(currentOrigin).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <>
      <header className="safe-top sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="flex items-center justify-between gap-2 px-3.5 pb-2.5 sm:px-5">
          {/* Brand + Live Status */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--accent)] text-white">
                <ShieldCheck className="h-4.5 w-4.5" />
                {isHealthy && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--surface)] bg-emerald-400" />
                )}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-bold tracking-tight text-[var(--ink)]">
                    Inorah
                  </span>
                  <span className="hidden rounded border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] sm:inline">
                    AI Governance
                  </span>
                </div>
                <p className="hidden truncate text-[11px] text-[var(--muted)] xl:block">
                  Enterprise AI Governance, Citation RAG &amp; Approval Gates
                </p>
              </div>
            </div>

            <div className="hidden h-5 w-px bg-[var(--surface-2)] md:block" />

            {/* Live /health Telemetry Pills */}
            {healthError ? (
              <div className="flex items-center gap-1.5 rounded-full border border-[var(--danger-line)] bg-[var(--danger-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--danger)]" role="alert">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                <span>Offline</span>
              </div>
            ) : health ? (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 rounded-full border border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)] px-2.5 py-1 text-[11px] font-semibold" title="Backend health: provider online">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-mono uppercase">{health.provider}</span>
                </div>
                <div className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-2)] tabular-nums sm:flex">
                  <Database className="h-3 w-3 text-[var(--accent)]" />
                  <span>{health.chunks} chunks</span>
                </div>
                <div className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted)] tabular-nums 2xl:flex">
                  <Zap className="h-3 w-3 text-[var(--warning)]" />
                  <span>
                    cache {health.cache?.disabled ? "off" : `${health.cache?.entries ?? 0}`}
                  </span>
                </div>
                <div className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted)] tabular-nums 2xl:flex">
                  <Activity className="h-3 w-3 text-[var(--accent)]" />
                  <span>
                    traces {health.tracing?.enabled ? health.tracing.stored : "off"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--muted)]">
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span>Syncing…</span>
              </div>
            )}
          </div>

          {/* View switcher: the three workspaces, one click each */}
          <nav
            aria-label="Workspace views"
            className="hidden shrink-0 items-center gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-1 lg:flex"
          >
            {VIEW_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectView(tab.id)}
                  aria-pressed={active}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                      : "border border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${active ? "text-[var(--accent)]" : ""}`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: theme, Cmd+K, Ingest, Install, Telemetry */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Quick Command Palette (⌘K)"
              className="hidden items-center gap-2 rounded-md bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] md:inline-flex"
            >
              <Command className="h-3.5 w-3.5" />
              <span>Quick Command</span>
              <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] text-white">
                ⌘K
              </kbd>
            </button>

            {needsIngest && (
              <button
                type="button"
                onClick={onIngestSample}
                disabled={ingesting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-[var(--warning)] transition hover:bg-amber-500/25 disabled:opacity-50"
              >
                {ingesting ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Database className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {ingesting ? "Ingesting…" : "Ingest KB"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDark((v) => !v)}
              aria-pressed={dark}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium text-[var(--ink-2)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden xl:inline">{dark ? "Light" : "Dark"}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileModalOpen(true)}
              aria-label="Install on iPhone and Android"
              title="Install on iPhone & Android"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 py-2 text-xs font-medium text-[var(--ink-2)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Install</span>
            </button>

            <button
              type="button"
              onClick={onToggleRail}
              aria-label="Toggle telemetry rail"
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-2)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink)] sm:inline-flex xl:hidden"
            >
              {railOpen ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span>Telemetry</span>
            </button>
          </div>
        </div>

        {/* Domain Pack Pill Bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 sm:px-5">
          <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
            <Layers className="h-3 w-3 text-[var(--accent)]" />
            Domain pack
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
                  aria-pressed={active}
                  title={`Use the ${meta.shortLabel} domain pack`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                      : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span>{meta.shortLabel}</span>
                  <span
                    className={`rounded-full px-1.5 py-0 font-mono text-[9.5px] font-bold ${
                      active
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--surface-2)] text-[var(--muted)]"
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

      {/* Install on iPhone / Android Modal */}
      {mobileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4">
          <div className="inorah-elevated w-full max-w-md rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                <Smartphone className="h-4 w-4 text-[var(--accent)]" />
                Install Inorah on iPhone &amp; Android
              </div>
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                aria-label="Close install dialog"
                className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-2)]">
              Connect your iPhone or Android to the same Wi-Fi network as your
              MacBook, open the LAN URL printed by{" "}
              <span className="font-semibold text-[var(--ink)]">Inorah.app</span>, and
              install it to your Home Screen for a full-screen native experience.
            </p>

            {currentOrigin && (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                <code className="flex-1 truncate text-xs text-[var(--accent)]">
                  {currentOrigin}
                </code>
                <button
                  type="button"
                  onClick={copyOrigin}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-2)]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="space-y-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3.5 text-xs text-[var(--ink-2)]">
              <div>
                <span className="font-bold text-[var(--ink)]">iOS (Safari):</span> Tap
                Share →{" "}
                <span className="text-[var(--accent)]">Add to Home Screen</span>.
              </div>
              <div>
                <span className="font-bold text-[var(--ink)]">Android (Chrome):</span>{" "}
                Tap Menu (⋮) →{" "}
                <span className="text-[var(--accent)]">Install App</span>.
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
