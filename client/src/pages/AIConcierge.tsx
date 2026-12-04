import { useState, useRef, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Streamdown } from "streamdown";
import { PageMeta } from "@/components/PageMeta";
import {
  AntigravityComposer,
  type AntigravityComposerMeta,
} from "@/components/AntigravityComposer";
import {
  ArrowLeft,
  Plus,
  Loader2,
  Copy,
  Check,
  Plane,
  Building2,
  Crown,
  Compass,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  meta?: AntigravityComposerMeta;
}

const STARTER_CARDS = [
  {
    icon: Compass,
    title: "10-Day Private Egypt & Nile Dahabiya",
    subtitle: "After-hours Pyramids, private Egyptologist & luxury Nile suite",
    prompt:
      "Design a 10-day private luxury Egypt itinerary for 2 guests including after-hours Great Pyramid access, 5-star Cairo palace, and a private Luxor-to-Aswan Dahabiya.",
  },
  {
    icon: Crown,
    title: "Private Jet Charter Quote",
    subtitle: "Vetted AOC carriers starting from €4,500/hr for Light Jets",
    prompt:
      "Prepare an itemized private jet charter estimate via licensed AOC operators from London or Zurich to Cairo for 4 passengers.",
  },
  {
    icon: Building2,
    title: "5★ Hotels & Private Dubai Villas",
    subtitle: "Curated suites, beachfront resorts & VIP arrival privileges",
    prompt:
      "Recommend the finest 5-star luxury hotels and private villas in Dubai for a 5-night family escape with airport VIP fast-track.",
  },
  {
    icon: Plane,
    title: "First Class Flights & Fast-Track",
    subtitle: "Live global airline routes, lounges & chauffeur transfers",
    prompt:
      "Compare First Class and Business Class flight options from Cairo to Dubai or Europe with VIP airport tarmac fast-track.",
  },
];

