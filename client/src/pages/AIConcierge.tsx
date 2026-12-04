import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { Streamdown } from "streamdown";
import PageMeta from "@/components/PageMeta";
import {
  AntigravityComposer,
  type AntigravityComposerMeta,
} from "@/components/AntigravityComposer";
import {
  Plus,
  Loader2,
  Copy,
  Check,
  ArrowLeft,
  MessageSquare,
  PanelLeft,
  Trash2,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ConversationThread {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

const STORAGE_KEY = "vanir_ai_concierge_threads_v2";

const SYSTEM_INSTRUCTION = `You are VANIR AI Concierge for VANIR GROUP (vanirgroup.com), a Cairo-headquartered luxury travel house, private aviation brokerage, and 24/7 VIP concierge (registered in Egypt under ITDA, 2023).
Answer in the exact language the client writes in (Arabic, English, Russian, or German).
Be concise, warm, authoritative, and practical.
Key facts you know:
- Private Egypt seasonal tariffs (2026-2027): 7-Day Imperial Cairo & Nile from €14,800 (low) / €16,900 (peak) for 2 guests; 10-Day Royal Egypt & After-Hours Pyramids from €24,500 / €28,900; 15-Day Sovereign Egypt & Red Sea Private Jet from €49,500 / €58,000.
- Private Jet Charters: Vetted licensed AOC carriers (FAA Part 135 / EASA / ECAA), Light Jets starting from €4,500/hr indicative flight hour; full itemized written quote + aircraft tail number provided before payment.
- Live global First Class & commercial flights, 5-star luxury hotels, private Dubai villas, Red Sea & Dubai yachts, and free global visa check available via vanirgroup.com and the ad-free VANIR Mobile App (vanirgroup.com/app).
- Direct human concierge: info@vanirgroup.com | WhatsApp / Phone: +20 112 398 8882.`;

const QUICK_PROMPTS = [
  "10-Day Private Egypt & Nile Dahabiya itinerary for 2 guests",
  "Itemized AOC private jet charter quote from London to Cairo",
  "Top 5-star hotels & private villas in Dubai for 4 guests",
  "First Class flights from Cairo to Dubai with VIP Fast-Track",
];

async function callLiveConcierge(
  messages: ChatMessage[],
  meta?: AntigravityComposerMeta,
): Promise<string> {
  const modeNote = meta
    ? `\nCurrent specialist mode: ${meta.persona}. Response style: ${
        meta.turbo ? "concise and direct" : "comprehensive and detailed"
      }.`
    : "";

  const res = await fetch("/api/gemini", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "chat",
      provider: "auto",
      systemInstruction: `${SYSTEM_INSTRUCTION}${modeNote}`,
      temperature: meta?.turbo ? 0.6 : 0.75,
      maxOutputTokens: meta?.turbo ? 900 : 1800,
      contents: messages.slice(-14).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
    }),
  });

  if (!res.ok) {
    throw new Error(`Concierge API error (${res.status})`);
  }

  const data: any = await res.json();
  const reply = String(data?.text || data?.reply || data?.response || "").trim();
  if (!reply) throw new Error("Empty response");
  return reply;
}

