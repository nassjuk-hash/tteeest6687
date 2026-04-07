import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  GraduationCap, Video, MapPin, Calendar, Clock, CheckCircle,
  XCircle, Phone, Link2, ExternalLink, Navigation, Copy, Check,
  MessageCircle, Send, RefreshCcw, AlertCircle, ChevronLeft, Zap,
} from "lucide-react";

/* ─── Countdown hook ──────────────────────────────────────── */
function useCountdown(targetDate: Date | null) {
  const calc = () => {
    if (!targetDate) return null;
    const diff = targetDate.getTime() - Date.now();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
    const days    = Math.floor(diff / 86_400_000);
    const hours   = Math.floor((diff % 86_400_000) / 3_600_000);
    const minutes = Math.floor((diff % 3_600_000)  / 60_000);
    const seconds = Math.floor((diff % 60_000)     / 1_000);
    return { days, hours, minutes, seconds, started: false };
  };
  const [state, setState] = useState(calc);
  useEffect(() => {
    if (!targetDate) return;
    const t = setInterval(() => setState(calc()), 1000);
    return () => clearInterval(t);
  }, [targetDate?.toISOString()]);
  return state;
}

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const API = "/api";

interface BookingStatus {
  id: number;
  name: string;
  grade: string;
  booking_type: "online" | "in-person";
  subject?: string;
  location?: string;
  status: string;
  tutor_name?: string;
  meeting_link?: string;
  preferred_at?: string;
  scheduled_at?: string;
  created_at: string;
}

interface ChatMsg {
  id: number;
  sender: "admin" | "student";
  message: string;
  created_at: string;
}

const STATUS_CFG: Record<string, {
  label: string; bg: string; text: string; border: string;
  icon: React.ReactNode; desc: string;
}> = {
  pending: {
    label: "قيد الانتظار", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200",
    icon: <Clock className="w-5 h-5" />,
    desc: "تم استلام طلبك، جاري المراجعة وسنتواصل معك قريباً.",
  },
  contacted: {
    label: "تم التواصل", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200",
    icon: <Phone className="w-5 h-5" />,
    desc: "تم التواصل معك من قِبل فريقنا لتأكيد الموعد.",
  },
  confirmed: {
    label: "مؤكد ✓", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200",
    icon: <CheckCircle className="w-5 h-5" />,
    desc: "تم تأكيد حصتك التجريبية المجانية، استعد!",
  },
  cancelled: {
    label: "ملغي", bg: "bg-red-50", text: "text-red-700", border: "border-red-200",
    icon: <XCircle className="w-5 h-5" />,
    desc: "تم إلغاء هذا الحجز. تواصل معنا لإعادة الجدولة.",
  },
};

const GRADE_LABELS: Record<string, string> = {
  KG1:"KG1",KG2:"KG2",G1:"صف 1",G2:"صف 2",G3:"صف 3",G4:"صف 4",G5:"صف 5",
  G6:"صف 6",G7:"صف 7",G8:"صف 8",G9:"صف 9",G10:"صف 10",G11:"صف 11",G12:"صف 12",
};

