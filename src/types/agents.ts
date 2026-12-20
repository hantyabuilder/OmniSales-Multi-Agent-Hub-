export type AgentId = "sales" | "billing" | "support";

export type JourneyStage =
  | "Awareness"
  | "Consideration"
  | "Purchase"
  | "After-Sales";

export type SentimentLabel = "Positif" | "Netral" | "Frustrasi";

export interface RoutingDecision {
  targetAgent: AgentId;
  journeyStage: JourneyStage;
  sentiment: SentimentLabel;
  sentimentScore: number;
  intentSummary: string;
  routingReason: string;
  confidence: number;
  handoffNote: string;
}

export interface AgentMeta {
  id: AgentId;
  name: string;
  shortTitle: string;
  initials: string;
  description: string;
  accentHex: string;
  textClass: string;
  softBgClass: string;
  borderClass: string;
}

export interface ChatMessage {
  id: string;
  role: "customer" | "agent";
  content: string;
  timestamp: string;
  agentId?: AgentId;
  agentName?: string;
  routing?: RoutingDecision;
  handoffFrom?: AgentId | null;
  latencyMs?: number;
}

export interface RoutingLogEntry {
  id: string;
  timestamp: string;
  customerPreview: string;
  decision: RoutingDecision;
  handoffFrom: AgentId | null;
  latencyMs: number;
}

export interface QuickScenario {
  id: string;
  label: string;
  prompt: string;
  hintAgent: AgentId;
}