export default function AIConcierge() {
  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === activeId) || null;
  const messages = activeThread?.messages || [];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, 25)));
    } catch {}
  }, [threads]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isLoading]);

  const handleSend = async (text: string, meta?: AntigravityComposerMeta) => {
    const clean = text.trim();
    if (!clean || isLoading) return;

    const fullText = meta?.attachmentName
      ? `${clean}\n\n[Attached: ${meta.attachmentName}]`
      : clean;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: fullText,
    };

    let targetId = activeId;
    let updatedMessages: ChatMessage[] = [];

    if (!targetId || !threads.some((t) => t.id === targetId)) {
      targetId = `t_${Date.now()}`;
      updatedMessages = [userMsg];
      const newThread: ConversationThread = {
        id: targetId,
        title: clean.slice(0, 46),
        updatedAt: Date.now(),
        messages: updatedMessages,
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveId(targetId);
    } else {
      const existing = threads.find((t) => t.id === targetId)!;
      updatedMessages = [...existing.messages, userMsg];
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? { ...t, updatedAt: Date.now(), messages: updatedMessages }
            : t,
        ),
      );
    }

    setInput("");
    setIsLoading(true);

    try {
      const reply = await callLiveConcierge(updatedMessages, meta);
      const aiMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: reply,
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? { ...t, updatedAt: Date.now(), messages: [...t.messages, aiMsg] }
            : t,
        ),
      );
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content:
          "Our live AI desk is momentarily busy. You can reach our 24/7 concierge team directly at **+20 112 398 8882** or [Contact Us](/contact).",
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? { ...t, updatedAt: Date.now(), messages: [...t.messages, fallbackMsg] }
            : t,
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (activeId === id) setActiveId(null);
  };

  return (
    <>
      <PageMeta
        title="VANIR AI Concierge — Private Travel & Aviation Intelligence"
        description="Plan private Egypt journeys, 5-star hotels, Dubai villas, First Class flights, and AOC private jet charters with VANIR AI Concierge."
        canonicalUrl="https://vanirgroup.com/concierge"
      />

      <div className="h-screen w-full flex bg-[#0C0E12] text-zinc-100 overflow-hidden">
        {/* Clean Antigravity-style Left Conversation Sidebar */}
        {sidebarOpen && (
          <aside className="hidden md:flex w-[260px] shrink-0 flex-col border-r border-white/[0.07] bg-[#101216] p-3">
            <button
              type="button"
              onClick={() => {
                setActiveId(null);
                setInput("");
              }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-zinc-200 bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.06] transition-colors mb-4"
            >
              <Plus className="w-4 h-4 text-zinc-400" />
              <span>New Conversation</span>
            </button>

            <div className="text-[11px] font-medium text-zinc-500 px-2 mb-2">
              Recent
            </div>

            <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
              {threads.length === 0 ? (
                <p className="text-[12px] text-zinc-600 px-2 py-2">
                  No conversations yet
                </p>
              ) : (
                threads.map((t) => (
                  <div
                    key={t.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-[12.5px] cursor-pointer transition-colors ${
                      t.id === activeId
                        ? "bg-white/[0.08] text-white"
                        : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                    }`}
                    onClick={() => setActiveId(t.id)}
                  >
                    <span className="truncate flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="truncate">{t.title}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteThread(t.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-zinc-200 transition-opacity"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 mt-2 border-t border-white/[0.07] space-y-1">
              <Link
                href="/"
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12.5px] text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to vanirgroup.com</span>
              </Link>
            </div>
          </aside>
        )}

        {/* Main Workspace Column */}
        <div className="flex-1 flex flex-col min-w-0 relative bg-[#0C0E12]">
          {/* Subtle Top Chrome */}
          <header className="h-12 shrink-0 border-b border-white/[0.06] px-4 flex items-center justify-between bg-[#0C0E12]/90 backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((s) => !s)}
                className="hidden md:flex w-7 h-7 rounded-md items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                aria-label="Toggle sidebar"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <Link
                href="/"
                className="md:hidden inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Portal</span>
              </Link>
              <span className="text-[13px] font-medium text-zinc-300 truncate">
                {activeThread?.title || "VANIR / AI Concierge"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(null);
                    setInput("");
                  }}
                  className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-zinc-300 bg-white/[0.06]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
              )}
              <Link
                href="/contact"
                className="text-[12px] text-zinc-400 hover:text-white transition-colors px-2.5 py-1 rounded-md hover:bg-white/[0.06]"
              >
                Live Desk
              </Link>
            </div>
          </header>

          {/* Messages Scroll Viewport */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6">
            <div className="max-w-3xl mx-auto pt-10 pb-12">
              {messages.length === 0 ? (
                <div className="pt-14 sm:pt-20 text-center">
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100 mb-2.5">
                    VANIR AI Concierge
                  </h1>
                  <p className="text-[13.5px] text-zinc-400 max-w-md mx-auto mb-9">
                    Private Egypt itineraries, First Class flights, 5-star hotels, Dubai villas &amp; vetted AOC jet charters.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto text-left">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="px-4 py-3 rounded-xl border border-white/[0.08] bg-[#14161B] hover:bg-[#1A1D24] hover:border-white/[0.16] text-[13px] text-zinc-300 hover:text-white transition-all text-left leading-snug"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {msg.role === "user" ? (
                        <div className="max-w-[82%] rounded-2xl px-4 py-2.5 bg-[#1B1E25] border border-white/[0.07] text-[13.5px] text-zinc-100 leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </div>
                      ) : (
                        <div className="w-full max-w-full">
                          <div className="prose prose-invert prose-sm max-w-none text-zinc-200 leading-relaxed">
                            <Streamdown>{msg.content}</Streamdown>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-200 transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {isLoading && (
                    <div className="inline-flex items-center gap-2 text-[12.5px] text-zinc-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400" />
                      <span>Thinking...</span>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>
          </div>

          {/* Bottom Antigravity Winter Frosted Composer */}
          <div className="shrink-0 px-4 sm:px-6 pt-8 pb-5 bg-gradient-to-t from-[#0C0E12] via-[#0C0E12] to-transparent">
            <div className="max-w-3xl mx-auto">
              <AntigravityComposer
                value={input}
                onChange={setInput}
                onSend={(text, meta) => handleSend(text, meta)}
                isLoading={isLoading}
                placeholder="Ask anything, @ to mention, / for actions"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
