import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useGetBooking, useGetBookingHistory, useListTutors,
  useConfirmBooking, useRejectBooking, useCancelBooking, useCompleteBooking,
  getGetBookingQueryKey, getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ArrowRight, Calendar, Clock, User, MapPin, Monitor,
  Package, RotateCcw, UserCheck, CalendarClock, StickyNote,
  Link2, Check, X, Ban, Star, Copy, ExternalLink,
  CheckCircle, XCircle, History, Edit3, ChevronLeft,
  Banknote, Wifi, BookOpen, AlertTriangle,
} from "lucide-react";
import { format, isValid } from "date-fns";
import { ar } from "date-fns/locale";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/contexts/SettingsContext";

/* ─── Status meta ─────────────────────────────────────────────────────────── */
const STATUS_META: Record<string, { label: string; badge: string; dot: string; bannerAccent: string }> = {
  pending:   { label: "معلّق",    badge: "bg-amber-50 text-amber-700 border-amber-200",       dot: "bg-amber-400",   bannerAccent: "via-amber-950" },
  requested: { label: "طلب جديد", badge: "bg-blue-50 text-blue-700 border-blue-200",          dot: "bg-blue-500",    bannerAccent: "via-blue-950" },
  confirmed: { label: "مؤكد",     badge: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500", bannerAccent: "via-blue-950" },
  completed: { label: "مكتمل",    badge: "bg-teal-50 text-teal-700 border-teal-200",          dot: "bg-teal-500",    bannerAccent: "via-teal-950" },
  cancelled: { label: "ملغي",     badge: "bg-red-50 text-red-600 border-red-200",             dot: "bg-red-400",     bannerAccent: "via-red-950" },
  rejected:  { label: "مرفوض",   badge: "bg-slate-100 text-slate-500 border-slate-200",      dot: "bg-slate-400",   bannerAccent: "via-slate-900" },
};

/* ─── Avatar colours ──────────────────────────────────────────────────────── */
const AVATAR_COLORS = [
  "from-blue-500 to-indigo-600","from-violet-500 to-purple-600",
  "from-teal-500 to-emerald-600","from-amber-500 to-orange-600","from-rose-500 to-pink-600",
];
const avatarGrad = (name: string) => AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

const CANCELLATION_REASONS = ["تعارض في المواعيد","ظروف طارئة","تغيير في الخطط","مرض","خطأ في الحجز","سبب آخر"];

/* ─── Component ───────────────────────────────────────────────────────────── */
export default function BookingDetail() {
  const params = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { currencySymbol } = useSettings();
  const queryClient = useQueryClient();
  const id = Number(params.id);

  const { data: booking, isLoading, refetch } = useGetBooking(id, { query: { enabled: !!id, queryKey: getGetBookingQueryKey(id) } });
  const { data: history, isLoading: historyLoading, refetch: refetchHistory } = useGetBookingHistory(id, { query: { enabled: !!id } });
  const { data: tutorsData } = useListTutors({ page: 1, limit: 200, status: "active" });

  const confirmBooking  = useConfirmBooking();
  const rejectBooking   = useRejectBooking();
  const cancelBooking   = useCancelBooking();
  const completeBooking = useCompleteBooking();

  const invalidate = () => { refetch(); refetchHistory(); queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() }); };

  /* dialog state */
  const [replaceTutorOpen, setReplaceTutorOpen] = useState(false);
  const [newTutorId, setNewTutorId] = useState("");
  const [replaceReason, setReplaceReason] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [tutorSearch, setTutorSearch] = useState("");

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("09:00");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduling, setRescheduling] = useState(false);

  const [notesOpen, setNotesOpen] = useState(false);
  const [notesText, setNotesText] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const [meetingOpen, setMeetingOpen] = useState(false);
  const [meetingLink, setMeetingLink] = useState("");
  const [savingLink, setSavingLink] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState(CANCELLATION_REASONS[0]);
  const [cancelCustom, setCancelCustom] = useState("");

  /* helpers */
  const handleReplaceTutor = async () => {
    if (!newTutorId) return;
    setReplacing(true);
    try {
      const res = await fetch(`/api/bookings/${id}/replace-tutor`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tutorId: parseInt(newTutorId), reason: replaceReason || undefined }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error); }
      toast({ title: "✓ تم استبدال المدرس بنجاح" });
      setReplaceTutorOpen(false); setNewTutorId(""); setReplaceReason("");
      invalidate();
    } catch (e: any) { toast({ title: "خطأ", description: e.message, variant: "destructive" }); }
    finally { setReplacing(false); }
  };

  const handleReschedule = async () => {
    if (!newDate || !newTime) return;
    setRescheduling(true);
    try {
      const res = await fetch(`/api/bookings/${id}/reschedule`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: `${newDate}T${newTime}:00`, reason: rescheduleReason || undefined }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error); }
      toast({ title: "✓ تم تغيير الموعد بنجاح" });
      setRescheduleOpen(false); setNewDate(""); setNewTime("09:00"); setRescheduleReason("");
      invalidate();
    } catch (e: any) { toast({ title: "خطأ", description: e.message, variant: "destructive" }); }
    finally { setRescheduling(false); }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/bookings/${id}/notes`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notesText }),
      });
      if (!res.ok) throw new Error();
      toast({ title: "✓ تم حفظ الملاحظات" });
      setNotesOpen(false); invalidate();
    } catch { toast({ title: "خطأ", description: "فشل حفظ الملاحظات", variant: "destructive" }); }
    finally { setSavingNotes(false); }
  };

  const handleSaveMeetingLink = async () => {
    setSavingLink(true);
    try {
      const res = await fetch(`/api/bookings/${id}/meeting-link`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingLink }),
      });
      if (!res.ok) throw new Error();
      toast({ title: "✓ تم حفظ رابط الاجتماع" });
      setMeetingOpen(false); invalidate();
    } catch { toast({ title: "خطأ", description: "فشل حفظ الرابط", variant: "destructive" }); }
    finally { setSavingLink(false); }
  };

  const generateJitsiLink = () => {
    setMeetingLink(`https://meet.jit.si/thiqa-booking-${id}-${Math.random().toString(36).slice(2, 7)}`);
  };

  const copyMeetingLink = () => {
    if (!booking?.meetingLink) return;
    navigator.clipboard.writeText(booking.meetingLink);
    setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCancel = () => {
    const reason = cancelReason === "سبب آخر" ? cancelCustom : cancelReason;
    cancelBooking.mutate({ id, data: { reason } }, { onSuccess: () => { setCancelOpen(false); invalidate(); } });
  };

  const filteredTutors = (tutorsData?.tutors ?? []).filter(t =>
    !tutorSearch.trim() || t.name.toLowerCase().includes(tutorSearch.toLowerCase()) || t.subject.toLowerCase().includes(tutorSearch.toLowerCase())
  );

  /* ── Loading ── */
  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-5 pb-6">
          <Skeleton className="h-52 w-full rounded-2xl" />
          <div className="grid lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-64 w-full rounded-2xl" />
              <Skeleton className="h-48 w-full rounded-2xl" />
            </div>
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!booking) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <p className="text-muted-foreground text-lg">الحجز غير موجود</p>
          <Button className="rounded-xl" onClick={() => navigate("/bookings")}>العودة للحجوزات</Button>
        </div>
      </AdminLayout>
    );
  }

  const st = STATUS_META[booking.status] ?? STATUS_META.pending;
  const canAct     = booking.status !== "completed" && booking.status !== "cancelled" && booking.status !== "rejected";
  const canConfirm = booking.status === "requested" || booking.status === "pending";
  const canComplete = booking.status === "confirmed";

  const bookingDate = (() => { try { const d = new Date(booking.date); return isValid(d) ? d : null; } catch { return null; } })();

  /* ── Render ── */
  return (
    <AdminLayout>
      <div className="space-y-5 pb-8">

        {/* ════════════════ BANNER ════════════════ */}
        <div className={cn(
          "relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 to-slate-900 p-6 text-white shadow-2xl",
          st.bannerAccent && `via-[color:var(--b)]`
        )}
          style={{ background: `linear-gradient(135deg, #0f172a 0%, ${booking.status === "completed" ? "#042f2e" : booking.status === "cancelled" ? "#1c0a09" : "#0c1a3a"} 50%, #0f172a 100%)` }}
        >
          {/* Orbs */}
          <div className="pointer-events-none absolute -top-20 -right-10 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 left-12 w-56 h-56 rounded-full bg-cyan-400/8 blur-3xl" />
          {booking.status === "completed" && <div className="pointer-events-none absolute top-0 left-1/2 w-48 h-48 rounded-full bg-teal-400/10 blur-2xl" />}
          {booking.status === "cancelled" && <div className="pointer-events-none absolute top-0 right-1/4 w-48 h-48 rounded-full bg-red-500/10 blur-2xl" />}

          {/* Grid overlay */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />

          {/* Top bar */}
          <div className="relative flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate("/bookings")}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/18 flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4 text-white" />
              </button>
              <div>
                <p className="text-white/40 text-xs font-medium">لوحة الإدارة · الحجوزات</p>
                <p className="text-white/80 text-sm font-semibold">الحجز رقم <span className="font-mono">#{booking.id}</span></p>
              </div>
            </div>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold", st.badge)}>
              <span className={cn("w-1.5 h-1.5 rounded-full", st.dot)} />{st.label}
            </span>
          </div>

          {/* Hero: Student ↔ Tutor */}
          <div className="relative flex items-center justify-center gap-6 mb-6">
            {/* Student */}
            <div className="flex flex-col items-center gap-2 text-center">
              <div className={cn("w-16 h-16 rounded-2xl bg-gradient-to-br ring-2 ring-white/20 flex items-center justify-center text-white text-2xl font-bold shadow-lg", avatarGrad(booking.studentName ?? ""))}>
                {(booking.studentName ?? "؟").charAt(0)}
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-tight">{booking.studentName}</p>
                <p className="text-white/40 text-[10px] font-medium mt-0.5">الطالب</p>
              </div>
            </div>

            {/* Connector */}
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-2">
                <div className="w-10 h-px bg-white/20" />
                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <BookOpen className="w-3.5 h-3.5 text-white/60" />
                </div>
                <div className="w-10 h-px bg-white/20" />
              </div>
              <p className="text-white/50 text-[10px] font-medium">{booking.subject}</p>
            </div>

            {/* Tutor */}
            <div className="flex flex-col items-center gap-2 text-center">
              <div className={cn("w-16 h-16 rounded-2xl bg-gradient-to-br ring-2 ring-white/20 flex items-center justify-center text-white text-2xl font-bold shadow-lg", avatarGrad(booking.tutorName ?? "ت"))}>
                {(booking.tutorName ?? "ت").charAt(0)}
              </div>
              <div>
                <p className="text-white font-bold text-sm leading-tight">{booking.tutorName}</p>
                <p className="text-white/40 text-[10px] font-medium mt-0.5">المدرس</p>
              </div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="relative grid grid-cols-4 gap-2.5">
            {[
              { label: "التاريخ", val: bookingDate ? format(bookingDate, "dd MMM yyyy", { locale: ar }) : "—", icon: Calendar },
              { label: "الوقت",   val: bookingDate ? format(bookingDate, "HH:mm") : "—",                       icon: Clock },
              { label: "المدة",   val: `${booking.duration} دقيقة`,                                             icon: RotateCcw },
              { label: "السعر",   val: `${booking.price} ${currencySymbol}`,                                    icon: Banknote },
            ].map(s => (
              <div key={s.label} className="rounded-xl bg-white/6 border border-white/10 px-3 py-2.5 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <s.icon className="w-3 h-3 text-white/60" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{s.val}</p>
                  <p className="text-white/35 text-[10px]">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ════════════════ MAIN GRID ════════════════ */}
        <div className="grid lg:grid-cols-3 gap-5">

          {/* ── LEFT column ── */}
          <div className="lg:col-span-2 space-y-4">

            {/* Session details */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 bg-muted/20 flex items-center justify-between">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-muted-foreground" /> تفاصيل الجلسة
                </h3>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {booking.createdAt ? format(new Date(booking.createdAt), "dd/MM/yyyy HH:mm") : "—"}
                </span>
              </div>
              <div className="p-5">
                {/* 3-col info grid */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "الطالب",    val: booking.studentName, icon: User,   color: "bg-blue-50 border-blue-100",   iconColor: "text-blue-500" },
                    { label: "المدرس",    val: booking.tutorName,   icon: User,   color: "bg-violet-50 border-violet-100", iconColor: "text-violet-500" },
                    { label: "المادة",    val: booking.subject,     icon: BookOpen, color: "bg-emerald-50 border-emerald-100", iconColor: "text-emerald-600" },
                    { label: "نوع الجلسة", val: booking.sessionType === "online" ? "أونلاين" : "حضوري",
                      icon: booking.sessionType === "online" ? Wifi : MapPin,
                      color: "bg-sky-50 border-sky-100", iconColor: "text-sky-500" },
                    { label: "المدة",     val: `${booking.duration} دقيقة`, icon: Clock,   color: "bg-amber-50 border-amber-100", iconColor: "text-amber-600" },
                    { label: "السعر",     val: `${booking.price} ${currencySymbol}`, icon: Banknote, color: "bg-teal-50 border-teal-100", iconColor: "text-teal-600" },
                  ].map(item => (
                    <div key={item.label} className={cn("rounded-xl border p-3.5 flex items-start gap-3", item.color)}>
                      <div className={cn("w-8 h-8 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm border border-white/80")}>
                        <item.icon className={cn("w-3.5 h-3.5", item.iconColor)} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground font-medium mb-0.5">{item.label}</p>
                        <p className="font-bold text-sm leading-tight truncate">{item.val}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Date/Time full row */}
                <div className="mt-3 rounded-xl bg-muted/30 border border-border/40 px-4 py-3 flex items-center gap-4">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground font-medium">التاريخ والوقت</p>
                    <p className="font-bold text-sm" dir="ltr">
                      {bookingDate ? format(bookingDate, "EEEE، dd MMMM yyyy — HH:mm", { locale: ar }) : "—"}
                    </p>
                  </div>
                  {booking.studentPackageId && (
                    <div className="mr-auto flex items-center gap-1.5 bg-violet-50 border border-violet-200 text-violet-700 rounded-full px-2.5 py-1 text-[10px] font-bold">
                      <Package className="w-3 h-3" />حجز عبر باقة
                    </div>
                  )}
                </div>

                {/* Meeting link */}
                {booking.meetingLink && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3.5 py-2.5">
                    <Link2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <a href={booking.meetingLink} target="_blank" rel="noopener noreferrer"
                      className="text-xs font-semibold text-blue-700 flex-1 truncate hover:underline">
                      {booking.meetingLink.replace("https://", "")}
                    </a>
                    <button onClick={copyMeetingLink} className="p-1 rounded-lg hover:bg-blue-200 transition shrink-0">
                      {copiedLink ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-blue-400" />}
                    </button>
                    <a href={booking.meetingLink} target="_blank" rel="noopener noreferrer"
                      className="p-1 rounded-lg hover:bg-blue-200 transition shrink-0">
                      <ExternalLink className="w-3 h-3 text-blue-400" />
                    </a>
                  </div>
                )}

                {/* Notes */}
                {booking.notes && (
                  <div className="mt-3 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5">
                    <p className="text-[10px] text-amber-600 font-bold mb-0.5 flex items-center gap-1">
                      <StickyNote className="w-2.5 h-2.5" />ملاحظات
                    </p>
                    <p className="text-sm text-amber-900">{booking.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Cancellation info */}
            {booking.cancellationReason && (
              <div className="rounded-2xl bg-red-50 border border-red-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-red-100 flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                  <h3 className="font-semibold text-sm text-red-700">سبب الإلغاء</h3>
                </div>
                <div className="px-5 py-4 space-y-2">
                  <p className="text-sm text-red-800">{booking.cancellationReason}</p>
                  {booking.refundAmount && booking.refundAmount > 0 && (
                    <div className="flex items-center gap-2.5 pt-1">
                      <span className="text-xs text-muted-foreground">الاسترداد:</span>
                      <span className="font-bold text-emerald-600 text-sm">{booking.refundAmount} {currencySymbol}</span>
                      <span className={cn("text-[10px] font-bold border rounded-full px-2 py-0.5",
                        booking.refundStatus === "full" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200")}>
                        {booking.refundStatus === "full" ? "استرداد كامل" : "استرداد جزئي"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Recurrence */}
            {(booking.recurrenceType !== "none" || booking.parentBookingId) && (
              <div className="rounded-2xl bg-card border border-border/60 shadow-sm px-5 py-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-muted-foreground text-xs">التكرار: <span className="font-semibold text-foreground">
                    {booking.recurrenceType === "weekly" ? "أسبوعي" : booking.recurrenceType === "monthly" ? "شهري" : "غير متكرر"}
                  </span></span>
                  {booking.recurrenceCount > 1 && <span className="text-muted-foreground text-xs">العدد: <span className="font-semibold text-foreground">{booking.recurrenceCount}</span></span>}
                  {booking.parentBookingId && <span className="text-muted-foreground text-xs">الحجز الأصلي: <span className="font-mono font-semibold text-foreground">#{booking.parentBookingId}</span></span>}
                </div>
              </div>
            )}

            {/* History Timeline */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 bg-muted/20 flex items-center gap-2">
                <History className="w-3.5 h-3.5 text-muted-foreground" />
                <h3 className="font-semibold text-sm">سجل التغييرات</h3>
              </div>
              <div className="p-4">
                {historyLoading ? (
                  <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}</div>
                ) : !history || history.length === 0 ? (
                  <div className="flex flex-col items-center py-10 gap-2 text-muted-foreground">
                    <History className="w-8 h-8 opacity-15" />
                    <p className="text-xs">لا يوجد سجل تغييرات</p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* vertical line */}
                    <div className="absolute right-[18px] top-3 bottom-3 w-px bg-border/40" />
                    <div className="space-y-3">
                      {history.map((entry) => {
                        const toMeta = STATUS_META[entry.toStatus];
                        return (
                          <div key={entry.id} className="flex items-start gap-4 pr-2">
                            <div className={cn("w-5 h-5 rounded-full border-2 border-background flex items-center justify-center shrink-0 mt-0.5 z-10", toMeta?.dot ?? "bg-slate-400")}>
                              <div className="w-2 h-2 rounded-full bg-white/70" />
                            </div>
                            <div className="flex-1 min-w-0 rounded-xl bg-muted/20 border border-border/30 px-3.5 py-2.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                {entry.fromStatus && (
                                  <>
                                    <span className={cn("text-[10px] font-bold border rounded-full px-2 py-0.5", STATUS_META[entry.fromStatus]?.badge ?? "")}>
                                      {STATUS_META[entry.fromStatus]?.label ?? entry.fromStatus}
                                    </span>
                                    <ChevronLeft className="w-2.5 h-2.5 text-muted-foreground" />
                                  </>
                                )}
                                <span className={cn("text-[10px] font-bold border rounded-full px-2 py-0.5", toMeta?.badge ?? "")}>
                                  {toMeta?.label ?? entry.toStatus}
                                </span>
                                <span className="text-[10px] text-muted-foreground">· بواسطة <span className="font-semibold">{entry.changedBy}</span></span>
                              </div>
                              {entry.note && <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{entry.note}</p>}
                              <p className="text-[10px] text-muted-foreground/50 mt-1 font-mono">{format(new Date(entry.createdAt), "dd/MM/yyyy · HH:mm")}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── RIGHT column ── */}
          <div className="space-y-4">

            {/* Quick actions */}
            {canAct && (
              <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border/40 bg-muted/20">
                  <h3 className="font-semibold text-sm">إجراءات سريعة</h3>
                </div>
                <div className="p-4 space-y-2">
                  {canConfirm && (
                    <button onClick={() => confirmBooking.mutate({ id }, { onSuccess: invalidate })}
                      disabled={confirmBooking.isPending}
                      className="w-full flex items-center gap-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 font-semibold text-sm transition-all disabled:opacity-60 shadow-sm">
                      <CheckCircle className="w-4 h-4" /> قبول الحجز
                    </button>
                  )}
                  {canConfirm && (
                    <button onClick={() => rejectBooking.mutate({ id }, { onSuccess: invalidate })}
                      disabled={rejectBooking.isPending}
                      className="w-full flex items-center gap-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-4 py-3 font-semibold text-sm transition-all disabled:opacity-60">
                      <XCircle className="w-4 h-4" /> رفض الحجز
                    </button>
                  )}
                  {canComplete && (
                    <button onClick={() => completeBooking.mutate({ id }, { onSuccess: invalidate })}
                      disabled={completeBooking.isPending}
                      className="w-full flex items-center gap-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-3 font-semibold text-sm transition-all disabled:opacity-60 shadow-sm">
                      <Star className="w-4 h-4" /> إكمال الجلسة
                    </button>
                  )}
                  <button onClick={() => setCancelOpen(true)}
                    className="w-full flex items-center gap-3 rounded-xl bg-muted hover:bg-muted/70 text-muted-foreground border border-border/60 px-4 py-3 font-semibold text-sm transition-all">
                    <Ban className="w-4 h-4" /> إلغاء الحجز
                  </button>
                </div>
              </div>
            )}

            {/* Management */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 bg-muted/20">
                <h3 className="font-semibold text-sm">إدارة الحجز</h3>
                <p className="text-[11px] text-muted-foreground">تعديل تفاصيل الجلسة</p>
              </div>
              <div className="divide-y divide-border/30">
                {[
                  {
                    label: "استبدال المدرس", sub: booking.tutorName,
                    icon: UserCheck, iconBg: "bg-indigo-50 border-indigo-100", iconCol: "text-indigo-600",
                    disabled: !canAct,
                    onClick: () => { setReplaceTutorOpen(true); setNewTutorId(""); setReplaceReason(""); setTutorSearch(""); },
                  },
                  {
                    label: "إعادة الجدولة", sub: bookingDate ? format(bookingDate, "dd MMM, HH:mm", { locale: ar }) : "—",
                    icon: CalendarClock, iconBg: "bg-emerald-50 border-emerald-100", iconCol: "text-emerald-600",
                    disabled: !canAct,
                    onClick: () => { setRescheduleOpen(true); if (bookingDate) { setNewDate(format(bookingDate, "yyyy-MM-dd")); setNewTime(format(bookingDate, "HH:mm")); } },
                  },
                  {
                    label: booking.meetingLink ? "تعديل رابط الاجتماع" : "إضافة رابط اجتماع",
                    sub: booking.meetingLink ? booking.meetingLink.replace("https://","").substring(0,28)+"…" : "Jitsi · Zoom · Google Meet",
                    icon: Link2, iconBg: "bg-blue-50 border-blue-100", iconCol: "text-blue-600",
                    disabled: false,
                    onClick: () => { setMeetingOpen(true); setMeetingLink(booking.meetingLink ?? ""); },
                  },
                  {
                    label: booking.notes ? "تعديل الملاحظات" : "إضافة ملاحظات",
                    sub: booking.notes ? booking.notes.substring(0, 30)+"…" : "ملاحظات داخلية",
                    icon: Edit3, iconBg: "bg-amber-50 border-amber-100", iconCol: "text-amber-600",
                    disabled: false,
                    onClick: () => { setNotesOpen(true); setNotesText(booking.notes ?? ""); },
                  },
                ].map(item => (
                  <button key={item.label} onClick={item.onClick} disabled={item.disabled}
                    className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/30 transition-colors text-right disabled:opacity-40 group">
                    <div className={cn("w-8 h-8 rounded-lg border flex items-center justify-center shrink-0", item.iconBg)}>
                      <item.icon className={cn("w-3.5 h-3.5", item.iconCol)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold leading-tight">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">{item.sub}</p>
                    </div>
                    <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Summary card */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm p-5 space-y-3">
              <h3 className="font-semibold text-sm border-b border-border/40 pb-3">ملخص الحجز</h3>
              {[
                { label: "رقم الحجز",     val: `#${booking.id}`,                                                     mono: true },
                { label: "الحالة",         val: <span className={cn("inline-flex items-center gap-1.5 border rounded-full px-2.5 py-0.5 text-[10px] font-bold", st.badge)}><span className={cn("w-1.5 h-1.5 rounded-full", st.dot)} />{st.label}</span> },
                { label: "تاريخ الإنشاء", val: booking.createdAt ? format(new Date(booking.createdAt), "dd/MM/yyyy") : "—" },
                { label: "المبلغ",         val: `${booking.price} ${currencySymbol}`,                                bold: true },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground text-xs">{row.label}</span>
                  <span className={cn("text-xs", (row as any).mono && "font-mono font-semibold", (row as any).bold && "font-bold text-sm")}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════ DIALOGS ══════════════ */}

      {/* Replace tutor */}
      <Dialog open={replaceTutorOpen} onOpenChange={setReplaceTutorOpen}>
        <DialogContent className="max-w-lg rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">استبدال المدرس</DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">المدرس الحالي: <span className="font-semibold text-foreground">{booking.tutorName}</span></p>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <Input placeholder="بحث باسم المدرس أو المادة..." value={tutorSearch}
              onChange={e => setTutorSearch(e.target.value)} className="rounded-xl" />
            <div className="max-h-56 overflow-y-auto space-y-1.5 rounded-xl border border-border/60 bg-muted/20 p-2">
              {filteredTutors.length === 0
                ? <p className="text-center text-sm text-muted-foreground py-8">لا يوجد مدرسون</p>
                : filteredTutors.map(t => (
                  <button key={t.id} onClick={() => setNewTutorId(String(t.id))}
                    className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-right transition-all",
                      newTutorId === String(t.id) ? "bg-primary/10 border border-primary/25" : "bg-card border border-transparent hover:border-border/60")}>
                    <div className={cn("w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center text-white font-bold text-sm shrink-0", avatarGrad(t.name))}>
                      {t.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.subject}</p>
                    </div>
                    {newTutorId === String(t.id) && <Check className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                ))}
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm">سبب الاستبدال (اختياري)</Label>
              <Input value={replaceReason} onChange={e => setReplaceReason(e.target.value)} placeholder="أدخل السبب..." className="rounded-xl" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setReplaceTutorOpen(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleReplaceTutor} disabled={!newTutorId || replacing}>
              {replacing ? "جاري الاستبدال..." : "تأكيد الاستبدال"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule */}
      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">إعادة جدولة الحجز #{booking.id}</DialogTitle>
            {bookingDate && <p className="text-sm text-muted-foreground mt-1">الموعد الحالي: {format(bookingDate, "EEEE، dd MMMM yyyy - HH:mm", { locale: ar })}</p>}
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>التاريخ الجديد</Label>
                <Input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>الوقت الجديد</Label>
                <Input type="time" value={newTime} onChange={e => setNewTime(e.target.value)} className="rounded-xl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>السبب (اختياري)</Label>
              <Input value={rescheduleReason} onChange={e => setRescheduleReason(e.target.value)} placeholder="أدخل السبب..." className="rounded-xl" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setRescheduleOpen(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleReschedule} disabled={!newDate || !newTime || rescheduling}>
              {rescheduling ? "جاري التغيير..." : "تأكيد التغيير"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notes */}
      <Dialog open={notesOpen} onOpenChange={setNotesOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader><DialogTitle className="text-base font-bold">ملاحظات الحجز #{booking.id}</DialogTitle></DialogHeader>
          <div className="py-2">
            <Textarea rows={4} value={notesText} onChange={e => setNotesText(e.target.value)}
              placeholder="أضف ملاحظات داخلية..." className="rounded-xl" />
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setNotesOpen(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleSaveNotes} disabled={savingNotes}>{savingNotes ? "جاري الحفظ..." : "حفظ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Meeting link */}
      <Dialog open={meetingOpen} onOpenChange={setMeetingOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader><DialogTitle className="text-base font-bold">رابط الاجتماع</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input value={meetingLink} onChange={e => setMeetingLink(e.target.value)}
              placeholder="https://meet.jit.si/..." className="rounded-xl" />
            <button onClick={generateJitsiLink}
              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors">
              <Link2 className="w-3.5 h-3.5" />إنشاء رابط Jitsi تلقائي
            </button>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setMeetingOpen(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleSaveMeetingLink} disabled={savingLink}>{savingLink ? "جاري الحفظ..." : "حفظ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader><DialogTitle className="text-base font-bold">إلغاء الحجز #{booking.id}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>سبب الإلغاء</Label>
              <Select value={cancelReason} onValueChange={setCancelReason}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{CANCELLATION_REASONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {cancelReason === "سبب آخر" && (
              <div className="space-y-1.5">
                <Label>اكتب السبب</Label>
                <Input className="rounded-xl" value={cancelCustom} onChange={e => setCancelCustom(e.target.value)} placeholder="سبب الإلغاء..." />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setCancelOpen(false)}>إلغاء</Button>
            <Button variant="destructive" className="rounded-xl" onClick={handleCancel}
              disabled={cancelBooking.isPending || (cancelReason === "سبب آخر" && !cancelCustom.trim())}>
              تأكيد الإلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
