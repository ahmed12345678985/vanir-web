/*
 * Design: Art Deco Luxe - Black & Gold
 * Private Jet Page: Ultra-luxury private aviation
 */
import { useMemo } from "react";
import { motion } from "framer-motion";
import { Plane, Shield, Clock, Globe, ArrowRight, DollarSign } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageMeta from "@/components/PageMeta";
import SovereignJourneyArchitect from "@/components/SovereignJourneyArchitect";
import { trpc } from "@/lib/trpc";

const features = [
  { icon: Plane, title: "Global Fleet Access", desc: "Light jets to ultra-long-range heavy jets — over 5,000 aircraft available across Egypt, the Middle East, Europe, and beyond." },
  { icon: Shield, title: "Safety First", desc: "Every operator is ARGUS or Wyvern certified. We never compromise on safety standards — regardless of urgency." },
  { icon: Clock, title: "On-Demand Departure", desc: "Depart when you decide. No check-in queues. No delays. Your aircraft holds its position for your exact departure time." },
  { icon: Globe, title: "Global Reach", desc: "Access to 40,000+ airports worldwide — including private strips unavailable to commercial aviation." },
  { icon: Shield, title: "White-Glove Concierge", desc: "Bespoke catering, ground transport, hotel coordination, and in-flight services — managed by your personal aviation concierge." },
  { icon: Shield, title: "Discretion Guaranteed", desc: "Absolute passenger confidentiality. Your manifest, itinerary, and travel details remain exclusively between you and us." },
];

const DEFAULT_FLEET = [
  {
    name: "Very Light Jets",
    capacity: "4–6 Passengers",
    range: "Up to 2,000 km",
    example: "Phenom 300, Citation CJ4",
    pricePerHour: "€4,500 / flight hour",
    image: "/images/Luxury Airport Limo Service in Chicago.jpeg",
    desc: "Perfect for short regional hops — Cairo to Sharm El Sheikh, or Cairo to Dubai — in supreme comfort. Custom quote based on aircraft, route, dates, and passengers.",
  },
  {
    name: "Midsize Jets",
    capacity: "7–9 Passengers",
    range: "Up to 4,500 km",
    example: "Citation XLS+, Hawker 900XP",
    pricePerHour: "€7,200 / flight hour",
    image: "/images/Luxury Private Jet Interior with Warm Ambient Elegance ✨.jpeg",
    desc: "The optimal balance of cabin comfort and range — ideal for Europe and Middle East routes. Custom quote based on aircraft, route, dates, and passengers.",
  },
  {
    name: "Heavy Jets",
    capacity: "10–16 Passengers",
    range: "Up to 10,000 km",
    example: "Gulfstream G550, Falcon 7X",
    pricePerHour: "€11,500 / flight hour",
    image: "/images/Luxury Private Jet Interior with Warm Ambient Elegance ✨.jpeg",
    desc: "Full stand-up cabins, lay-flat beds, and intercontinental reach. Custom quote based on aircraft, route, dates, and passengers.",
    featured: true,
  },
];

