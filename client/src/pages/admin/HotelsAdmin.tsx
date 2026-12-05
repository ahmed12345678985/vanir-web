import { useState, useMemo, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Search, Plus, Trash2, CheckCircle2, Clock, XCircle, Building2, Calendar, Users } from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { searchLiveHotels, prebookLiveHotel, bookLiveHotel } from "@/lib/liveTravelApi";

interface AdminHotelItem {
  id: string;
  name: string;
  city: string;
  country: string;
  stars: number;
  pricePerNight: number;
  roomType: string;
  badge: "LUX" | "PLUS" | "PENTHOUSE";
  image: string;
}

const DEFAULT_ADMIN_HOTELS: AdminHotelItem[] = [
  {
    id: "htl_fs_nile",
    name: "Four Seasons Hotel Cairo at Nile Plaza",
    city: "Cairo",
    country: "Egypt",
    stars: 5,
    pricePerNight: 420,
    roomType: "Nile View Diplomatic Suite",
    badge: "LUX",
    image: "/images/hotels-real/caimn-view-0063-hor-clsc.webp",
  },
  {
    id: "htl_damac_dubai",
    name: "DAMAC Maison Mall Street",
    city: "Dubai",
    country: "UAE",
    stars: 5,
    pricePerNight: 340,
    roomType: "3-Bedroom Royal Apartment",
    badge: "PLUS",
    image: "/images/hotels-real/damac-maison-mall-street-1.webp",
  },
  {
    id: "htl_burj_arab",
    name: "Burj Al Arab Jumeirah",
    city: "Dubai",
    country: "UAE",
    stars: 5,
    pricePerNight: 1450,
    roomType: "Royal Two-Bedroom Suite",
    badge: "PENTHOUSE",
    image: "/images/hotels-real/burj-al-arab-1.webp",
  },
  {
    id: "htl_atlantis_royal",
    name: "Atlantis The Royal",
    city: "Dubai",
    country: "UAE",
    stars: 5,
    pricePerNight: 780,
    roomType: "Sky Pool Villa",
    badge: "LUX",
    image: "/images/hotels-real/luxury_villa_pool.jpg",
  },
];

