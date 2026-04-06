import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { ChevronRight, ChevronLeft, Clock, BookOpen, CheckCircle, Video, MapPin, Award, Users, Star } from "lucide-react";

import { useGetTutor, useGetTutorAvailability, getGetTutorQueryKey, getGetTutorAvailabilityQueryKey } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { usePlatformSettings } from "@/contexts/SettingsContext";

const DAYS_AR_SHORT = ["أح", "إث", "ثل", "أر", "خم", "جم", "سب"];
const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function VerifiedBadge() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" className="flex-shrink-0">
      <path d="M11 1L13.39 3.26L16.61 2.74L17.56 5.84L20.46 7.26L19.5 10.5L21.5 13.24L19.5 14.5L19.5 18L16.5 18.5L14.74 21.26L11 20L7.26 21.26L5.5 18.5L2.5 18L2.5 14.5L0.5 13.24L2.5 10.5L1.54 7.26L4.44 5.84L5.39 2.74L8.61 3.26L11 1Z" fill="#1D9BF0"/>
      <path d="M7.5 11.5L9.5 13.5L14.5 8.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function StarsRow({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-4 h-4 ${i <= full ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"}`} />
      ))}
    </div>
  );
}

/* ───── Calendar Widget ───── */
function CalendarBooking({
  slotsByDate,
  selectedSlot,
  onSelectSlot,
}: {
  slotsByDate: Record<string, string[]>;
  selectedSlot: { dateKey: string; time: string } | null;
  onSelectSlot: (s: { dateKey: string; time: string } | null) => void;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [activeDate, setActiveDate] = useState<string | null>(() => {
    const keys = Object.keys(slotsByDate).sort();
    return keys[0] ?? null;
  });

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startDow = firstOfMonth.getDay();

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const toKey = (day: number) =>
    `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const timesForActive = activeDate ? (slotsByDate[activeDate] ?? []).sort() : [];
  const activeDateObj = activeDate ? new Date(activeDate + "T00:00:00") : null;

  function dateLabel(dateKey: string) {
    const d = new Date(dateKey + "T00:00:00");
    const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
    if (diff === 0) return "اليوم";
    if (diff === 1) return "غداً";
    return `${DAYS_AR[d.getDay()]} ${d.getDate()} ${MONTHS_AR[d.getMonth()]}`;
  }

  return (
    <div>
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={prevMonth} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronRight className="w-4 h-4 text-gray-500" />
        </button>
        <span className="font-bold text-sm text-gray-800">{MONTHS_AR[viewMonth]} {viewYear}</span>
        <button onClick={nextMonth} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronLeft className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS_AR_SHORT.map(d => (
          <div key={d} className="text-center text-[10px] font-bold text-gray-400 py-1">{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: startDow }).map((_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const key = toKey(day);
          const hasSlots = !!slotsByDate[key];
          const isToday = key === `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
          const isActive = key === activeDate;
          const isPast = new Date(key + "T00:00:00") < today;

          return (
            <button
              key={day}
              disabled={!hasSlots || isPast}
              onClick={() => { setActiveDate(key); onSelectSlot(null); }}
              className={`relative aspect-square flex flex-col items-center justify-center rounded-lg text-xs font-semibold transition-all
                ${isActive && hasSlots ? "bg-primary text-white shadow-md scale-105" : ""}
                ${!isActive && hasSlots && !isPast ? "hover:bg-primary/10 hover:text-primary text-gray-800" : ""}
                ${isPast || !hasSlots ? "text-gray-300 cursor-default" : ""}
                ${isToday && !isActive ? "ring-1 ring-primary ring-offset-1" : ""}
              `}
            >
              {day}
              {hasSlots && !isPast && (
                <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${isActive ? "bg-white/80" : "bg-primary"}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Time slots */}
      {activeDate && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-1.5 mb-3">
            <Clock className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-bold text-gray-700">
              المواعيد المتاحة — {dateLabel(activeDate)}
            </span>
          </div>

          {timesForActive.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-2">لا توجد مواعيد في هذا اليوم</p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {timesForActive.map(time => {
                const isSelected = selectedSlot?.dateKey === activeDate && selectedSlot?.time === time;
                return (
                  <button
                    key={time}
                    onClick={() => onSelectSlot(isSelected ? null : { dateKey: activeDate, time })}
                    className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                      isSelected
                        ? "bg-primary text-white border-primary shadow scale-105"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:border-primary hover:text-primary hover:bg-primary/5"
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ───── Main Page ───── */
export default function TutorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { currencySymbol } = usePlatformSettings();
  const [selectedSlot, setSelectedSlot] = useState<{ dateKey: string; time: string } | null>(null);

  const tutorId = Number(id);
  const { data: tutor, isLoading } = useGetTutor(tutorId, {
    query: { enabled: !!id && !isNaN(tutorId), queryKey: getGetTutorQueryKey(tutorId) }
  });
  const { data: availability } = useGetTutorAvailability(tutorId, undefined, {
    query: { enabled: !!id && !isNaN(tutorId), queryKey: getGetTutorAvailabilityQueryKey(tutorId) }
  });

  const handleBook = () => {
    if (!selectedSlot) {
      toast({ title: "اختر موعداً", description: "يرجى اختيار تاريخ ووقت الجلسة أولاً", variant: "destructive" });
      return;
    }
    const slotKey = `${selectedSlot.dateKey} ${selectedSlot.time}`;
    if (!isAuthenticated) {
      setLocation(`/checkout?tutorId=${id}&slot=${encodeURIComponent(slotKey)}&step=auth`);
      return;
    }
    setLocation(`/checkout?tutorId=${id}&slot=${encodeURIComponent(slotKey)}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen" dir="rtl">
        <Navbar />
        <div className="pt-24 max-w-5xl mx-auto px-4 py-12">
          <div className="animate-pulse space-y-4">
            <div className="h-52 bg-gray-100 rounded-2xl" />
            <div className="h-32 bg-gray-100 rounded-2xl" />
            <div className="h-64 bg-gray-100 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!tutor) {
    return (
      <div className="min-h-screen" dir="rtl">
        <Navbar />
        <div className="pt-24 max-w-5xl mx-auto px-4 py-12 text-center">
          <h2 className="text-2xl font-bold">المدرس غير موجود</h2>
          <Button onClick={() => setLocation("/tutors")} className="mt-4">العودة للمدرسين</Button>
        </div>
      </div>
    );
  }

  const price = tutor.sessionPrice ?? tutor.hourlyRate;
  const initials = tutor.name.split(" ").slice(0, 2).map(n => n[0]).join("");
  const isVerified = tutor.status === "active";

  /* Build slotsByDate */
  const slotsByDate: Record<string, string[]> = {};
  const nowTs = Date.now();
  if (availability?.availableSlots) {
    for (const slotStr of availability.availableSlots) {
      const d = new Date(slotStr);
      if (d.getTime() <= nowTs) continue;
      const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const time = `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
      if (!slotsByDate[dateKey]) slotsByDate[dateKey] = [];
      if (!slotsByDate[dateKey].includes(time)) slotsByDate[dateKey].push(time);
    }
  }

  const hasSlots = Object.keys(slotsByDate).length > 0;

  const MONTHS_AR_LOCAL = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const DAYS_AR_LOCAL = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  function dateLabel(dateKey: string) {
    const d = new Date(dateKey + "T00:00:00");
    const today = new Date(); today.setHours(0,0,0,0);
    const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
    if (diff === 0) return "اليوم";
    if (diff === 1) return "غداً";
    return `${DAYS_AR_LOCAL[d.getDay()]} ${d.getDate()} ${MONTHS_AR_LOCAL[d.getMonth()]}`;
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <Navbar />

      <div className="pt-20">
        {/* ── Hero ── */}
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            {/* Back */}
            <button
              onClick={() => setLocation("/tutors")}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary transition-colors mb-6"
              data-testid="back-to-tutors"
            >
              <ChevronRight className="w-4 h-4" />
              العودة لقائمة المدرسين
            </button>

            <div className="flex flex-col sm:flex-row gap-6 items-start">
              {/* Avatar */}
              <div className="flex-shrink-0">
                {tutor.avatarUrl ? (
                  <img src={tutor.avatarUrl} alt={tutor.name} className="w-24 h-24 rounded-full object-cover ring-4 ring-gray-100 shadow-md" />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center text-white text-3xl font-black ring-4 ring-gray-100 shadow-md">
                    {initials}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1">
                {/* Name + verified */}
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 className="text-2xl sm:text-3xl font-black text-gray-900" data-testid="tutor-name">{tutor.name}</h1>
                  {isVerified && <VerifiedBadge />}
                </div>

                {/* Subject */}
                <div className="flex items-center gap-1.5 mb-3">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span className="text-primary font-semibold">{tutor.subject}</span>
                </div>

                {/* Session type tags */}
                <div className="flex gap-2 mb-4 flex-wrap">
                  {tutor.availableOnline !== false && (
                    <span className="flex items-center gap-1.5 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      متاح أونلاين
                    </span>
                  )}
                  {tutor.availableInPerson && (
                    <span className="flex items-center gap-1.5 text-sm text-violet-700 bg-violet-50 border border-violet-200 px-3 py-1 rounded-full font-medium">
                      <MapPin className="w-3.5 h-3.5" />
                      متاح حضوري
                    </span>
                  )}
                </div>

                {/* Rating + stats */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <StarsRow rating={tutor.rating} />
                    <span className="font-bold text-gray-800 text-sm">{tutor.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-gray-300">|</span>
                  <span className="flex items-center gap-1 text-sm text-gray-500">
                    <Users className="w-3.5 h-3.5" />
                    {tutor.totalBookings} جلسة مكتملة
                  </span>
                  {tutor.experience ? (
                    <>
                      <span className="text-gray-300">|</span>
                      <span className="flex items-center gap-1 text-sm text-gray-500">
                        <Award className="w-3.5 h-3.5" />
                        {tutor.experience} سنة خبرة
                      </span>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Price (desktop) */}
              <div className="hidden sm:block text-right flex-shrink-0">
                <div className="text-3xl font-black text-primary">{price}</div>
                <div className="text-xs text-gray-400">{currencySymbol} للجلسة</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Content + Booking ── */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Left: Bio + Qualifications + What you get */}
            <div className="lg:col-span-2 space-y-5">
              {tutor.bio && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                  <h2 className="text-base font-black text-gray-900 mb-3 flex items-center gap-2">
                    <span className="w-1 h-5 bg-primary rounded-full" />
                    نبذة عن المدرس
                  </h2>
                  <p className="text-gray-600 leading-relaxed text-sm" data-testid="tutor-bio">{tutor.bio}</p>
                </div>
              )}

              {tutor.qualifications && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                  <h2 className="text-base font-black text-gray-900 mb-4 flex items-center gap-2">
                    <span className="w-1 h-5 bg-primary rounded-full" />
                    المؤهلات والخبرة
                  </h2>
                  <div className="space-y-2">
                    {tutor.qualifications.split("\n").filter(Boolean).map((q, i) => (
                      <div key={i} className="flex items-start gap-2.5 bg-gray-50 rounded-xl p-3">
                        <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700">{q}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h2 className="text-base font-black text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-1 h-5 bg-primary rounded-full" />
                  ما تحصل عليه
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    "جلسة مباشرة ١:١ مخصصة لك",
                    "مواد تدريبية مخصصة",
                    "تقييم مستمر للتقدم",
                    "إمكانية التواصل المستمر",
                    "ضمان رضا أو استرداد المال",
                    "جدول مرن يناسبك",
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2.5 bg-emerald-50 rounded-xl p-3">
                      <div className="w-5 h-5 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                      </div>
                      <span className="text-sm text-gray-700 font-medium">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Booking card */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm sticky top-24 overflow-hidden">

                {/* Card header */}
                <div className="bg-primary px-5 py-4 text-white">
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-3xl font-black">{price} <span className="text-base font-normal opacity-75">{currencySymbol}</span></div>
                      <div className="text-xs opacity-70 mt-0.5">للجلسة الواحدة</div>
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-1 justify-end">
                        {[1,2,3,4,5].map(i => (
                          <Star key={i} className={`w-3 h-3 ${i <= Math.round(tutor.rating) ? "fill-amber-300 text-amber-300" : "fill-white/20 text-white/20"}`} />
                        ))}
                      </div>
                      <div className="text-xs opacity-80 mt-0.5">{tutor.totalBookings} جلسة مكتملة</div>
                    </div>
                  </div>
                </div>

                {/* Calendar */}
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-sm font-bold text-gray-800">اختر موعد الجلسة</span>
                  </div>

                  {!hasSlots ? (
                    <div className="text-center py-8">
                      <Video className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm text-gray-400">لا توجد مواعيد متاحة حالياً</p>
                      <p className="text-xs text-gray-400 mt-1">تواصل مع المدرس مباشرة</p>
                    </div>
                  ) : (
                    <CalendarBooking
                      slotsByDate={slotsByDate}
                      selectedSlot={selectedSlot}
                      onSelectSlot={setSelectedSlot}
                    />
                  )}

                  {/* Selected summary */}
                  {selectedSlot && (
                    <div className="mt-4 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 flex items-center justify-between">
                      <div>
                        <div className="text-[10px] text-gray-400 mb-0.5">الموعد المختار</div>
                        <div className="text-sm font-bold text-primary">{dateLabel(selectedSlot.dateKey)} — {selectedSlot.time}</div>
                      </div>
                      <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                    </div>
                  )}

                  <Button
                    onClick={handleBook}
                    className="w-full mt-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl py-3 text-sm"
                    data-testid="book-now-btn"
                  >
                    {selectedSlot ? `احجز الآن — ${price} ${currencySymbol}` : "احجز الآن"}
                  </Button>

                  <p className="text-center text-[10px] text-gray-400 mt-3 flex items-center justify-center gap-1">
                    <CheckCircle className="w-3 h-3 text-emerald-500" />
                    ضمان استرداد المال إذا لم تكن راضياً
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
