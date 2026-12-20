import { ArrowRight, Check } from "lucide-react";
import { AGENT_CATALOG, JOURNEY_STAGES } from "../data/knowledgeBase";
import type { AgentId, RoutingDecision, RoutingLogEntry } from "../types/agents";

interface AgentMonitorPanelProps {
  activeAgent: AgentId | null;
  latestRouting: RoutingDecision | null;
  routingLogs: RoutingLogEntry[];
  isLoading: boolean;
  showHistoryOnly?: boolean;
}

function getSentimentStyles(sentiment: RoutingDecision["sentiment"]) {
  if (sentiment === "Positif") {
    return {
      textClass: "text-emerald-700",
      barClass: "bg-emerald-600",
      description: "Puas & terbuka",
    };
  }
  if (sentiment === "Frustrasi") {
    return {
      textClass: "text-red-700",
      barClass: "bg-red-600",
      description: "Perlu empati cepat",
    };
  }
  return {
    textClass: "text-slate-700",
    barClass: "bg-slate-500",
    description: "Netral & informatif",
  };
}

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

export function AgentMonitorPanel({
  activeAgent,
  latestRouting,
  routingLogs,
  isLoading,
  showHistoryOnly = false,
}: AgentMonitorPanelProps) {
  if (showHistoryOnly) {
    return (
      <section
        aria-label="Riwayat Routing"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col h-full min-h-0 overflow-hidden"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 shrink-0">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              Riwayat Keputusan Router
            </h2>
            <p className="text-[12px] text-slate-500 mt-0.5">
              Rekam jejak pengalihan pesan dan catatan memori antar agen.
            </p>
          </div>
          <span className="text-[12px] font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
            {routingLogs.length} routing
          </span>
        </div>

        <div className="flex-1 overflow-y-auto pane-scroll pt-3 divide-y divide-slate-100">
          {routingLogs.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-slate-500">
              Belum ada aktivitas routing. Kirim pesan di kolom chat untuk melihat
              keputusan Triage Router secara real-time.
            </div>
          ) : (
            routingLogs
              .slice()
              .reverse()
              .map((entry) => {
                const targetMeta = AGENT_CATALOG[entry.decision.targetAgent];
                const fromMeta = entry.handoffFrom
                  ? AGENT_CATALOG[entry.handoffFrom]
                  : null;
                const sent = getSentimentStyles(entry.decision.sentiment);
                return (
                  <div key={entry.id} className="py-3.5 first:pt-1 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {fromMeta ? (
                          <>
                            <span className="text-slate-500">{fromMeta.shortTitle}</span>
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                          </>
                        ) : null}
                        <span className="font-semibold text-slate-900 truncate">
                          {targetMeta.name}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                        {formatShortTime(entry.timestamp)}
                      </span>
                    </div>

                    <p className="text-[12px] text-slate-600 line-clamp-2">
                      "{entry.customerPreview}"
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      <span>{entry.decision.journeyStage}</span>
                      <span aria-hidden="true">·</span>
                      <span className={sent.textClass}>
                        {entry.decision.sentiment} ({entry.decision.sentimentScore})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {entry.decision.confidence}% yakin
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {(entry.latencyMs / 1000).toFixed(1)} dtk
                      </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[12px] text-slate-700 leading-relaxed">
                      <span className="font-medium text-slate-900">Catatan memori: </span>
                      {entry.decision.handoffNote}
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </section>
    );
  }

  const currentStageIndex = latestRouting
    ? JOURNEY_STAGES.findIndex((s) => s.id === latestRouting.journeyStage)
    : -1;
  const sentimentStyle = latestRouting
    ? getSentimentStyles(latestRouting.sentiment)
    : null;

  return (
    <section
      aria-label="Live Agent Routing"
      className="bg-white border border-slate-200 rounded-xl p-5 shrink-0"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900">
            Live Agent Routing
          </h2>
          <p className="text-[12px] text-slate-500 mt-0.5">
            {isLoading
              ? "Triage Router sedang menentukan agen tujuan..."
              : latestRouting
                ? "Status agen aktif, tahap pelanggan, dan analisis sentimen."
                : "Menunggu pesan pertama untuk memulai klasifikasi otomatis."}
          </p>
        </div>
        {latestRouting && (
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-slate-500">Keyakinan</span>
            <span className="block text-[13px] font-mono font-semibold tabular-nums text-slate-900">
              {latestRouting.confidence}%
            </span>
          </div>
        )}
      </div>

      {/* Specialist Roster (3 columns) */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {(["sales", "billing", "support"] as AgentId[]).map((id) => {
          const meta = AGENT_CATALOG[id];
          const isActive = activeAgent === id;
          return (
            <div
              key={id}
              className={`rounded-lg border px-2.5 py-2.5 transition-colors ${
                isActive
                  ? `${meta.softBgClass} ${meta.borderClass}`
                  : "bg-slate-50/70 border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="w-6 h-6 rounded text-[10px] font-semibold flex items-center justify-center text-white shrink-0"
                  style={{
                    backgroundColor: isActive ? meta.accentHex : "#94A3B8",
                  }}
                >
                  {meta.initials}
                </span>
                <span
                  className={`text-[10px] font-medium whitespace-nowrap ${
                    isActive ? meta.textClass : "text-slate-400"
                  }`}
                >
                  {isActive ? "Aktif" : "Siaga"}
                </span>
              </div>
              <p
                className={`mt-2 text-[12px] font-semibold truncate ${
                  isActive ? "text-slate-900" : "text-slate-600"
                }`}
              >
                {meta.shortTitle}
              </p>
            </div>
          );
        })}
      </div>

      {/* Customer Journey Stepper */}
      <div className="mt-4 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between text-[12px] mb-2.5">
          <span className="font-medium text-slate-700">Tahap Customer Journey</span>
          <span className="font-medium text-slate-900">
            {latestRouting ? latestRouting.journeyStage : "Belum terdeteksi"}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {JOURNEY_STAGES.map((stage, idx) => {
            const isCurrent = idx === currentStageIndex;
            const isPassed = currentStageIndex >= 0 && idx < currentStageIndex;
            return (
              <div key={stage.id} className="min-w-0">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    isCurrent
                      ? "bg-[#0F766E]"
                      : isPassed
                        ? "bg-teal-600/35"
                        : "bg-slate-200"
                  }`}
                />
                <div className="mt-1.5 flex items-center gap-1 min-w-0">
                  {isPassed && (
                    <Check className="w-3 h-3 text-teal-700 shrink-0" aria-hidden="true" />
                  )}
                  <span
                    className={`text-[11px] truncate ${
                      isCurrent
                        ? "font-semibold text-slate-900"
                        : isPassed
                          ? "text-slate-600"
                          : "text-slate-400"
                    }`}
                  >
                    {stage.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sentiment + Router Reasoning */}
      <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
        <div>
          <div className="flex items-center justify-between text-[12px] mb-1.5">
            <span className="font-medium text-slate-700">Sentimen Pelanggan</span>
            {latestRouting && sentimentStyle ? (
              <span className="font-medium text-slate-900">
                <span className={sentimentStyle.textClass}>
                  {latestRouting.sentiment}
                </span>
                <span className="text-slate-400 mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-700">
                  {latestRouting.sentimentScore}/100
                </span>
              </span>
            ) : (
              <span className="text-slate-400">—</span>
            )}
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                sentimentStyle ? sentimentStyle.barClass : "bg-slate-300"
              }`}
              style={{
                width: latestRouting ? `${latestRouting.sentimentScore}%` : "0%",
              }}
            />
          </div>
        </div>

        {latestRouting ? (
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 space-y-1.5 text-[12px]">
            <div className="flex items-baseline gap-1.5">
              <span className="font-semibold text-slate-800 shrink-0">Intent:</span>
              <span className="text-slate-700">{latestRouting.intentSummary}</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-semibold text-slate-800 shrink-0">Alasan:</span>
              <span className="text-slate-600">{latestRouting.routingReason}</span>
            </div>
            <div className="pt-1 border-t border-slate-200/80 text-slate-600">
              <span className="font-medium text-slate-800">Memori ke agen: </span>
              {latestRouting.handoffNote}
            </div>
          </div>
        ) : (
          <p className="text-[12px] text-slate-500 leading-relaxed">
            Ringkasan maksud pelanggan, alasan routing, dan catatan memori antar
            agen akan tampil di sini setelah pesan dikirim.
          </p>
        )}
      </div>
    </section>
  );
}