export default function HotelsAdmin() {
  const [activeTab, setActiveTab] = useState<"book" | "reservations" | "inventory">("book");

  // Live / Catalog Search State
  const today = new Date();
  const defaultCheckIn = new Date(today.getTime() + 7 * 86400000).toISOString().split("T")[0];
  const defaultCheckOut = new Date(today.getTime() + 10 * 86400000).toISOString().split("T")[0];

  const [cityQuery, setCityQuery] = useState("Dubai");
  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [adults, setAdults] = useState(2);
  const [searchingLive, setSearchingLive] = useState(false);
  const [liveHotels, setLiveHotels] = useState<any[]>([]);

  // Selected Hotel & Guest Booking Form
  const [selectedHotel, setSelectedHotel] = useState<any>(DEFAULT_ADMIN_HOTELS[0]);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [submittingBooking, setSubmittingBooking] = useState(false);

  // Reservations Filter
  const [resSearch, setResSearch] = useState("");
  const [resStatus, setResStatus] = useState<"all" | "confirmed" | "pending" | "completed" | "cancelled">("all");

  // Inventory State
  const [hotels, setHotels] = useState<AdminHotelItem[]>(DEFAULT_ADMIN_HOTELS);
  const [newHotel, setNewHotel] = useState<Omit<AdminHotelItem, "id">>({
    name: "",
    city: "Cairo",
    country: "Egypt",
    stars: 5,
    pricePerNight: 350,
    roomType: "Deluxe King Suite",
    badge: "LUX",
    image: "/images/hotels-real/caimn-suite-0071-hor-clsc.webp",
  });

  const { data: bookingsData, refetch: refetchBookings } = trpc.bookings.listAll.useQuery({ limit: 100, offset: 0 });
  const { data: settingsData } = trpc.settings.getAll.useQuery();
  const saveSettingMutation = trpc.settings.set.useMutation();
  const createBookingMutation = trpc.bookings.create.useMutation({
    onSuccess: () => refetchBookings(),
  });
  const updateStatusMutation = trpc.bookings.updateStatus.useMutation({
    onSuccess: () => {
      refetchBookings();
      toast.success("تم تحديث حالة الحجز ✓");
    },
  });

  useEffect(() => {
    if (Array.isArray(settingsData)) {
      const saved = settingsData.find((s: any) => s.key === "admin_hotels_inventory");
      if (saved?.value) {
        try {
          const parsed = typeof saved.value === "string" ? JSON.parse(saved.value) : saved.value;
          if (Array.isArray(parsed) && parsed.length > 0) setHotels(parsed);
        } catch {
          // keep defaults
        }
      }
    }
  }, [settingsData]);

  const nightsCount = useMemo(() => {
    const s = new Date(checkIn).getTime();
    const e = new Date(checkOut).getTime();
    if (!s || !e || e <= s) return 1;
    return Math.max(1, Math.round((e - s) / 86400000));
  }, [checkIn, checkOut]);

  const handleSearchHotels = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchingLive(true);
    try {
      const res = await searchLiveHotels({
        city: cityQuery || "Dubai",
        checkin: checkIn,
        checkout: checkOut,
        adults,
        currency: "USD",
      });
      if (res?.ok && Array.isArray(res.hotels) && res.hotels.length > 0) {
        setLiveHotels(res.hotels);
        setSelectedHotel({
          id: res.hotels[0].hotelId,
          name: res.hotels[0].name,
          city: res.hotels[0].city || cityQuery,
          country: "",
          stars: res.hotels[0].stars || 5,
          pricePerNight: Math.round((res.hotels[0].price || 0) / nightsCount),
          totalPrice: res.hotels[0].price,
          roomType: res.hotels[0].roomName || "Luxury Room",
          image: res.hotels[0].image || DEFAULT_ADMIN_HOTELS[0].image,
          liveOfferId: res.hotels[0].offerId,
          isLive: true,
        });
        toast.success(`تم جلب ${res.hotels.length} فندق حي من LiteAPI`);
      } else {
        setLiveHotels([]);
        toast.info("تم عرض فنادق الكتالوج المعتمد (أضف مفتاح LiteAPI لجلب الأسعار الحية)");
      }
    } catch {
      setLiveHotels([]);
    } finally {
      setSearchingLive(false);
    }
  };

  const displayedSearchHotels = useMemo(() => {
    if (liveHotels.length > 0) {
      return liveHotels.map((h: any) => ({
        id: h.hotelId,
        name: h.name,
        city: h.city || cityQuery,
        country: "",
        stars: h.stars || 5,
        pricePerNight: Math.round((h.price || 0) / nightsCount),
        totalPrice: h.price,
        roomType: h.roomName || "Luxury Room",
        badge: "LUX" as const,
        image: h.image || DEFAULT_ADMIN_HOTELS[0].image,
        liveOfferId: h.offerId,
        isLive: true,
      }));
    }
    const q = cityQuery.trim().toLowerCase();
    return hotels.filter(
      (h) => !q || `${h.name} ${h.city} ${h.country}`.toLowerCase().includes(q)
    );
  }, [liveHotels, hotels, cityQuery, nightsCount]);

  const handleCreateHotelBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHotel || !guestName.trim() || !guestEmail.trim()) {
      toast.error("يرجى إدخال اسم العميل والبريد الإلكتروني");
      return;
    }

    setSubmittingBooking(true);
    try {
      const totalAmount = selectedHotel.totalPrice || selectedHotel.pricePerNight * nightsCount;
      let liveNote = "";

      if (selectedHotel.isLive && selectedHotel.liveOfferId) {
        const pre = await prebookLiveHotel(selectedHotel.liveOfferId);
        if (pre?.ok && pre.prebookId) {
          const [firstName, ...rest] = guestName.trim().split(" ");
          const lastName = rest.join(" ") || "Guest";
          const booked = await bookLiveHotel({
            prebookId: pre.prebookId,
            holder: { firstName, lastName, email: guestEmail.trim() },
            guests: [{ occupancyNumber: 1, firstName, lastName, email: guestEmail.trim() }],
          });
          if (booked?.ok && booked.bookingId) {
            liveNote = ` | LiteAPI Booking: ${booked.bookingId} (${booked.hotelConfirmationCode || "CONFIRMED"})`;
          }
        }
      }

      const res = await createBookingMutation.mutateAsync({
        packageName: `${selectedHotel.name} — ${selectedHotel.roomType}`,
        packageCategory: "Hotel Booking",
        destination: `${selectedHotel.city}${selectedHotel.country ? `, ${selectedHotel.country}` : ""}`,
        checkInDate: new Date(checkIn).getTime(),
        adults,
        children: 0,
        roomType: "suite",
        totalPrice: String(totalAmount),
        currency: "USD",
        paymentMethod: "credit_card",
        specialRequests: `Check-in: ${checkIn} | Check-out: ${checkOut} (${nightsCount} nights) | ${specialRequests}${liveNote}`.trim(),
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim() || undefined,
      });

      toast.success(`تم إنشاء حجز الفندق بنجاح! كود التأكيد: ${res?.confirmationCode || "CONFIRMED"}`);
      setGuestName("");
      setGuestEmail("");
      setGuestPhone("");
      setSpecialRequests("");
      setActiveTab("reservations");
    } catch (err: any) {
      toast.error(err?.message || "تعذر إنشاء حجز الفندق");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const hotelBookings = useMemo(() => {
    const all = Array.isArray(bookingsData) ? bookingsData : [];
    return all.filter((b: any) => {
      if (resStatus !== "all" && (b.status || "pending") !== resStatus) return false;
      if (resSearch.trim()) {
        const q = resSearch.trim().toLowerCase();
        return `${b.packageName || ""} ${b.destination || ""} ${b.guestName || ""} ${b.confirmationCode || ""}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [bookingsData, resStatus, resSearch]);

  const handleSaveInventory = async (nextList: AdminHotelItem[]) => {
    setHotels(nextList);
    try {
      await saveSettingMutation.mutateAsync({
        key: "admin_hotels_inventory",
        value: JSON.stringify(nextList),
      });
      toast.success("تم حفظ قائمة الفنادق بنجاح ✓");
    } catch {
      toast.error("تعذر حفظ القائمة سحابياً");
    }
  };

  const handleAddHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHotel.name.trim()) {
      toast.error("أدخل اسم الفندق أولاً");
      return;
    }
    const item: AdminHotelItem = { ...newHotel, id: `htl_${Date.now()}` };
    await handleSaveInventory([item, ...hotels]);
    setNewHotel({
      name: "",
      city: "Cairo",
      country: "Egypt",
      stars: 5,
      pricePerNight: 350,
      roomType: "Deluxe King Suite",
      badge: "LUX",
      image: "/images/hotels-real/caimn-suite-0071-hor-clsc.webp",
    });
  };

  return (
    <div className="space-y-6 text-white">
      {/* Header */}
      <div className="bg-[#0d1117] border border-white/10 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img src="/icons/travel-3d/HotelBed.webp" alt="" className="w-12 h-12 object-contain shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-white">نظام حجز وإدارة الفنادق (Hotel Booking System)</h1>
            <p className="text-xs text-white/55">
              بحث وحجز فوري للفنادق • إدارة الحجوزات الحالية • إدارة كتالوج الفنادق والغرف مع مكتبة الصور
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "book", label: "حجز فندق جديد" },
            { id: "reservations", label: `الحجوزات (${hotelBookings.length})` },
            { id: "inventory", label: `كتالوج الفنادق (${hotels.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === t.id
                  ? "bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black shadow-md"
                  : "bg-[#141923] text-white/75 border border-white/10 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: NEW HOTEL BOOKING */}
      {activeTab === "book" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Search + Hotels List (7 cols) */}
          <div className="xl:col-span-7 space-y-5">
            <form
              onSubmit={handleSearchHotels}
              className="bg-[#0d1117] border border-white/10 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="text-[11px] text-white/60 block mb-1">المدينة / الوجهة</label>
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Dubai, Cairo..."
                  className="w-full px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-white/60 block mb-1">تاريخ الوصول</label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-white/60 block mb-1">تاريخ المغادرة</label>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={searchingLive}
                className="px-4 py-2 rounded-xl bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                {searchingLive ? "جاري البحث..." : "بحث حي"}
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayedSearchHotels.map((h) => {
                const isSelected = selectedHotel?.id === h.id;
                return (
                  <div
                    key={h.id}
                    onClick={() => setSelectedHotel(h)}
                    className={`cursor-pointer rounded-2xl overflow-hidden bg-[#0d1117] border transition-all ${
                      isSelected ? "border-[#C69749] ring-2 ring-[#C69749]/30" : "border-white/10 hover:border-white/25"
                    }`}
                  >
                    <div className="h-36 overflow-hidden">
                      <img src={h.image} alt={h.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold">
                        <span className="px-2 py-0.5 rounded-full bg-[#C69749]/20 text-[#E5C17A]">
                          {h.isLive ? "LIVE LITEAPI" : h.badge}
                        </span>
                        <span className="text-white/50">{h.city}</span>
                      </div>
                      <h4 className="text-sm font-bold text-white truncate">{h.name}</h4>
                      <p className="text-xs text-white/55 truncate">{h.roomType}</p>
                      <p className="text-sm font-extrabold text-[#E5C17A]">
                        ${h.pricePerNight} <span className="text-[11px] font-normal text-white/45">/ night</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Checkout Form (5 cols) */}
          <form
            onSubmit={handleCreateHotelBooking}
            className="xl:col-span-5 bg-[#0d1117] border border-white/10 rounded-2xl p-5 space-y-4 h-fit"
          >
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <Building2 className="w-5 h-5 text-[#E5C17A]" />
              <div>
                <h3 className="text-sm font-bold text-white">تفاصيل الحجز الفندقي</h3>
                <p className="text-xs text-[#E5C17A] truncate">{selectedHotel?.name}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-[#141923] border border-white/10 rounded-xl p-3 text-xs">
              <div>
                <p className="text-white/45 text-[10px]">الليالي</p>
                <p className="font-bold text-white mt-0.5">{nightsCount} ليالي</p>
              </div>
              <div>
                <p className="text-white/45 text-[10px]">النزلاء</p>
                <div className="flex items-center justify-center gap-1.5 mt-0.5">
                  <Users className="w-3.5 h-3.5 text-[#E5C17A]" />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={adults}
                    onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                    className="w-10 text-center bg-transparent border-b border-white/20 text-white font-bold"
                  />
                </div>
              </div>
              <div>
                <p className="text-white/45 text-[10px]">الإجمالي</p>
                <p className="font-extrabold text-[#E5C17A] mt-0.5">
                  ${(selectedHotel?.totalPrice || (selectedHotel?.pricePerNight || 0) * nightsCount).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/70 block mb-1">اسم النزيل / العميل *</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="الاسم الكامل للعميل"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs text-white/70 block mb-1">البريد الإلكتروني *</label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs text-white/70 block mb-1">رقم الهاتف / واتساب</label>
                <input
                  type="text"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+20 100 ..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs text-white/70 block mb-1">ملاحظات أو طلبات خاصة</label>
                <textarea
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="إطلالة نيلية، تسجيل وصول مبكر..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingBooking}
              className="w-full py-3 rounded-xl bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black font-bold text-xs shadow-lg hover:opacity-95 disabled:opacity-50"
            >
              {submittingBooking ? "جاري تأكيد الحجز..." : "تأكيد وإنشاء حجز الفندق"}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: RESERVATIONS MANAGER */}
      {activeTab === "reservations" && (
        <div className="bg-[#0d1117] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={resSearch}
                onChange={(e) => setResSearch(e.target.value)}
                placeholder="بحث باسم العميل أو الفندق أو الكود..."
                className="pl-9 pr-4 py-2 rounded-full bg-[#141923] border border-white/10 text-xs text-white w-64"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["all", "confirmed", "pending", "completed", "cancelled"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setResStatus(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                    resStatus === s ? "bg-[#C69749] text-black" : "bg-[#141923] text-white/70 border border-white/10"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {hotelBookings.length === 0 ? (
              <div className="py-12 text-center text-xs text-white/50">لا توجد حجوزات مطابقة</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-white/10">
                  {hotelBookings.map((b: any) => (
                    <tr key={b.id} className="hover:bg-white/5">
                      <td className="py-3 pr-3">
                        <p className="text-sm font-bold text-white">{b.packageName || "Hotel Reservation"}</p>
                        <p className="text-xs text-white/55">
                          {b.guestName} • {b.guestEmail} • <span className="text-[#E5C17A]">{b.confirmationCode}</span>
                        </p>
                      </td>
                      <td className="py-3 px-2 text-xs text-white/65 whitespace-nowrap">
                        <Calendar className="w-3.5 h-3.5 inline mr-1 text-[#C69749]" />
                        {b.checkInDate ? new Date(b.checkInDate).toLocaleDateString("en-GB") : "—"}
                      </td>
                      <td className="py-3 px-2 text-xs font-bold text-[#E5C17A] whitespace-nowrap">
                        ${Number(b.totalPrice || 0).toLocaleString()}
                      </td>
                      <td className="py-3 pl-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateStatusMutation.mutate({ id: b.id, status: "confirmed" })}
                            title="تأكيد"
                            className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatusMutation.mutate({ id: b.id, status: "pending" })}
                            title="قيد الانتظار"
                            className="p-1.5 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                          >
                            <Clock className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatusMutation.mutate({ id: b.id, status: "cancelled" })}
                            title="إلغاء"
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: HOTELS & ROOMS INVENTORY */}
      {activeTab === "inventory" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddHotel}
            className="xl:col-span-4 bg-[#0d1117] border border-white/10 rounded-2xl p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#E5C17A]" /> إضافة فندق جديد للكتالوج
            </h3>
            <input
              type="text"
              required
              value={newHotel.name}
              onChange={(e) => setNewHotel((p) => ({ ...p, name: e.target.value }))}
              placeholder="اسم الفندق"
              className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newHotel.city}
                onChange={(e) => setNewHotel((p) => ({ ...p, city: e.target.value }))}
                placeholder="المدينة"
                className="px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
              <input
                type="number"
                value={newHotel.pricePerNight}
                onChange={(e) => setNewHotel((p) => ({ ...p, pricePerNight: Number(e.target.value) }))}
                placeholder="السعر / ليلة"
                className="px-3 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={newHotel.roomType}
              onChange={(e) => setNewHotel((p) => ({ ...p, roomType: e.target.value }))}
              placeholder="نوع الغرفة / الجناح"
              className="w-full px-3.5 py-2 rounded-xl bg-[#141923] border border-white/10 text-xs text-white"
            />
            <ImageUploadField
              label="صورة الفندق (من مكتبة الصور أو رفع)"
              value={newHotel.image}
              onChange={(url) => setNewHotel((p) => ({ ...p, image: url }))}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-br from-[#C69749] via-[#E5C17A] to-[#9E7432] text-black font-bold text-xs"
            >
              إضافة وحفظ الفندق
            </button>
          </form>

          <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {hotels.map((h) => (
              <div key={h.id} className="bg-[#0d1117] border border-white/10 rounded-2xl overflow-hidden flex flex-col">
                <div className="h-40 overflow-hidden relative">
                  <img src={h.image} alt={h.name} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleSaveInventory(hotels.filter((x) => x.id !== h.id))}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/70 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-[#E5C17A]">{h.badge} • {h.city}</p>
                    <h4 className="text-sm font-bold text-white mt-0.5">{h.name}</h4>
                    <p className="text-xs text-white/55 mt-0.5">{h.roomType}</p>
                  </div>
                  <p className="text-base font-extrabold text-[#E5C17A] mt-3">${h.pricePerNight} / night</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