export default function AIConcierge() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const chatMutation = trpc.aiCommand.publicChat.useMutation({
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: data.response,
        },
      ]);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content:
            "Thank you for reaching out to **VANIR GROUP**. Our 24/7 royal concierge desk is available immediately via [Contact Us](/contact), WhatsApp `+20 112 398 8882`, or our [Booking Portal](/booking).",
        },
      ]);
    },
  });

  const handleSend = (text: string, meta?: AntigravityComposerMeta) => {
    const clean = text.trim();
    if (!clean || chatMutation.isPending) return;

    const decoratedPrompt =
      meta?.attachmentName
        ? `${clean}\n\n[Attached document: ${meta.attachmentName}]`
        : clean;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: decoratedPrompt,
      meta,
    };

    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");

    const modeHint = meta
      ? `[Specialist: ${meta.persona} | Mode: ${meta.turbo ? "Turbo concise" : "Detailed itinerary"}]\n`
      : "";

    chatMutation.mutate({
      messages: next.map((m, i) => ({
        role: m.role,
        content: i === next.length - 1 ? `${modeHint}${m.content}` : m.content,
      })),
    });
  };

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <>
      <PageMeta
        title="VANIR AI Concierge — 24/7 Luxury Travel & Private Aviation Assistant"
        description="Converse directly with VANIR AI Concierge to plan bespoke Egypt tours, 5-star hotels, private Dubai villas, live First Class flights, and AOC private jet charters."
        canonicalUrl="https://vanirgroup.com/concierge"
      />

      <div className="min-h-screen flex flex-col bg-[#05070D] text-zinc-100 relative overflow-x-hidden">
        {/* Subtle Ambient Background Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(25, 48, 98, 0.35) 0%, transparent 65%), radial-gradient(circle at 82% 85%, rgba(212, 175, 55, 0.08) 0%, transparent 45%)",
          }}
        />

        {/* Minimal Top Header */}
        <header className="sticky top-0 z-30 border-b border-white/8 bg-[#05070D]/85 backdrop-blur-xl">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors px-2.5 py-1.5 rounded-lg hover:bg-white/5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Portal</span>
              </Link>
              <div className="h-4 w-px bg-white/10" />
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/vanir-app-icon.png"
                  alt="VANIR"
                  className="w-8 h-8 rounded-lg border border-[#D4AF37]/50"
                />
                <div>
                  <h1 className="text-sm font-bold tracking-wide text-white leading-none">
                    VANIR <span className="text-[#E2BE5B]">AI Concierge</span>
                  </h1>
                  <p className="text-[10.5px] text-zinc-400 mt-0.5">
                    24/7 Sovereign Travel &amp; Aviation Intelligence
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setInput("");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/6 hover:bg-white/12 border border-white/10 text-zinc-200 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#E2BE5B]" />
                  New Chat
                </button>
              )}
              <Link
                href="/contact"
                className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-[#FFF2B8] via-[#D4AF37] to-[#9C7214] text-black hover:opacity-95 transition-opacity"
              >
                Human Concierge
              </Link>
            </div>
          </div>
        </header>

        {/* Main Conversation Canvas */}
        <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-44">
          {messages.length === 0 ? (
            <div className="py-8 sm:py-14 text-center">
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl border border-[#D4AF37]/45 bg-[#0B1429] flex items-center justify-center shadow-[0_0_40px_rgba(212,175,55,0.18)]">
                <img
                  src="/images/vanir-app-icon.png"
                  alt="VANIR"
                  className="w-12 h-12 rounded-xl"
                />
              </div>
              <h2
                className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3"
                style={{ fontFamily: "'Cinzel', Georgia, serif" }}
              >
                Where Shall We Take You{" "}
                <span className="bg-gradient-to-r from-[#FFF2B8] via-[#D4AF37] to-[#9C7214] bg-clip-text text-transparent">
                  Next?
                </span>
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto mb-10">
                Design bespoke Egypt journeys, compare First Class flights, request vetted AOC private jet charters, or curate 5-star stays worldwide.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
                {STARTER_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => handleSend(card.prompt)}
                      className="group p-4 rounded-2xl border border-white/10 bg-[#0B0F1A]/80 hover:bg-[#10182B] hover:border-[#D4AF37]/45 transition-all text-left"
                    >
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <div className="w-8 h-8 rounded-xl bg-[#D4AF37]/12 border border-[#D4AF37]/30 flex items-center justify-center text-[#E2BE5B] group-hover:scale-105 transition-transform">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-bold text-white group-hover:text-[#FFF2B8] transition-colors">
                          {card.title}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed pl-10">
                        {card.subtitle}
                      </p>
                    </button>
                  );
                })}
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
                    <div className="max-w-[82%] rounded-2xl rounded-tr-sm px-4 py-3 bg-white/8 border border-white/12 text-sm text-zinc-100 leading-relaxed">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="w-full max-w-[92%] flex items-start gap-3">
                      <img
                        src="/images/vanir-app-icon.png"
                        alt="VANIR"
                        className="w-7 h-7 rounded-lg border border-[#D4AF37]/40 shrink-0 mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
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
                    </div>
                  )}
                </div>
              ))}

              {chatMutation.isPending && (
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  <img
                    src="/images/vanir-app-icon.png"
                    alt="VANIR"
                    className="w-7 h-7 rounded-lg border border-[#D4AF37]/40"
                  />
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E2BE5B]" />
                    <span>Curating your bespoke response...</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {/* Bottom Pinned Antigravity Frosted Winter Composer */}
        <div className="fixed bottom-0 inset-x-0 z-30 bg-gradient-to-t from-[#05070D] via-[#05070D]/95 to-transparent pt-10 pb-5 px-4">
          <div className="max-w-3xl mx-auto">
            <AntigravityComposer
              value={input}
              onChange={setInput}
              onSend={(text, meta) => handleSend(text, meta)}
              isLoading={chatMutation.isPending}
              placeholder="Ask anything, @ to mention, / for actions"
            />
            <p className="mt-2.5 text-center text-[11px] text-zinc-500">
              VANIR AI Concierge • 24/7 Luxury Travel, Flights, 5★ Hotels &amp; AOC Private Aviation
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
