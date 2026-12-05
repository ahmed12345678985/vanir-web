import { useState, useMemo, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Search, Plus, Trash2, CheckCircle2, Clock, XCircle, Car, Users } from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface FleetCar {
  id: string;
  name: string;
  category: string;
  passengers: number;
  luggage: number;
  hourlyRate: number;
  airportRate: number;
  city: string;
  image: string;
}

const DEFAULT_FLEET: FleetCar[] = [
  {
    id: "car_maybach_s680",
    name: "Mercedes-Maybach S680 VIP",
    category: "Ultra-Luxury Sedan",
    passengers: 3,
    luggage: 3,
    hourlyRate: 180,
    airportRate: 350,
    city: "Cairo / Dubai",
    image: "/images/hotels-real/caimn-lobby-0059-hor-clsc.webp",
  },
  {
    id: "car_rolls_ghost",
    name: "Rolls-Royce Ghost Extended",
    category: "Presidential Chauffeur",
    passengers: 3,
    luggage: 2,
    hourlyRate: 290,
    airportRate: 580,
    city: "Dubai / London",
    image: "/images/hotels-real/burj-al-arab-1.webp",
  },
  {
    id: "car_range_rover",
    name: "Range Rover Autobiography LWB",
    category: "Executive SUV",
    passengers: 4,
    luggage: 4,
    hourlyRate: 150,
    airportRate: 280,
    city: "Cairo / Sharm El Sheikh",
    image: "/images/hotels-real/caimn-view-0063-hor-clsc.webp",
  },
  {
    id: "car_vclass_vip",
    name: "Mercedes-Benz V-Class Maybach Jet Van",
    category: "VIP Delegation Van",
    passengers: 7,
    luggage: 7,
    hourlyRate: 140,
    airportRate: 260,
    city: "Cairo / Luxor / Dubai",
    image: "/images/hotels-real/damac-maison-mall-street-1.webp",
  },
];