export default function PrivateJet() {
  const { data: dbFleetRaw } = trpc.siteSettings.get.useQuery({
    category: "luxury_services",
    key: "private_jet_data",
  });

  const fleetCategories = useMemo(() => {
    if (dbFleetRaw) {
      try {
        const parsed = JSON.parse(dbFleetRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {}
    }
    return DEFAULT_FLEET;
  }, [dbFleetRaw]);

  return (
    <>
      <PageMeta
        title="Private Jet Charter | VANIR GROUP"
        description="On-demand private jet charter for UHNW individuals, executives, and diplomatic delegations. Custom quote based on aircraft, route, dates & passengers — starting from €4,500/hr."
      />
      <Navbar />

      {/* Hero */}
      <section className="relative min-h-[80vh] flex items-center justify-center overflow-hidden bg-black">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/blog-global-50/88-first-class-vs-private-jet-comparison.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black" />
        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="h-px w-16 bg-[#D4AF37]" />
              <Shield size={18} className="text-[#D4AF37]" />
              <div className="h-px w-16 bg-[#D4AF37]" />
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight mb-6 font-[var(--font-display)]">
              The Sky is Not{" "}
              <span className="text-[#D4AF37]">The Limit</span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 max-w-2xl mx-auto mb-8 leading-relaxed">
              Private jet charter for individuals and corporations who understand that time is the only non-renewable luxury. Depart on your schedule. Arrive in absolute privacy.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/contact"
                className="inline-flex items-center gap-2 bg-[#D4AF37] text-black font-bold px-8 py-4 text-sm uppercase tracking-widest hover:bg-white transition-colors duration-300"
              >
                Request a Quote <ArrowRight size={16} />
              </a>
              <a
                href="/contact"
                className="inline-flex items-center gap-2 border border-white/30 text-white font-bold px-8 py-4 text-sm uppercase tracking-widest hover:border-[#D4AF37] hover:text-[#D4AF37] transition-all duration-300"
              >
                Speak to Aviation Specialist
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Fleet */}
      <section className="py-24 bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 font-[var(--font-display)]">
              Choose Your <span className="text-[#D4AF37]">Aircraft</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {fleetCategories.map((fleet, idx) => (
              <motion.div
                key={fleet.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.15 }}
                className={`bg-zinc-900 border ${fleet.featured ? "border-[#D4AF37]/50" : "border-white/10"} overflow-hidden hover:border-[#D4AF37]/60 transition-all duration-500`}
              >
                {fleet.featured && (
                  <div className="bg-[#D4AF37] text-black text-xs font-bold px-4 py-2 uppercase tracking-widest text-center">
                    Most Popular
                  </div>
                )}
                <div className="h-48 overflow-hidden">
                  <img src={fleet.image} alt={fleet.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-6">
                  <h3 className="text-white text-xl font-bold mb-1 font-[var(--font-display)]">{fleet.name}</h3>
                  <div className="text-[#D4AF37] text-xs uppercase tracking-widest mb-3">{fleet.example}</div>
                  <div className="flex gap-4 mb-3 text-white/60 text-xs">
                    <span>👥 {fleet.capacity}</span>
                    <span>✈️ {fleet.range}</span>
                  </div>
                  {fleet.pricePerHour && (
                    <div className="mb-3 inline-block px-2.5 py-1 bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] font-semibold text-xs rounded">
                      Starting from: {fleet.pricePerHour}
                    </div>
                  )}
                  <p className="text-white/60 text-sm leading-relaxed mb-5">{fleet.desc}</p>
                  <a href="/contact" className="w-full flex items-center justify-center gap-2 border border-[#D4AF37]/50 text-[#D4AF37] py-3 text-sm uppercase tracking-wider hover:bg-[#D4AF37] hover:text-black transition-all duration-300">
                    Request Quote <ArrowRight size={14} />
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-12 text-center font-[var(--font-display)]">
            Why <span className="text-[#D4AF37]">VANIR</span> Private Aviation
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, idx) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.08 }}
                className="flex gap-4 p-6 bg-black border border-white/10 hover:border-[#D4AF37]/30 transition-all duration-300"
              >
                <div className="shrink-0 w-10 h-10 border border-[#D4AF37]/40 flex items-center justify-center">
                  <f.icon size={18} className="text-[#D4AF37]" />
                </div>
                <div>
                  <h4 className="text-white font-bold mb-2">{f.title}</h4>
                  <p className="text-white/60 text-sm leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Private Jet Charter & Route Calculator */}
      <SovereignJourneyArchitect />

      {/* Charter Verification, AOC Licensing & Cost Transparency */}
      <section className="py-16 bg-[#070B14] border-t border-[#D4AF37]/20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <p className="text-[#D4AF37] text-xs uppercase tracking-[0.25em] font-semibold mb-3">
              Aviation Transparency &amp; Client Protection
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-3 font-[var(--font-display)]">
              Verified AOC Operators &amp; <span className="text-[#D4AF37]">Itemized Charter Pricing</span>
            </h2>
            <p className="text-white/65 text-sm leading-relaxed">
              Published hourly figures (starting from €4,500/hr for Light Jets) are indicative flight-hour estimates. Every client receives a binding, line-item written charter quote and operator verification before any payment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-black/80 border border-white/10">
              <h3 className="text-[#D4AF37] font-bold text-base mb-3">1. Licensed AOC Carriers &amp; Tail Verification</h3>
              <p className="text-white/65 text-sm leading-relaxed">
                VANIR coordinates charters exclusively through vetted, licensed Air Operator Certificate (AOC) carriers compliant with FAA Part 135, EASA, and ECAA standards. Before confirmation, you receive the operating airline name, exact aircraft tail number, insurance certificate, and crew safety record in writing.
              </p>
            </div>
            <div className="p-6 bg-black/80 border border-white/10">
              <h3 className="text-[#D4AF37] font-bold text-base mb-3">2. What Is Included vs. Quoted Per Route</h3>
              <p className="text-white/65 text-sm leading-relaxed">
                Hourly rates reflect aircraft, certified flight crew, standard fuel, and VIP catering. Every written quote separately itemizes positioning/repositioning legs, FBO &amp; airport handling fees, landing and overflight permits, crew overnight/standby time, and applicable taxes — with zero hidden surcharges.
              </p>
            </div>
            <div className="p-6 bg-black/80 border border-white/10">
              <h3 className="text-[#D4AF37] font-bold text-base mb-3">3. Protected Payments &amp; Written Cancellation Terms</h3>
              <p className="text-white/65 text-sm leading-relaxed">
                All charters and combined Egypt itineraries include a written day-by-day schedule, explicit cancellation and refund terms, direct hotel/cruise supplier confirmation codes, and protected payment options including major credit cards and corporate invoicing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-black border-t border-[#D4AF37]/20">
        <div className="max-w-3xl mx-auto text-center px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 font-[var(--font-display)]">
            Your Aircraft is <span className="text-[#D4AF37]">Standing By</span>
          </h2>
          <p className="text-white/60 mb-8">
            Our aviation desk operates 24/7. Charter quotes within 2 hours. Departure readiness within 4 hours.
          </p>
          <a
            href="/contact"
            className="inline-flex items-center gap-2 bg-[#D4AF37] text-black font-bold px-10 py-4 text-sm uppercase tracking-widest hover:bg-white transition-colors duration-300"
          >
            Charter Now <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <Footer />
    </>
  );
}
