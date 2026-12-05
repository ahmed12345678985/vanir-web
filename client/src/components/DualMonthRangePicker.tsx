import { useState, useMemo } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DualMonthRangePickerProps {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  onChange: (start: string, end: string) => void;
  singleDate?: boolean;
  startLabel?: string;
  endLabel?: string;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatShort(iso: string): string {
  if (!iso) return "Select";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export default function DualMonthRangePicker({
  startDate,
  endDate,
  onChange,
  singleDate = false,
  startLabel = "Departure",
  endLabel = "Return",
}: DualMonthRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState<"start" | "end">("start");

  const todayIso = useMemo(() => toIso(new Date()), []);

  const initialBase = useMemo(() => {
    if (startDate) {
      const [y, m] = startDate.split("-").map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [startDate]);

  const [baseMonth, setBaseMonth] = useState<Date>(initialBase);

  const secondMonth = useMemo(
    () => new Date(baseMonth.getFullYear(), baseMonth.getMonth() + 1, 1),
    [baseMonth]
  );

  const handleDayClick = (iso: string) => {
    if (iso < todayIso) return;
    if (singleDate) {
      onChange(iso, iso);
      setOpen(false);
      return;
    }

    if (activeField === "start" || !startDate || iso < startDate) {
      const nextEnd = endDate && endDate >= iso ? endDate : iso;
      onChange(iso, nextEnd);
      setActiveField("end");
    } else {
      onChange(startDate, iso);
      setActiveField("start");
    }
  };

  const handleReset = () => {
    const t = new Date();
    const s = toIso(new Date(t.getTime() + 7 * 86400000));
    const e = toIso(new Date(t.getTime() + 14 * 86400000));
    onChange(s, e);
    setActiveField("start");
  };

  const renderMonth = (monthDate: Date) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<string | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toIso(new Date(year, month, d)));
    }

    return (
      <div className="w-full sm:w-[260px]">
        <div className="text-center text-sm font-semibold text-white mb-3">
          {MONTH_NAMES[month]} {year}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-white/45 mb-1.5">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1 font-medium">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
          {cells.map((iso, idx) => {
            if (!iso) return <div key={`empty-${idx}`} />;
            const isPast = iso < todayIso;
            const isStart = iso === startDate;
            const isEnd = !singleDate && iso === endDate;
            const inRange =
              !singleDate && startDate && endDate && iso > startDate && iso < endDate;

            return (
              <button
                key={iso}
                type="button"
                disabled={isPast}
                onClick={() => handleDayClick(iso)}
                className={`h-8 w-full flex items-center justify-center rounded-md transition-all text-xs font-medium ${
                  isPast
                    ? "text-white/20 cursor-not-allowed"
                    : isStart || isEnd
                    ? "bg-[#D4A853] text-black font-bold shadow-md"
                    : inRange
                    ? "bg-[#D4A853]/20 text-[#F5E6B8] rounded-none"
                    : "text-white/85 hover:bg-white/10"
                }`}
              >
                {Number(iso.split("-")[2])}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-full h-11 rounded-lg bg-black/50 border border-white/15 hover:border-[#D4A853]/60 px-3 text-left flex items-center justify-between gap-2 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CalendarIcon className="w-4 h-4 text-[#D4A853] shrink-0" />
            <span className="text-xs sm:text-sm text-white truncate">
              {singleDate
                ? formatShort(startDate)
                : `${formatShort(startDate)}  —  ${formatShort(endDate)}`}
            </span>
          </div>
          <span className="text-[10px] text-[#D4A853] font-semibold shrink-0">
            {singleDate ? startLabel : "Dates"}
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="center"
        className="w-[94vw] sm:w-auto max-w-[600px] max-h-[82vh] overflow-y-auto p-3 sm:p-4 bg-[#11161f] border border-[#D4A853]/35 text-white shadow-2xl rounded-2xl z-50"
      >
        {/* Top Bar matching reference screenshot in Art Deco Black & Gold */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveField("start")}
              className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 transition-colors ${
                activeField === "start"
                  ? "border-[#D4A853] bg-[#D4A853]/15 text-white"
                  : "border-white/15 bg-black/40 text-white/70"
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5 text-[#D4A853]" />
              <span>{startLabel}: {formatShort(startDate)}</span>
            </button>

            {!singleDate && (
              <button
                type="button"
                onClick={() => setActiveField("end")}
                className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 transition-colors ${
                  activeField === "end"
                    ? "border-[#D4A853] bg-[#D4A853]/15 text-white"
                    : "border-white/15 bg-black/40 text-white/70"
                }`}
              >
                <span>{endLabel}: {formatShort(endDate)}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-white/60 hover:text-[#D4A853] inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Dual Month Grid */}
        <div className="relative flex flex-col sm:flex-row gap-6 items-start">
          <button
            type="button"
            onClick={() =>
              setBaseMonth(new Date(baseMonth.getFullYear(), baseMonth.getMonth() - 1, 1))
            }
            aria-label="Previous month"
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-white/80 absolute left-0 top-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setBaseMonth(new Date(baseMonth.getFullYear(), baseMonth.getMonth() + 1, 1))
            }
            aria-label="Next month"
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-white/80 absolute right-0 top-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {renderMonth(baseMonth)}
          <div className="hidden sm:block w-[1px] self-stretch bg-white/10" />
          {renderMonth(secondMonth)}
        </div>

        {/* Footer Done Button */}
        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(false)}
            className="bg-[#D4A853] text-black hover:bg-[#e8be68] font-bold px-6 text-xs"
          >
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
