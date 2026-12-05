import { useState, useMemo, useRef } from "react";
import { Search, Upload, Check, X, Loader2, FolderOpen } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { uploadDirectMedia, compressImageToDataUri } from "@/lib/siteSettingsApi";
import { ZX_BLOG_IMAGES } from "@/lib/zxMediaPool";

interface MediaItem {
  url: string;
  label: string;
  category: "hotels" | "destinations" | "icons3d" | "zx" | "uploaded";
}

const ZX_LIBRARY_ITEMS: MediaItem[] = ZX_BLOG_IMAGES.slice(0, 48).map((url, idx) => ({
  url,
  label: `ZX Luxury Collection #${idx + 1}`,
  category: "zx" as const,
}));

const CURATED_PHOTO_LIBRARY: MediaItem[] = [
  // Hotels
  { url: "/images/hotels-real/caimn-view-0063-hor-clsc.webp", label: "Nile Luxury Hotel View", category: "hotels" },
  { url: "/images/hotels-real/caimn-pool-0067-hor-clsc.webp", label: "Royal Infinity Pool", category: "hotels" },
  { url: "/images/hotels-real/caimn-suite-0071-hor-clsc.webp", label: "Presidential Nile Suite", category: "hotels" },
  { url: "/images/hotels-real/caimn-lobby-0059-hor-clsc.webp", label: "Grand Marble Lobby", category: "hotels" },
  { url: "/images/hotels-real/damac-maison-mall-street-1.webp", label: "DAMAC Maison Mall Street", category: "hotels" },
  { url: "/images/hotels-real/four-seasons-dubai-1.webp", label: "Four Seasons Resort", category: "hotels" },
  { url: "/images/hotels-real/burj-al-arab-1.webp", label: "Burj Al Arab Royal Suite", category: "hotels" },
  { url: "/images/hotels-real/atlantis-royal-1.webp", label: "Atlantis The Royal", category: "hotels" },
  // Destinations & Luxury Travel
  { url: "/images/Luxury Private Jet Interior with Warm Ambient Elegance ✨.jpeg", label: "VIP Private Jet Cabin", category: "destinations" },
  { url: "/images/hero-pyramids.jpg", label: "Giza Pyramids Sunset", category: "destinations" },
  { url: "/images/luxor-temple.jpg", label: "Luxor & Nile Cruise", category: "destinations" },
  { url: "/images/red-sea-yacht.jpg", label: "Red Sea Superyacht", category: "destinations" },
  { url: "/images/aswan-nile.jpg", label: "Aswan Cataract Nile", category: "destinations" },
  { url: "/images/siwa-oasis.jpg", label: "Siwa Desert Oasis", category: "destinations" },
  // 3D Travel Icons
  { url: "/icons/travel-3d/PlaneInBottle.webp", label: "3D Flights & Aviation", category: "icons3d" },
  { url: "/icons/travel-3d/HotelBed.webp", label: "3D Luxury Hotels", category: "icons3d" },
  { url: "/icons/travel-3d/DestinationsGlobe.webp", label: "3D Global Destinations", category: "icons3d" },
  { url: "/icons/travel-3d/PassporteVisa.webp", label: "3D VIP Visa & Concierge", category: "icons3d" },
  { url: "/icons/travel-3d/AirportTransfer.webp", label: "3D Chauffeur & Limousine", category: "icons3d" },
  { url: "/icons/travel-3d/MobileeSim.webp", label: "3D Global eSIM", category: "icons3d" },
  { url: "/icons/travel-3d/Calendar.webp", label: "3D Bookings Calendar", category: "icons3d" },
  { url: "/icons/travel-3d/Contact.webp", label: "3D Clients & Profiles", category: "icons3d" },
  { url: "/icons/travel-3d/SaveMoney.webp", label: "3D Revenue & Wallet", category: "icons3d" },
  { url: "/icons/travel-3d/SecurityShield.webp", label: "3D Security & Access", category: "icons3d" },
  { url: "/icons/travel-3d/NotificationBell.webp", label: "3D Notifications", category: "icons3d" },
  { url: "/icons/travel-3d/CameraHat.webp", label: "3D Media & Gallery", category: "icons3d" },
  { url: "/icons/travel-3d/BadgeCheck.webp", label: "3D Verified Badge", category: "icons3d" },
  { url: "/icons/travel-3d/SeamlessJourney.webp", label: "3D Seamless Journey", category: "icons3d" },
];