function safeDate(raw?: string | null) {
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

/* ─── Chat section ───────────────────────────────────────── */
function ChatSection({ bookingId, phone, studentName }: { bookingId: number; phone: string; studentName: string }) {
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    try {
      const r = await fetch(`${API}/public/trial-chat/${bookingId}?phone=${encodeURIComponent(phone)}`);
      if (r.ok) setMsgs(await r.json());
    } catch { /* ignore */ }
  };

  useEffect(() => { load(); }, [bookingId]);
  useEffect(() => { const t = setInterval(load, 5000); return () => clearInterval(t); }, [bookingId]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const send = async () => {
    const msg = text.trim();
    if (!msg || sending) return;
    setSending(true);
    setText("");
    try {
      await fetch(`${API}/public/trial-chat/${bookingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: msg }),
      });
      await load();
    } catch { /* ignore */ } finally { setSending(false); }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 flex items-center justify-between" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <MessageCircle className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm">الدردشة مع فريق الدعم</p>
            <p className="text-white/50 text-xs">يردون خلال ساعات العمل</p>
          </div>
        </div>
        <button onClick={load} className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/20 hover:bg-white/30 transition" title="تحديث">
          <RefreshCcw className="w-3 h-3 text-white" />
        </button>
      </div>

      {/* Messages area */}
      <div className="h-64 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50">
        {msgs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-4">
            <MessageCircle className="w-9 h-9 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">لا توجد رسائل بعد</p>
            <p className="text-gray-300 text-xs mt-1">أرسل رسالتك وسنرد عليك قريباً</p>
          </div>
        ) : msgs.map(m => (
          <div key={m.id} className={`flex ${m.sender === "student" ? "justify-start" : "justify-end"}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${m.sender === "student" ? "bg-white border border-gray-100 text-gray-800 rounded-tr-sm" : "text-white rounded-tl-sm"}`}
              style={m.sender !== "student" ? { background: "linear-gradient(135deg, #0B2447, #19A7CE)" } : {}}
            >
              <p className={`text-[11px] font-bold mb-1 ${m.sender === "student" ? "text-gray-400" : "text-white/60"}`}>
                {m.sender === "student" ? studentName : "فريق ثقة"}
              </p>
              <p className="leading-relaxed">{m.message}</p>
              <p className={`text-[10px] mt-1 ${m.sender === "student" ? "text-gray-400" : "text-white/50"}`}>
                {new Date(m.created_at).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-gray-100 flex gap-2 bg-white">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="اكتب رسالتك..."
          className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:bg-white transition"
        />
        <button
          onClick={send}
          disabled={!text.trim() || sending}
          className="w-10 h-10 shrink-0 flex items-center justify-center rounded-2xl disabled:opacity-40 text-white transition shadow-sm hover:opacity-90"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ─── Countdown display ───────────────────────────────────── */
function CountdownBlock({ target, meetingLink }: { target: Date; meetingLink?: string }) {
  const cd = useCountdown(target);
  if (!cd) return null;

  if (cd.started) {
    return (
      <div className="mx-5 mb-4 animate-pulse">
        <div className="bg-gradient-to-l from-emerald-500 to-teal-500 rounded-2xl px-5 py-4 flex items-center gap-4 shadow-lg shadow-emerald-200">
          <div className="w-12 h-12 rounded-2xl bg-white/25 flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-white font-extrabold text-base leading-tight">🎉 بدأت الحصة الآن!</p>
            <p className="text-emerald-100 text-xs mt-0.5">الوقت المحدد للدرس قد حلّ، انضم الآن</p>
          </div>
          {meetingLink && (
            <a
              href={meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 bg-white text-emerald-700 font-extrabold text-sm px-4 py-2.5 rounded-xl hover:bg-emerald-50 transition shadow-sm"
            >
              انضم →
            </a>
          )}
        </div>
      </div>
    );
  }

  /* Pad to 2 digits */
  const p = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="mx-5 mb-4">
      <div className="rounded-2xl px-5 py-4 shadow-md shadow-[#0B2447]/20" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-white/60" />
          <p className="text-white/70 text-xs font-medium">يبدأ الدرس بعد</p>
        </div>
        <div className="flex items-center justify-center gap-2 text-center" dir="ltr">
          {cd.days > 0 && (
            <>
              <div className="flex flex-col items-center">
                <span className="text-3xl font-extrabold text-white tabular-nums">{p(cd.days)}</span>
                <span className="text-[10px] text-white/50 mt-0.5">يوم</span>
              </div>
              <span className="text-2xl text-white/40 font-bold mb-3">:</span>
            </>
          )}
          <div className="flex flex-col items-center">
            <span className="text-3xl font-extrabold text-white tabular-nums">{p(cd.hours)}</span>
            <span className="text-[10px] text-white/50 mt-0.5">ساعة</span>
          </div>
          <span className="text-2xl text-white/40 font-bold mb-3">:</span>
          <div className="flex flex-col items-center">
            <span className="text-3xl font-extrabold text-white tabular-nums">{p(cd.minutes)}</span>
            <span className="text-[10px] text-white/50 mt-0.5">دقيقة</span>
          </div>
          <span className="text-2xl text-white/40 font-bold mb-3">:</span>
          <div className="flex flex-col items-center">
            <span className="text-3xl font-extrabold text-white tabular-nums">{p(cd.seconds)}</span>
            <span className="text-[10px] text-white/50 mt-0.5">ثانية</span>
          </div>
        </div>
        <p className="text-center text-white/50 text-xs mt-3">
          {target.toLocaleString("ar-SA", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

/* ─── Booking card ───────────────────────────────────────── */
function BookingCard({ booking, phone, studentName }: { booking: BookingStatus; phone: string; studentName: string }) {
  const [copied, setCopied] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const sc = STATUS_CFG[booking.status] ?? STATUS_CFG.pending;
  const scheduledDate = safeDate(booking.scheduled_at);
  const preferredDate = safeDate(booking.preferred_at);
  const createdDate = safeDate(booking.created_at);

  const dateOpts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" };

  const copyLink = () => {
    if (!booking.meeting_link) return;
    navigator.clipboard.writeText(booking.meeting_link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

      {/* Status banner */}
      <div className={`flex items-center gap-3 px-5 py-4 border-b ${sc.bg} ${sc.border}`}>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${sc.bg} ${sc.border} ${sc.text}`}>
          {sc.icon}
        </div>
        <div>
          <p className={`font-extrabold text-base ${sc.text}`}>{sc.label}</p>
          <p className="text-gray-500 text-sm">{sc.desc}</p>
        </div>
      </div>

      {/* Details grid */}
      <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">

        {[
          ["الصف الدراسي", GRADE_LABELS[booking.grade] ?? booking.grade],
          booking.subject ? ["المادة", booking.subject] : null,
          createdDate ? ["تاريخ الطلب", createdDate.toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" })] : null,
        ].filter(Boolean).map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-400">{k}</span>
            <span className="text-sm font-semibold text-gray-800">{v}</span>
          </div>
        ))}

        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-gray-400">نوع الحصة</span>
          <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${booking.booking_type === "online" ? "text-blue-700" : "text-emerald-700"}`}>
            {booking.booking_type === "online" ? <><Video className="w-3.5 h-3.5" />أونلاين</> : <><MapPin className="w-3.5 h-3.5" />حضوري</>}
          </span>
        </div>

        {booking.tutor_name && (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-gray-400">المدرس المُعيَّن</span>
            <span className="text-sm font-bold text-[#19A7CE]">{booking.tutor_name}</span>
          </div>
        )}

        {preferredDate && (
          <div className="flex flex-col gap-0.5 sm:col-span-2">
            <span className="text-xs text-gray-400">الوقت المفضل</span>
            <span className="text-sm font-semibold text-gray-700">
              {preferredDate.toLocaleString("ar-SA", dateOpts)}
            </span>
          </div>
        )}
      </div>

      {/* Scheduled time (confirmed by tutor) */}
      {scheduledDate && (
        <div className="mx-5 mb-3 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs text-emerald-600 font-medium">موعد الحصة المؤكد</p>
            <p className="text-emerald-800 font-bold text-sm mt-0.5">
              {scheduledDate.toLocaleString("ar-SA", dateOpts)}
            </p>
          </div>
        </div>
      )}

      {/* Countdown timer — only when confirmed and scheduled */}
      {booking.status === "confirmed" && scheduledDate && (
        <CountdownBlock target={scheduledDate} meetingLink={booking.meeting_link} />
      )}

      {/* Location for in-person */}
      {booking.booking_type === "in-person" && booking.location && (
        <a
          href={`https://maps.google.com/?q=${encodeURIComponent(booking.location)}`}
          target="_blank" rel="noopener noreferrer"
          className="mx-5 mb-4 flex items-center gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-3 hover:bg-emerald-100 transition"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
            <Navigation className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-emerald-600">الموقع</p>
            <p className="text-emerald-800 font-bold text-sm">{booking.location}</p>
          </div>
          <ExternalLink className="w-4 h-4 text-emerald-500 shrink-0" />
        </a>
      )}

      {/* Meeting link for online */}
      {booking.booking_type === "online" && (
        <div className="mx-5 mb-4">
          {booking.meeting_link ? (
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Link2 className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-bold text-blue-800">رابط الاجتماع جاهز</span>
              </div>
              <div className="flex gap-2">
                <a
                  href={booking.meeting_link}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 text-white text-sm font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-md shadow-[#0B2447]/20 hover:opacity-90"
                  style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                >
                  <ExternalLink className="w-4 h-4" /> انضم إلى الاجتماع
                </a>
                <button
                  onClick={copyLink}
                  className="w-11 h-11 flex items-center justify-center bg-white border border-blue-200 rounded-xl hover:bg-blue-50 transition shrink-0"
                  title="نسخ الرابط"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-blue-500" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3 text-sm text-amber-700">
              <Clock className="w-4 h-4 shrink-0" />
              رابط الاجتماع سيُرسل قريباً قبل موعد الحصة
            </div>
          )}
        </div>
      )}

      {/* Chat toggle */}
      <div className="px-5 pb-5">
        <button
          onClick={() => setShowChat(!showChat)}
          className={`w-full flex items-center justify-between py-3 px-4 rounded-xl border text-sm font-bold transition-all ${
            showChat
              ? "text-white border-transparent"
              : "bg-white border-gray-200 text-[#0B2447] hover:bg-gray-50"
          }`}
          style={showChat ? { background: "linear-gradient(135deg, #0B2447, #19A7CE)" } : {}}
        >
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            {showChat ? "إخفاء الدردشة" : "الدردشة مع فريق ثقة"}
          </div>
          <ChevronLeft className={`w-4 h-4 transition-transform ${showChat ? "rotate-90" : ""}`} />
        </button>

        {showChat && (
          <div className="mt-3">
            <ChatSection bookingId={booking.id} phone={phone} studentName={studentName} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Main page ───────────────────────────────────────────── */
export default function TrialSessionsPage() {
  const { student } = useAuth();
  const [phone, setPhone] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [booking, setBooking] = useState<BookingStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  /* Auto-load if student has phone */
  useEffect(() => {
    if (student?.phone) {
      setPhone(student.phone);
      fetchBooking(student.phone);
    }
  }, [student]);

  const fetchBooking = async (ph: string) => {
    setLoading(true);
    setNotFound(false);
    setBooking(null);
    try {
      const r = await fetch(`${API}/public/trial-status?phone=${encodeURIComponent(ph)}`);
      if (r.status === 404) { setNotFound(true); return; }
      if (r.ok) setBooking(await r.json());
    } catch { /* ignore */ } finally { setLoading(false); }
  };

  const handleSearch = () => {
    const p = phoneInput.trim();
    if (!p) return;
    setPhone(p);
    fetchBooking(p);
  };

  return (
    <div dir="rtl" className="max-w-2xl mx-auto space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg shadow-[#0B2447]/20" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
          <GraduationCap className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">الدروس التجريبية</h1>
          <p className="text-gray-400 text-sm">تابع حجزك ودردش مع فريق الدعم</p>
        </div>
      </div>

      {/* Phone lookup — only show if no auto-phone */}
      {!student?.phone && !booking && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2 text-gray-700 font-bold text-sm">
            <Phone className="w-4 h-4 text-blue-500" />
            أدخل رقم جوالك للعثور على حجزك
          </div>
          <div className="flex gap-3">
            <input
              type="tel"
              value={phoneInput}
              onChange={e => setPhoneInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="05xxxxxxxx"
              dir="ltr"
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#19A7CE] transition"
            />
            <button
              onClick={handleSearch}
              disabled={loading || !phoneInput.trim()}
              className="px-5 py-3 text-white font-bold rounded-xl text-sm transition disabled:opacity-50 shadow-sm"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
            >
              {loading ? "..." : "بحث"}
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-10 h-10 border-2 border-[#19A7CE] border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400 text-sm">جاري التحميل...</p>
        </div>
      )}

      {/* Not found */}
      {notFound && !loading && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center space-y-4">
          <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7 text-amber-500" />
          </div>
          <div>
            <p className="font-bold text-gray-800">لا يوجد حجز مرتبط</p>
            <p className="text-gray-400 text-sm mt-1">
              {student?.phone
                ? "لم نعثر على حجز مرتبط برقم جوالك. هل تريد حجز حصة تجريبية مجانية؟"
                : "تأكد من رقم الجوال أو سجّل في حصة تجريبية مجانية"}
            </p>
          </div>
          <a
            href={`${BASE_URL}/trial-booking`}
            className="inline-flex items-center gap-2 text-white font-bold px-6 py-3 rounded-xl text-sm transition shadow-md hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
          >
            <GraduationCap className="w-4 h-4" />
            احجز حصة تجريبية مجانية
          </a>
        </div>
      )}

      {/* Booking card */}
      {!loading && booking && (
        <BookingCard
          booking={booking}
          phone={phone}
          studentName={student?.name ?? booking.name}
        />
      )}

      {/* CTA if no phone on profile */}
      {!booking && !loading && !notFound && !student?.phone && (
        <div className="rounded-2xl p-6 text-white text-center space-y-4 shadow-xl shadow-[#0B2447]/25 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0B2447 0%, #0d3057 50%, #19A7CE 100%)" }}>
          <div className="absolute -top-8 -left-8 w-28 h-28 rounded-full bg-white/5" />
          <div className="absolute -bottom-6 right-12 w-20 h-20 rounded-full" style={{ background: "rgba(245,166,35,0.15)" }} />
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>
              <GraduationCap className="w-7 h-7 text-white" />
            </div>
            <p className="font-black text-lg">جرّب حصتك الأولى مجاناً!</p>
            <p className="text-white/60 text-sm mt-1">احجز الآن ونجد لك مدرساً متخصصاً خلال 24 ساعة</p>
          </div>
          <a
            href={`${BASE_URL}/trial-booking`}
            className="relative inline-flex items-center gap-2 bg-white text-[#0B2447] font-bold px-6 py-3 rounded-xl text-sm transition shadow-sm hover:opacity-90"
          >
            احجز الآن ← <GraduationCap className="w-4 h-4" />
          </a>
        </div>
      )}
    </div>
  );
}
