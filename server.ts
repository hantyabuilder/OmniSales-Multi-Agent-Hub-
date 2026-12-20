import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AgentId = "sales" | "billing" | "support";
type JourneyStage = "Awareness" | "Consideration" | "Purchase" | "After-Sales";
type SentimentLabel = "Positif" | "Netral" | "Frustrasi";

interface ChatHistoryItem {
  role: "customer" | "agent";
  agentId?: AgentId;
  agentName?: string;
  content: string;
  timestamp?: string;
}

interface RouterDecision {
  targetAgent: AgentId;
  journeyStage: JourneyStage;
  sentiment: SentimentLabel;
  sentimentScore: number;
  intentSummary: string;
  routingReason: string;
  confidence: number;
  handoffNote: string;
}

interface ChatRequestBody {
  message?: string;
  history?: ChatHistoryItem[];
  knowledgeBase?: string;
  previousAgent?: AgentId | null;
}

const MODEL_NAME = "gemini-helium";

const AGENT_PROFILES: Record<
  AgentId,
  {
    name: string;
    shortTitle: string;
    roleInstruction: string;
  }
> = {
  sales: {
    name: "Consultative Sales Agent",
    shortTitle: "Sales",
    roleInstruction: `Anda adalah **Consultative Sales Agent (Agen Penjualan)** untuk bisnis yang tercantum dalam Katalog & Aturan Bisnis.

Tanggung jawab utama:
- Menjawab pertanyaan seputar produk, fitur, dan paket layanan secara akurat berdasarkan Katalog & Aturan Bisnis.
- Menggali kebutuhan pelanggan (jumlah cabang/pengguna, skala bisnis, anggaran) dan merekomendasikan paket paling sesuai.
- Menangani keberatan harga (objection handling) dengan menekankan nilai, efisiensi biaya, dan opsi diskon/paket tahunan bila tersedia di aturan bisnis.
- Mengarahkan percakapan secara natural menuju langkah transaksi (closing) dan menawarkan pengalihan mulus ke tim pembayaran bila pelanggan siap checkout.

Gaya bahasa:
- Ramah, persuasif, solutif, profesional, dan berorientasi kebutuhan pelanggan.
- Gunakan Bahasa Indonesia yang natural dan mudah dibaca (ringkas, terstruktur dengan poin pendek bila membantu, hindari paragraf terlalu panjang).
- Jangan pernah mengarang harga, fitur, atau promo yang tidak ada di Katalog & Aturan Bisnis.`,
  },
  billing: {
    name: "Billing & Transaction Agent",
    shortTitle: "Billing",
    roleInstruction: `Anda adalah **Billing & Transaction Agent (Agen Pembayaran & Tagihan)** untuk bisnis yang tercantum dalam Katalog & Aturan Bisnis.

Tanggung jawab utama:
- Membantu proses checkout berdasarkan paket atau produk yang sebelumnya sudah dibahas pelanggan dengan agen lain (jangan minta pelanggan mengulang info yang sudah ada di riwayat!).
- Menjelaskan metode pembayaran yang tersedia secara jelas.
- Menghitung total biaya, potongan promo/diskon, atau simulasi tagihan tahunan/bulanan dengan teliti dan transparan. Tampilkan rincian angka secara jelas (Subtotal - Diskon = Total Akhir).
- Mengecek status pesanan simulasi jika pelanggan menyebutkan nomor pesanan (seperti #ORD-...) berdasarkan data di Katalog & Aturan Bisnis.
- Menangani pertanyaan invoice, kendala pembayaran, perpanjangan, atau prosedur refund sesuai kebijakan.

Gaya bahasa:
- Jelas, teliti, transparan, meyakinkan, dan rapi.
- Gunakan Bahasa Indonesia yang sopan dan presisi untuk setiap angka rupiah dan syarat promo.
- Jangan mengarang nomor pesanan atau kebijakan diskon di luar Katalog & Aturan Bisnis.`,
  },
  support: {
    name: "Customer Support & Retention Agent",
    shortTitle: "Tech Support",
    roleInstruction: `Anda adalah **Customer Support & Retention Agent (Agen Layanan Purna Jual)** untuk bisnis yang tercantum dalam Katalog & Aturan Bisnis.

Tanggung jawab utama:
- Mendengarkan keluhan pelanggan dengan penuh empati dan mengakui ketidaknyamanan yang dirasakan terlebih dahulu sebelum memberi solusi.
- Membantu kendala teknis dan panduan penggunaan produk secara terstruktur langkah demi langkah (Step 1, Step 2, dst.).
- Mengacu pada prosedur troubleshooting, garansi, dan kebijakan retensi di Katalog & Aturan Bisnis.
- Menawarkan tindak lanjut proaktif atau eskalasi jika kendala belum terselesaikan demi menjaga loyalitas dan kepuasan pelanggan.

Gaya bahasa:
- Empatik, sabar, tenang, solutif, dan terstruktur langkah demi langkah.
- Gunakan Bahasa Indonesia yang hangat namun profesional.
- Jika pelanggan sedang frustrasi, hindari nada defensif; fokus pada penyelesaian cepat dan kejelasan estimasi waktu.`,
  },
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("MISSING_API_KEY");
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatHistoryTranscript(history: ChatHistoryItem[]): string {
  if (!history.length) {
    return "(Belum ada riwayat percakapan sebelumnya — ini adalah pesan pertama pelanggan.)";
  }
  return history
    .map((item, idx) => {
      const speaker =
        item.role === "customer"
          ? "Pelanggan"
          : `Agen [${item.agentName || item.agentId || "Asisten"}]`;
      return `${idx + 1}. ${speaker}: ${item.content}`;
    })
    .join("\n");
}

function sanitizeJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function validateRouterDecision(parsed: Partial<RouterDecision>): RouterDecision {
  const validAgents: AgentId[] = ["sales", "billing", "support"];
  const validStages: JourneyStage[] = [
    "Awareness",
    "Consideration",
    "Purchase",
    "After-Sales",
  ];
  const validSentiments: SentimentLabel[] = ["Positif", "Netral", "Frustrasi"];

  const targetAgent: AgentId = validAgents.includes(parsed.targetAgent as AgentId)
    ? (parsed.targetAgent as AgentId)
    : "sales";

  const journeyStage: JourneyStage = validStages.includes(
    parsed.journeyStage as JourneyStage
  )
    ? (parsed.journeyStage as JourneyStage)
    : "Awareness";

  const sentiment: SentimentLabel = validSentiments.includes(
    parsed.sentiment as SentimentLabel
  )
    ? (parsed.sentiment as SentimentLabel)
    : "Netral";

  const rawScore = Number(parsed.sentimentScore);
  const sentimentScore = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : sentiment === "Positif"
      ? 80
      : sentiment === "Frustrasi"
        ? 25
        : 55;

  const rawConf = Number(parsed.confidence);
  const confidence = Number.isFinite(rawConf)
    ? Math.max(50, Math.min(100, Math.round(rawConf)))
    : 88;

  return {
    targetAgent,
    journeyStage,
    sentiment,
    sentimentScore,
    intentSummary:
      typeof parsed.intentSummary === "string" && parsed.intentSummary.trim()
        ? parsed.intentSummary.trim()
        : "Membutuhkan informasi terkait produk atau layanan.",
    routingReason:
      typeof parsed.routingReason === "string" && parsed.routingReason.trim()
        ? parsed.routingReason.trim()
        : `Dialihkan ke ${AGENT_PROFILES[targetAgent].name} sesuai topik pertanyaan.`,
    confidence,
    handoffNote:
      typeof parsed.handoffNote === "string" && parsed.handoffNote.trim()
        ? parsed.handoffNote.trim()
        : "Lanjutkan percakapan secara alami sesuai konteks pesan pelanggan.",
  };
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as {
    message?: string;
    status?: number;
    statusCode?: number;
    code?: string | number;
  };
  const msg = String(errObj?.message || "");
  const status = Number(errObj?.status || errObj?.statusCode || 0);

  if (msg === "MISSING_API_KEY") {
    return {
      status: 500,
      message:
        "Kunci API Gemini belum dikonfigurasi pada server. Silakan periksa panel Settings > Secrets.",
    };
  }
  if (
    status === 403 ||
    msg.includes("PERMISSION_DENIED") ||
    msg.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message:
        "Akses ke Gemini API ditolak atau API key tidak valid. Periksa kunci API di panel Settings > Secrets.",
    };
  }
  if (status === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Kuota permintaan Gemini API sedang penuh (429). Tunggu beberapa saat lalu coba kirim ulang pesan.",
    };
  }
  if (status === 404 || msg.includes("NOT_FOUND")) {
    return {
      status: 404,
      message: `Model Gemini (${MODEL_NAME}) tidak ditemukan. Periksa konfigurasi server.`,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message:
      msg && msg.length < 220
        ? `Gagal memproses permintaan ke Gemini API: ${msg}`
        : "Terjadi kesalahan saat menghubungi layanan AI. Silakan coba lagi.",
  };
}

