import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Phone, Mail, GraduationCap, Video, MapPin,
  Calendar, Clock, AlertCircle, RefreshCcw,
  CheckCircle, XCircle, StickyNote, X,
  Navigation, ExternalLink, Link2, Copy, Check, Zap, MessageCircle,
} from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";
import { useToast } from "@/hooks/use-toast";

interface TrialSession {
  id: number;
  name: string;
  phone: string;
  email?: string;
  student_id?: number | null;
  grade: string;
  booking_type: "online" | "in-person";
  subject?: string;
  location?: string;
  meeting_link?: string;
  scheduled_at?: string;
  status: string;
  tutor_status?: string;
  tutor_rejection_note?: string;
  notes?: string;
  created_at: string;
}

const GRADE_LABELS: Record<string, string> = {
  KG1:"KG1",KG2:"KG2",G1:"صف 1",G2:"صف 2",G3:"صف 3",G4:"صف 4",G5:"صف 5",
  G6:"صف 6",G7:"صف 7",G8:"صف 8",G9:"صف 9",G10:"صف 10",G11:"صف 11",G12:"صف 12",
};

const ADMIN_STATUS_CFG: Record<string, { label: string; cls: string }> = {
  pending:   { label: "قيد الانتظار", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  contacted: { label: "تم التواصل",   cls: "bg-blue-500/15 text-blue-300 border-blue-500/30" },
  confirmed: { label: "مؤكد",         cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  cancelled: { label: "ملغي",         cls: "bg-red-500/15 text-red-300 border-red-500/30" },
};

function whatsappLink(phone: string) {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.startsWith("0") ? "966" + d.slice(1) : d}`;
}

function mapsLink(location: string) {
  return `https://maps.google.com/?q=${encodeURIComponent(location)}`;
}

/* ═══════════ Copy Button ═══════════ */
function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className="p-1.5 rounded-lg hover:bg-slate-600 text-slate-400 hover:text-white transition">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

/* ═══════════ Schedule Meeting Dialog ═══════════ */
function ScheduleDialog({ session, onClose, onSave, loading }: {
  session: TrialSession;
  onClose: () => void;
  onSave: (link: string, scheduledAt: string) => void;
  loading: boolean;
}) {
  // Build a default Jitsi link for this session
  const defaultRoom = `thiqa-trial-${session.id}-${Math.random().toString(36).slice(2, 7)}`;
  const [link, setLink] = useState(session.meeting_link || `https://meet.jit.si/${defaultRoom}`);

  // Default date/time: tomorrow at current hour
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const defaultDate = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}`;
  const defaultTime = `${pad(tomorrow.getHours())}:00`;

  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime);
  const [copied, setCopied] = useState(false);

  const scheduledAt = `${date}T${time}:00`;

  const copyLink = () => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-600/60 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600/10 border-b border-blue-500/20 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Video className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="font-bold text-white">جدولة الاجتماع</h3>
              <p className="text-xs text-slate-400">{session.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-2">📅 تاريخ الحصة</label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().split("T")[0]}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/60 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-2">⏰ وقت البدء</label>
              <input
                type="time"
                value={time}
                onChange={e => setTime(e.target.value)}
                className="w-full bg-slate-700/60 border border-slate-600 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-500/60 transition"
              />
            </div>
          </div>

          {/* Meeting link */}
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-2">🔗 رابط الاجتماع</label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={link}
                onChange={e => setLink(e.target.value)}
                placeholder="https://meet.jit.si/..."
                dir="ltr"
                className="flex-1 bg-slate-700/60 border border-slate-600 rounded-xl px-3 py-2.5 text-white text-xs focus:outline-none focus:border-blue-500/60 transition"
              />
              <button onClick={copyLink} className="w-9 h-9 flex items-center justify-center bg-slate-700 rounded-xl hover:bg-slate-600 transition">
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">رابط Jitsi مجاني تلقائي · يمكنك استبداله برابط Zoom أو Teams</p>
          </div>

          {/* Preview */}
          <div className="bg-slate-700/40 rounded-2xl px-4 py-3 border border-slate-600/40">
            <p className="text-xs text-slate-400 mb-1">معاينة الموعد</p>
            <p className="text-white font-bold text-sm">
              {date && time
                ? new Date(scheduledAt).toLocaleString("ar-SA", { weekday:"long", year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" })
                : "اختر التاريخ والوقت"}
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm text-slate-300 border border-slate-600 rounded-2xl hover:bg-slate-700 transition">إلغاء</button>
            <button
              onClick={() => onSave(link, scheduledAt)}
              disabled={loading || !link || !date || !time}
              className="flex-1 py-2.5 text-sm font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-2xl transition"
            >
              {loading ? "جاري الحفظ..." : "حفظ الموعد ✓"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Reject Dialog ═══════════ */
function RejectDialog({ session, onClose, onConfirm, loading }: {
  session: TrialSession; onClose: () => void;
  onConfirm: (note: string) => void; loading: boolean;
}) {
  const [note, setNote] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-600/60 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-red-600/10 border-b border-red-500/20 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/20 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="font-bold text-white">رفض الحصة</h3>
              <p className="text-xs text-slate-400">{session.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition">
            <X className="w-4 h-4" />
          </button>
        </div>
        {/* Body */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-300 mb-2">سبب الرفض <span className="text-slate-500 text-xs">(اختياري – يُرسل للإدارة)</span></label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={3}
              placeholder="مثال: الجدول ممتلئ في هذه الفترة..."
              className="w-full bg-slate-700/60 border border-slate-600 rounded-2xl px-4 py-3 text-white text-sm placeholder-slate-500 resize-none focus:outline-none focus:border-red-500/60 transition"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-2.5 text-sm text-slate-300 border border-slate-600 rounded-2xl hover:bg-slate-700 transition">
              إلغاء
            </button>
            <button
              onClick={() => onConfirm(note)}
              disabled={loading}
              className="flex-1 py-2.5 text-sm font-bold bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-2xl transition"
            >
              {loading ? "جاري الإرسال..." : "تأكيد الرفض"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Contact Dialog ═══════════ */
function ContactDialog({ session, onClose }: { session: TrialSession; onClose: () => void }) {
  const { toast } = useToast();
  const [chatLoading, setChatLoading] = useState(false);

  const startInternalChat = async () => {
    if (!session.student_id) {
      toast({ title: "غير متاح", description: "الطالب لم يسجل دخوله عند الحجز — استخدم واتساب أو الهاتف", variant: "destructive" });
      return;
    }
    setChatLoading(true);
    try {
      await tutorFetch<{ conversationId: number }>(
        `/tutor/portal/trial-sessions/${session.id}/start-conversation`,
        { method: "POST" },
      );
      toast({ title: "✓ تم فتح المحادثة", description: `يستطيع الطالب ${session.name} التواصل معك من خلال المنصة الآن` });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "تعذر فتح المحادثة";
      toast({ title: "خطأ", description: msg, variant: "destructive" });
    } finally { setChatLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-slate-800 border border-slate-600/60 rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-indigo-600/10 border-b border-indigo-500/20 px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-white">التواصل مع الطالب</h3>
            <p className="text-sm text-indigo-300 font-medium mt-0.5">{session.name}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-2.5">
          {/* Phone */}
          <a href={`tel:${session.phone}`}
            className="flex items-center gap-4 w-full bg-slate-700/50 hover:bg-green-700/30 border border-slate-600/50 hover:border-green-500/40 rounded-2xl px-4 py-3.5 transition group"
          >
            <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center shrink-0 group-hover:bg-green-500/30 transition">
              <Phone className="w-5 h-5 text-green-400" />
            </div>
            <div className="flex-1 text-right">
              <p className="text-[11px] text-slate-500 mb-0.5">اتصال مباشر</p>
              <p className="text-white font-bold" dir="ltr">{session.phone}</p>
            </div>
          </a>

          {/* WhatsApp */}
          <a href={whatsappLink(session.phone)} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-4 w-full bg-slate-700/50 hover:bg-emerald-700/30 border border-slate-600/50 hover:border-emerald-500/40 rounded-2xl px-4 py-3.5 transition group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/30 transition">
              <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </div>
            <div className="flex-1 text-right">
              <p className="text-[11px] text-slate-500 mb-0.5">واتساب</p>
              <p className="text-white font-bold">فتح محادثة واتساب</p>
            </div>
          </a>

          {/* Internal Chat — replaces email */}
          <button
            onClick={startInternalChat}
            disabled={chatLoading}
            className="flex items-center gap-4 w-full bg-slate-700/50 hover:bg-blue-700/30 border border-slate-600/50 hover:border-blue-500/40 rounded-2xl px-4 py-3.5 transition group disabled:opacity-50"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0 group-hover:bg-blue-500/30 transition">
              <MessageCircle className="w-5 h-5 text-blue-400" />
            </div>
            <div className="flex-1 text-right">
              <p className="text-[11px] text-slate-500 mb-0.5">
                {session.student_id ? "دردشة داخلية" : "دردشة داخلية (يتطلب حساب)"}
              </p>
              <p className="text-white font-bold">
                {chatLoading ? "جاري الفتح..." : "فتح محادثة داخلية"}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Session Card ═══════════ */
function SessionCard({
  s, onAccept, onReject, onContact, onSchedule, loading,
}: {
  s: TrialSession;
  onAccept: () => void;
  onReject: () => void;
  onContact: () => void;
  onSchedule: () => void;
  loading: boolean;
}) {
  const sc = ADMIN_STATUS_CFG[s.status] ?? ADMIN_STATUS_CFG.pending;
  const isPending  = !s.tutor_status || s.tutor_status === "pending";
  const isAccepted = s.tutor_status === "accepted";
  const isRejected = s.tutor_status === "rejected";

  return (
    <div className={`rounded-3xl border overflow-hidden transition-all ${
      isAccepted ? "border-emerald-500/30 bg-gradient-to-br from-slate-800 to-emerald-900/10" :
      isRejected  ? "border-red-500/20 bg-slate-800/50 opacity-75" :
                    "border-slate-700/60 bg-slate-800 hover:border-slate-600"
    }`}>
      {/* Status banner */}
      {isAccepted && (
        <div className="flex items-center gap-2.5 px-5 py-3 bg-emerald-500/10 border-b border-emerald-500/20">
          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4 text-white" />
          </div>
          <span className="text-emerald-300 text-sm font-bold">وافقت على هذه الحصة</span>
        </div>
      )}
      {isRejected && (
        <div className="px-5 py-3 bg-red-500/10 border-b border-red-500/20">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-full bg-red-500/80 flex items-center justify-center shrink-0">
              <XCircle className="w-4 h-4 text-white" />
            </div>
            <span className="text-red-300 text-sm font-bold">رفضت هذه الحصة</span>
          </div>
          {s.tutor_rejection_note && (
            <p className="text-red-200/60 text-xs mt-1.5 mr-8.5">السبب المُرسل للإدارة: {s.tutor_rejection_note}</p>
          )}
        </div>
      )}

      <div className="p-5 space-y-4">
        {/* Top row: name + badges */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-white text-lg leading-tight">{s.name}</h3>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${sc.cls}`}>
                {sc.label}
              </span>
              {s.booking_type === "online" ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-full px-2.5 py-0.5">
                  <Video className="w-3 h-3" /> أونلاين
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2.5 py-0.5">
                  <MapPin className="w-3 h-3" /> حضوري
                </span>
              )}
            </div>
          </div>

          {/* Accept / Reject */}
          {isPending && (
            <div className="flex gap-2 shrink-0">
              <button
                onClick={onAccept}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl transition shadow-lg shadow-emerald-900/30"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                قبول
              </button>
              <button
                onClick={onReject}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-red-600/80 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl transition"
              >
                <XCircle className="w-3.5 h-3.5" />
                رفض
              </button>
            </div>
          )}
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div className="flex items-center gap-2 text-slate-400">
            <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span dir="ltr" className="text-slate-300 font-medium">{s.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <GraduationCap className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-slate-300">{GRADE_LABELS[s.grade] ?? s.grade}</span>
          </div>
          {s.subject && (
            <div className="flex items-center gap-2 text-slate-400">
              <StickyNote className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-slate-300">{s.subject}</span>
            </div>
          )}
          {s.email && (
            <div className="flex items-center gap-2 text-slate-400 col-span-2">
              <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="text-slate-300 text-xs">{s.email}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-slate-300 text-xs">{new Date(s.created_at).toLocaleDateString("ar-SA", { year:"numeric", month:"long", day:"numeric" })}</span>
          </div>
        </div>

        {/* Location / Meeting link */}
        {s.booking_type === "in-person" && s.location && (
          <a
            href={mapsLink(s.location)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl px-4 py-3 hover:bg-emerald-500/20 transition group"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
              <Navigation className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-emerald-400/70 mb-0.5">عرض على الخريطة</p>
              <p className="text-emerald-300 text-sm font-semibold truncate">{s.location}</p>
            </div>
            <ExternalLink className="w-4 h-4 text-emerald-400/60 group-hover:text-emerald-300 transition shrink-0" />
          </a>
        )}

        {s.booking_type === "online" && (
          s.meeting_link ? (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl px-4 py-3 space-y-2">
              {s.scheduled_at && (
                <div className="flex items-center gap-2 text-xs text-blue-300/80">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>{new Date(s.scheduled_at).toLocaleString("ar-SA", { weekday:"long", year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" })}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                  <Link2 className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-blue-400/70 mb-0.5">رابط الاجتماع</p>
                  <a href={s.meeting_link} target="_blank" rel="noopener noreferrer" className="text-blue-300 text-sm font-semibold truncate block hover:text-blue-200 transition">
                    {s.meeting_link.replace("https://", "")}
                  </a>
                </div>
                <CopyBtn text={s.meeting_link} />
                <a href={s.meeting_link} target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-lg bg-blue-500/20 flex items-center justify-center hover:bg-blue-500/40 transition">
                  <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                </a>
              </div>
              {isAccepted && (
                <button onClick={onSchedule} className="w-full text-xs text-blue-300 border border-blue-500/20 rounded-xl py-1.5 hover:bg-blue-500/10 transition">
                  ✏️ تعديل الموعد أو الرابط
                </button>
              )}
            </div>
          ) : isAccepted ? (
            <button
              onClick={onSchedule}
              className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-2xl py-3 transition shadow-lg shadow-blue-900/30"
            >
              <Video className="w-4 h-4" />
              جدوِل الاجتماع (تاريخ + رابط)
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-700/30 rounded-2xl px-4 py-2.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              الرابط والموعد سيُحدَّدان بعد القبول
            </div>
          )
        )}

        {s.notes && (
          <div className="bg-slate-700/40 rounded-2xl px-4 py-2.5 text-sm border border-slate-600/40">
            <span className="text-slate-500 text-xs font-semibold">ملاحظات الإدارة: </span>
            <span className="text-slate-300">{s.notes}</span>
          </div>
        )}

        {/* Bottom actions */}
        <div className="flex items-center gap-2 pt-1 border-t border-slate-700/50">
          <button
            onClick={onContact}
            className="flex items-center gap-2 text-xs font-semibold text-indigo-300 hover:text-indigo-200 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl px-3 py-2 transition"
          >
            <Phone className="w-3.5 h-3.5" />
            تواصل مع الطالب
          </button>
          {(isAccepted || isRejected) && (
            <button
              onClick={onAccept}
              disabled={loading}
              className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 border border-slate-600 rounded-xl px-3 py-2 hover:border-slate-500 transition disabled:opacity-50"
            >
              <RefreshCcw className="w-3 h-3" />
              مراجعة
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════ Main Page ═══════════ */
export default function TutorTrialSessionsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [rejectTarget, setRejectTarget] = useState<TrialSession | null>(null);
  const [contactTarget, setContactTarget] = useState<TrialSession | null>(null);
  const [scheduleTarget, setScheduleTarget] = useState<TrialSession | null>(null);

  const { data: sessions = [], isLoading, refetch } = useQuery<TrialSession[]>({
    queryKey: ["tutor-trial-sessions"],
    queryFn: () => tutorFetch<TrialSession[]>("/tutor/portal/trial-sessions"),
    retry: 1,
  });

  const respondMut = useMutation({
    mutationFn: ({ id, action, note }: { id: number; action: string; note?: string }) =>
      tutorFetch(`/tutor/portal/trial-sessions/${id}/respond`, {
        method: "PATCH",
        body: JSON.stringify({ action, note }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tutor-trial-sessions"] }),
  });

  const scheduleMut = useMutation({
    mutationFn: ({ id, meetingLink, scheduledAt }: { id: number; meetingLink: string; scheduledAt: string }) =>
      tutorFetch(`/tutor/portal/trial-sessions/${id}/schedule`, {
        method: "PATCH",
        body: JSON.stringify({ meetingLink, scheduledAt }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tutor-trial-sessions"] });
      setScheduleTarget(null);
      toast({ title: "✓ تم حفظ الموعد", description: "سيظهر الرابط والوقت للطالب وللإدارة" });
    },
    onError: () => toast({ title: "خطأ", description: "فشل حفظ الموعد", variant: "destructive" }),
  });

  const accept  = (s: TrialSession) => respondMut.mutate({ id: s.id, action: "accepted" });
  const reject  = (note: string)    => { if (rejectTarget) respondMut.mutate({ id: rejectTarget.id, action: "rejected", note }, { onSuccess: () => setRejectTarget(null) }); };
  const reconsider = (s: TrialSession) => respondMut.mutate({ id: s.id, action: "pending" });
  const saveSchedule = (link: string, scheduledAt: string) => {
    if (!scheduleTarget) return;
    scheduleMut.mutate({ id: scheduleTarget.id, meetingLink: link, scheduledAt });
  };

  const pending  = sessions.filter(s => !s.tutor_status || s.tutor_status === "pending");
  const accepted = sessions.filter(s => s.tutor_status === "accepted");
  const rejected = sessions.filter(s => s.tutor_status === "rejected");

  return (
    <div className="min-h-screen bg-slate-900 text-white" dir="rtl">
      {scheduleTarget && (
        <ScheduleDialog
          session={scheduleTarget}
          onClose={() => setScheduleTarget(null)}
          onSave={saveSchedule}
          loading={scheduleMut.isPending}
        />
      )}
      {rejectTarget && (
        <RejectDialog
          session={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={reject}
          loading={respondMut.isPending}
        />
      )}
      {contactTarget && (
        <ContactDialog session={contactTarget} onClose={() => setContactTarget(null)} />
      )}

      <div className="max-w-2xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold">الحصص التجريبية</h1>
            <p className="text-slate-400 text-sm mt-0.5">قبل أو ارفض الحصص المعيّنة لك</p>
          </div>
          <button onClick={() => refetch()} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white border border-slate-700 rounded-xl px-3 py-2 hover:border-slate-500 transition">
            <RefreshCcw className="w-3.5 h-3.5" /> تحديث
          </button>
        </div>

        {/* Summary */}
        {!isLoading && sessions.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {pending.length > 0 && (
              <span className="bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-xl px-3 py-1 text-xs font-bold">
                ⏳ {pending.length} بانتظار ردك
              </span>
            )}
            {accepted.length > 0 && (
              <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-xl px-3 py-1 text-xs font-bold">
                ✓ {accepted.length} مقبولة
              </span>
            )}
            {rejected.length > 0 && (
              <span className="bg-red-500/15 text-red-300 border border-red-500/30 rounded-xl px-3 py-1 text-xs font-bold">
                ✗ {rejected.length} مرفوضة
              </span>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-20 text-slate-400">
            <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            جاري التحميل...
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-20 bg-slate-800/50 rounded-3xl border border-slate-700">
            <AlertCircle className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400 font-medium">لا توجد حصص تجريبية بعد</p>
            <p className="text-slate-600 text-sm mt-1">ستظهر هنا عند تعيين الإدارة لك طلاباً</p>
          </div>
        ) : (
          <div className="space-y-5">
            {pending.length > 0 && (
              <section className="space-y-3">
                <p className="text-xs text-amber-400/80 font-bold tracking-widest uppercase">⏳ بانتظار ردك</p>
                {pending.map(s => (
                  <SessionCard key={s.id} s={s}
                    onAccept={() => accept(s)}
                    onReject={() => setRejectTarget(s)}
                    onContact={() => setContactTarget(s)}
                    onSchedule={() => setScheduleTarget(s)}
                    loading={respondMut.isPending}
                  />
                ))}
              </section>
            )}
            {accepted.length > 0 && (
              <section className="space-y-3">
                <p className="text-xs text-emerald-400/80 font-bold tracking-widest uppercase">✓ مقبولة</p>
                {accepted.map(s => (
                  <SessionCard key={s.id} s={s}
                    onAccept={() => reconsider(s)}
                    onReject={() => setRejectTarget(s)}
                    onContact={() => setContactTarget(s)}
                    onSchedule={() => setScheduleTarget(s)}
                    loading={respondMut.isPending}
                  />
                ))}
              </section>
            )}
            {rejected.length > 0 && (
              <section className="space-y-3">
                <p className="text-xs text-red-400/80 font-bold tracking-widest uppercase">✗ مرفوضة</p>
                {rejected.map(s => (
                  <SessionCard key={s.id} s={s}
                    onAccept={() => reconsider(s)}
                    onReject={() => setRejectTarget(s)}
                    onContact={() => setContactTarget(s)}
                    onSchedule={() => setScheduleTarget(s)}
                    loading={respondMut.isPending}
                  />
                ))}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
