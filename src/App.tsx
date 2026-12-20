import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { AgentMonitorPanel } from "./components/AgentMonitorPanel";
import { ChatPanel } from "./components/ChatPanel";
import { KnowledgeBasePanel } from "./components/KnowledgeBasePanel";
import { DEFAULT_KNOWLEDGE_BASE } from "./data/knowledgeBase";
import type {
  AgentId,
  ChatMessage,
  RoutingDecision,
  RoutingLogEntry,
} from "./types/agents";

const STORAGE_KEY_KB = "omnisales_hub_knowledge_base_v1";

type RightPanelMode = "overview" | "history" | "catalog";

interface ApiChatResponse {
  routing: RoutingDecision;
  reply: string;
  agentMeta: {
    id: AgentId;
    name: string;
    shortTitle: string;
  };
  handoffFrom: AgentId | null;
  timestamp: string;
  latencyMs: number;
  error?: string;
}

function loadSavedKnowledgeBase(): string {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_KB);
    if (raw && raw.trim()) return raw;
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_KNOWLEDGE_BASE;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [rightMode, setRightMode] = useState<RightPanelMode>("overview");
  const [savedKnowledgeBase, setSavedKnowledgeBase] = useState<string>(
    loadSavedKnowledgeBase
  );
  const [draftKnowledgeBase, setDraftKnowledgeBase] = useState<string>(
    loadSavedKnowledgeBase
  );
  const [justSaved, setJustSaved] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [routingLogs, setRoutingLogs] = useState<RoutingLogEntry[]>([]);
  const [activeAgent, setActiveAgent] = useState<AgentId | null>(null);
  const [latestRouting, setLatestRouting] = useState<RoutingDecision | null>(
    null
  );

  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<"routing" | "drafting">(
    "routing"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);

  const phaseTimerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (phaseTimerRef.current) window.clearTimeout(phaseTimerRef.current);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  const handleSaveKnowledgeBase = useCallback(() => {
    const cleaned = draftKnowledgeBase.trim() || DEFAULT_KNOWLEDGE_BASE;
    setSavedKnowledgeBase(cleaned);
    setDraftKnowledgeBase(cleaned);
    try {
      window.localStorage.setItem(STORAGE_KEY_KB, cleaned);
    } catch {
      // Ignore storage quota errors
    }
    setJustSaved(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2600);
  }, [draftKnowledgeBase]);

  const handleResetKnowledgeBase = useCallback(() => {
    setSavedKnowledgeBase(DEFAULT_KNOWLEDGE_BASE);
    setDraftKnowledgeBase(DEFAULT_KNOWLEDGE_BASE);
    try {
      window.localStorage.removeItem(STORAGE_KEY_KB);
    } catch {
      // Ignore
    }
    setJustSaved(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2600);
  }, []);

  const sendMessageToHub = useCallback(
    async (rawText?: string, isRetry = false) => {
      const text = (rawText ?? inputValue).trim();
      if (!text || isLoading) return;

      setErrorMessage(null);
      setLastFailedMessage(null);

      // Build conversation history before appending the new customer message
      const historyPayload = messages.map((msg) => ({
        role: msg.role,
        agentId: msg.agentId,
        agentName: msg.agentName,
        content: msg.content,
        timestamp: msg.timestamp,
      }));

      if (!isRetry) {
        const customerMsg: ChatMessage = {
          id: createId("cust"),
          role: "customer",
          content: text,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, customerMsg]);
        if (rawText === undefined) {
          setInputValue("");
        }
      }

      setIsLoading(true);
      setLoadingPhase("routing");
      if (phaseTimerRef.current) window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = window.setTimeout(() => {
        setLoadingPhase("drafting");
      }, 1100);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: isRetry
              ? historyPayload.slice(0, -1)
              : historyPayload,
            knowledgeBase: savedKnowledgeBase,
            previousAgent: activeAgent,
          }),
        });

        const data = (await response.json()) as ApiChatResponse;

        if (!response.ok || !data.reply || !data.routing) {
          throw new Error(
            data.error ||
              "Tidak dapat menerima jawaban dari server AI. Silakan coba lagi."
          );
        }

        const agentMsg: ChatMessage = {
          id: createId("agent"),
          role: "agent",
          content: data.reply,
          timestamp: data.timestamp || new Date().toISOString(),
          agentId: data.agentMeta.id,
          agentName: data.agentMeta.name,
          routing: data.routing,
          handoffFrom: data.handoffFrom,
          latencyMs: data.latencyMs,
        };

        setMessages((prev) => [...prev, agentMsg]);
        setActiveAgent(data.agentMeta.id);
        setLatestRouting(data.routing);
        setRoutingLogs((prev) => [
          ...prev,
          {
            id: createId("log"),
            timestamp: data.timestamp || new Date().toISOString(),
            customerPreview: text,
            decision: data.routing,
            handoffFrom: data.handoffFrom,
            latencyMs: data.latencyMs,
          },
        ]);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Terjadi gangguan jaringan saat menghubungi server.";
        setErrorMessage(msg);
        setLastFailedMessage(text);
      } finally {
        if (phaseTimerRef.current) {
          window.clearTimeout(phaseTimerRef.current);
          phaseTimerRef.current = null;
        }
        setIsLoading(false);
      }
    },
    [activeAgent, inputValue, isLoading, messages, savedKnowledgeBase]
  );

  const handleResetSession = useCallback(() => {
    setMessages([]);
    setRoutingLogs([]);
    setActiveAgent(null);
    setLatestRouting(null);
    setInputValue("");
    setErrorMessage(null);
    setLastFailedMessage(null);
  }, []);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="h-[58px] bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0">
        {/* Zone 1: Single-line Wordmark */}
        <div className="text-[16px] font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          OmniSales Multi-Agent Hub
        </div>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Navigasi panel kanan"
          className="hidden md:flex items-center gap-6 text-[13px] font-medium"
        >
          {(
            [
              { id: "overview", label: "Simulasi & Monitor" },
              { id: "history", label: "Riwayat Routing" },
              { id: "catalog", label: "Katalog Bisnis" },
            ] as { id: RightPanelMode; label: string }[]
          ).map((item) => {
            const isSelected = rightMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRightMode(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-sm ${
                  isSelected
                    ? "text-slate-900 border-[#0F766E]"
                    : "text-slate-500 border-transparent hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleResetSession}
            disabled={isLoading || (messages.length === 0 && !errorMessage)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Sesi
          </button>
        </div>
      </header>

      {/* Main 2-Column Split Screen Workspace */}
      <main className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-4 flex flex-col">
        {/* Mobile right-panel switcher */}
        <div className="flex md:hidden items-center gap-1 p-1 mb-3 bg-slate-200/70 rounded-lg shrink-0">
          {(
            [
              { id: "overview", label: "Monitor & Katalog" },
              { id: "history", label: "Riwayat" },
              { id: "catalog", label: "Editor Katalog" },
            ] as { id: RightPanelMode; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRightMode(item.id)}
              className={`flex-1 py-1.5 px-2 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
                rightMode === item.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Kolom Kiri: Simulasi Chat Pelanggan */}
          <div className="lg:col-span-7 min-h-0 flex flex-col h-[68vh] lg:h-full">
            <ChatPanel
              messages={messages}
              activeAgent={activeAgent}
              inputValue={inputValue}
              onInputChange={setInputValue}
              onSend={(text) => void sendMessageToHub(text)}
              isLoading={isLoading}
              loadingPhase={loadingPhase}
              errorMessage={errorMessage}
              lastFailedMessage={lastFailedMessage}
              onRetryLast={() => {
                if (lastFailedMessage) {
                  void sendMessageToHub(lastFailedMessage, true);
                }
              }}
            />
          </div>

          {/* Kolom Kanan: Agent Monitor & Knowledge Base */}
          <div className="lg:col-span-5 min-h-0 flex flex-col gap-4 lg:h-full overflow-y-auto pane-scroll lg:overflow-hidden">
            {rightMode === "overview" && (
              <>
                <AgentMonitorPanel
                  activeAgent={activeAgent}
                  latestRouting={latestRouting}
                  routingLogs={routingLogs}
                  isLoading={isLoading}
                />
                <KnowledgeBasePanel
                  draftValue={draftKnowledgeBase}
                  savedValue={savedKnowledgeBase}
                  onDraftChange={setDraftKnowledgeBase}
                  onSave={handleSaveKnowledgeBase}
                  onResetDefault={handleResetKnowledgeBase}
                  justSaved={justSaved}
                />
              </>
            )}

            {rightMode === "history" && (
              <AgentMonitorPanel
                activeAgent={activeAgent}
                latestRouting={latestRouting}
                routingLogs={routingLogs}
                isLoading={isLoading}
                showHistoryOnly
              />
            )}

            {rightMode === "catalog" && (
              <KnowledgeBasePanel
                draftValue={draftKnowledgeBase}
                savedValue={savedKnowledgeBase}
                onDraftChange={setDraftKnowledgeBase}
                onSave={handleSaveKnowledgeBase}
                onResetDefault={handleResetKnowledgeBase}
                justSaved={justSaved}
                expanded
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
