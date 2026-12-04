import { useState, useRef, useEffect } from "react";
import {
  Plus,
  Sparkles,
  ChevronDown,
  Zap,
  Mic,
  MicOff,
  ArrowUp,
  Loader2,
  Plane,
  Building2,
  Compass,
  Globe,
  Paperclip,
  Crown,
  AudioLines,
  X,
} from "lucide-react";
import { WinterFrostAccent } from "./WinterFrostAccent";

export interface AntigravityComposerMeta {
  persona: string;
  model: string;
  turbo: boolean;
  attachmentName?: string;
}

interface AntigravityComposerProps {
  value: string;
  onChange: (val: string) => void;
  onSend: (text: string, meta: AntigravityComposerMeta) => void;
  disabled?: boolean;
  isLoading?: boolean;
  placeholder?: string;
  compact?: boolean;
}

const PERSONAS = [
  { id: "royal-concierge", label: "royal-concierge", desc: "24/7 VIP Travel & Itineraries" },
  { id: "private-aviation", label: "private-aviation", desc: "Jets, Yachts & Fast-Track" },
  { id: "egypt-specialist", label: "egypt-specialist", desc: "Pyramids, Nile & Dahabiyas" },
  { id: "hotel-curator", label: "hotel-curator", desc: "5★ Palaces & Dubai Villas" },
];

const MODELS = [
  { id: "vanir-pro", label: "VANIR Pro", tag: "Balanced" },
  { id: "vanir-sovereign", label: "VANIR Sovereign", tag: "Deep" },
  { id: "vanir-flash", label: "VANIR Flash", tag: "Instant" },
];

const QUICK_ACTIONS = [
  {
    icon: Plane,
    label: "Live Global Flights",
    prompt: "Find live First Class and Business Class flights from Cairo to Dubai with VIP airport fast-track.",
  },
  {
    icon: Building2,
    label: "5★ Hotels & Dubai Villas",
    prompt: "Recommend top 5-star luxury hotels and private villas in Dubai for 4 guests.",
  },
  {
    icon: Crown,
    label: "Private Jet Charter",
    prompt: "Prepare an itemized private jet charter quote (AOC carrier) from Europe to Cairo.",
  },
  {
    icon: Compass,
    label: "Private Nile Dahabiya",
    prompt: "Design a 10-day private luxury Egypt itinerary with a boutique Nile Dahabiya and after-hours Pyramids.",
  },
  {
    icon: Globe,
    label: "Global Visa Check",
    prompt: "Check visa and passport entry requirements for Egypt, UAE, and Schengen countries.",
  },
];

