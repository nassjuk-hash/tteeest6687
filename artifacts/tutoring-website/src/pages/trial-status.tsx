import { useState, useEffect, useRef } from "react";
import {
  Phone, GraduationCap, Video, MapPin, Calendar, CheckCircle,
  Clock, XCircle, Link2, ExternalLink, Navigation, Copy, Check,
  MessageCircle, Send, RefreshCcw,
} from "lucide-react";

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
  created_at: string;
}

interface ChatMsg {
  id: number;
  booking_id: number;
  sender: "admin" | "student";
  message: string;
  created_at: string;
}

const STATUS_CFG: Record<string, { label: string; cls: string; icon: React.ReactNode; desc: string }> = {
  pending:   { label: "قيد الانتظار",  cls: "text-amber-600 bg-amber-50 border-amber-200",      icon: <Clock className="w-5 h-5" />,        desc: "جاري مراجعة طلبك، سنتواصل معك قريباً." },
  contacted: { label: "تم التواصل",    cls: "text-blue-600 bg-blue-50 border-blue-200",        icon: <Phone className="w-5 h-5" />,        desc: "تواصل معك أحد أفراد فريقنا أو سيتواصل معك قريباً." },
  confirmed: { label: "تم التأكيد",    cls: "text-emerald-600 bg-emerald-50 border-emerald-200", icon: <CheckCircle className="w-5 h-5" />, desc: "تم تأكيد حصتك التجريبية المجانية!" },
  cancelled: { label: "ملغي",          cls: "text-red-600 bg-red-50 border-red-200",           icon: <XCircle className="w-5 h-5" />,      desc: "تم إلغاء هذا الحجز. يمكنك إعادة التقديم." },
};

const GRADE_LABELS: Record<string, string> = {
  KG1:"KG1",KG2:"KG2",G1:"صف 1",G2:"صف 2",G3:"صف 3",G4:"صف 4",G5:"صف 5",
  G6:"صف 6",G7:"صف 7",G8:"صف 8",G9:"صف 9",G10:"صف 10",G11:"صف 11",G12:"صف 12",
};

