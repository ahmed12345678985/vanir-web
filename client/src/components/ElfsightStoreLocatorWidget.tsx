import { useState } from "react";
import { MapPin, Phone, Clock, ExternalLink } from "lucide-react";

interface HubLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  mapQuery: string;
  directionsUrl: string;
}

const HUBS: HubLocation[] = [
  {
    id: "cairo",
    name: "Vanir Group Headquarters",
    city: "Cairo, Egypt",
    address: "203 Salah Salem St, El-Gamaleya, Cairo Governorate 4420120, Egypt",
    phone: "+20 112 398 8882",
    hours: "24/7 VIP Concierge",
    mapQuery: "203+Salah+Salem+St+Cairo+Egypt",
    directionsUrl: "https://www.google.com/maps/search/?api=1&query=30.0497029,31.2756062",
  },
  {
    id: "luxor",
    name: "Nile & Upper Egypt Desk",
    city: "Luxor & Aswan, Egypt",
    address: "Corniche El Nile, Luxor — Private Dahabiya & Temple Access",
    phone: "+20 112 398 8882",
    hours: "Daily • 06:00 – 23:00",
    mapQuery: "Corniche+El+Nile+Luxor+Egypt",
    directionsUrl: "https://www.google.com/maps/search/?api=1&query=Luxor+Temple+Egypt",
  },
  {
    id: "dubai",
    name: "Middle East Aviation & Yacht Hub",
    city: "Dubai, UAE",
    address: "DIFC & Al Maktoum VIP FBO Terminal, Dubai",
    phone: "+20 112 398 8882",
    hours: "24/7 Flight & Charter Desk",
    mapQuery: "DIFC+Dubai+UAE",
    directionsUrl: "https://www.google.com/maps/search/?api=1&query=DIFC+Dubai+UAE",
  },
  {
    id: "zurich",
    name: "DACH & European Concierge",
    city: "Zurich, Switzerland",
    address: "Bahnhofstrasse & Zurich Airport General Aviation Center",
    phone: "+20 112 398 8882",
    hours: "24/7 Private Jet Desk",
    mapQuery: "Zurich+Airport+Switzerland",
    directionsUrl: "https://www.google.com/maps/search/?api=1&query=Zurich+Airport+Switzerland",
  },
];

export function ElfsightStoreLocatorWidget({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const [activeHub, setActiveHub] = useState<HubLocation>(HUBS[0]);

  if (compact) {
    return (
      <div className={`w-full rounded-2xl bg-[#0d1117]/95 border border-[#D4A853]/25 overflow-hidden shadow-2xl flex flex-col ${className}`}>
        <div className="p-3 bg-[#0a0d12] border-b border-white/10 flex flex-wrap gap-2">
          {HUBS.map((hub) => {
            const selected = hub.id === activeHub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setActiveHub(hub)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                  selected
                    ? "bg-[#D4A853] text-black font-bold"
                    : "bg-white/5 text-white/75 border border-white/10 hover:text-white"
                }`}
              >
                <MapPin className="w-3 h-3" />
                <span>{hub.city.split(",")[0]}</span>
              </button>
            );
          })}
        </div>
        <div className="flex-1 flex flex-col min-h-[420px] sm:min-h-[480px] bg-[#0c0f16]">
          <iframe
            key={activeHub.id}
            src={`https://maps.google.com/maps?q=${activeHub.mapQuery}&t=m&z=14&output=embed&iwloc=near`}
            width="100%"
            height="100%"
            style={{ border: 0, minHeight: "420px", flex: 1 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            title={`${activeHub.name} — ${activeHub.city}`}
          />
          <div className="p-3 sm:px-4 bg-[#0a0d12] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-white/80 truncate">
              <span className="font-bold text-[#E5C17A]">{activeHub.name}</span> — {activeHub.address}
            </div>
            <a
              href={activeHub.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D4A853] hover:bg-[#E5C17A] text-black text-xs font-bold transition-colors shrink-0"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full rounded-2xl bg-[#0d1117]/95 border border-[#D4A853]/25 overflow-hidden shadow-2xl ${className}`}>
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Locations List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 p-4 sm:p-5 space-y-2.5 bg-[#0a0d12]">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#D4A853]">
              Official Locations ({HUBS.length})
            </span>
            <span className="text-[11px] text-emerald-400 font-semibold">● Live 24/7</span>
          </div>

          {HUBS.map((hub) => {
            const selected = hub.id === activeHub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setActiveHub(hub)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  selected
                    ? "bg-[#D4A853]/12 border-[#D4A853]/60 shadow-md"
                    : "bg-white/[0.02] border-white/10 hover:border-white/25 hover:bg-white/[0.04]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">{hub.name}</p>
                    <p className="text-xs text-[#E5C17A] font-medium mt-0.5">{hub.city}</p>
                  </div>
                  <MapPin className={`w-4 h-4 shrink-0 mt-0.5 ${selected ? "text-[#D4A853]" : "text-white/40"}`} />
                </div>
                <p className="text-[11px] text-white/55 mt-1.5 leading-relaxed">{hub.address}</p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-white/60">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#D4A853]" /> {hub.hours}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#D4A853]" /> {hub.phone}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Interactive Map */}
        <div className="lg:col-span-8 flex flex-col min-h-[460px] sm:min-h-[540px] relative bg-[#0c0f16]">
          <iframe
            key={activeHub.id}
            src={`https://maps.google.com/maps?q=${activeHub.mapQuery}&t=m&z=14&output=embed&iwloc=near`}
            width="100%"
            height="100%"
            style={{ border: 0, minHeight: "480px", flex: 1 }}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
            title={`${activeHub.name} — ${activeHub.city}`}
          />
          <div className="p-3 sm:px-4 bg-[#0a0d12] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-white/80 truncate">
              <span className="font-bold text-[#E5C17A]">{activeHub.name}</span> — {activeHub.city}
            </div>
            <a
              href={activeHub.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D4A853] hover:bg-[#E5C17A] text-black text-xs font-bold transition-colors shrink-0"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ElfsightStoreLocatorWidget;
