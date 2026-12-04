import { useState, useRef, useEffect } from "react";
import { AntigravityComposer, type AntigravityComposerMeta } from "./AntigravityComposer";
import { X, Loader2, ChevronDown, Maximize2, Sparkles } from "lucide-react";
import { Streamdown } from "streamdown";
import { useLocation, Link } from "wouter";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SYSTEM_INSTRUCTION =
  "You are VANIR AI Concierge for VANIR GROUP (vanirgroup.com). Reply in the user's language (Arabic, English, Russian, or German). Be concise, refined, and helpful on luxury Egypt tours, 5-star hotels, Dubai villas, First Class flights, and AOC private jet charters (starting from €4,500/hr).";

export function PublicAIConcierge() {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Welcome to **VANIR Concierge**. How may I help plan your flights, 5-star hotels, private villas, or bespoke Egypt itinerary today?",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isLoading]);

  const handleSend = async (text?: string, meta?: AntigravityComposerMeta) => {
    const messageText = (text || input).trim();
    if (!messageText || isLoading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: messageText },
    ];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      // Gemini requires contents to start with a "user" turn (exclude initial static greeting)
      const apiTurns = nextMessages
        .slice(-10)
        .filter((m, i) => !(i === 0 && m.role === "assistant"));
      const firstUserIdx = apiTurns.findIndex((m) => m.role === "user");
      const validContents = (firstUserIdx >= 0 ? apiTurns.slice(firstUserIdx) : apiTurns).map(
        (m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }),
      );

      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "chat",
          provider: "auto",
          systemInstruction: `${SYSTEM_INSTRUCTION}${
            meta ? ` Specialist: ${meta.persona}.` : ""
          }`,
          temperature: meta?.turbo ? 0.6 : 0.75,
          maxOutputTokens: 1200,
          contents: validContents,
        }),
      });
      const data: any = await res.json();
      const reply = String(data?.text || data?.reply || "").trim();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            reply ||
            "You can reach our 24/7 concierge team directly via [Contact Us](/contact) or WhatsApp `+20 112 398 8882`.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Our 24/7 concierge team is ready to assist via [Contact Us](/contact) or `+20 112 398 8882`.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (
    location.startsWith("/admin") ||
    location === "/concierge" ||
    location === "/ai-concierge" ||
    location === "/ai" ||
    location === "/ai-studio"
  ) {
    return null;
  }

  return (
    <>
      {/* Subtle Monochrome Floating Toggle Button */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-12 h-12 rounded-full bg-[#14161B] border border-white/[0.16] hover:border-white/[0.3] flex items-center justify-center text-zinc-100 shadow-2xl hover:scale-105 active:scale-95 transition-all"
          aria-label="Open AI Concierge"
        >
          {isOpen ? (
            <X className="w-5 h-5 text-zinc-300" />
          ) : (
            <Sparkles className="w-5 h-5 text-sky-400" />
          )}
        </button>
      </div>

      {/* Floating Concierge Drawer */}
      {isOpen && (
        <div className="fixed bottom-22 right-4 sm:right-6 w-[94vw] sm:w-[430px] h-[540px] max-h-[82vh] z-50 rounded-2xl border border-white/[0.1] bg-[#0C0E12] shadow-2xl flex flex-col overflow-visible text-zinc-100">
          <div className="px-4 py-3 border-b border-white/[0.07] bg-[#101216] rounded-t-2xl flex items-center justify-between">
            <span className="text-[13px] font-medium text-zinc-200">
              VANIR AI Concierge
            </span>
            <div className="flex items-center gap-1">
              <Link
                href="/concierge"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] transition"
                title="Open Full Screen"
                aria-label="Open Full Screen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] transition"
                aria-label="Close Concierge"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-[13px]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "user" ? (
                  <div className="max-w-[82%] rounded-2xl px-3.5 py-2 bg-[#1B1E25] border border-white/[0.07] text-zinc-100 leading-relaxed">
                    {msg.content}
                  </div>
                ) : (
                  <div className="max-w-[94%] prose prose-invert prose-sm text-zinc-200 leading-relaxed">
                    <Streamdown>{msg.content}</Streamdown>
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="inline-flex items-center gap-2 text-xs text-zinc-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-[#0C0E12] border-t border-white/[0.07] rounded-b-2xl">
            <AntigravityComposer
              value={input}
              onChange={setInput}
              onSend={(text, meta) => handleSend(text, meta)}
              isLoading={isLoading}
              placeholder="Ask anything, @ to mention, / for actions"
              compact
            />
          </div>
        </div>
      )}
    </>
  );
}
