/*
 * Design: Art Deco Luxe - Black & Gold
 * Airbnb Villas & Apartments Page: Live SearchApi Airbnb Search + Property Details + VIP Booking
 */
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Home as HomeIcon,
  Star,
  Search,
  Calendar,
  Users,
  MapPin,
  Loader2,
  X,
  CheckCircle2,
  Sparkles,
  BedDouble,
  Shield,
  Award,
  Heart,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageMeta from "@/components/PageMeta";
import { searchAirbnbProperties, getAirbnbPropertyDetails } from "@/lib/liveTravelApi";
import { getFirebaseApp } from "@/lib/firebase-api";
import { addDoc, collection, getFirestore, serverTimestamp } from "firebase/firestore";
import { toast } from "sonner";

const QUICK_DESTINATIONS = [
  "Dubai",
  "Cairo",
  "El Gouna",
  "Paris",
  "London",
  "Maldives",
  "Bali",
  "Lake Como",
];

export default function AirbnbRentals() {
  const today = new Date();
  const defaultCheckIn = new Date(today.getTime() + 7 * 86400000).toISOString().split("T")[0];
  const defaultCheckOut = new Date(today.getTime() + 12 * 86400000).toISOString().split("T")[0];

  const [query, setQuery] = useState("Dubai");
  const [checkin, setCheckin] = useState(defaultCheckIn);
  const [checkout, setCheckout] = useState(defaultCheckOut);
  const [adults, setAdults] = useState(2);
  const [priceMax, setPriceMax] = useState<string>("");
  const [superhostOnly, setSuperhostOnly] = useState(false);

  const [properties, setProperties] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Property Details & Booking Modal
  const [selectedProperty, setSelectedProperty] = useState<any | null>(null);
  const [propertyDetails, setPropertyDetails] = useState<any | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const handleSearch = useCallback(
    async (overrideQuery?: string) => {
      const targetQ = (overrideQuery ?? query).trim() || "Dubai";
      setSearching(true);
      setSearchError(null);
      try {
        const res = await searchAirbnbProperties({
          q: targetQ,
          checkin,
          checkout,
          adults,
          currency: "USD",
          priceMax: priceMax ? Number(priceMax) : undefined,
        });
        if (!res.ok) {
          setSearchError(res.error || "Unable to fetch live Airbnb listings.");
          setProperties([]);
        } else {
          setProperties(Array.isArray(res.properties) ? res.properties : []);
        }
      } catch (err: any) {
        setSearchError(err?.message || "Network error while searching Airbnb.");
      } finally {
        setSearching(false);
      }
    },
    [query, checkin, checkout, adults, priceMax]
  );

  useEffect(() => {
    handleSearch("Dubai");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPropertyModal = async (prop: any) => {
    setSelectedProperty(prop);
    setPropertyDetails(null);
    setConfirmedRef(null);
    const propId = prop?.id || prop?.property_id;
    if (propId) {
      setLoadingDetails(true);
      try {
        const res = await getAirbnbPropertyDetails({
          propertyId: String(propId),
          checkin,
          checkout,
          adults,
          currency: "USD",
        });
        if (res.ok && res.property) {
          setPropertyDetails(res.property);
        }
      } catch {
        // fallback to card summary data
      } finally {
        setLoadingDetails(false);
      }
    }
  };

  const handleBookProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProperty || !guestName.trim() || !guestEmail.trim()) {
      toast.error("Please enter your full name and email address.");
      return;
    }
    setSubmitting(true);
    try {
      const refCode = `VNR-BNB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const priceVal =
        selectedProperty?.price?.discounted_price ||
        selectedProperty?.price?.price ||
        selectedProperty?.price?.extracted_value ||
        "On Request";

      const app = getFirebaseApp();
      if (app) {
        const db = getFirestore(app);
        await addDoc(collection(db, "bookings"), {
          bookingRef: refCode,
          type: "airbnb",
          serviceTitle: `${selectedProperty?.title || selectedProperty?.name || "Airbnb Residence"} (${query})`,
          city: query,
          checkin,
          checkout,
          adults,
          price: String(priceVal),
          currency: "USD",
          customerName: guestName.trim(),
          customerEmail: guestEmail.trim(),
          customerPhone: guestPhone.trim(),
          notes: specialRequests.trim(),
          externalLink: selectedProperty?.link || "",
          status: "pending",
          createdAt: serverTimestamp(),
        });
      }
      setConfirmedRef(refCode);
      toast.success(`VIP Residence Request Confirmed! Reference: ${refCode}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit booking request.");
    } finally {
      setSubmitting(false);
    }
  };

  const displayedProperties = superhostOnly
    ? properties.filter((p) => {
        const badges = Array.isArray(p.badges) ? p.badges.join(" ").toLowerCase() : "";
        return badges.includes("superhost") || badges.includes("guest favorite") || p.is_superhost;
      })
    : properties;

  return (
    <div className="min-h-screen bg-[#0a0c10] text-white flex flex-col">
      <PageMeta
        title="Private Villas & Luxury Residences | VANIR GROUP"
        description="Search live private villas, penthouses, and curated residences worldwide with instant VIP concierge booking and confirmation by Vanir Group."
        canonicalPath="/villas"
      />
      <Navbar />

      <main className="flex-1 pt-28 pb-20">
        {/* Hero Header */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-3xl mx-auto mb-10"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#D4A853]/15 border border-[#D4A853]/30 text-[#E5C17A] text-xs font-semibold tracking-wider uppercase mb-4">
              <HomeIcon className="w-3.5 h-3.5" />
              Vanir Private Residences
            </span>
            <h1 className="font-[var(--font-display)] text-3xl sm:text-5xl font-bold text-white mb-4">
              Private Villas, Penthouses &amp;{" "}
              <span className="text-[#D4A853]">Luxury Residences</span>
            </h1>
            <p className="text-white/70 text-sm sm:text-base">
              Real-time availability, verified Superhost &amp; Guest Favorite residences, transparent multi-night pricing, and instant booking confirmation through Vanir Group.
            </p>
          </motion.div>

          {/* Live Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="bg-[#12161f] border border-[#D4A853]/30 rounded-2xl p-4 sm:p-6 shadow-2xl"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4 space-y-1.5">
                <label htmlFor="airbnb-dest" className="text-[11px] font-medium text-[#D4A853] flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Destination / City
                </label>
                <input
                  id="airbnb-dest"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Dubai, Cairo, Paris, Maldives..."
                  className="w-full h-11 rounded-lg bg-black/50 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#D4A853]"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853] flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Check-in &amp; Check-out
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    aria-label="Airbnb check-in date"
                    value={checkin}
                    onChange={(e) => setCheckin(e.target.value)}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                  <input
                    type="date"
                    aria-label="Airbnb check-out date"
                    min={checkin}
                    value={checkout}
                    onChange={(e) => setCheckout(e.target.value)}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label htmlFor="airbnb-guests" className="text-[11px] font-medium text-[#D4A853] flex items-center gap-1">
                  <Users className="w-3 h-3" /> Guests
                </label>
                <select
                  id="airbnb-guests"
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                  className="w-full h-11 rounded-lg bg-black/50 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#D4A853]"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n} className="bg-[#0d1117]">
                      {n} {n === 1 ? "Guest" : "Guests"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 flex gap-2">
                <select
                  aria-label="Maximum nightly price"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="h-11 rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                >
                  <option value="" className="bg-[#0d1117]">Any Price</option>
                  <option value="150" className="bg-[#0d1117]">Up to $150/nt</option>
                  <option value="350" className="bg-[#0d1117]">Up to $350/nt</option>
                  <option value="750" className="bg-[#0d1117]">Up to $750/nt</option>
                  <option value="1500" className="bg-[#0d1117]">Up to $1,500/nt</option>
                </select>
                <button
                  type="submit"
                  disabled={searching}
                  className="flex-1 h-11 rounded-lg bg-gradient-to-r from-[#D4A853] to-[#f0cb75] text-black font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-60"
                >
                  {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  Search
                </button>
              </div>
            </div>

            {/* Quick Cities & Filters */}
            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-white/60">Popular:</span>
                {QUICK_DESTINATIONS.map((dest) => (
                  <button
                    key={dest}
                    type="button"
                    onClick={() => {
                      setQuery(dest);
                      handleSearch(dest);
                    }}
                    className={`px-3 py-1 rounded-full text-xs transition-colors ${
                      query.toLowerCase() === dest.toLowerCase()
                        ? "bg-[#D4A853] text-black font-semibold"
                        : "bg-white/5 text-white/80 hover:bg-white/15"
                    }`}
                  >
                    {dest}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-white/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={superhostOnly}
                  onChange={(e) => setSuperhostOnly(e.target.checked)}
                  className="accent-[#D4A853] rounded"
                />
                <Award className="w-3.5 h-3.5 text-[#D4A853]" />
                Superhost &amp; Guest Favorite only
              </label>
            </div>
          </form>
        </section>

        {/* Results Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {searching ? (
            <div className="py-20 text-center">
              <Loader2 className="w-10 h-10 text-[#D4A853] animate-spin mx-auto mb-4" />
              <p className="text-white/70 text-sm">Searching live luxury residences in {query}...</p>
            </div>
          ) : searchError ? (
            <div className="py-12 px-6 rounded-2xl bg-red-500/10 border border-red-500/30 text-center max-w-xl mx-auto">
              <p className="text-red-300 text-sm mb-3">{searchError}</p>
              <button
                type="button"
                onClick={() => handleSearch()}
                className="px-4 py-2 rounded-lg bg-[#D4A853] text-black text-xs font-bold"
              >
                Retry Search
              </button>
            </div>
          ) : displayedProperties.length === 0 ? (
            <div className="py-16 text-center text-white/60 text-sm">
              No residences matched your filters. Try another destination or clear filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedProperties.map((prop, idx) => {
                const img =
                  prop?.images?.[0] ||
                  prop?.thumbnail ||
                  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&fm=webp&q=75";
                const badges: string[] = Array.isArray(prop?.badges) ? prop.badges : [];
                const topBadge = badges[0] || (prop?.is_superhost ? "Superhost" : "");
                const rating = prop?.rating || prop?.stars;
                const reviews = prop?.reviews || prop?.reviews_count;
                const origPrice = prop?.price?.original_price || prop?.price?.before_taxes;
                const discPrice =
                  prop?.price?.discounted_price ||
                  prop?.price?.price ||
                  (prop?.price?.extracted_value ? `$${prop.price.extracted_value}` : "");

                return (
                  <motion.div
                    key={prop?.id || idx}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.3) }}
                    className="group rounded-2xl bg-[#12161f] border border-white/10 hover:border-[#D4A853]/50 overflow-hidden flex flex-col transition-all"
                  >
                    <div className="relative h-56 overflow-hidden bg-black/40">
                      <img
                        src={img}
                        alt={prop?.title || prop?.name || "Airbnb Residence"}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {topBadge && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-bold shadow">
                          {topBadge}
                        </span>
                      )}
                      <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white/80">
                        <Heart className="w-4 h-4" />
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h2 className="font-semibold text-white text-sm sm:text-base line-clamp-1 group-hover:text-[#D4A853] transition-colors">
                            {prop?.title || prop?.name || "Luxury Residence"}
                          </h2>
                          {rating && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-white shrink-0">
                              <Star className="w-3.5 h-3.5 fill-[#D4A853] text-[#D4A853]" />
                              {rating}
                              {reviews ? <span className="text-white/50">({reviews})</span> : null}
                            </span>
                          )}
                        </div>
                        {prop?.subtitle && (
                          <p className="text-white/60 text-xs line-clamp-1 mb-1">{prop.subtitle}</p>
                        )}
                        {Array.isArray(prop?.details) && prop.details.length > 0 && (
                          <p className="text-white/50 text-xs flex items-center gap-1.5">
                            <BedDouble className="w-3.5 h-3.5 text-[#D4A853]" />
                            {prop.details.slice(0, 2).join(" • ")}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <div>
                          {origPrice && origPrice !== discPrice && (
                            <span className="text-xs text-white/40 line-through mr-1.5">
                              {origPrice}
                            </span>
                          )}
                          <span className="text-base font-bold text-[#D4A853]">
                            {discPrice || "Rate on Request"}
                          </span>
                          {prop?.price?.qualifier && (
                            <span className="text-[11px] text-white/60 ml-1">
                              {prop.price.qualifier}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openPropertyModal(prop)}
                          className="px-3.5 py-2 rounded-lg bg-[#D4A853]/15 border border-[#D4A853]/40 text-[#E5C17A] hover:bg-[#D4A853] hover:text-black text-xs font-bold transition-colors"
                        >
                          Details &amp; Book
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Property Details & VIP Booking Modal */}
      {selectedProperty && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedProperty(null)}
        >
          <div
            className="bg-[#12161f] border border-[#D4A853]/40 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close property details"
              onClick={() => setSelectedProperty(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="font-[var(--font-display)] text-xl sm:text-2xl font-bold text-white pr-10 mb-2">
              {propertyDetails?.title || selectedProperty?.title || selectedProperty?.name}
            </h2>
            <p className="text-white/60 text-xs mb-4">
              {checkin} → {checkout} • {adults} Guests • {query}
            </p>

            {/* Gallery */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-5">
              {(propertyDetails?.images || selectedProperty?.images || [])
                .slice(0, 6)
                .map((src: string, i: number) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Residence view ${i + 1}`}
                    className="w-full h-28 sm:h-32 object-cover rounded-lg border border-white/10"
                  />
                ))}
            </div>

            {loadingDetails && (
              <div className="flex items-center gap-2 text-xs text-[#D4A853] mb-4">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading full host &amp; amenities details...
              </div>
            )}

            {propertyDetails?.description && (
              <p className="text-white/75 text-xs sm:text-sm leading-relaxed mb-4 line-clamp-4">
                {propertyDetails.description}
              </p>
            )}

            {/* Booking Form */}
            {confirmedRef ? (
              <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                <h3 className="text-lg font-bold text-white mb-1">Reservation Confirmed with Vanir Group</h3>
                <p className="text-xs text-white/70 mb-2">
                  Booking Reference: <strong className="text-[#D4A853]">{confirmedRef}</strong>
                </p>
                <p className="text-xs text-white/60">
                  Our private concierge desk has received your reservation and will send your final check-in itinerary shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleBookProperty} className="space-y-3 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#D4A853] flex items-center gap-1.5">
                    <Shield className="w-4 h-4" /> Reserve &amp; Confirm with Vanir Group
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Full Name *"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="h-10 rounded-lg bg-black/50 border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address *"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="h-10 rounded-lg bg-black/50 border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="h-10 rounded-lg bg-black/50 border border-white/15 px-3 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Special requests (airport chauffeur, private chef, early check-in...)"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="w-full rounded-lg bg-black/50 border border-white/15 p-3 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-lg bg-gradient-to-r from-[#D4A853] to-[#f0cb75] text-black font-bold text-sm flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Confirm Residence Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
