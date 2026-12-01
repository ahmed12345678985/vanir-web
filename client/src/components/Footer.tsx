/*
 * Design: Sovereign Obsidian & Gold Aviation Footer
 * Features a full-width centered jet showcase seamlessly blended into #02050B,
 * curated minimalist links, dynamic contact/social settings, and mobile app badges.
 */
import { Mail, Phone, MapPin, Facebook, Twitter, Linkedin, Instagram } from "lucide-react";
import { toast } from "sonner";
import { ASSETS } from "@/config/assets";
import AppStoreBadges from "@/components/AppStoreBadges";
import { trpc } from "@/lib/trpc";

const footerLinks = [
  { label: "New Booking", href: "/travel-booking" },
  { label: "Destinations", href: "/destinations" },
  { label: "Private Jet", href: "/private-jet" },
  { label: "Packages", href: "/packages" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Footer() {
  const { data: generalSettings } = trpc.siteSettings.getPublicCategory.useQuery(
    { category: "general" },
    { staleTime: 60_000 }
  );

  const { data: socialSettings } = trpc.siteSettings.getPublicCategory.useQuery(
    { category: "social" },
    { staleTime: 60_000 }
  );

  const phone = generalSettings?.contact_phone || generalSettings?.sitePhone || "+20 112 398 8882";
  const email = generalSettings?.contact_email || generalSettings?.siteEmail || "info@vanirgroup.com";
  const address = generalSettings?.contact_address || generalSettings?.siteAddress || "203 Salah Salem Street, Cairo, Egypt";
  const siteName = generalSettings?.site_name || generalSettings?.siteName || "VANIR GROUP";
  const facebookUrl = socialSettings?.facebook || generalSettings?.social_facebook || "https://www.facebook.com/share/1DvRyfaQRC/";
  const instagramUrl = socialSettings?.instagram || generalSettings?.social_instagram || "https://www.instagram.com/vanir.group?igsh=cnpjczFsZzdrMDhi";
  const twitterUrl = socialSettings?.twitter || generalSettings?.social_twitter || "";
  const linkedinUrl = socialSettings?.linkedin || generalSettings?.social_linkedin || "";
  const copyright = generalSettings?.footer_copyright || "© 2026 VANIR GROUP. All rights reserved.";

  return (
    <footer id="contact" className="relative bg-[#02050B] text-white overflow-hidden">
      {/* Top Gold Hairline Accent */}
      <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#C8A04F]/60 to-transparent" />

      {/* Cinematic Jet Showcase Banner */}
      <div className="relative w-full pt-10 sm:pt-14 pb-4">
        <div className="container relative z-10 flex flex-col items-center text-center">
          <a href="/" className="inline-flex items-center gap-3 mb-2 group">
            <img
              src={ASSETS.LOGO_WATERMARK}
              alt={`${siteName} Luxury Travel Concierge & Private Aviation`}
              className="h-10 sm:h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </a>
          <p className="text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#E5C378]/85 font-medium">
            Ultra-Luxury Travel Concierge &amp; Private Aviation
          </p>
        </div>

        {/* Seamless Jet Image Centerpiece */}
        <div className="relative max-w-5xl mx-auto px-4 mt-2 sm:mt-4">
          <div className="relative w-full aspect-[16/5.4] sm:aspect-[16/5] overflow-hidden flex items-center justify-center">
            <img
              src="/images/footer-jet-showcase.jpg?v=2"
              alt="Vanir Private Aviation"
              loading="lazy"
              className="w-full h-full object-contain object-center select-none pointer-events-none"
              style={{
                WebkitMaskImage:
                  "radial-gradient(ellipse 84% 82% at 50% 50%, #000 58%, transparent 100%)",
                maskImage:
                  "radial-gradient(ellipse 84% 82% at 50% 50%, #000 58%, transparent 100%)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Curated Minimal Navigation Links */}
      <div className="container relative z-10 pb-8 sm:pb-10">
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-10 gap-y-3 py-5 border-y border-white/10"
        >
          {footerLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-xs sm:text-[13px] font-medium uppercase tracking-[0.14em] text-white/75 hover:text-[#E5C378] transition-colors duration-300"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Contact · Social · App Row */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-center text-center md:text-left">
          {/* Contact Details */}
          <div className="flex flex-col items-center md:items-start gap-2 text-xs sm:text-sm text-white/70">
            <a
              href={`tel:${phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-2 hover:text-[#E5C378] transition-colors"
            >
              <Phone size={14} className="text-[#C8A04F] shrink-0" />
              <span>{phone}</span>
            </a>
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-2 hover:text-[#E5C378] transition-colors"
            >
              <Mail size={14} className="text-[#C8A04F] shrink-0" />
              <span>{email}</span>
            </a>
            <div className="inline-flex items-center gap-2 text-white/55 text-xs">
              <MapPin size={13} className="text-[#C8A04F]/80 shrink-0" />
              <span>{address}</span>
            </div>
          </div>

          {/* Social Links */}
          <div className="flex items-center justify-center gap-3">
            {facebookUrl ? (
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-white/12 bg-white/[0.03] flex items-center justify-center text-white/75 hover:text-[#E5C378] hover:border-[#C8A04F]/50 hover:bg-[#C8A04F]/10 transition-all duration-300"
                aria-label="Facebook"
              >
                <Facebook size={15} />
              </a>
            ) : null}
            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-white/12 bg-white/[0.03] flex items-center justify-center text-white/75 hover:text-[#E5C378] hover:border-[#C8A04F]/50 hover:bg-[#C8A04F]/10 transition-all duration-300"
                aria-label="Instagram"
              >
                <Instagram size={15} />
              </a>
            ) : null}
            {twitterUrl ? (
              <a
                href={twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-white/12 bg-white/[0.03] flex items-center justify-center text-white/75 hover:text-[#E5C378] hover:border-[#C8A04F]/50 hover:bg-[#C8A04F]/10 transition-all duration-300"
                aria-label="Twitter"
              >
                <Twitter size={15} />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => toast("Feature coming soon")}
                className="w-10 h-10 rounded-full border border-white/12 bg-white/[0.03] flex items-center justify-center text-white/75 hover:text-[#E5C378] hover:border-[#C8A04F]/50 hover:bg-[#C8A04F]/10 transition-all duration-300"
                aria-label="Twitter"
              >
                <Twitter size={15} />
              </button>
            )}
            {linkedinUrl ? (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full border border-white/12 bg-white/[0.03] flex items-center justify-center text-white/75 hover:text-[#E5C378] hover:border-[#C8A04F]/50 hover:bg-[#C8A04F]/10 transition-all duration-300"
                aria-label="LinkedIn"
              >
                <Linkedin size={15} />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => toast("Feature coming soon")}
                className="w-10 h-10 rounded-full border border-white/12 bg-white/[0.03] flex items-center justify-center text-white/75 hover:text-[#E5C378] hover:border-[#C8A04F]/50 hover:bg-[#C8A04F]/10 transition-all duration-300"
                aria-label="LinkedIn"
              >
                <Linkedin size={15} />
              </button>
            )}
          </div>

          {/* App Store Badges */}
          <div className="flex flex-col items-center text-center">
            <p className="text-white/55 text-[10px] uppercase tracking-[0.22em] font-semibold mb-2.5 text-center">
              Vanir Mobile App
            </p>
            <AppStoreBadges size="sm" layout="row" className="justify-center" />
          </div>
        </div>
      </div>

      {/* Subtle Global Travel Specialties & Multilingual SEO Strip */}
      <div className="border-t border-white/10 relative z-10">
        <div className="container py-5 text-center space-y-2">
          <p className="text-[11px] leading-relaxed text-white/45 max-w-5xl mx-auto">
            <span className="text-[#D4AF37]/80 font-semibold">Worldwide Luxury Travel &amp; Concierge:</span>{" "}
            Exclusive booking for private jets, yacht charter, first class flights, airline airfare, luxury hotels,
            boutique resorts, premium lodging, and bespoke accommodation worldwide. International business travel,
            airport VIP assistance, passport &amp; luggage handling, car rental, custom trip planner itinerary,
            city guide, honeymoon &amp; beach getaway, ski retreats, safari adventure, cruise voyages, holiday,
            vacation &amp; weekend escape travel deals, and tourism for every destination.
          </p>
          <p className="text-[11px] leading-relaxed text-white/40 max-w-4xl mx-auto">
            <span className="text-[#D4AF37]/75 font-semibold">Viajes de Lujo:</span>{" "}
            Reservas exclusivas de vuelos, hoteles, alojamiento de lujo, asistencia en aeropuerto, turismo,
            vacaciones, destinos internacionales y escapada de fin de semana.
          </p>
        </div>
      </div>

      {/* Bottom Legal & Copyright Bar */}
      <div className="border-t border-white/10 relative z-10">
        <div className="container py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] sm:text-xs text-white/50">
          <p>{copyright}</p>
          <div className="flex items-center gap-5 flex-wrap justify-center">
            <a href="/privacy-policy" className="hover:text-[#E5C378] transition-colors">
              Privacy Policy
            </a>
            <a href="/terms-of-service" className="hover:text-[#E5C378] transition-colors">
              Terms of Service
            </a>
            <a href="/privacy-policy" className="hover:text-[#E5C378] transition-colors">
              Cookie Policy
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