interface ModernMediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  currentValue?: string;
}

export function ModernMediaPickerModal({
  open,
  onClose,
  onSelect,
  currentValue,
}: ModernMediaPickerModalProps) {
  const [tab, setTab] = useState<"all" | "zx" | "hotels" | "destinations" | "icons3d" | "uploaded">("all");
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: uploadedMedia } = trpc.media.list.useQuery(undefined, {
    enabled: open,
  });

  const allItems = useMemo<MediaItem[]>(() => {
    const dbItems: MediaItem[] = Array.isArray(uploadedMedia)
      ? uploadedMedia.map((m: any) => ({
          url: m.url || m.fileUrl || "",
          label: m.filename || m.title || "Uploaded Image",
          category: "uploaded" as const,
        })).filter((m) => Boolean(m.url))
      : [];
    return [...dbItems, ...ZX_LIBRARY_ITEMS, ...CURATED_PHOTO_LIBRARY];
  }, [uploadedMedia]);

  const filtered = useMemo(() => {
    return allItems.filter((item) => {
      if (tab !== "all" && item.category !== tab) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return item.label.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
      }
      return true;
    });
  }, [allItems, tab, query]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadDirectMedia(file, "uploads");
      toast.success("تم رفع الصورة إلى المكتبة بنجاح");
      onSelect(url);
      onClose();
    } catch {
      try {
        const dataUri = await compressImageToDataUri(file);
        onSelect(dataUri);
        onClose();
        toast.success("تم تجهيز الصورة بنجاح");
      } catch {
        toast.error("تعذر رفع الصورة");
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0d1117] border border-white/10 shadow-2xl overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#141923] border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/icons/travel-3d/CameraHat.webp" alt="" className="w-11 h-11 object-contain" />
            <div>
              <h3 className="text-base font-bold text-white">مكتبة الصور الحديثة (Modern Photo Library)</h3>
              <p className="text-xs text-white/55">اختر صورة من الفنادق أو الوجهات أو الأيقونات 3D أو ارفع صورة جديدة</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-red-500/20 hover:text-red-400 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 bg-[#0d1117] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "All" },
              { id: "zx", label: "ZX Collection" },
              { id: "hotels", label: "Hotels" },
              { id: "destinations", label: "Destinations" },
              { id: "icons3d", label: "3D Icons" },
              { id: "uploaded", label: "Uploaded" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  tab === t.id
                    ? "bg-[#D4A853] text-black shadow-sm"
                    : "bg-[#141923] text-white/70 border border-white/10 hover:bg-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث عن صورة..."
                className="pl-8 pr-3 py-1.5 rounded-full bg-[#141923] border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4A853] w-44"
              />
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4A853] text-black text-xs font-bold shadow-sm hover:bg-[#e8be68] disabled:opacity-50"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              <span>رفع صورة</span>
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-white/40 gap-2">
              <FolderOpen className="w-10 h-10 opacity-40" />
              <p className="text-sm">لا توجد صور مطابقة للبحث</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filtered.map((item, idx) => {
                const isSelected = currentValue === item.url;
                return (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      onSelect(item.url);
                      onClose();
                    }}
                    className={`group relative rounded-xl overflow-hidden bg-[#141923] border text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      isSelected
                        ? "border-[#D4A853] ring-2 ring-[#D4A853]/40"
                        : "border-white/10"
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#090d14] flex items-center justify-center overflow-hidden p-1">
                      <img
                        src={item.url}
                        alt={item.label}
                        className={`w-full h-full ${
                          item.category === "icons3d" ? "object-contain p-2.5" : "object-cover rounded-lg"
                        } group-hover:scale-105 transition-transform duration-300`}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "/icons/travel-3d/CameraHat.webp";
                        }}
                      />
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-white/85 truncate">{item.label}</span>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-[#D4A853] text-black flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
