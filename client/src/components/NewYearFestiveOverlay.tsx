import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { X, ArrowRight } from "lucide-react";

const TARGET_NEW_YEAR = new Date("2027-01-01T00:00:00").getTime();

function getTimeLeft() {
  const diff = Math.max(0, TARGET_NEW_YEAR - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return { days, hours, mins, secs };
}

export default function NewYearFestiveOverlay() {
  const [location, setLocation] = useLocation();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem("vanir_nye_2027_dismissed") === "1";
    } catch {
      return false;
    }
  });
  const [timeLeft, setTimeLeft] = useState(getTimeLeft);

  const isAdminRoute = location.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute || dismissed) return;
    const timer = setInterval(() => setTimeLeft(getTimeLeft()), 1000);
    return () => clearInterval(timer);
  }, [isAdminRoute, dismissed]);

  if (isAdminRoute || dismissed) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 w-[310px] sm:w-[344px] rounded-2xl overflow-visible shadow-[0_20px_50px_rgba(0,0,0,0.85)] border border-white/15 bg-[#08090d] text-white">
      {/* Sculpted Snowdrift Cap with Icicles on Top Edge */}
      <svg
        viewBox="0 0 360 28"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -top-3 left-0 w-full h-7 drop-shadow-[0_2px_6px_rgba(255,255,255,0.22)]"
      >
        <path
          d="M0,16 Q22,2 48,14 T96,12 T144,15 T192,10 T240,15 T288,11 T336,14 L360,12 L360,26 Q342,28 334,20 Q325,28 318,21 Q300,26 286,19 Q268,28 256,20 Q232,26 218,18 Q195,28 182,19 Q160,27 146,19 Q120,28 106,19 Q82,27 68,18 Q44,28 30,19 Q12,26 0,20 Z"
          fill="#FFFFFF"
        />
      </svg>

      <div className="relative p-4 pt-5">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-red-500">
              New Year 2027 Gala
            </p>
            <p className="text-[10px] font-medium text-white/55 mt-0.5">
              Winter Snow Edition • Limited VIP Seats
            </p>
          </div>

          <button
            type="button"
            aria-label="Close New Year banner"
            onClick={() => {
              setDismissed(true);
              try {
                sessionStorage.setItem("vanir_nye_2027_dismissed", "1");
              } catch {}
            }}
            className="text-white/45 hover:text-white hover:bg-white/10 rounded-full p-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Black & Ruby-Red Countdown Tiles */}
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {[
            { val: timeLeft.days, label: "DAYS" },
            { val: timeLeft.hours, label: "HRS" },
            { val: timeLeft.mins, label: "MIN" },
            { val: timeLeft.secs, label: "SEC" },
          ].map((unit, idx) => (
            <div
              key={unit.label}
              className={`rounded-xl py-2 px-1 text-center border ${
                idx === 0
                  ? "bg-gradient-to-b from-[#dc2626] to-[#991b1b] text-white border-red-500/40 shadow-md shadow-red-600/20"
                  : "bg-[#12141c] text-red-400 border-white/10"
              }`}
            >
              <p className="text-base sm:text-lg font-black leading-none tabular-nums">
                {String(unit.val).padStart(2, "0")}
              </p>
              <p
                className={`text-[9px] font-bold tracking-wider mt-1 ${
                  idx === 0 ? "text-red-100" : "text-white/45"
                }`}
              >
                {unit.label}
              </p>
            </div>
          ))}
        </div>

        {/* Footer Strip */}
        <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-white/10">
          <span className="text-[11px] font-semibold text-white/80">
            VIP Nile, Dubai &amp; Private Jet
          </span>
          <button
            type="button"
            onClick={() => setLocation("/offers")}
            className="text-[11px] font-bold text-white bg-gradient-to-r from-[#dc2626] to-[#b91c1c] hover:from-[#ef4444] hover:to-[#dc2626] px-3 py-1.5 rounded-full inline-flex items-center gap-1 shrink-0 shadow-sm shadow-red-600/25 transition-all"
          >
            Offers <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