export function AntigravityComposer({
  value,
  onChange,
  onSend,
  disabled = false,
  isLoading = false,
  placeholder = "Ask anything, @ to mention, / for actions",
  compact = false,
}: AntigravityComposerProps) {
  const [openMenu, setOpenMenu] = useState<"plus" | "persona" | "model" | null>(null);
  const [persona, setPersona] = useState(PERSONAS[0]);
  const [model, setModel] = useState(MODELS[0]);
  const [turbo, setTurbo] = useState(true);
  const [listening, setListening] = useState(false);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Close popovers on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [value]);

  const triggerSend = (overrideText?: string) => {
    const text = (overrideText ?? value).trim();
    if (!text || disabled || isLoading) return;
    setOpenMenu(null);
    onSend(text, {
      persona: persona.id,
      model: model.id,
      turbo,
      attachmentName: attachmentName || undefined,
    });
    setAttachmentName(null);
  };

  const handleVoiceToggle = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      textareaRef.current?.focus();
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          onChange(value ? `${value} ${transcript}` : transcript);
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const hasText = value.trim().length > 0;

  return (
    <div ref={wrapperRef} className="relative w-full">
      {/* Hidden File Input for "+" Attach Action */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setAttachmentName(f.name);
            setOpenMenu(null);
          }
          e.target.value = "";
        }}
      />

      {/* Popover: "+" Quick Actions Menu */}
      {openMenu === "plus" && (
        <div className="absolute bottom-[calc(100%+12px)] left-0 z-50 w-64 rounded-2xl border border-white/15 bg-[#0B0F19]/95 backdrop-blur-xl shadow-2xl p-1.5 text-xs text-zinc-200">
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]/85">
            Quick VIP Actions
          </div>
          {QUICK_ACTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onChange(item.prompt);
                  setOpenMenu(null);
                  textareaRef.current?.focus();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/8 text-left transition-colors"
              >
                <Icon className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span className="truncate font-medium">{item.label}</span>
              </button>
            );
          })}
          <div className="my-1 border-t border-white/10" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/8 text-left transition-colors text-zinc-300"
          >
            <Paperclip className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>Attach Itinerary or Document</span>
          </button>
        </div>
      )}

      {/* Popover: Specialist / Persona Selector */}
      {openMenu === "persona" && (
        <div className="absolute bottom-[calc(100%+12px)] left-6 z-50 w-60 rounded-2xl border border-white/15 bg-[#0B0F19]/95 backdrop-blur-xl shadow-2xl p-1.5 text-xs text-zinc-200">
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Select AI Specialist
          </div>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPersona(p);
                setOpenMenu(null);
              }}
              className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors ${
                persona.id === p.id
                  ? "bg-[#D4AF37]/15 text-[#FFF2B8]"
                  : "hover:bg-white/8 text-zinc-300"
              }`}
            >
              <div className="font-semibold">{p.label}</div>
              <div className="text-[10px] text-zinc-400">{p.desc}</div>
            </button>
          ))}
        </div>
      )}

      {/* Popover: AI Model Selector */}
      {openMenu === "model" && (
        <div className="absolute bottom-[calc(100%+12px)] left-20 z-50 w-52 rounded-2xl border border-white/15 bg-[#0B0F19]/95 backdrop-blur-xl shadow-2xl p-1.5 text-xs text-zinc-200">
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            AI Intelligence Mode
          </div>
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setModel(m);
                setOpenMenu(null);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-colors ${
                model.id === m.id
                  ? "bg-sky-500/15 text-sky-200"
                  : "hover:bg-white/8 text-zinc-300"
              }`}
            >
              <span className="font-semibold">{m.label}</span>
              <span className="text-[10px] text-zinc-400">{m.tag}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Antigravity Frosted Obsidian Composer Box */}
      <div
        className="relative rounded-2xl border border-white/15 bg-[#0B0E14]/95 shadow-[0_12px_40px_rgba(0,0,0,0.65)] transition-colors focus-within:border-[#D4AF37]/45"
      >
        {/* Live Accumulating Snowdrift + Frosted Crystal Ice Corners */}
        <WinterFrostAccent
          skyHeight={compact ? 48 : 66}
          maxDrift={compact ? 5 : 6.5}
          compact={compact}
        />

        <div className="relative z-20 px-3.5 pt-3 pb-2.5">
          {/* Attachment Chip if attached */}
          {attachmentName && (
            <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 border border-white/15 text-[11px] text-zinc-200">
              <Paperclip className="w-3 h-3 text-[#D4AF37]" />
              <span className="max-w-[180px] truncate">{attachmentName}</span>
              <button
                type="button"
                onClick={() => setAttachmentName(null)}
                className="text-zinc-400 hover:text-white"
                aria-label="Remove attachment"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Input Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                triggerSend();
              }
            }}
            placeholder={placeholder}
            disabled={disabled || isLoading}
            rows={1}
            className="w-full bg-transparent text-[13px] leading-relaxed text-zinc-100 placeholder:text-zinc-500 resize-none outline-none max-h-28"
          />

          {/* Bottom Controls Bar — Exact Antigravity Layout */}
          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            {/* Left Controls: + | Specialist | Model */}
            <div className="flex items-center gap-1 min-w-0 flex-wrap">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === "plus" ? null : "plus")}
                className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                  openMenu === "plus"
                    ? "bg-white/15 text-white"
                    : "text-zinc-400 hover:text-white hover:bg-white/10"
                }`}
                title="Quick actions & attachments"
                aria-label="Quick actions"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === "persona" ? null : "persona")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-zinc-300 hover:text-white hover:bg-white/8 transition-colors max-w-[125px]"
                title="Switch AI Specialist"
              >
                <Crown className="w-3 h-3 text-[#D4AF37] shrink-0" />
                <span className="truncate">{persona.label}</span>
              </button>

              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === "model" ? null : "model")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-zinc-300 hover:text-white hover:bg-white/8 transition-colors"
                title="Switch AI Model"
              >
                <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
                <span className="truncate">{model.label}</span>
                <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
              </button>
            </div>

            {/* Right Controls: Turbo | Mic | Circular Action Button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTurbo((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  turbo
                    ? "text-zinc-100 bg-white/8 hover:bg-white/12"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                }`}
                title={turbo ? "Turbo mode enabled (fast VIP answers)" : "Detailed mode"}
              >
                <Zap className={`w-3 h-3 ${turbo ? "text-[#E2BE5B]" : "text-zinc-500"}`} />
                <span>{turbo ? "Turbo" : "Deep"}</span>
              </button>

              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  listening
                    ? "bg-red-500/20 text-red-400 animate-pulse"
                    : "text-zinc-400 hover:text-white hover:bg-white/10"
                }`}
                title={listening ? "Stop voice input" : "Voice dictation"}
                aria-label="Voice input"
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (hasText) {
                    triggerSend();
                  } else {
                    setOpenMenu(openMenu === "plus" ? null : "plus");
                  }
                }}
                disabled={isLoading || disabled}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-md ${
                  hasText
                    ? "bg-gradient-to-br from-[#FFF2B8] via-[#D4AF37] to-[#9C7214] text-black hover:scale-105"
                    : "bg-zinc-100 text-zinc-950 hover:bg-white hover:scale-105"
                } disabled:opacity-50`}
                title={hasText ? "Send message" : "Quick VIP Actions"}
                aria-label={hasText ? "Send message" : "Quick actions"}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : hasText ? (
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                ) : (
                  <AudioLines className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