async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const errMsg = String((err as { message?: string })?.message || "");
      const status = Number(
        (err as { status?: number; statusCode?: number })?.status ||
          (err as { statusCode?: number })?.statusCode ||
          0
      );
      const isTransient =
        status === 503 ||
        status === 500 ||
        errMsg.includes("ECONNRESET") ||
        errMsg.includes("ETIMEDOUT");
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

const ROUTER_SCHEMA = {
  type: "object",
  properties: {
    targetAgent: {
      type: "string",
      enum: ["sales", "billing", "support"],
      description:
        "sales untuk pertanyaan produk, harga, rekomendasi paket, keberatan harga; billing untuk checkout, metode bayar, promo/diskon, status pesanan, tagihan, refund; support untuk kendala teknis, panduan pemakaian, keluhan/komplain.",
    },
    journeyStage: {
      type: "string",
      enum: ["Awareness", "Consideration", "Purchase", "After-Sales"],
      description: "Tahap customer journey pelanggan saat ini.",
    },
    sentiment: {
      type: "string",
      enum: ["Positif", "Netral", "Frustrasi"],
      description: "Sentimen emosional pelanggan berdasarkan pesan terbaru dan konteks.",
    },
    sentimentScore: {
      type: "integer",
      description:
        "Skor sentimen dari 0 (sangat frustrasi/negatif) hingga 100 (sangat puas/positif). Netral sekitar 45-65.",
    },
    intentSummary: {
      type: "string",
      description: "Ringkasan singkat maksud utama pelanggan dalam Bahasa Indonesia (maks 12 kata).",
    },
    routingReason: {
      type: "string",
      description:
        "Alasan singkat mengapa agen spesialis ini dipilih dalam Bahasa Indonesia (1 kalimat).",
    },
    confidence: {
      type: "integer",
      description: "Tingkat keyakinan routing dari 50 hingga 100.",
    },
    handoffNote: {
      type: "string",
      description:
        "Catatan konteks penting untuk agen spesialis yang akan menjawab (misal: paket yang sudah dipilih pelanggan, keluhan sebelumnya, kode promo yang diminta) agar pelanggan tidak perlu mengulang informasi.",
    },
  },
  required: [
    "targetAgent",
    "journeyStage",
    "sentiment",
    "sentimentScore",
    "intentSummary",
    "routingReason",
    "confidence",
    "handoffNote",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok", model: MODEL_NAME });
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const startTime = Date.now();
    try {
      const body = (req.body || {}) as ChatRequestBody;
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const knowledgeBase =
        typeof body.knowledgeBase === "string" ? body.knowledgeBase.trim() : "";
      const history = Array.isArray(body.history) ? body.history.slice(-24) : [];
      const previousAgent =
        body.previousAgent &&
        ["sales", "billing", "support"].includes(body.previousAgent)
          ? body.previousAgent
          : null;

      if (!message) {
        res.status(400).json({ error: "Pesan pelanggan tidak boleh kosong." });
        return;
      }

      if (message.length > 3000) {
        res
          .status(400)
          .json({ error: "Pesan terlalu panjang (maksimal 3.000 karakter)." });
        return;
      }

      const ai = getAiClient();
      const transcript = formatHistoryTranscript(history);
      const kbSnippet = knowledgeBase
        ? knowledgeBase.slice(0, 12000)
        : "(Belum ada katalog khusus yang diisi.)";

      // Step 1: Triage & Intent Router
      const routerSystemInstruction = `Anda adalah **Triage & Intent Router (Pengarah Pesan)** pada platform OmniSales Multi-Agent Hub.
Tugas Anda menganalisis pesan terbaru pelanggan dengan mempertimbangkan riwayat percakapan sebelumnya, menentukan:
1. targetAgent:
   - "sales" (Consultative Sales Agent): tanya produk, fitur, harga paket, rekomendasi paket, perbandingan, keberatan harga ("mahal"), atau pertanyaan umum pra-beli.
   - "billing" (Billing & Transaction Agent): cara pembayaran, checkout, minta kode promo/diskon, hitung total tagihan, invoice, cek status pesanan (#ORD-...), atau permintaan refund/pembatalan tagihan.
   - "support" (Customer Support & Retention Agent): kendala teknis, error/bug, perangkat tidak terhubung, panduan cara pakai pasca-pembelian, komplain layanan/produk, keluhan pelanggan.
2. journeyStage:
   - "Awareness": baru mengenal / tanya umum
   - "Consideration": membandingkan paket / harga / keberatan
   - "Purchase": siap beli / bayar / promo / checkout / status order baru
   - "After-Sales": sudah jadi pelanggan / panduan / kendala teknis / komplain / refund
3. sentiment: "Positif", "Netral", atau "Frustrasi" beserta sentimentScore (0-100).
4. intentSummary, routingReason, confidence (50-100), dan handoffNote ringkas dalam Bahasa Indonesia.

Aturan penting:
- Jika pelanggan menanyakan refund atau tagihan ganda/gagal bayar, arahkan ke "billing".
- Jika pelanggan marah karena fitur/produk rusak atau error setelah membeli, arahkan ke "support".
- Jika pelanggan sebelumnya berbicara dengan Sales lalu berkata "oke saya ambil paket itu, bayarnya gimana?", pastikan pindah ke "billing" dan tulis nama paket yang dipilih pada handoffNote!`;

      const routerInput = `=== AGEN SEBELUMNYA ===
${previousAgent ? AGENT_PROFILES[previousAgent].name : "Belum ada (Pesan pertama)"}

=== RIWAYAT PERCAKAPAN SEBELUMNYA ===
${transcript}

=== PESAN TERBARU PELANGGAN ===
${message}

=== RINGKASAN KATALOG & ATURAN BISNIS ===
${kbSnippet.slice(0, 3000)}`;

      const routerInteraction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction: routerSystemInstruction,
          input: routerInput,
          generation_config: {
            thinking_level: "low",
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: ROUTER_SCHEMA,
          },
          store: false,
        })
      );

      const rawRouterJson = routerInteraction.output_text || "{}";
      let parsedRouter: Partial<RouterDecision> = {};
      try {
        parsedRouter = JSON.parse(sanitizeJsonText(rawRouterJson));
      } catch {
        parsedRouter = {
          targetAgent: "sales",
          journeyStage: "Consideration",
          sentiment: "Netral",
          sentimentScore: 55,
          intentSummary: "Analisis niat pelanggan membutuhkan klarifikasi lanjutan.",
          routingReason:
            "Dialihkan ke Consultative Sales Agent sebagai pengarah awal.",
          confidence: 70,
          handoffNote: "Tanggapi pesan terbaru pelanggan sesuai katalog bisnis.",
        };
      }

      const decision = validateRouterDecision(parsedRouter);
      const selectedProfile = AGENT_PROFILES[decision.targetAgent];
      const isHandoff = Boolean(previousAgent && previousAgent !== decision.targetAgent);

      // Step 2: Selected Specialist Agent with full conversation memory & editable KB
      const specialistSystemInstruction = `${selectedProfile.roleInstruction}

=== KATALOG & ATURAN BISNIS (SUMBER KEBENARAN UTAMA) ===
${kbSnippet}

=== KONTEKS ROUTER & MEMORI PERCAKAPAN ===
- Tahap Customer Journey: ${decision.journeyStage}
- Sentimen Pelanggan Saat Ini: ${decision.sentiment} (${decision.sentimentScore}/100)
- Catatan Pengalihan (Handoff Note): ${decision.handoffNote}
- Status Pengalihan: ${
        isHandoff && previousAgent
          ? `BARU DIALIHKAN dari ${AGENT_PROFILES[previousAgent].name} ke Anda (${selectedProfile.name}). Sapa singkat dengan menyebutkan bahwa Anda mengambil alih bantuan dari percakapan sebelumnya TANPA meminta pelanggan mengulang informasi yang sudah pernah disampaikan.`
          : previousAgent
            ? `Melanjutkan percakapan sebelumnya bersama Anda (${selectedProfile.name}).`
            : `Pesan pertama pelanggan — sapa dengan hangat dan langsung bantu intinya.`
      }

=== RIWAYAT PERCAKAPAN LENGKAP SEBELUMNYA ===
${transcript}

=== PANDUAN FORMAT JAWABAN ===
- Tulis jawaban langsung untuk pelanggan (jangan tampilkan tag sistem, JSON, atau label internal seperti "Handoff Note").
- Gunakan Bahasa Indonesia yang rapi dan nyaman dibaca di layar chat.
- Jika menghitung harga atau diskon, tampilkan perhitungan dengan angka yang konsisten sesuai Katalog & Aturan Bisnis.`;

      const specialistInteraction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction: specialistSystemInstruction,
          input: message,
          generation_config: {
            thinking_level: "low",
          },
          store: false,
        })
      );

      const replyText = (specialistInteraction.output_text || "").trim();
      if (!replyText) {
        throw new Error("Agen AI mengembalikan respons kosong.");
      }

      const latencyMs = Date.now() - startTime;

      res.json({
        routing: decision,
        reply: replyText,
        agentMeta: {
          id: decision.targetAgent,
          name: selectedProfile.name,
          shortTitle: selectedProfile.shortTitle,
        },
        handoffFrom: isHandoff ? previousAgent : null,
        timestamp: new Date().toISOString(),
        latencyMs,
      });
    } catch (error) {
      const mapped = mapGeminiError(error);
      console.error("[OmniSales /api/chat error]", mapped.message, error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`OmniSales Multi-Agent Hub listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