/* ─── Chat widget ─────────────────────────────────────────── */
function ChatWidget({ bookingId, phone, studentName }: { bookingId: number; phone: string; studentName: string }) {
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

  useEffect(() => { load(); }, []);
  useEffect(() => { const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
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
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-l from-primary to-blue-600 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm">الدردشة مع فريق ثقة</p>
            <p className="text-blue-100 text-xs">اطرح سؤالك وسنرد في أقرب وقت</p>
          </div>
        </div>
        <button onClick={load} className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/20 hover:bg-white/30 transition">
          <RefreshCcw className="w-3.5 h-3.5 text-white" />
        </button>
      </div>

      {/* Messages */}
      <div className="h-72 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50">
        {msgs.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-4">
            <MessageCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-400 text-sm font-medium">لا توجد رسائل بعد</p>
            <p className="text-slate-300 text-xs mt-1">ابدأ المحادثة وسيرد عليك فريقنا قريباً</p>
          </div>
        )}
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.sender === "student" ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
              m.sender === "student"
                ? "bg-white border border-slate-100 text-slate-800 rounded-tr-sm"
                : "bg-primary text-white rounded-tl-sm"
            }`}>
              {m.sender === "admin" && (
                <p className="text-xs font-bold text-blue-200 mb-1">فريق ثقة</p>
              )}
              {m.sender === "student" && (
                <p className="text-xs font-bold text-slate-500 mb-1">{studentName}</p>
              )}
              <p className="leading-relaxed">{m.message}</p>
              <p className={`text-[10px] mt-1 ${m.sender === "student" ? "text-slate-400" : "text-blue-200"}`}>
                {new Date(m.created_at).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-slate-100 flex items-center gap-2 bg-white">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="اكتب رسالتك..."
          className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary/50 transition"
        />
        <button
          onClick={send}
          disabled={!text.trim() || sending}
          className="w-10 h-10 shrink-0 flex items-center justify-center rounded-2xl bg-primary hover:bg-primary/90 disabled:opacity-40 text-white transition shadow-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ─── Main page ───────────────────────────────────────────── */
export default function TrialStatusPage() {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<BookingStatus | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  /* Pre-fill from URL params */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const p = params.get("phone");
    if (p) { setPhone(p); check(p); }
  }, []);

  const check = async (phoneArg?: string) => {
    const q = (phoneArg ?? phone).trim();
    if (!q) return;
    setLoading(true);
    setError("");
    setBooking(null);
    try {
      const res = await fetch(`${API}/public/trial-status?phone=${encodeURIComponent(q)}`);
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "لم يتم العثور على حجز");
        return;
      }
      setBooking(await res.json());
    } catch {
      setError("حدث خطأ أثناء البحث، حاول مرة أخرى");
    } finally { setLoading(false); }
  };

  const copyLink = () => {
    if (!booking?.meeting_link) return;
    navigator.clipboard.writeText(booking.meeting_link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sc = booking ? (STATUS_CFG[booking.status] ?? STATUS_CFG.pending) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50" dir="rtl">
      <div className="max-w-lg mx-auto px-4 py-16 space-y-6">

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-200">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-800">متابعة الحصة التجريبية</h1>
          <p className="text-slate-500">أدخل رقم جوالك لعرض حالة حجزك والتواصل مع فريقنا</p>
        </div>

        {/* Search */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 space-y-4">
          <label className="block text-sm font-bold text-slate-700">رقم الجوال المُسجَّل</label>
          <div className="flex gap-3">
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              onKeyDown={e => e.key === "Enter" && check()}
              placeholder="05xxxxxxxx"
              dir="ltr"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white transition text-base"
            />
            <button
              onClick={() => check()}
              disabled={loading || !phone.trim()}
              className="px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-2xl transition text-sm shadow-sm"
            >
              {loading ? "..." : "بحث"}
            </button>
          </div>
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
              <XCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {/* Result */}
        {booking && sc && (
          <>
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              {/* Status banner */}
              <div className={`px-6 py-5 border-b flex items-center gap-3 ${sc.cls}`}>
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 ${sc.cls}`}>
                  {sc.icon}
                </div>
                <div>
                  <p className={`font-extrabold text-base ${sc.cls.split(" ")[0]}`}>{sc.label}</p>
                  <p className="text-slate-500 text-sm">{sc.desc}</p>
                </div>
              </div>

              {/* Details */}
              <div className="p-6 space-y-3">
                {[
                  ["الاسم", booking.name],
                  ["الصف الدراسي", GRADE_LABELS[booking.grade] ?? booking.grade],
                  booking.subject ? ["المادة", booking.subject] : null,
                  ["تاريخ الطلب", new Date(booking.created_at).toLocaleDateString("ar-SA", { year:"numeric", month:"long", day:"numeric" })],
                ].filter(Boolean).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="text-slate-500 text-sm">{k}</span>
                    <span className="font-semibold text-slate-800 text-sm">{v}</span>
                  </div>
                ))}

                <div className="flex items-center justify-between">
                  <span className="text-slate-500 text-sm">نوع الحصة</span>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${booking.booking_type === "online" ? "bg-blue-50 text-blue-700 border border-blue-100" : "bg-emerald-50 text-emerald-700 border border-emerald-100"}`}>
                    {booking.booking_type === "online" ? <><Video className="w-3 h-3" /> أونلاين</> : <><MapPin className="w-3 h-3" /> حضوري</>}
                  </span>
                </div>

                {booking.tutor_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 text-sm">المدرس</span>
                    <span className="font-bold text-blue-700 text-sm">{booking.tutor_name}</span>
                  </div>
                )}

                {booking.preferred_at && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 text-sm">الوقت المفضل</span>
                    <span className="font-semibold text-slate-700 text-sm">
                      {new Date(booking.preferred_at).toLocaleString("ar-SA", { weekday:"long", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit" })}
                    </span>
                  </div>
                )}

                {/* Location */}
                {booking.booking_type === "in-person" && booking.location && (
                  <a href={`https://maps.google.com/?q=${encodeURIComponent(booking.location)}`} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-3 hover:bg-emerald-100 transition mt-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
                      <Navigation className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-emerald-600 mb-0.5">الموقع</p>
                      <p className="text-emerald-800 font-bold text-sm">{booking.location}</p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-emerald-500 shrink-0" />
                  </a>
                )}

                {/* Meeting link */}
                {booking.booking_type === "online" && (
                  booking.meeting_link ? (
                    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-3 mt-2">
                      <div className="flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-bold text-blue-800">رابط الاجتماع جاهز</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <a href={booking.meeting_link} target="_blank" rel="noopener noreferrer"
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
                        >
                          <ExternalLink className="w-4 h-4" /> انضم إلى الاجتماع
                        </a>
                        <button onClick={copyLink} className="w-10 h-10 flex items-center justify-center bg-white border border-blue-200 rounded-xl hover:bg-blue-50 transition shrink-0">
                          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-blue-500" />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3 text-sm text-amber-700 mt-2">
                      <Clock className="w-4 h-4 shrink-0" />
                      رابط الاجتماع سيُرسل قريباً قبل موعد الحصة
                    </div>
                  )
                )}
              </div>

              <div className="px-6 pb-5">
                <a href={`${BASE_URL}/trial-booking`} className="block text-center text-sm text-blue-600 hover:text-blue-800 font-semibold">
                  تقديم طلب جديد ←
                </a>
              </div>
            </div>

            {/* Chat widget */}
            <ChatWidget bookingId={booking.id} phone={phone.trim()} studentName={booking.name} />
          </>
        )}
      </div>
    </div>
  );
}
