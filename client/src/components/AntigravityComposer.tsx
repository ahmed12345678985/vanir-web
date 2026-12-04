import { useState, useRef, useEffect } from "react";
import {
  Plus,
  Sparkles,
  ChevronDown,
  Zap,
  Mic,
  MicOff,
  ArrowRight,
  Loader2,
  Plane,
  Building2,
  Compass,
  Globe,
  Paperclip,
  SlidersHorizontal,
  AudioLines,
  X,
  Check,
  Briefcase,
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
  { id: "royal-concierge", label: "vanir-concierge", desc: "24/7 Travel & Itineraries" },
  { id: "private-aviation", label: "private-aviation", desc: "AOC Jets & Yachts" },
  { id: "egypt-specialist", label: "egypt-specialist", desc: "Pyramids & Nile Dahabiyas" },
  { id: "hotel-curator", label: "hotel-curator", desc: "5-Star Hotels & Villas" },
];

const MODELS = [
  { id: "vanir-pro", label: "VANIR Pro", badge: "Balanced" },
  { id: "vanir-sovereign", label: "VANIR Sovereign", badge: "Deep" },
  { id: "vanir-flash", label: "VANIR Flash", badge: "Instant" },
];

const CONTEXT_ACTIONS = [
  {
    icon: Paperclip,
    label: "Files",
    action: "file" as const,
  },
  {
    icon: Plane,
    label: "Live Flights",
    prompt: "Compare First Class and Business Class flights from Cairo to Dubai.",
  },
  {
    icon: Building2,
    label: "5-Star Hotels & Villas",
    prompt: "Recommend top 5-star hotels and private villas in Dubai for 4 guests.",
  },
  {
    icon: Briefcase,
    label: "Private Jet Quote",
    prompt: "Prepare an itemized AOC private jet charter quote from Europe to Cairo.",
  },
  {
    icon: Compass,
    label: "Egypt Itinerary",
    prompt: "Design a 10-day private Egypt itinerary with a Nile Dahabiya and private Pyramids access.",
  },
  {
    icon: Globe,
    label: "Visa Requirements",
    prompt: "Check visa entry requirements for Egypt, UAE, and Schengen countries.",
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

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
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

      {/* Popover: Add Context ("+") — Antigravity Monochrome Style */}
      {openMenu === "plus" && (
        <div className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-56 rounded-xl border border-white/[0.1] bg-[#181A20]/98 backdrop-blur-xl shadow-[0_18px_48px_rgba(0,0,0,0.75)] p-1.5 text-[12.5px] text-zinc-200">
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
            Add Context
          </div>
          {CONTEXT_ACTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.action === "file") {
                    fileInputRef.current?.click();
                  } else if (item.prompt) {
                    onChange(item.prompt);
                    setOpenMenu(null);
                    textareaRef.current?.focus();
                  }
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.07] text-left transition-colors text-zinc-200"
              >
                <Icon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Popover: Specialist Selector */}
      {openMenu === "persona" && (
        <div className="absolute bottom-[calc(100%+10px)] left-7 z-50 w-60 rounded-xl border border-white/[0.1] bg-[#181A20]/98 backdrop-blur-xl shadow-[0_18px_48px_rgba(0,0,0,0.75)] p-1.5 text-[12.5px] text-zinc-200">
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
            Specialist
          </div>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPersona(p);
                setOpenMenu(null);
              }}
              className={`w-full flex items-center justify-between gap-2 text-left px-2.5 py-2 rounded-lg transition-colors ${
                persona.id === p.id
                  ? "bg-white/[0.08] text-white"
                  : "hover:bg-white/[0.06] text-zinc-300"
              }`}
            >
              <div>
                <div className="font-medium leading-tight">{p.label}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">{p.desc}</div>
              </div>
              {persona.id === p.id && <Check className="w-3.5 h-3.5 text-zinc-200 shrink-0" />}
            </button>
          ))}
        </div>
      )}

      {/* Popover: Model Selector — Antigravity Monochrome Style */}
      {openMenu === "model" && (
        <div className="absolute bottom-[calc(100%+10px)] left-24 z-50 w-64 rounded-xl border border-white/[0.1] bg-[#181A20]/98 backdrop-blur-xl shadow-[0_18px_48px_rgba(0,0,0,0.75)] p-1.5 text-[12.5px] text-zinc-200">
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-400">
            Model
          </div>
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setModel(m);
                setOpenMenu(null);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg transition-colors ${
                model.id === m.id
                  ? "bg-white/[0.08] text-white"
                  : "hover:bg-white/[0.06] text-zinc-300"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span className="font-medium">{m.label}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.07] text-zinc-400">
                  {m.badge}
                </span>
              </span>
              {model.id === m.id && <Check className="w-3.5 h-3.5 text-zinc-200 shrink-0" />}
            </button>
          ))}
        </div>
      )}

      {/* Main Antigravity Matte Obsidian Composer Frame */}
      <div className="relative rounded-2xl border border-white/[0.12] bg-[#14161B] shadow-[0_10px_36px_rgba(0,0,0,0.55)] transition-colors focus-within:border-white/[0.22]">
        <WinterFrostAccent
          skyHeight={compact ? 48 : 66}
          maxDrift={compact ? 5 : 6.5}
          compact={compact}
        />

        <div className="relative z-20 px-3.5 pt-3 pb-2.5">
          {attachmentName && (
            <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.07] border border-white/[0.1] text-[11px] text-zinc-200">
              <Paperclip className="w-3 h-3 text-zinc-400" />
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
            className="w-full bg-transparent text-[13.5px] leading-relaxed text-zinc-100 placeholder:text-zinc-500 resize-none outline-none max-h-28"
          />

          {/* Bottom Controls Bar — Calm Antigravity Monochrome */}
          <div className="mt-2.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 min-w-0 flex-wrap">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === "plus" ? null : "plus")}
                className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                  openMenu === "plus"
                    ? "bg-white/[0.12] text-white"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07]"
                }`}
                title="Add Context"
                aria-label="Add Context"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === "persona" ? null : "persona")}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11.5px] text-zinc-300 hover:text-white hover:bg-white/[0.07] transition-colors max-w-[135px]"
                title="Select Specialist"
              >
                <SlidersHorizontal className="w-3 h-3 text-zinc-400 shrink-0" />
                <span className="truncate">{persona.label}</span>
              </button>

              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === "model" ? null : "model")}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11.5px] text-zinc-300 hover:text-white hover:bg-white/[0.07] transition-colors"
                title="Select Model"
              >
                <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
                <span className="truncate">{model.label}</span>
                <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTurbo((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] transition-colors ${
                  turbo
                    ? "text-zinc-200 hover:bg-white/[0.08]"
                    : "text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.05]"
                }`}
                title={turbo ? "Turbo mode enabled" : "Deep mode enabled"}
              >
                <Zap className="w-3 h-3 text-zinc-400" />
                <span>{turbo ? "Turbo" : "Deep"}</span>
                <ChevronDown className="w-2.5 h-2.5 text-zinc-500" />
              </button>

              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                  listening
                    ? "bg-red-500/20 text-red-400 animate-pulse"
                    : "text-zinc-400 hover:text-white hover:bg-white/[0.08]"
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
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  hasText
                    ? "bg-[#4C8DF6] hover:bg-[#5E99F8] text-white shadow-md"
                    : "bg-zinc-100 hover:bg-white text-zinc-950"
                } disabled:opacity-50`}
                title={hasText ? "Send message" : "Add Context"}
                aria-label={hasText ? "Send message" : "Add Context"}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : hasText ? (
                  <ArrowRight className="w-4 h-4 stroke-[2.25]" />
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
