import React, { useEffect, useRef } from "react";
import { AlertCircle, ArrowRightLeft, RotateCcw, Send } from "lucide-react";
import { AGENT_CATALOG, QUICK_SCENARIOS } from "../data/knowledgeBase";
import type { AgentId, ChatMessage } from "../types/agents";
import { MessageContent } from "./MessageContent";

interface ChatPanelProps {
  messages: ChatMessage[];
  activeAgent: AgentId | null;
  inputValue: string;
  onInputChange: (val: string) => void;
  onSend: (text?: string) => void;
  isLoading: boolean;
  loadingPhase: "routing" | "drafting";
  errorMessage: string | null;
  onRetryLast: () => void;
  lastFailedMessage: string | null;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function ChatPanel({
  messages,
  activeAgent,
  inputValue,
  onInputChange,
  onSend,
  isLoading,
  loadingPhase,
  errorMessage,
  onRetryLast,
  lastFailedMessage,
}: ChatPanelProps) {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isLoading, errorMessage]);

  const currentMeta = activeAgent ? AGENT_CATALOG[activeAgent] : null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && inputValue.trim()) {
        onSend();
      }
    }
  };

  return (
    <section
      aria-label="Simulasi Chat Pelanggan"
      className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden h-full min-h-[540px]"
    >
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-white shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-semibold tracking-tight shrink-0 transition-colors"
            style={{
              backgroundColor: currentMeta ? currentMeta.accentHex : "#0F766E",
              color: "#FFFFFF",
            }}
          >
            {currentMeta ? currentMeta.initials : "TR"}
          </div>
          <div className="min-w-0">
            <h2 className="text-[14px] font-semibold text-slate-900 truncate">
              {currentMeta ? currentMeta.name : "Triage & Intent Router"}
            </h2>
            <p className="text-[12px] text-slate-500 truncate">
              {currentMeta
                ? `Menangani sesi · ${currentMeta.shortTitle}`
                : "Siap menganalisis pesan pertama pelanggan"}
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[12px] font-mono tabular-nums text-slate-500 shrink-0">
          <span>{messages.length} pesan</span>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto pane-scroll bg-[#F4F6F8] px-4 sm:px-5 py-5 space-y-4">
        {messages.length === 0 && !isLoading && (
          <div className="max-w-lg mx-auto my-8 text-center">
            <p className="text-[15px] font-semibold text-slate-900">
              Mulai simulasi percakapan pelanggan
            </p>
            <p className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">
              Setiap pesan masuk akan dianalisis lebih dulu oleh Triage &amp; Intent
              Router, lalu diarahkan otomatis ke agen Sales, Billing, atau Tech
              Support sambil mempertahankan konteks percakapan sebelumnya.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
              {QUICK_SCENARIOS.slice(0, 4).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSend(sc.prompt)}
                  className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg hover:border-teal-600 hover:bg-teal-50/40 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <span className="block text-[13px] font-medium text-slate-900">
                    {sc.label}
                  </span>
                  <span className="block mt-0.5 text-[11px] text-slate-500 truncate">
                    {AGENT_CATALOG[sc.hintAgent].shortTitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          if (msg.role === "customer") {
            return (
              <div key={msg.id} className="flex flex-col items-end">
                <div className="max-w-[85%] sm:max-w-[78%] bg-[#0F766E] text-white rounded-2xl rounded-br-sm px-4 py-2.5">
                  <MessageContent text={msg.content} invert />
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 font-mono tabular-nums pr-1">
                  <span className="font-sans">Pelanggan</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            );
          }

          const meta = msg.agentId ? AGENT_CATALOG[msg.agentId] : AGENT_CATALOG.sales;
          const prevMeta = msg.handoffFrom ? AGENT_CATALOG[msg.handoffFrom] : null;

          return (
            <div key={msg.id} className="space-y-3">
              {prevMeta && (
                <div className="flex items-center gap-3 py-1">
                  <div className="h-px flex-1 bg-slate-200" />
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 whitespace-nowrap shrink-0">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>
                      Dialihkan dari {prevMeta.shortTitle} ke {meta.shortTitle}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-500 font-normal">
                      Memori konteks diteruskan
                    </span>
                  </div>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <div
                  className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-semibold shrink-0 mt-0.5 text-white"
                  style={{ backgroundColor: meta.accentHex }}
                  aria-hidden="true"
                >
                  {meta.initials}
                </div>
                <div className="flex flex-col items-start min-w-0 max-w-[88%] sm:max-w-[80%]">
                  <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-800">{meta.name}</span>
                    {msg.routing && (
                      <>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="text-slate-500">{msg.routing.journeyStage}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 text-slate-800 w-full">
                    <MessageContent text={msg.content} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-md bg-slate-700 text-white flex items-center justify-center text-[10px] font-semibold shrink-0 mt-0.5">
              TR
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 text-[13px] text-slate-600">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                </span>
                <span>
                  {loadingPhase === "routing"
                    ? "Triage Router sedang menganalisis niat & sentimen..."
                    : "Agen spesialis sedang menyusun jawaban berbasis konteks..."}
                </span>
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-[13px] text-red-800"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            {lastFailedMessage && (
              <button
                type="button"
                onClick={onRetryLast}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium bg-white border border-red-300 text-red-700 rounded-md hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Coba Lagi
              </button>
            )}
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Quick Scenarios */}
      <div className="border-t border-slate-200 bg-white px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 pane-scroll">
          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0 mr-1">
            Skenario cepat:
          </span>
          {QUICK_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              disabled={isLoading}
              onClick={() => onSend(sc.prompt)}
              className="px-3 py-1.5 text-[12px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!isLoading && inputValue.trim()) {
            onSend();
          }
        }}
        className="border-t border-slate-200 bg-white px-4 py-3 shrink-0"
      >
        <div className="flex items-end gap-2.5">
          <label htmlFor="customer-message" className="sr-only">
            Ketik pesan sebagai pelanggan
          </label>
          <textarea
            ref={textareaRef}
            id="customer-message"
            rows={1}
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Ketik pesan sebagai pelanggan (Enter untuk kirim)..."
            className="flex-1 resize-none rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60 max-h-32"
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className="inline-flex items-center justify-center gap-2 h-[42px] px-4 rounded-lg bg-[#0F766E] text-white text-[13px] font-medium hover:bg-[#0D655E] transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Kirim</span>
          </button>
        </div>
      </form>
    </section>
  );
}