export default function TransfersAdmin() {
  const [activeTab, setActiveTab] = useState<"book" | "reservations" | "fleet">("book");
  const [fleet, setFleet] = useState<FleetCar[]>(DEFAULT_FLEET);
  const [selectedCar, setSelectedCar] = useState<FleetCar>(DEFAULT_FLEET[0]);

  // Transfer Booking State
  const today = new Date().toISOString().split("T")[0];
  const [pickup, setPickup] = useState("Cairo International Airport (CAI) - VIP Terminal");
  const [dropoff, setDropoff] = useState("Four Seasons Hotel Cairo at Nile Plaza");
  const [pickupDate, setPickupDate] = useState(today);
  const [serviceType, setServiceType] = useState<"airport" | "hourly">("airport");
  const [hours, setHours] = useState(4);
  const [passengers, setPassengers] = useState(2);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fleet Add Form
  const [newCar, setNewCar] = useState<Omit<FleetCar, "id">>({
    name: "",
    category: "Executive Sedan",
    passengers: 3,
    luggage: 3,
    hourlyRate: 120,
    airportRate: 240,
    city: "Cairo",
    image: "/images/hotels-real/caimn-view-0063-hor-clsc.webp",
  });

  // Reservations Filter
  const [resSearch, setResSearch] = useState("");

  const { data: settingsData } = trpc.settings.getAll.useQuery();
  const saveSettingMut = trpc.settings.set.useMutation();
  const { data: bookingsData, refetch: refetchBookings } = trpc.bookings.listAll.useQuery({ limit: 100, offset: 0 });
  const createBookingMut = trpc.bookings.create.useMutation({ onSuccess: () => refetchBookings() });
  const updateStatusMut = trpc.bookings.updateStatus.useMutation({
    onSuccess: () => {
      refetchBookings();
      toast.success("Transfer status updated");
    },
  });

  useEffect(() => {
    if (Array.isArray(settingsData)) {
      const saved = settingsData.find((s: any) => s.key === "admin_transfers_fleet");
      if (saved?.value) {
        try {
          const parsed = typeof saved.value === "string" ? JSON.parse(saved.value) : saved.value;
          if (Array.isArray(parsed) && parsed.length > 0) {
            setFleet(parsed);
            setSelectedCar(parsed[0]);
          }
        } catch {}
      }
    }
  }, [settingsData]);

  const totalPrice = useMemo(() => {
    if (!selectedCar) return 0;
    return serviceType === "airport" ? selectedCar.airportRate : selectedCar.hourlyRate * hours;
  }, [selectedCar, serviceType, hours]);

  const handleBookTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.trim()) {
      toast.error("Please enter client name and email");
      return;
    }
    setSubmitting(true);
    try {
      const res = await createBookingMut.mutateAsync({
        packageName: `Chauffeur: ${selectedCar.name}`,
        packageCategory: "VIP Transfers & Cars",
        destination: `${pickup} → ${dropoff}`,
        checkInDate: new Date(pickupDate).getTime(),
        adults: passengers,
        children: 0,
        roomType: "standard",
        totalPrice: String(totalPrice),
        currency: "USD",
        paymentMethod: "credit_card",
        specialRequests: `Service: ${serviceType === "airport" ? "Airport VIP Transfer" : `${hours}h Chauffeur`} | Pickup: ${pickup} | Dropoff: ${dropoff}`,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim() || undefined,
      });
      toast.success(`Transfer reserved! Code: ${res?.confirmationCode || "CONFIRMED"}`);
      setGuestName("");
      setGuestEmail("");
      setGuestPhone("");
      setActiveTab("reservations");
    } catch (err: any) {
      toast.error(err?.message || "Failed to book transfer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveFleet = async (next: FleetCar[]) => {
    setFleet(next);
    try {
      await saveSettingMut.mutateAsync({
        key: "admin_transfers_fleet",
        value: JSON.stringify(next),
      });
      toast.success("Fleet inventory saved");
    } catch {
      toast.error("Failed to save fleet inventory");
    }
  };

  const handleAddCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCar.name.trim()) return;
    await handleSaveFleet([{ ...newCar, id: `car_${Date.now()}` }, ...fleet]);
    setNewCar({
      name: "",
      category: "Executive Sedan",
      passengers: 3,
      luggage: 3,
      hourlyRate: 120,
      airportRate: 240,
      city: "Cairo",
      image: "/images/hotels-real/caimn-view-0063-hor-clsc.webp",
    });
  };

  const transferBookings = useMemo(() => {
    const all = Array.isArray(bookingsData) ? bookingsData : [];
    return all.filter((b: any) => {
      if (resSearch.trim()) {
        const q = resSearch.trim().toLowerCase();
        return `${b.packageName || ""} ${b.destination || ""} ${b.guestName || ""}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [bookingsData, resSearch]);

  return (
    <div className="space-y-6 text-white">
      <div className="bg-[#0d1117] border border-white/10 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img src="/icons/travel-3d/AirportTransfer.webp" alt="" className="w-12 h-12 object-contain shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-white">Luxury Cars &amp; VIP Chauffeur Transfers</h1>
            <p className="text-xs text-white/55">Manage executive vehicles, book airport transfers, and dispatch chauffeurs</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: "book", label: "Book Chauffeur / Car" },
            { id: "reservations", label: `Transfer Bookings (${transferBookings.length})` },
            { id: "fleet", label: `Vehicle Fleet (${fleet.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === t.id
                  ? "bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black"
                  : "bg-[#141923] text-white/75 border border-white/10 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "book" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fleet.map((car) => {
              const selected = selectedCar?.id === car.id;
              return (
                <div
                  key={car.id}
                  onClick={() => setSelectedCar(car)}
                  className={`cursor-pointer rounded-2xl overflow-hidden bg-[#0d1117] border transition-all ${
                    selected ? "border-[#C69749] ring-2 ring-[#C69749]/30" : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="h-36 overflow-hidden">
                    <img src={car.image} alt={car.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C69749]/20 text-[#E5C17A]">
                      {car.category}
                    </span>
                    <h4 className="text-sm font-bold text-white">{car.name}</h4>
                    <p className="text-xs text-white/50">
                      {car.passengers} Passengers • {car.luggage} Luggage • {car.city}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-xs font-bold text-[#E5C17A]">
                      <span>Airport: ${car.airportRate}</span>
                      <span>Hourly: ${car.hourlyRate}/hr</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleBookTransfer}
            className="xl:col-span-5 bg-[#0d1117] border border-white/10 rounded-2xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <Car className="w-5 h-5 text-[#E5C17A]" />
              <div>
                <h3 className="text-sm font-bold text-white">Dispatch Chauffeur</h3>
                <p className="text-xs text-[#E5C17A]">{selectedCar?.name}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setServiceType("airport")}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  serviceType === "airport" ? "bg-[#C69749] text-black border-[#E5C17A]" : "bg-[#141923] text-white/70 border-white/10"
                }`}
              >
                Airport Transfer (${selectedCar?.airportRate})
              </button>
              <button
                type="button"
                onClick={() => setServiceType("hourly")}
                className={`py-2 rounded-xl text-xs font-bold border ${
                  serviceType === "hourly" ? "bg-[#C69749] text-black border-[#E5C17A]" : "bg-[#141923] text-white/70 border-white/10"
                }`}
              >
                Hourly Chauffeur (${selectedCar?.hourlyRate}/hr)
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="Pickup Location"
                className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
              <input
                type="text"
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                placeholder="Dropoff Location"
                className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
                {serviceType === "hourly" && (
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={hours}
                    onChange={(e) => setHours(Math.max(1, Number(e.target.value)))}
                    placeholder="Hours"
                    className="px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                  />
                )}
                <div className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs">
                  <Users className="w-3.5 h-3.5 text-[#E5C17A]" />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={passengers}
                    onChange={(e) => setPassengers(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-transparent text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Client Full Name *"
                className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Client Email *"
                  className="px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <span className="text-xs text-white/60">Total Transfer Fare</span>
              <span className="text-xl font-extrabold text-[#E5C17A]">${totalPrice.toLocaleString()}</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black font-bold text-xs"
            >
              {submitting ? "Booking..." : "Confirm Transfer Booking"}
            </button>
          </form>
        </div>
      )}

      {activeTab === "reservations" && (
        <div className="bg-[#0d1117] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={resSearch}
              onChange={(e) => setResSearch(e.target.value)}
              placeholder="Search transfers..."
              className="w-full pl-9 pr-4 py-2 rounded-full bg-[#141923] border border-white/10 text-xs text-white"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-white/10">
                {transferBookings.map((b: any) => (
                  <tr key={b.id} className="hover:bg-white/5">
                    <td className="py-3 pr-3">
                      <p className="text-sm font-bold text-white">{b.packageName}</p>
                      <p className="text-xs text-white/55">{b.guestName} • {b.destination}</p>
                    </td>
                    <td className="py-3 px-2 text-xs font-bold text-[#E5C17A]">${Number(b.totalPrice || 0).toLocaleString()}</td>
                    <td className="py-3 pl-2 text-right">
                      <div className="inline-flex gap-1.5">
                        <button type="button" onClick={() => updateStatusMut.mutate({ id: b.id, status: "confirmed" })} className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300">
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => updateStatusMut.mutate({ id: b.id, status: "pending" })} className="p-1.5 rounded-lg bg-amber-500/15 text-amber-300">
                          <Clock className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => updateStatusMut.mutate({ id: b.id, status: "cancelled" })} className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300">
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "fleet" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleAddCar} className="xl:col-span-4 bg-[#0d1117] border border-white/10 rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#E5C17A]" /> Add Luxury Vehicle
            </h3>
            <input
              type="text"
              required
              value={newCar.name}
              onChange={(e) => setNewCar((p) => ({ ...p, name: e.target.value }))}
              placeholder="Vehicle Name (e.g. Mercedes S580)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={newCar.airportRate}
                onChange={(e) => setNewCar((p) => ({ ...p, airportRate: Number(e.target.value) }))}
                placeholder="Airport Rate $"
                className="px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
              <input
                type="number"
                value={newCar.hourlyRate}
                onChange={(e) => setNewCar((p) => ({ ...p, hourlyRate: Number(e.target.value) }))}
                placeholder="Hourly Rate $"
                className="px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
            </div>
            <ImageUploadField
              label="Vehicle Photo"
              value={newCar.image}
              onChange={(url) => setNewCar((p) => ({ ...p, image: url }))}
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black font-bold text-xs">
              Add Vehicle to Fleet
            </button>
          </form>

          <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fleet.map((car) => (
              <div key={car.id} className="bg-[#0d1117] border border-white/10 rounded-2xl overflow-hidden">
                <div className="h-36 relative">
                  <img src={car.image} alt={car.name} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleSaveFleet(fleet.filter((x) => x.id !== car.id))}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/70 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4">
                  <h4 className="text-sm font-bold text-white">{car.name}</h4>
                  <p className="text-xs text-white/55">{car.category} • {car.city}</p>
                  <p className="text-xs font-bold text-[#E5C17A] mt-2">
                    Airport: ${car.airportRate} • Hourly: ${car.hourlyRate}/hr
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
