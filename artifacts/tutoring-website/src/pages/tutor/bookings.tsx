import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Calendar, Clock, User, CheckCircle, XCircle, PlayCircle, MessageCircle,
  Pencil, X, Save, MapPin, Video, Navigation, ExternalLink, Copy, Loader2, AlertCircle,
  BookOpen, Filter
} from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";
import { useToast } from "@/hooks/use-toast";
import { usePlatformSettings } from "@/contexts/SettingsContext";
import TutorChatPanel from "@/components/tutor/TutorChatPanel";

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  pending:   { label: "في الانتظار", cls: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  confirmed: { label: "مؤكد",        cls: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  completed: { label: "مكتمل",       cls: "bg-green-500/20 text-green-400 border-green-500/30" },
  cancelled: { label: "ملغي",        cls: "bg-red-500/20 text-red-400 border-red-500/30" },
};

const FILTERS = ["all","pending","confirmed","completed","cancelled"];
const FILTER_LABELS: Record<string, string> = {
  all:"الكل", pending:"معلقة", confirmed:"مؤكدة", completed:"مكتملة", cancelled:"ملغاة"
};

interface Booking {
  id: number;
  studentId: number;
  studentName: string | null;
  studentEmail: string | null;
  subject: string;
  date: string;
  duration: number;
  status: string;
  type: string;
  price: number;
  notes: string | null;
  location: string | null;
  meetingLink: string | null;
  createdAt: string;
}

interface ChatTarget { studentId: number; studentName: string; studentAvatarUrl?: string | null }

/* ═══════════ EDIT BOOKING MODAL ═══════════ */
function EditBookingModal({ booking, onClose, onSaved }: { booking: Booking; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ notes: booking.notes ?? "", date: booking.date ?? "", duration: booking.duration });

  const editMut = useMutation({
    mutationFn: () => tutorFetch(`/tutor/portal/bookings/${booking.id}`, {
      method: "PATCH",
      body: JSON.stringify({ notes: form.notes, date: form.date, duration: form.duration }),
    }),
    onSuccess: () => { toast({ title: "تم تعديل الحجز ✓" }); onSaved(); onClose(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-white font-bold">تعديل الحجز #{booking.id}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="text-slate-400 text-xs font-semibold mb-1.5 block">التاريخ</label>
            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60" />
          </div>
          <div>
            <label className="text-slate-400 text-xs font-semibold mb-1.5 block">المدة (دقائق)</label>
            <select value={form.duration} onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}
              className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60">
              {[30,45,60,90,120].map(d => <option key={d} value={d}>{d} دقيقة</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs font-semibold mb-1.5 block">ملاحظات</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3}
              className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60 resize-none"
              placeholder="أضف ملاحظات للجلسة..." />
          </div>
        </div>
        <div className="flex gap-2 p-5 pt-0">
          <button onClick={() => editMut.mutate()} disabled={editMut.isPending}
            className="flex items-center gap-2 flex-1 justify-center px-4 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 disabled:opacity-60 text-sm transition-all">
            {editMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ التعديلات
          </button>
          <button onClick={onClose} className="px-4 py-2.5 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 transition-all font-medium">إلغاء</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ LOCATION MODAL (for in-person) ═══════════ */
function LocationModal({ booking, onClose, onSaved }: { booking: Booking; onClose: () => void; onSaved: (loc: string) => void }) {
  const { toast } = useToast();
  const [address, setAddress] = useState(booking.location ?? "");
  const [detecting, setDetecting] = useState(false);

  const saveMut = useMutation({
    mutationFn: () => tutorFetch(`/tutor/portal/bookings/${booking.id}/location`, {
      method: "PATCH",
      body: JSON.stringify({ location: address }),
    }),
    onSuccess: (data: any) => { toast({ title: "تم حفظ الموقع ✓" }); onSaved(data.location); onClose(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const autoDetect = () => {
    if (!navigator.geolocation) { toast({ title: "المتصفح لا يدعم تحديد الموقع", variant: "destructive" }); return; }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const loc = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        setAddress(loc);
        setDetecting(false);
        toast({ title: "تم تحديد الموقع تلقائياً ✓", description: loc });
      },
      (err) => {
        setDetecting(false);
        toast({ title: "تعذّر تحديد الموقع", description: err.message, variant: "destructive" });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const openInMaps = () => {
    if (!address) return;
    const isCoords = /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(address.trim());
    const url = isCoords
      ? `https://www.google.com/maps?q=${encodeURIComponent(address)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-orange-400" />
            <h2 className="text-white font-bold">موقع الجلسة الحضورية</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 text-xs text-orange-400">
            📍 {booking.subject} · {booking.studentName}
          </div>

          <div>
            <label className="text-slate-400 text-xs font-semibold mb-1.5 block">عنوان الموقع أو الإحداثيات</label>
            <textarea
              value={address}
              onChange={e => setAddress(e.target.value)}
              rows={2}
              placeholder="مثال: شارع الملك فهد، الرياض — أو إحداثيات تلقائية"
              className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60 resize-none"
              data-testid="location-input"
            />
          </div>

          <button
            onClick={autoDetect}
            disabled={detecting}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-700 text-slate-300 border border-slate-600 rounded-xl text-sm hover:bg-slate-600 hover:text-white transition-all font-medium"
            data-testid="auto-detect-location-btn"
          >
            {detecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4 text-blue-400" />}
            {detecting ? "جارٍ تحديد الموقع..." : "تحديد الموقع تلقائياً (GPS)"}
          </button>

          {address && (
            <button onClick={openInMaps}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded-xl text-sm hover:bg-orange-500/20 transition-all font-medium">
              <ExternalLink className="w-4 h-4" />
              عرض على خرائط جوجل
            </button>
          )}
        </div>

        <div className="flex gap-2 p-5 pt-0">
          <button onClick={() => saveMut.mutate()} disabled={!address.trim() || saveMut.isPending}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 disabled:opacity-50 text-sm transition-all"
            data-testid="save-location-btn">
            {saveMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            حفظ الموقع
          </button>
          <button onClick={onClose} className="px-4 py-2.5 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 transition-all font-medium">إلغاء</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ MEETING LINK MODAL (for online) ═══════════ */
function MeetingModal({ booking, onClose, onGenerated }: { booking: Booking; onClose: () => void; onGenerated: (link: string) => void }) {
  const { toast } = useToast();

  const genMut = useMutation({
    mutationFn: () => tutorFetch(`/tutor/portal/bookings/${booking.id}/meeting`, { method: "POST" }),
    onSuccess: (data: any) => {
      toast({ title: data.isNew ? "تم إنشاء رابط الاجتماع ✓" : "تم جلب الرابط ✓" });
      onGenerated(data.meetingLink);
    },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const link = booking.meetingLink;

  const copyLink = () => {
    if (link) { navigator.clipboard.writeText(link); toast({ title: "تم نسخ الرابط ✓" }); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-blue-400" />
            <h2 className="text-white font-bold">رابط اجتماع الفيديو</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-400">
            🎥 {booking.subject} · {booking.studentName} · {booking.duration} دقيقة
          </div>

          {link ? (
            <>
              <div className="bg-slate-700/50 border border-slate-600 rounded-xl p-3">
                <div className="text-slate-400 text-xs mb-1">رابط الاجتماع</div>
                <div className="text-blue-400 text-xs break-all font-mono">{link}</div>
              </div>
              <div className="flex gap-2">
                <a href={link} target="_blank" rel="noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-500 text-white font-bold rounded-xl hover:bg-blue-600 transition-all text-sm"
                  data-testid="open-meeting-link">
                  <ExternalLink className="w-4 h-4" />
                  فتح الاجتماع
                </a>
                <button onClick={copyLink}
                  className="px-4 py-2.5 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 transition-all font-medium flex items-center gap-1.5"
                  data-testid="copy-meeting-link">
                  <Copy className="w-3.5 h-3.5" />
                  نسخ
                </button>
              </div>
              <div className="text-slate-500 text-xs text-center">
                يُستخدم Jitsi Meet — لا يحتاج تسجيل دخول. شارك الرابط مع الطالب.
              </div>
            </>
          ) : (
            <>
              <div className="text-center py-4">
                <div className="w-14 h-14 bg-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Video className="w-7 h-7 text-blue-400" />
                </div>
                <p className="text-slate-300 text-sm font-medium mb-1">لا يوجد رابط اجتماع بعد</p>
                <p className="text-slate-500 text-xs">اضغط الزر أدناه لإنشاء رابط مخصص لهذا الحجز</p>
              </div>
              <button onClick={() => genMut.mutate()} disabled={genMut.isPending}
                className="w-full flex items-center justify-center gap-2 py-3 bg-blue-500 text-white font-bold rounded-xl hover:bg-blue-600 disabled:opacity-60 transition-all text-sm"
                data-testid="generate-meeting-btn">
                {genMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
                {genMut.isPending ? "جارٍ الإنشاء..." : "إنشاء رابط اجتماع"}
              </button>
            </>
          )}
        </div>
        <div className="p-5 pt-0">
          <button onClick={onClose} className="w-full py-2.5 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 transition-all font-medium">إغلاق</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ COMPLETE BOOKING MODAL (with location for in-person) ═══════════ */
function CompleteModal({ booking, onClose, onCompleted }: { booking: Booking; onClose: () => void; onCompleted: () => void }) {
  const { toast } = useToast();
  const { currencySymbol } = usePlatformSettings();
  const [location, setLocation] = useState(booking.location ?? "");
  const [detecting, setDetecting] = useState(false);

  const completeMut = useMutation({
    mutationFn: () => tutorFetch(`/tutor/portal/bookings/${booking.id}/complete`, {
      method: "PATCH",
      body: JSON.stringify((booking.type === "in_person" || booking.type === "inperson") && location ? { location } : {}),
    }),
    onSuccess: () => {
      toast({ title: "تم تحديد الجلسة كمكتملة ✓" });
      onCompleted();
      onClose();
    },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const autoDetect = () => {
    if (!navigator.geolocation) return;
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        setLocation(loc);
        setDetecting(false);
        toast({ title: "تم تحديد الموقع ✓" });
      },
      () => { setDetecting(false); toast({ title: "تعذّر تحديد الموقع", variant: "destructive" }); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const isInPerson = booking.type === "in_person" || booking.type === "inperson";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <h2 className="text-white font-bold">تأكيد اكتمال الجلسة</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
            <div className="text-white font-semibold text-sm">{booking.subject}</div>
            <div className="text-slate-400 text-xs mt-1">{booking.studentName} · {booking.duration} دقيقة · {booking.price} {currencySymbol}</div>
          </div>

          {isInPerson && (
            <div className="space-y-3 border-t border-slate-700/50 pt-3">
              <div className="flex items-center gap-2 text-orange-400 text-sm font-semibold">
                <MapPin className="w-4 h-4" />
                تسجيل موقع الجلسة الحضورية
              </div>
              <textarea
                value={location}
                onChange={e => setLocation(e.target.value)}
                rows={2}
                placeholder="أدخل عنوان مكان الجلسة أو اضغط تحديد تلقائي"
                className="w-full bg-slate-700 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60 resize-none"
                data-testid="complete-location-input"
              />
              <button onClick={autoDetect} disabled={detecting}
                className="w-full flex items-center justify-center gap-2 py-2 bg-slate-700 text-slate-300 border border-slate-600 rounded-xl text-xs hover:bg-slate-600 transition-all font-medium"
                data-testid="complete-auto-detect-btn">
                {detecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5 text-blue-400" />}
                {detecting ? "جارٍ التحديد..." : "تحديد موقعي الحالي تلقائياً"}
              </button>
              {!location && (
                <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                  <AlertCircle className="w-3 h-3" />
                  الموقع اختياري — يمكنك إكمال الجلسة بدونه
                </div>
              )}
            </div>
          )}

          <div className="text-slate-500 text-xs bg-slate-700/30 rounded-xl p-3">
            ⚠️ بعد الإكمال سيُضاف المبلغ لأرباحك وتُسجَّل المعاملة المالية
          </div>
        </div>

        <div className="flex gap-2 p-5 pt-0">
          <button onClick={() => completeMut.mutate()} disabled={completeMut.isPending}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600 disabled:opacity-60 transition-all text-sm"
            data-testid="confirm-complete-btn">
            {completeMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            {completeMut.isPending ? "جارٍ الإكمال..." : "تأكيد الاكتمال"}
          </button>
          <button onClick={onClose} className="px-4 py-2.5 bg-slate-700 text-slate-300 rounded-xl text-sm hover:bg-slate-600 transition-all font-medium">إلغاء</button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ MAIN PAGE ═══════════ */
export default function TutorBookings() {
  const { currencySymbol } = usePlatformSettings();
  const [filter, setFilter] = useState("all");
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [locationBooking, setLocationBooking] = useState<Booking | null>(null);
  const [meetingBooking, setMeetingBooking] = useState<Booking | null>(null);
  const [completeBooking, setCompleteBooking] = useState<Booking | null>(null);
  const [chatTarget, setChatTarget] = useState<ChatTarget | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: allBookings = [] } = useQuery<Booking[]>({
    queryKey: ["tutor-bookings", "all"],
    queryFn: () => tutorFetch("/tutor/portal/bookings"),
  });

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ["tutor-bookings", filter],
    queryFn: () => tutorFetch(`/tutor/portal/bookings${filter !== "all" ? `?status=${filter}` : ""}`),
  });

  const kpi = useMemo(() => ({
    total:     allBookings.length,
    pending:   allBookings.filter(b => b.status === "pending").length,
    confirmed: allBookings.filter(b => b.status === "confirmed").length,
    completed: allBookings.filter(b => b.status === "completed").length,
  }), [allBookings]);

  const confirmMut = useMutation({
    mutationFn: (id: number) => tutorFetch(`/tutor/portal/bookings/${id}/confirm`, { method: "PATCH" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tutor-bookings"] }); qc.invalidateQueries({ queryKey: ["tutor-stats"] }); toast({ title: "تم تأكيد الحجز ✓" }); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const cancelMut = useMutation({
    mutationFn: (id: number) => tutorFetch(`/tutor/portal/bookings/${id}/cancel`, { method: "PATCH" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tutor-bookings"] }); qc.invalidateQueries({ queryKey: ["tutor-stats"] }); toast({ title: "تم إلغاء الحجز" }); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const invalidateBookings = () => {
    qc.invalidateQueries({ queryKey: ["tutor-bookings"] });
    qc.invalidateQueries({ queryKey: ["tutor-stats"] });
  };

  const openMapLocation = (loc: string) => {
    const isCoords = /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(loc.trim());
    const url = isCoords
      ? `https://www.google.com/maps?q=${encodeURIComponent(loc)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc)}`;
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-5 pb-6">

      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-2xl">
        <div className="tutor-orb-float pointer-events-none absolute -top-10 -left-10 w-52 h-52 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="tutor-orb-float-slow pointer-events-none absolute -bottom-8 right-6 w-44 h-44 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="tutor-grid-pulse pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.4) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div className="relative">
          <div className="tutor-fade-up flex items-center gap-2 mb-3">
            <div className="flex items-center gap-1.5 rounded-full border border-blue-400/30 px-3 py-1 bg-blue-500/10">
              <BookOpen className="w-3 h-3 text-blue-300" />
              <span className="text-blue-200 text-[11px] font-medium">إدارة الحجوزات</span>
            </div>
          </div>
          <h1 className="tutor-fade-up tutor-delay-100 text-2xl font-black mb-1">حجوزاتي</h1>
          <p className="tutor-fade-up tutor-delay-200 text-white/40 text-sm">إدارة جلساتك — عرض المواقع، روابط الاجتماعات، والتعديل الكامل</p>
        </div>
        <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "الكل",     val: kpi.total,     accent: "border-blue-500/40",   iconColor: "text-blue-300",   delay: "tutor-delay-300" },
            { label: "معلقة",    val: kpi.pending,   accent: "border-amber-500/40",  iconColor: "text-amber-300",  delay: "tutor-delay-400" },
            { label: "مؤكدة",    val: kpi.confirmed, accent: "border-cyan-500/40",   iconColor: "text-cyan-300",   delay: "tutor-delay-500" },
            { label: "مكتملة",   val: kpi.completed, accent: "border-emerald-500/40",iconColor: "text-emerald-300",delay: "tutor-delay-600" },
          ].map(s => (
            <div key={s.label} className={`tutor-fade-up rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3 ${s.accent} ${s.delay}`}>
              <p className="text-white/45 text-[11px] mb-1.5">{s.label}</p>
              <p className="tutor-count-pop text-2xl font-black text-white tabular-nums">{s.val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-slate-500 self-center shrink-0" />
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-all ${filter === f ? "bg-primary text-white shadow-lg shadow-primary/30" : "bg-slate-800/60 text-slate-400 hover:text-white border border-slate-700/60"}`}>
            {FILTER_LABELS[f]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-40 bg-slate-800/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/30 rounded-2xl border border-slate-700/50">
          <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">لا توجد حجوزات في هذا التصنيف</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => {
            const st = STATUS_CONFIG[b.status] ?? { label: b.status, cls: "bg-slate-500/20 text-slate-400" };
            const isOnline = b.type === "online";
            const isInPerson = b.type === "in_person" || b.type === "inperson";

            return (
              <div key={b.id} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5" data-testid={`tutor-booking-${b.id}`}>
                <div className="flex items-start gap-4 flex-wrap">
                  <div className="w-11 h-11 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-lg shrink-0">
                    {b.studentName?.charAt(0) ?? "؟"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-white font-bold">{b.studentName ?? "طالب"}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${st.cls}`}>{st.label}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${isOnline ? "bg-blue-500/20 text-blue-400" : "bg-orange-500/20 text-orange-400"}`}>
                        {isOnline ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                        {isOnline ? "أونلاين" : "حضوري"}
                      </span>
                    </div>
                    <div className="text-primary font-semibold text-sm mb-2">{b.subject}</div>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {b.date ? new Date(b.date).toLocaleDateString("ar-SA", { weekday: "short", year: "numeric", month: "short", day: "numeric" }) : "—"}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {b.duration} دقيقة
                      </span>
                      {b.studentEmail && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          {b.studentEmail}
                        </span>
                      )}
                    </div>

                    {/* Location / Meeting info badges */}
                    {isInPerson && b.location && (
                      <button onClick={() => openMapLocation(b.location!)}
                        className="mt-2 flex items-center gap-1.5 text-xs text-orange-400 hover:text-orange-300 transition-colors group"
                        data-testid={`view-location-${b.id}`}>
                        <MapPin className="w-3.5 h-3.5" />
                        <span className="truncate max-w-56">{b.location}</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    )}
                    {isOnline && b.meetingLink && (
                      <a href={b.meetingLink} target="_blank" rel="noreferrer"
                        className="mt-2 flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors group"
                        data-testid={`view-meeting-${b.id}`}>
                        <Video className="w-3.5 h-3.5" />
                        <span className="truncate max-w-56">{b.meetingLink}</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    )}

                    {b.notes && <div className="mt-2 text-xs text-slate-500 bg-slate-700/30 px-3 py-1.5 rounded-lg">📝 {b.notes}</div>}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-emerald-400 font-black text-lg">{b.price} {currencySymbol}</div>
                    <div className="text-slate-500 text-xs">#{b.id}</div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-2 mt-4 pt-4 border-t border-slate-700/50 flex-wrap">
                  {/* Status actions */}
                  {b.status === "pending" && (
                    <button onClick={() => confirmMut.mutate(b.id)} disabled={confirmMut.isPending}
                      className="flex items-center gap-1.5 px-3 py-2 bg-green-500/20 text-green-400 border border-green-500/30 rounded-xl text-xs font-semibold hover:bg-green-500/30 transition-all"
                      data-testid={`confirm-booking-${b.id}`}>
                      <CheckCircle className="w-3.5 h-3.5" />تأكيد
                    </button>
                  )}
                  {b.status === "confirmed" && (
                    <button onClick={() => setCompleteBooking(b)}
                      className="flex items-center gap-1.5 px-3 py-2 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-semibold hover:bg-blue-500/30 transition-all"
                      data-testid={`complete-booking-${b.id}`}>
                      <PlayCircle className="w-3.5 h-3.5" />تحديد كمكتملة
                    </button>
                  )}
                  {(b.status === "pending" || b.status === "confirmed") && (
                    <button onClick={() => cancelMut.mutate(b.id)} disabled={cancelMut.isPending}
                      className="flex items-center gap-1.5 px-3 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl text-xs font-semibold hover:bg-red-500/30 transition-all"
                      data-testid={`cancel-booking-${b.id}`}>
                      <XCircle className="w-3.5 h-3.5" />إلغاء
                    </button>
                  )}

                  {/* Location button (in-person only) */}
                  {isInPerson && (
                    <button onClick={() => setLocationBooking(b)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${b.location ? "bg-orange-500/20 text-orange-400 border-orange-500/30 hover:bg-orange-500/30" : "bg-slate-700/50 text-slate-400 border-slate-600 hover:text-white hover:bg-slate-700"}`}
                      data-testid={`location-btn-${b.id}`}>
                      <MapPin className="w-3.5 h-3.5" />
                      {b.location ? "عرض / تعديل الموقع" : "تحديد الموقع"}
                    </button>
                  )}

                  {/* Meeting button (online only) */}
                  {isOnline && (
                    <button onClick={() => setMeetingBooking(b)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${b.meetingLink ? "bg-blue-500/20 text-blue-400 border-blue-500/30 hover:bg-blue-500/30" : "bg-slate-700/50 text-slate-400 border-slate-600 hover:text-white hover:bg-slate-700"}`}
                      data-testid={`meeting-btn-${b.id}`}>
                      <Video className="w-3.5 h-3.5" />
                      {b.meetingLink ? "رابط الاجتماع" : "إنشاء اجتماع"}
                    </button>
                  )}

                  {/* Edit button */}
                  <button onClick={() => setEditingBooking(b)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-700/50 text-slate-300 border border-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-700 hover:text-white transition-all"
                    data-testid={`edit-booking-${b.id}`}>
                    <Pencil className="w-3.5 h-3.5" />تعديل
                  </button>

                  {/* Chat button */}
                  {b.studentId && (
                    <button onClick={() => setChatTarget({ studentId: b.studentId, studentName: b.studentName ?? "طالب" })}
                      className="flex items-center gap-1.5 px-3 py-2 bg-primary/10 text-primary border border-primary/20 rounded-xl text-xs font-semibold hover:bg-primary/20 transition-all mr-auto"
                      data-testid={`chat-booking-${b.id}`}>
                      <MessageCircle className="w-3.5 h-3.5" />دردشة
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingBooking && (
        <EditBookingModal booking={editingBooking} onClose={() => setEditingBooking(null)}
          onSaved={invalidateBookings} />
      )}
      {locationBooking && (
        <LocationModal booking={locationBooking} onClose={() => setLocationBooking(null)}
          onSaved={(loc) => { invalidateBookings(); setLocationBooking(prev => prev ? { ...prev, location: loc } : null); }} />
      )}
      {meetingBooking && (
        <MeetingModal booking={meetingBooking} onClose={() => setMeetingBooking(null)}
          onGenerated={(link) => { invalidateBookings(); setMeetingBooking(prev => prev ? { ...prev, meetingLink: link } : null); }} />
      )}
      {completeBooking && (
        <CompleteModal booking={completeBooking} onClose={() => setCompleteBooking(null)}
          onCompleted={invalidateBookings} />
      )}
      {chatTarget && (
        <TutorChatPanel studentId={chatTarget.studentId} studentName={chatTarget.studentName}
          studentAvatarUrl={chatTarget.studentAvatarUrl} onClose={() => setChatTarget(null)} />
      )}
    </div>
  );
}
