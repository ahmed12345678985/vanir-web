import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { Plane, Building2, Home as HomeIcon, ArrowLeftRight, Users, Compass, Clock, ExternalLink, X, Star, SlidersHorizontal, BedDouble, Bath, Search, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import DualMonthRangePicker from "@/components/DualMonthRangePicker";
import { searchLiveFlights, searchLiveHotels } from "@/lib/liveTravelApi";
import { WORLD_COUNTRIES } from "@/data/visaWorldData";
import { WinterFrostAccent } from "./WinterFrostAccent";

type BookingMode = "flights" | "hotels" | "rentals" | "cars";
type TripType = "round_trip" | "one_way" | "private_jet";
type CabinClass = "economy" | "business" | "first" | "private";

interface AirportOption {
  code: string;
  city: string;
  country: string;
}

const AIRPORTS: AirportOption[] = [
  { code: "CAI", city: "Cairo", country: "Egypt" },
  { code: "DXB", city: "Dubai", country: "UAE" },
  { code: "RUH", city: "Riyadh", country: "Saudi Arabia" },
  { code: "JED", city: "Jeddah", country: "Saudi Arabia" },
  { code: "DOH", city: "Doha", country: "Qatar" },
  { code: "LHR", city: "London", country: "UK" },
  { code: "CDG", city: "Paris", country: "France" },
  { code: "FRA", city: "Frankfurt", country: "Germany" },
  { code: "ZRH", city: "Zurich", country: "Switzerland" },
  { code: "GVA", city: "Geneva", country: "Switzerland" },
  { code: "IST", city: "Istanbul", country: "Turkey" },
  { code: "SSH", city: "Sharm El Sheikh", country: "Egypt" },
  { code: "HRG", city: "Hurghada", country: "Egypt" },
  { code: "LXR", city: "Luxor", country: "Egypt" },
  { code: "MLE", city: "Malé", country: "Maldives" },
  { code: "ALA", city: "Almaty", country: "Kazakhstan" },
  { code: "JFK", city: "New York", country: "USA" },
];

interface FlightOffer {
  id: string;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  departTime: string;
  arriveTime: string;
  duration: string;
  stops: number;
  baseFarePerPax: number;
  aircraft: string;
  baggage: string;
  isCharter?: boolean;
}

interface HotelItem {
  id: string;
  name: string;
  city: string;
  country: string;
  stars: 4 | 5;
  rating: number;
  reviewsCount: number;
  pricePerNight: number;
  image: string;
  amenities: string[];
  badge?: string;
}

interface RentalItem {
  id: string;
  title: string;
  city: string;
  country: string;
  propertyType: "Villa" | "Penthouse" | "Apartment" | "Chalet";
  bedrooms: number;
  bathrooms: number;
  maxGuests: number;
  rating: number;
  reviewsCount: number;
  pricePerNight: number;
  image: string;
  amenities: string[];
}

const HOTELS_CATALOG: HotelItem[] = [
  {
    id: "ht-pyramisa-cairo",
    name: "Pyramisa Suites Hotel Cairo",
    city: "Cairo",
    country: "Egypt",
    stars: 5,
    rating: 4.6,
    reviewsCount: 1840,
    pricePerNight: 145,
    image: "/images/hotels-logoo/pyramisa-hotel-cairo-1.webp",
    amenities: ["Pool", "Spa", "Nile View", "Breakfast Included", "Free Cancellation"],
    badge: "Cairo Dokki",
  },
  {
    id: "ht-damac-maison",
    name: "DAMAC Maison Mall Street",
    city: "Dubai",
    country: "UAE",
    stars: 5,
    rating: 4.8,
    reviewsCount: 1290,
    pricePerNight: 240,
    image: "/images/hotels-logoo/damac-maison-mall-street-1.webp",
    amenities: ["Pool", "Spa", "Breakfast Included", "Free Cancellation"],
    badge: "Downtown Dubai",
  },
  {
    id: "ht-swissotel-murooj",
    name: "Swissôtel Al Murooj Dubai",
    city: "Dubai",
    country: "UAE",
    stars: 5,
    rating: 4.8,
    reviewsCount: 2150,
    pricePerNight: 265,
    image: "/images/hotels-logoo/swisso-tel-al-murooj-dubai-1.webp",
    amenities: ["Pool", "Spa", "Breakfast Included", "Free Cancellation"],
    badge: "Dubai Mall View",
  },
  {
    id: "ht-towers-rotana",
    name: "Towers Rotana — Sheikh Zayed Road",
    city: "Dubai",
    country: "UAE",
    stars: 4,
    rating: 4.7,
    reviewsCount: 1960,
    pricePerNight: 225,
    image: "/images/hotels-logoo/towers-rotana-dubai-1.webp",
    amenities: ["Pool", "Spa", "Breakfast Included", "Free Cancellation"],
    badge: "Business Hub",
  },
  {
    id: "ht-four-points-szr",
    name: "Four Points by Sheraton Sheikh Zayed Road",
    city: "Dubai",
    country: "UAE",
    stars: 4,
    rating: 4.6,
    reviewsCount: 1420,
    pricePerNight: 210,
    image: "/images/hotels-logoo/four-points-by-sheraton-sheikh-zayed-road-1.webp",
    amenities: ["Pool", "Breakfast Included", "Free Cancellation"],
  },
  {
    id: "ht-gevora-dubai",
    name: "Gevora Hotel — Tallest Hotel in the World",
    city: "Dubai",
    country: "UAE",
    stars: 4,
    rating: 4.5,
    reviewsCount: 3120,
    pricePerNight: 180,
    image: "/images/hotels-logoo/gevora-hotel-1.webp",
    amenities: ["Pool", "Spa", "Breakfast Included"],
    badge: "Skyline View",
  },
  {
    id: "ht-ramee-dream",
    name: "Ramee Dream Hotel Downtown",
    city: "Dubai",
    country: "UAE",
    stars: 5,
    rating: 4.5,
    reviewsCount: 890,
    pricePerNight: 165,
    image: "/images/hotels-logoo/ramee-dream-hotel-downtown-1.webp",
    amenities: ["Pool", "Spa", "Breakfast Included", "Free Cancellation"],
  },
  {
    id: "ht-residence-inn-szr",
    name: "Residence Inn by Marriott Sheikh Zayed Road",
    city: "Dubai",
    country: "UAE",
    stars: 4,
    rating: 4.7,
    reviewsCount: 940,
    pricePerNight: 215,
    image: "/images/hotels-logoo/residence-inn-by-marriott-sheikh-zayed-road-dubai-1.webp",
    amenities: ["Pool", "Breakfast Included", "Free Cancellation"],
  },
  {
    id: "ht-fs-cairo",
    name: "Four Seasons Hotel Cairo at Nile Plaza",
    city: "Cairo",
    country: "Egypt",
    stars: 5,
    rating: 4.9,
    reviewsCount: 1420,
    pricePerNight: 480,
    image: "/images/hotels-real/caimn-view-0063-hor-clsc.webp",
    amenities: ["Pool", "Spa", "Nile View", "Breakfast Included", "Free Cancellation"],
    badge: "VIP Partner",
  },
  {
    id: "ht-stregis-cairo",
    name: "The St. Regis Cairo",
    city: "Cairo",
    country: "Egypt",
    stars: 5,
    rating: 4.9,
    reviewsCount: 980,
    pricePerNight: 520,
    image: "/images/hotels-real/caixr-guestroom-nile-riverview-6035-hor-clsc.webp",
    amenities: ["Pool", "Spa", "Nile View", "Breakfast Included"],
    badge: "Butler Service",
  },
  {
    id: "ht-winter-luxor",
    name: "Sofitel Winter Palace Luxor",
    city: "Luxor",
    country: "Egypt",
    stars: 5,
    rating: 4.8,
    reviewsCount: 740,
    pricePerNight: 360,
    image: "/images/hotels-real/winter_palace_luxor.jpg",
    amenities: ["Pool", "Nile View", "Breakfast Included"],
    badge: "Heritage",
  },
  {
    id: "ht-ritz-paris",
    name: "Ritz Paris",
    city: "Paris",
    country: "France",
    stars: 5,
    rating: 4.9,
    reviewsCount: 1520,
    pricePerNight: 1250,
    image: "/images/hotels-real/ritz_paris.jpg",
    amenities: ["Pool", "Spa", "Breakfast Included"],
  },
];

const RENTALS_CATALOG: RentalItem[] = [
  {
    id: "rn-shangri-la-apts",
    title: "Shangri-La Luxury Serviced Apartments",
    city: "Dubai",
    country: "UAE",
    propertyType: "Apartment",
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 5,
    rating: 4.9,
    reviewsCount: 410,
    pricePerNight: 295,
    image: "/images/hotels-logoo/shangri-la-apartments-1.webp",
    amenities: ["Private Pool", "Air Conditioning", "VIP Concierge"],
  },
  {
    id: "rn-roda-murooj",
    title: "Roda Al Murooj Residences — Downtown",
    city: "Dubai",
    country: "UAE",
    propertyType: "Apartment",
    bedrooms: 3,
    bathrooms: 3,
    maxGuests: 6,
    rating: 4.8,
    reviewsCount: 520,
    pricePerNight: 320,
    image: "/images/hotels-logoo/roda-al-murooj-residences-1.webp",
    amenities: ["Private Pool", "Air Conditioning", "VIP Concierge", "Pet Friendly"],
  },
  {
    id: "rn-damac-suite",
    title: "DAMAC Maison Mall Street Executive Residence",
    city: "Dubai",
    country: "UAE",
    propertyType: "Penthouse",
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 4,
    rating: 4.8,
    reviewsCount: 380,
    pricePerNight: 260,
    image: "/images/hotels-logoo/damac-maison-mall-street-1.webp",
    amenities: ["Private Pool", "Air Conditioning", "VIP Concierge"],
  },
  {
    id: "rn-gouna-villa",
    title: "El Gouna Lagoon Private Pool Villa",
    city: "El Gouna",
    country: "Egypt",
    propertyType: "Villa",
    bedrooms: 4,
    bathrooms: 4,
    maxGuests: 8,
    rating: 4.9,
    reviewsCount: 72,
    pricePerNight: 560,
    image: "/images/hotels-real/luxury_villa_pool.jpg",
    amenities: ["Private Pool", "Sea View", "Air Conditioning", "Pet Friendly", "VIP Concierge"],
  },
  {
    id: "rn-alamein-chalet",
    title: "New Alamein Beachfront Presidential Chalet",
    city: "New Alamein",
    country: "Egypt",
    propertyType: "Chalet",
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 5,
    rating: 4.7,
    reviewsCount: 39,
    pricePerNight: 310,
    image: "/images/hotels-real/luxury_chalet_beach.jpg",
    amenities: ["Sea View", "Air Conditioning", "Private Pool"],
  },
  {
    id: "rn-maadi-apt",
    title: "Cairo Nile Executive Suite Apartment",
    city: "Cairo",
    country: "Egypt",
    propertyType: "Apartment",
    bedrooms: 1,
    bathrooms: 2,
    maxGuests: 4,
    rating: 4.8,
    reviewsCount: 64,
    pricePerNight: 185,
    image: "/images/hotels-real/caimn-guestroom-0037-hor-clsc.webp",
    amenities: ["Pet Friendly", "Air Conditioning", "VIP Concierge"],
  },
];

function buildFlightOffers(
  fromCode: string,
  toCode: string,
  tripType: TripType,
  cabin: CabinClass
): FlightOffer[] {
  const isDomesticEgypt =
    ["CAI", "SSH", "HRG", "LXR"].includes(fromCode) &&
    ["CAI", "SSH", "HRG", "LXR"].includes(toCode);

  const cabinMultiplier =
    cabin === "private" || tripType === "private_jet"
      ? 14
      : cabin === "first"
      ? 4.2
      : cabin === "business"
      ? 2.4
      : 1;
  const tripMultiplier = tripType === "round_trip" ? 1.85 : 1;
  const baseDistance = isDomesticEgypt ? 140 : 420;

  if (tripType === "private_jet" || cabin === "private") {
    return [
      {
        id: `vj-${fromCode}-${toCode}-1`,
        airline: "Vanir Sovereign Aviation",
        airlineCode: "VNR",
        flightNumber: "VNR-700",
        departTime: "09:30",
        arriveTime: isDomesticEgypt ? "10:35" : "13:15",
        duration: isDomesticEgypt ? "1h 05m" : "3h 45m",
        stops: 0,
        baseFarePerPax: Math.round(baseDistance * cabinMultiplier * tripMultiplier),
        aircraft: "Bombardier Global 7500",
        baggage: "VIP Bespoke Luggage + Terminal Fast Track",
        isCharter: true,
      },
      {
        id: `vj-${fromCode}-${toCode}-2`,
        airline: "Vanir Executive Charter",
        airlineCode: "VNR",
        flightNumber: "VNR-550",
        departTime: "16:00",
        arriveTime: isDomesticEgypt ? "17:10" : "19:50",
        duration: isDomesticEgypt ? "1h 10m" : "3h 50m",
        stops: 0,
        baseFarePerPax: Math.round(baseDistance * (cabinMultiplier * 0.88) * tripMultiplier),
        aircraft: "Gulfstream G650ER",
        baggage: "Chauffeur Transfer + Private FBO Lounge",
        isCharter: true,
      },
    ];
  }

  return [
    {
      id: `fl-${fromCode}-${toCode}-1`,
      airline: "EgyptAir",
      airlineCode: "MS",
      flightNumber: `MS ${isDomesticEgypt ? "064" : "910"}`,
      departTime: "08:15",
      arriveTime: isDomesticEgypt ? "09:20" : "12:05",
      duration: isDomesticEgypt ? "1h 05m" : "3h 50m",
      stops: 0,
      baseFarePerPax: Math.round(baseDistance * cabinMultiplier * tripMultiplier),
      aircraft: isDomesticEgypt ? "Airbus A220-300" : "Boeing 787-9 Dreamliner",
      baggage: cabin === "economy" ? "23kg × 1 + 8kg Cabin" : "32kg × 2 + VIP Lounge",
    },
    {
      id: `fl-${fromCode}-${toCode}-2`,
      airline: "Emirates",
      airlineCode: "EK",
      flightNumber: "EK 924",
      departTime: "13:40",
      arriveTime: isDomesticEgypt ? "14:50" : "17:45",
      duration: isDomesticEgypt ? "1h 10m" : "4h 05m",
      stops: 0,
      baseFarePerPax: Math.round((baseDistance + 65) * cabinMultiplier * tripMultiplier),
      aircraft: "Boeing 777-300ER",
      baggage: cabin === "economy" ? "30kg Checked + 7kg Cabin" : "40kg + Chauffeur Drive",
    },
    {
      id: `fl-${fromCode}-${toCode}-3`,
      airline: "Qatar Airways",
      airlineCode: "QR",
      flightNumber: "QR 1302",
      departTime: "19:10",
      arriveTime: isDomesticEgypt ? "20:20" : "23:25",
      duration: isDomesticEgypt ? "1h 10m" : "4h 15m",
      stops: isDomesticEgypt ? 0 : 1,
      baseFarePerPax: Math.round((baseDistance + 40) * cabinMultiplier * tripMultiplier),
      aircraft: "Airbus A350-1000 Qsuite",
      baggage: cabin === "economy" ? "25kg Checked" : "40kg + Al Mourjan Lounge",
    },
    {
      id: `fl-${fromCode}-${toCode}-4`,
      airline: "flydubai",
      airlineCode: "FZ",
      flightNumber: "FZ 194",
      departTime: "11:20",
      arriveTime: isDomesticEgypt ? "12:30" : "15:25",
      duration: isDomesticEgypt ? "1h 10m" : "4h 05m",
      stops: 0,
      baseFarePerPax: Math.round((baseDistance + 25) * cabinMultiplier * tripMultiplier),
      aircraft: "Boeing 737 MAX 9 Lie-flat",
      baggage: cabin === "economy" ? "20kg Checked" : "40kg + Business Lounge",
    },
    {
      id: `fl-${fromCode}-${toCode}-5`,
      airline: "Delta Air Lines",
      airlineCode: "DL",
      flightNumber: "DL 204",
      departTime: "15:45",
      arriveTime: isDomesticEgypt ? "16:55" : "20:15",
      duration: isDomesticEgypt ? "1h 10m" : "4h 30m",
      stops: isDomesticEgypt ? 0 : 1,
      baseFarePerPax: Math.round((baseDistance + 30) * cabinMultiplier * tripMultiplier),
      aircraft: "Airbus A350-900 Delta One",
      baggage: cabin === "economy" ? "23kg Checked" : "32kg × 2 + Sky Club",
    },
    {
      id: `fl-${fromCode}-${toCode}-6`,
      airline: "Lufthansa",
      airlineCode: "LH",
      flightNumber: "LH 583",
      departTime: "17:05",
      arriveTime: isDomesticEgypt ? "18:15" : "21:30",
      duration: isDomesticEgypt ? "1h 10m" : "4h 25m",
      stops: isDomesticEgypt ? 0 : 1,
      baseFarePerPax: Math.round((baseDistance + 55) * cabinMultiplier * tripMultiplier),
      aircraft: "Airbus A350-900 Allegris",
      baggage: cabin === "economy" ? "23kg Checked" : "32kg × 2 + Senator Lounge",
    },
    {
      id: `fl-${fromCode}-${toCode}-7`,
      airline: "British Airways",
      airlineCode: "BA",
      flightNumber: "BA 154",
      departTime: "21:30",
      arriveTime: isDomesticEgypt ? "22:40" : "02:10",
      duration: isDomesticEgypt ? "1h 10m" : "4h 40m",
      stops: isDomesticEgypt ? 0 : 1,
      baseFarePerPax: Math.round((baseDistance + 75) * cabinMultiplier * tripMultiplier),
      aircraft: "Boeing 787-9 Club Suite",
      baggage: cabin === "economy" ? "23kg Checked" : "32kg × 2 + Galleries Lounge",
    },
  ];
}

interface CheckoutPayload {
  title: string;
  subtitle: string;
  category: string;
  destination: string;
  pricePerGuest: number;
  guests: number;
  departureDate: string;
  duration: string;
  image: string;
  includes: string[];
  specialRequests: string;
}

export default function FlightBookingBar() {
  const [, setLocation] = useLocation();
  const today = new Date();
  const defaultDepart = new Date(today.getTime() + 7 * 86400000).toISOString().split("T")[0];
  const defaultReturn = new Date(today.getTime() + 14 * 86400000).toISOString().split("T")[0];

  const [mode, setMode] = useState<BookingMode>("flights");

  // Shared Dates & Guests
  const [startDate, setStartDate] = useState(defaultDepart);
  const [endDate, setEndDate] = useState(defaultReturn);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  // Flights State
  const [tripType, setTripType] = useState<TripType>("round_trip");
  const [fromCode, setFromCode] = useState("CAI");
  const [toCode, setToCode] = useState("DXB");
  const [cabin, setCabin] = useState<CabinClass>("business");
  const [hasSearchedFlights, setHasSearchedFlights] = useState(false);
  const [liveFlightOffers, setLiveFlightOffers] = useState<any[] | null>(null);
  const [isSearchingFlights, setIsSearchingFlights] = useState(false);

  const todayStr = today.toISOString().split("T")[0];

  // Hotels Filter State
  const [hotelQuery, setHotelQuery] = useState("");
  const [hotelCity, setHotelCity] = useState("All");
  const [hotelMaxPrice, setHotelMaxPrice] = useState<number>(2000);
  const [hotelMinStars, setHotelMinStars] = useState<number>(0);
  const [hotelMinRating, setHotelMinRating] = useState<number>(0);
  const [hotelAmenities, setHotelAmenities] = useState<string[]>([]);
  const [liveHotels, setLiveHotels] = useState<any[] | null>(null);
  const [isSearchingHotels, setIsSearchingHotels] = useState(false);

  // Vacation Rentals Filter State
  const [rentalQuery, setRentalQuery] = useState("");
  const [rentalCity, setRentalCity] = useState("All");
  const [rentalType, setRentalType] = useState<string>("All");
  const [rentalMaxPrice, setRentalMaxPrice] = useState<number>(2000);
  const [rentalMinBeds, setRentalMinBeds] = useState<number>(0);
  const [rentalMinRating, setRentalMinRating] = useState<number>(0);
  const [rentalAmenities, setRentalAmenities] = useState<string[]>([]);

  const totalPassengers = Math.max(1, adults + children);

  const proceedToPayment = (payload: CheckoutPayload) => {
    try {
      sessionStorage.setItem("vanir_pending_checkout", JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
    setLocation("/booking?checkout=travel_hub");
  };

  const nightsCount = useMemo(() => {
    const s = new Date(startDate).getTime();
    const e = new Date(endDate).getTime();
    if (!s || !e || e <= s) return 1;
    return Math.max(1, Math.round((e - s) / 86400000));
  }, [startDate, endDate]);

  const flightOffers = useMemo(() => {
    if (!hasSearchedFlights) return [];
    if (liveFlightOffers && liveFlightOffers.length > 0) return liveFlightOffers;
    return buildFlightOffers(fromCode, toCode, tripType, cabin);
  }, [hasSearchedFlights, liveFlightOffers, fromCode, toCode, tripType, cabin]);

  const handleLiveHotelSearch = async (targetCity?: string) => {
    const queryCity = (targetCity || (hotelCity !== "All" ? hotelCity : hotelQuery) || "Cairo").trim();
    setIsSearchingHotels(true);
    try {
      const res = await searchLiveHotels({
        city: queryCity,
        checkin: startDate,
        checkout: endDate,
        adults: adults + children,
        currency: "USD",
      });
      if (res?.ok && Array.isArray(res.hotels) && res.hotels.length > 0) {
        const mapped = res.hotels.map((h: any, idx: number) => ({
          id: h.hotelId || `live_htl_${idx}`,
          name: h.name,
          city: h.city || queryCity,
          country: "Live Rate",
          stars: h.stars || 5,
          rating: Number(h.rating || 4.8),
          reviews: h.reviewsCount || 0,
          pricePerNight: Number(h.totalAmount || 450),
          roomType: h.roomName || "Luxury Suite",
          image: h.image || "/images/hotels-real/luxury_hotel_suite.jpg",
          amenities: ["Pool", "Spa", "Breakfast Included", "Free Cancellation"],
          badge: "LIVE GOOGLE HOTEL",
          provider: h.provider || "searchapi_google_hotels",
        }));
        setLiveHotels(mapped);
        toast.success(`Found ${mapped.length} live hotels in ${queryCity}`);
      } else {
        setLiveHotels(null);
        toast.info(`Showing curated luxury hotels for ${queryCity}`);
      }
    } catch {
      setLiveHotels(null);
    } finally {
      setIsSearchingHotels(false);
    }
  };

  const filteredHotels = useMemo(() => {
    const source = liveHotels && liveHotels.length > 0 ? liveHotels : HOTELS_CATALOG;
    return source.filter((h) => {
      if (!liveHotels && hotelCity !== "All" && h.city !== hotelCity) return false;
      if (h.pricePerNight > hotelMaxPrice) return false;
      if (hotelMinStars > 0 && h.stars < hotelMinStars) return false;
      if (hotelMinRating > 0 && h.rating < hotelMinRating) return false;
      if (
        !liveHotels &&
        hotelQuery.trim() &&
        !`${h.name} ${h.city} ${h.country}`.toLowerCase().includes(hotelQuery.trim().toLowerCase())
      ) {
        return false;
      }
      if (!liveHotels && hotelAmenities.length > 0 && !hotelAmenities.every((a) => h.amenities.includes(a))) {
        return false;
      }
      return true;
    });
  }, [liveHotels, hotelCity, hotelMaxPrice, hotelMinStars, hotelMinRating, hotelQuery, hotelAmenities]);

  const filteredRentals = useMemo(() => {
    return RENTALS_CATALOG.filter((r) => {
      if (rentalCity !== "All" && r.city !== rentalCity) return false;
      if (rentalType !== "All" && r.propertyType !== rentalType) return false;
      if (r.pricePerNight > rentalMaxPrice) return false;
      if (rentalMinBeds > 0 && r.bedrooms < rentalMinBeds) return false;
      if (rentalMinRating > 0 && r.rating < rentalMinRating) return false;
      if (
        rentalQuery.trim() &&
        !`${r.title} ${r.city} ${r.country} ${r.propertyType}`
          .toLowerCase()
          .includes(rentalQuery.trim().toLowerCase())
      ) {
        return false;
      }
      if (rentalAmenities.length > 0 && !rentalAmenities.every((a) => r.amenities.includes(a))) {
        return false;
      }
      return true;
    });
  }, [
    rentalCity,
    rentalType,
    rentalMaxPrice,
    rentalMinBeds,
    rentalMinRating,
    rentalQuery,
    rentalAmenities,
  ]);

  const fromAirport = AIRPORTS.find((a) => a.code === fromCode) || AIRPORTS[0];
  const toAirport = AIRPORTS.find((a) => a.code === toCode) || AIRPORTS[1];

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const handleFlightSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fromCode === toCode) {
      toast.error("Please choose a different arrival airport.");
      return;
    }
    setHasSearchedFlights(true);
    setLiveFlightOffers(null);
    if (tripType === "private_jet" || cabin === "private") return;

    setIsSearchingFlights(true);
    try {
      const res = await searchLiveFlights({
        origin: fromCode,
        destination: toCode,
        departureDate: startDate,
        returnDate: tripType === "round_trip" ? endDate : undefined,
        adults: totalPassengers,
        cabin,
      });
      if (res?.ok && Array.isArray(res.offers) && res.offers.length > 0) {
        const mapped = res.offers.map((o) => ({
          id: o.id,
          airline: o.airline,
          airlineCode: o.airlineCode || "VNR",
          airlineLogo: o.airlineLogo || "",
          flightNumber: o.flightNumber || o.airlineCode,
          departTime: o.departureTime ? o.departureTime.slice(11, 16) : "08:00",
          arriveTime: o.arrivalTime ? o.arrivalTime.slice(11, 16) : "12:00",
          duration: (o.duration || "PT3H").replace("PT", "").toLowerCase(),
          stops: o.stops ?? 0,
          aircraft: o.liveBookable ? `Live GDS (${o.provider.toUpperCase()})` : "Commercial Jet",
          baggage: "Cabin + Checked Bag",
          baseFarePerPax: Math.max(1, Math.round((o.price || 0) / Math.max(1, totalPassengers))),
          isCharter: false,
          liveOfferId: o.id,
          liveProvider: o.provider,
          liveCurrency: o.currency || "USD",
          liveTotalAmount: o.price,
          livePassengerIds: o.passengerIds || [],
        }));
        setLiveFlightOffers(mapped);
        toast.success(`Loaded ${mapped.length} live flights from ${res.provider?.toUpperCase()}`);
      }
    } catch {
      // Fallback to curated offers seamlessly
    } finally {
      setIsSearchingFlights(false);
    }
  };

  const toggleAmenity = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  return (
    <section
      id="travel-booking-hub"
      dir="ltr"
      className="relative z-20 -mt-5 sm:-mt-8 md:-mt-10 px-3 sm:px-5 lg:px-6 max-w-6xl mx-auto mb-8"
    >
      <div className="relative rounded-2xl border border-[#D4A853]/30 bg-[#0d1117] shadow-2xl p-3 sm:p-4">
        <WinterFrostAccent skyHeight={82} maxDrift={7} />
        {/* Compact Mode Switcher (No redundant logo) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          {/* Primary Modes */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "flights" as const, label: "Flights", iconImg: "/icons/travel-3d/PlaneInBottle.webp" },
              { id: "hotels" as const, label: "Hotels", iconImg: "/icons/travel-3d/HotelBed.webp" },
              { id: "rentals" as const, label: "Rentals", iconImg: "/icons/travel-3d/DestinationsGlobe.webp" },
              { id: "cars" as const, label: "Cars & Chauffeur", iconImg: "/icons/travel-3d/AirportTransfer.webp" },
            ].map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all border inline-flex items-center justify-center gap-1.5 ${
                    active
                      ? "bg-gradient-to-r from-[#D4A853] to-[#f0cb75] text-black border-[#D4A853] shadow-sm"
                      : "bg-white/5 text-white/80 border-white/15 hover:border-[#D4A853]/50 hover:text-white"
                  }`}
                >
                  <img src={tab.iconImg} alt="" className="w-4 h-4 object-contain shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            MODE 1: FLIGHTS
           ═══════════════════════════════════════════════════════════════ */}
        {mode === "flights" && (
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "round_trip" as const, label: "Round Trip" },
                  { id: "one_way" as const, label: "One Way" },
                  { id: "private_jet" as const, label: "Private Jet VIP" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTripType(t.id);
                      if (t.id === "private_jet") setCabin("private");
                      else if (cabin === "private") setCabin("business");
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                      tripType === t.id
                        ? "bg-[#D4A853]/20 text-[#F5E6B8] border-[#D4A853]"
                        : "bg-black/30 text-white/60 border-white/10 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={(e) => handleFlightSearch(e as any)}
                className="text-[11px] text-emerald-400 hover:text-[#D4A853] transition-colors inline-flex items-center gap-1.5 font-semibold"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {isSearchingFlights ? "Fetching Live Fares..." : "Live Fares Connected · Refresh"}
              </button>
            </div>

            <form onSubmit={handleFlightSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">From</label>
                <select
                  aria-label="Departure airport"
                  value={fromCode}
                  onChange={(e) => setFromCode(e.target.value)}
                  className="w-full h-11 rounded-lg bg-black/50 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#D4A853]"
                >
                  {AIRPORTS.map((a) => (
                    <option key={a.code} value={a.code} className="bg-[#0d1117] text-white">
                      {a.city} ({a.code}) — {a.country}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap airports"
                  className="h-9 w-full md:h-11 md:w-11 rounded-lg border border-[#D4A853]/40 bg-[#D4A853]/10 hover:bg-[#D4A853]/20 text-[#D4A853] flex items-center justify-center gap-2 transition-colors"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  <span className="md:hidden text-xs font-medium">Swap Route</span>
                </button>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">To</label>
                <select
                  aria-label="Destination airport"
                  value={toCode}
                  onChange={(e) => setToCode(e.target.value)}
                  className="w-full h-11 rounded-lg bg-black/50 border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#D4A853]"
                >
                  {AIRPORTS.map((a) => (
                    <option key={a.code} value={a.code} className="bg-[#0d1117] text-white">
                      {a.city} ({a.code}) — {a.country}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">
                  {tripType === "one_way" ? "Departure Date" : "Departure & Return"}
                </label>
                <div className={`grid gap-1.5 ${tripType === "one_way" ? "grid-cols-1" : "grid-cols-2"}`}>
                  <input
                    type="date"
                    aria-label="Departure date"
                    min={todayStr}
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStartDate(val);
                      if (val && endDate && val >= endDate) {
                        const nextDay = new Date(new Date(val).getTime() + 3 * 86400000).toISOString().split("T")[0];
                        setEndDate(nextDay);
                      }
                    }}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                  {tripType !== "one_way" && (
                    <input
                      type="date"
                      aria-label="Return date"
                      min={startDate || todayStr}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                    />
                  )}
                </div>
              </div>

              <div className="md:col-span-2">
                <Button
                  type="submit"
                  className="w-full h-11 bg-gradient-to-r from-[#D4A853] to-[#f0cb75] text-black font-bold hover:opacity-95 shadow-lg text-xs"
                >
                  Search Flights
                </Button>
              </div>

              {/* Passengers & Cabin */}
              <div className="md:col-span-12 flex flex-wrap items-center gap-5 pt-2 text-xs text-white/80">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#D4A853]" />
                  <span>Adults:</span>
                  <select
                    aria-label="Number of adults"
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                    className="bg-black/50 border border-white/15 rounded px-2 py-1 text-white text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <option key={n} value={n} className="bg-[#0d1117]">{n}</option>
                    ))}
                  </select>
                  <span>Children:</span>
                  <select
                    aria-label="Number of children"
                    value={children}
                    onChange={(e) => setChildren(Number(e.target.value))}
                    className="bg-black/50 border border-white/15 rounded px-2 py-1 text-white text-xs"
                  >
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n} className="bg-[#0d1117]">{n}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#D4A853]" />
                  <span>Cabin Class:</span>
                  <select
                    aria-label="Cabin class"
                    value={cabin}
                    onChange={(e) => setCabin(e.target.value as CabinClass)}
                    className="bg-black/50 border border-white/15 rounded px-2.5 py-1 text-white text-xs"
                  >
                    <option value="economy" className="bg-[#0d1117]">Economy</option>
                    <option value="business" className="bg-[#0d1117]">Business Class</option>
                    <option value="first" className="bg-[#0d1117]">First Class</option>
                    <option value="private" className="bg-[#0d1117]">Private Jet Charter</option>
                  </select>
                </div>
              </div>
            </form>

            {hasSearchedFlights && flightOffers.length > 0 && (
              <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-white/75">
                    Showing {flightOffers.length} flights from{" "}
                    <span className="text-white font-semibold">{fromAirport.city} ({fromCode})</span> to{" "}
                    <span className="text-white font-semibold">{toAirport.city} ({toCode})</span> for {totalPassengers} passenger(s)
                  </p>
                  <button
                    type="button"
                    onClick={() => setHasSearchedFlights(false)}
                    className="text-xs text-white/40 hover:text-white inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Hide
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {flightOffers.map((offer) => {
                    const total = offer.baseFarePerPax * totalPassengers;
                    const cabinLabel =
                      cabin === "private" || tripType === "private_jet"
                        ? "Private Jet Charter"
                        : cabin === "first"
                        ? "First Class"
                        : cabin === "business"
                        ? "Business Class"
                        : "Economy";
                    return (
                      <div
                        key={offer.id}
                        className="rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#D4A853]/50 transition-all p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-11 h-11 rounded-xl border border-[#D4A853]/40 flex items-center justify-center p-1.5 shrink-0 overflow-hidden ${
                              offer.airlineCode === "VNR" || offer.airlineCode === "ZZ"
                                ? "bg-[#080E1A]"
                                : "bg-white/95"
                            }`}
                          >
                            {offer.airlineCode === "ZZ" ? (
                              <span className="text-xs font-extrabold text-[#D4A853] tracking-wider">ZZ</span>
                            ) : (
                              <img
                                src={
                                  offer.airlineCode === "VNR"
                                    ? "/logo-vanir-v2.png"
                                    : (offer as any).airlineLogo || `https://pics.avs.io/96/96/${offer.airlineCode}.png`
                                }
                                alt={offer.airline}
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  const el = e.currentTarget as HTMLImageElement;
                                  const avsUrl = `https://pics.avs.io/96/96/${offer.airlineCode}.png`;
                                  if (el.src !== avsUrl && !el.dataset.triedAvs) {
                                    el.dataset.triedAvs = "1";
                                    el.src = avsUrl;
                                    return;
                                  }
                                  el.style.display = "none";
                                  const parent = el.parentElement;
                                  if (parent) {
                                    parent.className =
                                      "w-11 h-11 rounded-xl border border-[#D4A853]/40 bg-[#080E1A] flex items-center justify-center shrink-0";
                                    if (!parent.querySelector("span")) {
                                      const sp = document.createElement("span");
                                      sp.className = "text-xs font-extrabold text-[#D4A853] tracking-wider";
                                      sp.textContent = offer.airlineCode || "VIP";
                                      parent.appendChild(sp);
                                    }
                                  }
                                }}
                              />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-sm">{offer.airline}</span>
                              <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-[#D4A853] font-mono">
                                {offer.flightNumber}
                              </span>
                              {offer.isCharter && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-[#D4A853] text-black font-bold">
                                  VIP CHARTER
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-white/55 mt-0.5">
                              {offer.aircraft} • {offer.baggage}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-5 text-center">
                          <div>
                            <p className="text-base font-bold text-white">{offer.departTime}</p>
                            <p className="text-[11px] text-white/50">{fromCode}</p>
                          </div>
                          <div className="flex flex-col items-center min-w-[115px]">
                            <span className="text-[11px] text-white/80 flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 text-[#D4A853]" /> {offer.duration}
                            </span>
                            <div className="w-full flex items-center gap-1.5 my-1">
                              <div className="h-[1px] flex-1 bg-[#D4A853]/45" />
                              <Plane className="w-3.5 h-3.5 text-[#D4A853]" />
                              <div className="h-[1px] flex-1 bg-[#D4A853]/45" />
                            </div>
                            <span className="text-[10px] text-[#D4A853]">
                              {offer.stops === 0 ? "Direct" : `${offer.stops} Stop`}
                            </span>
                          </div>
                          <div>
                            <p className="text-base font-bold text-white">{offer.arriveTime}</p>
                            <p className="text-[11px] text-white/50">{toCode}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between md:justify-end gap-4">
                          <div className="text-right">
                            <p className="text-lg font-bold text-[#D4A853]">${total.toLocaleString()}</p>
                            <p className="text-[10px] text-white/50">Total ({totalPassengers} pax)</p>
                          </div>
                          <Button
                            type="button"
                            onClick={() =>
                              proceedToPayment({
                                title: `Flight: ${fromAirport.city} (${fromCode}) → ${toAirport.city} (${toCode}) — ${offer.airline} (${offer.flightNumber})`,
                                subtitle: `${offer.airline} (${offer.flightNumber}) • ${cabinLabel} • ${startDate}${tripType === "round_trip" ? ` ↔ ${endDate}` : ""}`,
                                category: offer.isCharter ? "Private Jet" : "Flight Booking",
                                destination: `${toAirport.city}, ${toAirport.country}`,
                                pricePerGuest: offer.baseFarePerPax,
                                guests: totalPassengers,
                                departureDate: startDate,
                                duration: offer.duration,
                                image: "/images/Luxury Private Jet Interior with Warm Ambient Elegance ✨.jpeg",
                                includes: [cabinLabel, offer.baggage, offer.aircraft, "24/7 Concierge Ticketing"],
                                specialRequests: `Trip: ${tripType} | Dates: ${startDate}${tripType === "round_trip" ? ` to ${endDate}` : ""} | Flight: ${offer.flightNumber} | Cabin: ${cabinLabel}`,
                                ...(offer.liveOfferId
                                  ? {
                                      liveOfferId: offer.liveOfferId,
                                      liveProvider: offer.liveProvider,
                                      liveCurrency: offer.liveCurrency,
                                      liveTotalAmount: offer.liveTotalAmount,
                                      livePassengerIds: offer.livePassengerIds,
                                    }
                                  : {}),
                              })
                            }
                            className="bg-[#D4A853] text-black hover:bg-[#e8be68] font-bold text-xs px-5"
                          >
                            Book &amp; Pay
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            MODE 2: HOTELS (with Full Filters & Luxury Inventory)
           ═══════════════════════════════════════════════════════════════ */}
        {mode === "hotels" && (
          <div className="mt-5 space-y-4">
            {/* Search & Date Bar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Search Country, City or Hotel</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-white/40 absolute left-3 top-3.5" />
                  <Input
                    list="vanir-hotel-countries"
                    value={hotelQuery}
                    onChange={(e) => setHotelQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleLiveHotelSearch();
                      }
                    }}
                    placeholder="Type any country, city or hotel (e.g. Italy, Dubai, Paris, Japan)..."
                    className="h-11 pl-9 bg-black/50 border-white/15 text-white text-sm"
                  />
                  <datalist id="vanir-hotel-countries">
                    {["Dubai", "Cairo", "Paris", "London", "Maldives", "Rome", "Geneva", "Zurich", "Istanbul", "Tokyo", "New York", "Bali", "Santorini", "Riyadh", "Doha", "Hurghada", "Sharm El Sheikh", "Luxor"].map((city) => (
                      <option key={`dl_city_${city}`} value={city} />
                    ))}
                    {WORLD_COUNTRIES.map((c) => (
                      <option key={`dl_cnt_${c.id}`} value={c.nameEn}>
                        {c.flag} {c.nameEn} ({c.nameAr})
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Country / City</label>
                <select
                  aria-label="Hotel country or city"
                  value={hotelCity}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHotelCity(val);
                    if (val !== "All") {
                      setHotelQuery(val);
                      setTimeout(() => handleLiveHotelSearch(), 50);
                    }
                  }}
                  className="w-full h-11 rounded-lg bg-black/50 border border-white/15 px-3 text-sm text-white"
                >
                  <option value="All" className="bg-[#0d1117]">All Countries &amp; Cities</option>
                  <optgroup label="Top Luxury Cities" className="bg-[#0d1117] text-[#D4A853]">
                    {["Cairo", "Hurghada", "Sharm El Sheikh", "Luxor", "Dubai", "Abu Dhabi", "Paris", "London", "Maldives", "Rome", "Geneva", "Zurich", "Istanbul", "Tokyo", "New York", "Bali", "Santorini"].map((c) => (
                      <option key={`top_${c}`} value={c} className="bg-[#0d1117] text-white">{c}</option>
                    ))}
                  </optgroup>
                  <optgroup label="All World Countries (190+)" className="bg-[#0d1117] text-[#D4A853]">
                    {WORLD_COUNTRIES.map((c) => (
                      <option key={`wc_${c.id}`} value={c.nameEn} className="bg-[#0d1117] text-white">
                        {c.flag} {c.nameEn}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Check-in &amp; Check-out ({nightsCount} nights)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    aria-label="Hotel check-in date"
                    min={todayStr}
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStartDate(val);
                      if (val && endDate && val >= endDate) {
                        const nextDay = new Date(new Date(val).getTime() + 3 * 86400000).toISOString().split("T")[0];
                        setEndDate(nextDay);
                      }
                    }}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                  <input
                    type="date"
                    aria-label="Hotel check-out date"
                    min={startDate || todayStr}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Guests &amp; Search</label>
                <div className="flex gap-1.5">
                  <div className="h-11 flex-1 rounded-lg bg-black/50 border border-white/15 px-2.5 flex items-center justify-between text-xs text-white">
                    <Users className="w-3.5 h-3.5 text-[#D4A853]" />
                    <select
                      aria-label="Number of hotel guests"
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                      className="bg-transparent text-white focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n} className="bg-[#0d1117]">{n}</option>
                      ))}
                    </select>
                  </div>
                  <Button
                    type="button"
                    aria-label="Search hotels"
                    disabled={isSearchingHotels}
                    onClick={() => handleLiveHotelSearch()}
                    className="h-11 px-3 bg-gradient-to-r from-[#D4A853] to-[#f0cb75] text-black font-bold text-xs shrink-0"
                  >
                    {isSearchingHotels ? "..." : <Search className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[#D4A853] font-semibold inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
              </span>

              <select
                aria-label="Maximum hotel price per night"
                value={hotelMaxPrice}
                onChange={(e) => setHotelMaxPrice(Number(e.target.value))}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                <option value={2000} className="bg-[#0d1117]">Price: Any</option>
                <option value={350} className="bg-[#0d1117]">Up to $350 / night</option>
                <option value={600} className="bg-[#0d1117]">Up to $600 / night</option>
                <option value={1000} className="bg-[#0d1117]">Up to $1,000 / night</option>
              </select>

              <select
                aria-label="Minimum hotel star rating"
                value={hotelMinStars}
                onChange={(e) => setHotelMinStars(Number(e.target.value))}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                <option value={0} className="bg-[#0d1117]">Hotel Class: All</option>
                <option value={5} className="bg-[#0d1117]">5-Star Only</option>
                <option value={4} className="bg-[#0d1117]">4-Star &amp; Up</option>
              </select>

              <select
                aria-label="Minimum hotel guest rating"
                value={hotelMinRating}
                onChange={(e) => setHotelMinRating(Number(e.target.value))}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                <option value={0} className="bg-[#0d1117]">Guest Rating: Any</option>
                <option value={4.5} className="bg-[#0d1117]">4.5+ Excellent</option>
                <option value={4.8} className="bg-[#0d1117]">4.8+ Sovereign</option>
              </select>

              {["Pool", "Spa", "Nile View", "Breakfast Included", "Free Cancellation"].map((am) => {
                const active = hotelAmenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(hotelAmenities, setHotelAmenities, am)}
                    className={`px-3 py-1 rounded-full border transition-colors ${
                      active
                        ? "bg-[#D4A853] text-black font-semibold border-[#D4A853]"
                        : "bg-black/40 text-white/75 border-white/15 hover:border-[#D4A853]/50"
                    }`}
                  >
                    {am}
                  </button>
                );
              })}
            </div>

            {/* Hotels Results Grid */}
            <div className="flex items-center justify-between text-xs text-white/60">
              <span>{filteredHotels.length} luxury hotels matching your filters</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[540px] overflow-y-auto pr-1">
              {filteredHotels.map((hotel) => {
                const stayTotal = hotel.pricePerNight * nightsCount;
                return (
                  <div
                    key={hotel.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#D4A853]/50 transition-all overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-44 h-44 sm:h-auto relative shrink-0">
                      <img
                        src={hotel.image}
                        alt={hotel.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {hotel.badge && (
                        <span className="absolute top-2 left-2 bg-black/80 text-[#D4A853] border border-[#D4A853]/40 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                          {hotel.badge}
                        </span>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#D4A853] inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {hotel.city}, {hotel.country}
                          </span>
                          <span className="text-[11px] text-amber-400 font-semibold inline-flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400" /> {hotel.rating} ({hotel.reviewsCount})
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mt-1 line-clamp-1">{hotel.name}</h3>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {hotel.amenities.slice(0, 4).map((a) => (
                            <span
                              key={a}
                              className="text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                        <div>
                          <span className="text-base font-bold text-[#D4A853]">${hotel.pricePerNight}</span>
                          <span className="text-[10px] text-white/50"> / night • ${stayTotal.toLocaleString()} total</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            proceedToPayment({
                              title: `Hotel: ${hotel.name}`,
                              subtitle: `${hotel.city}, ${hotel.country} • ${nightsCount} night(s) (${startDate} → ${endDate})`,
                              category: "Luxury Hotel",
                              destination: `${hotel.city}, ${hotel.country}`,
                              pricePerGuest: Math.round(stayTotal / totalPassengers),
                              guests: totalPassengers,
                              departureDate: startDate,
                              duration: `${nightsCount} Nights`,
                              image: hotel.image,
                              includes: hotel.amenities,
                              specialRequests: `Hotel: ${hotel.name} | Check-in: ${startDate} | Check-out: ${endDate} | Nights: ${nightsCount}`,
                            })
                          }
                          className="bg-[#D4A853] text-black hover:bg-[#e8be68] font-bold text-xs px-4"
                        >
                          Book &amp; Pay
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            MODE 3: VACATION RENTALS
           ═══════════════════════════════════════════════════════════════ */}
        {mode === "rentals" && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Search Villas, Penthouses &amp; Apartments</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-white/40 absolute left-3 top-3.5" />
                  <Input
                    value={rentalQuery}
                    onChange={(e) => setRentalQuery(e.target.value)}
                    placeholder="Cairo, El Gouna, Dubai, Villa, Penthouse..."
                    className="h-11 pl-9 bg-black/50 border-white/15 text-white text-sm"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">City</label>
                <select
                  aria-label="Rental city"
                  value={rentalCity}
                  onChange={(e) => setRentalCity(e.target.value)}
                  className="w-full h-11 rounded-lg bg-black/50 border border-white/15 px-3 text-sm text-white"
                >
                  {["All", "Cairo", "El Gouna", "New Alamein", "Dubai", "London"].map((c) => (
                    <option key={c} value={c} className="bg-[#0d1117]">{c === "All" ? "All Cities" : c}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Check-in &amp; Check-out ({nightsCount} nights)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    aria-label="Rental check-in date"
                    min={todayStr}
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStartDate(val);
                      if (val && endDate && val >= endDate) {
                        const nextDay = new Date(new Date(val).getTime() + 3 * 86400000).toISOString().split("T")[0];
                        setEndDate(nextDay);
                      }
                    }}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                  <input
                    type="date"
                    aria-label="Rental check-out date"
                    min={startDate || todayStr}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-11 w-full rounded-lg bg-black/50 border border-white/15 px-2.5 text-xs text-white focus:outline-none focus:border-[#D4A853]"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[11px] font-medium text-[#D4A853]">Guests</label>
                <div className="h-11 rounded-lg bg-black/50 border border-white/15 px-3 flex items-center justify-between text-xs text-white">
                  <Users className="w-4 h-4 text-[#D4A853]" />
                  <select
                    aria-label="Number of rental guests"
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                    className="bg-transparent text-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                      <option key={n} value={n} className="bg-[#0d1117]">{n} Guests</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Rentals Filters */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[#D4A853] font-semibold inline-flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
              </span>

              <select
                aria-label="Maximum rental price per night"
                value={rentalMaxPrice}
                onChange={(e) => setRentalMaxPrice(Number(e.target.value))}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                <option value={2000} className="bg-[#0d1117]">Price: Any</option>
                <option value={350} className="bg-[#0d1117]">Up to $350 / night</option>
                <option value={600} className="bg-[#0d1117]">Up to $600 / night</option>
                <option value={1000} className="bg-[#0d1117]">Up to $1,000 / night</option>
              </select>

              <select
                aria-label="Rental property type"
                value={rentalType}
                onChange={(e) => setRentalType(e.target.value)}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                {["All", "Villa", "Penthouse", "Apartment", "Chalet"].map((pt) => (
                  <option key={pt} value={pt} className="bg-[#0d1117]">{pt === "All" ? "Property Type: All" : pt}</option>
                ))}
              </select>

              <select
                aria-label="Minimum rental bedrooms"
                value={rentalMinBeds}
                onChange={(e) => setRentalMinBeds(Number(e.target.value))}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                <option value={0} className="bg-[#0d1117]">Bedrooms: Any</option>
                <option value={1} className="bg-[#0d1117]">1+ Bedrooms</option>
                <option value={2} className="bg-[#0d1117]">2+ Bedrooms</option>
                <option value={3} className="bg-[#0d1117]">3+ Bedrooms</option>
                <option value={4} className="bg-[#0d1117]">4+ Bedrooms</option>
              </select>

              <select
                aria-label="Minimum rental guest rating"
                value={rentalMinRating}
                onChange={(e) => setRentalMinRating(Number(e.target.value))}
                className="bg-black/50 border border-white/15 rounded-full px-3 py-1 text-white"
              >
                <option value={0} className="bg-[#0d1117]">Guest Rating: Any</option>
                <option value={4.7} className="bg-[#0d1117]">4.7+ Rated</option>
                <option value={4.9} className="bg-[#0d1117]">4.9+ Top Tier</option>
              </select>

              {["Private Pool", "Sea View", "Pet Friendly", "Air Conditioning", "VIP Concierge"].map((am) => {
                const active = rentalAmenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(rentalAmenities, setRentalAmenities, am)}
                    className={`px-3 py-1 rounded-full border transition-colors ${
                      active
                        ? "bg-[#D4A853] text-black font-semibold border-[#D4A853]"
                        : "bg-black/40 text-white/75 border-white/15 hover:border-[#D4A853]/50"
                    }`}
                  >
                    {am}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs text-white/60">
              <span>{filteredRentals.length} luxury vacation rentals available</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[540px] overflow-y-auto pr-1">
              {filteredRentals.map((rental) => {
                const stayTotal = rental.pricePerNight * nightsCount;
                return (
                  <div
                    key={rental.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#D4A853]/50 transition-all overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-44 h-44 sm:h-auto relative shrink-0">
                      <img
                        src={rental.image}
                        alt={rental.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <span className="absolute top-2 left-2 bg-black/80 text-[#D4A853] border border-[#D4A853]/40 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                        {rental.propertyType}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#D4A853] inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {rental.city}, {rental.country}
                          </span>
                          <span className="text-[11px] text-amber-400 font-semibold inline-flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400" /> {rental.rating} ({rental.reviewsCount})
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mt-1 line-clamp-1">{rental.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/65 mt-2">
                          <span className="inline-flex items-center gap-1">
                            <BedDouble className="w-3.5 h-3.5 text-[#D4A853]" /> {rental.bedrooms} Beds
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Bath className="w-3.5 h-3.5 text-[#D4A853]" /> {rental.bathrooms} Baths
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#D4A853]" /> Up to {rental.maxGuests}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {rental.amenities.slice(0, 3).map((a) => (
                            <span
                              key={a}
                              className="text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                        <div>
                          <span className="text-base font-bold text-[#D4A853]">${rental.pricePerNight}</span>
                          <span className="text-[10px] text-white/50"> / night • ${stayTotal.toLocaleString()} total</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            proceedToPayment({
                              title: `Rental: ${rental.title}`,
                              subtitle: `${rental.city}, ${rental.country} • ${rental.bedrooms} Bed ${rental.propertyType} (${startDate} → ${endDate})`,
                              category: "Vacation Rental",
                              destination: `${rental.city}, ${rental.country}`,
                              pricePerGuest: Math.round(stayTotal / totalPassengers),
                              guests: totalPassengers,
                              departureDate: startDate,
                              duration: `${nightsCount} Nights`,
                              image: rental.image,
                              includes: rental.amenities,
                              specialRequests: `Rental: ${rental.title} | Check-in: ${startDate} | Check-out: ${endDate} | Nights: ${nightsCount}`,
                            })
                          }
                          className="bg-[#D4A853] text-black hover:bg-[#e8be68] font-bold text-xs px-4"
                        >
                          Book &amp; Pay
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            MODE 4: LUXURY CAR RENTAL & VIP CHAUFFEUR
           ═══════════════════════════════════════════════════════════════ */}
        {mode === "cars" && (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  id: "car-maybach",
                  name: "Mercedes-Maybach S680 Chauffeur",
                  city: "Cairo / Dubai / London",
                  ratePerDay: 650,
                  seats: "3 VIP Passengers",
                  image: "/images/Luxury Airport Limo Service in Chicago.jpeg",
                  features: ["Uniformed Chauffeur", "Airport Meet & Greet", "Wi-Fi & Refreshments"],
                },
                {
                  id: "car-rolls",
                  name: "Rolls-Royce Ghost Extended",
                  city: "Dubai / Paris / Cairo",
                  ratePerDay: 1150,
                  seats: "3 VIP Passengers",
                  image: "/images/hotels-real/xr-caixr-porte-cochere-30187_Classic-Hor.jpeg",
                  features: ["Bespoke Chauffeur", "Red-Carpet Arrival", "24/7 Security Escort"],
                },
                {
                  id: "car-range",
                  name: "Range Rover Autobiography LWB",
                  city: "Cairo / Sharm / Alamein",
                  ratePerDay: 480,
                  seats: "4 Passengers + 4 Suitcases",
                  image: "/images/hotels-real/caimn-exterior-0021-hor-clsc.webp",
                  features: ["Self-Drive or Chauffeur", "Full Insurance", "Desert & City Ready"],
                },
                {
                  id: "car-sprinter",
                  name: "Mercedes V-Class / VIP Jet Sprinter",
                  city: "All Destinations",
                  ratePerDay: 390,
                  seats: "7 VIP Passengers",
                  image: "/images/hotels-real/caimn-grounds-0019-hor-clsc.webp",
                  features: ["Captain Chairs", "Large Luggage Hold", "Airport Transfer"],
                },
              ].map((car) => {
                const total = car.ratePerDay * nightsCount;
                return (
                  <div
                    key={car.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#D4A853]/50 transition-all overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-44 h-40 sm:h-auto shrink-0">
                      <img src={car.image} alt={car.name} className="w-full h-full object-cover" loading="lazy" />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-[#D4A853]">{car.city} • {car.seats}</span>
                        <h3 className="text-sm font-bold text-white mt-0.5">{car.name}</h3>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {car.features.map((f) => (
                            <span key={f} className="text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                        <div>
                          <span className="text-base font-bold text-[#D4A853]">${car.ratePerDay}</span>
                          <span className="text-[10px] text-white/50"> / day • ${total.toLocaleString()} total</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            proceedToPayment({
                              title: `Car & Chauffeur: ${car.name}`,
                              subtitle: `${car.city} • ${nightsCount} day(s) (${startDate} → ${endDate})`,
                              category: "VIP Car Rental",
                              destination: car.city,
                              pricePerGuest: Math.round(total / totalPassengers),
                              guests: totalPassengers,
                              departureDate: startDate,
                              duration: `${nightsCount} Days`,
                              image: car.image,
                              includes: car.features,
                              specialRequests: `Vehicle: ${car.name} | Pickup: ${startDate} | Return: ${endDate}`,
                            })
                          }
                          className="bg-[#D4A853] text-black hover:bg-[#e8be68] font-bold text-xs px-4"
                        >
                          Book &amp; Pay
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact Travel Essentials Strip */}
        <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {[
            { icon: "/icons/travel-3d/AirportTransfer.webp", label: "VIP Airport Transfer", href: "/services" },
            { icon: "/icons/travel-3d/AirportParking.webp", label: "Fast Track & Lounge", href: "/services" },
            { icon: "/icons/travel-3d/MobileeSim.webp", label: "Global eSIM Data", href: "/esim" },
            { icon: "/icons/travel-3d/PassporteVisa.webp", label: "Diplomatic Visa", href: "/visa" },
            { icon: "/icons/travel-3d/Refund.webp", label: "48h Free Refund", href: "/booking" },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setLocation(item.href)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-[#D4A853]/40 transition-colors text-left"
            >
              <img src={item.icon} alt="" className="w-5 h-5 object-contain shrink-0" />
              <span className="text-[11px] font-medium text-white/85 leading-tight truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
