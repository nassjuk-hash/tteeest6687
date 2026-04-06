import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListBookings, useListStudents, useListTutors,
  useConfirmBooking, useRejectBooking, useCancelBooking,
  useCompleteBooking, useCreateReview, useGetCancelPreview,
  useListStudentPackages, useCreateBooking, getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { format, addWeeks, addMonths, isValid } from "date-fns";
import { ar } from "date-fns/locale";
import { useState, useMemo } from "react";
import {
  Check, X, Ban, Star, Eye, Plus, ChevronLeft, ChevronRight,
  RotateCcw, Package, CalendarCheck, Clock, Video, MapPin,
  GraduationCap, CheckCircle, XCircle, AlertCircle,
  MoreVertical, Trash2, PauseCircle, Calendar, CheckCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useSettings } from "@/contexts/SettingsContext";

const STATUS_LABELS: Record<string, string> = {
  pending: "معلّق", requested: "طلب جديد", confirmed: "مؤكد",
  completed: "مكتمل", cancelled: "ملغي", rejected: "مرفوض",
};

const STATUS_STYLES: Record<string, string> = {
  pending:   "bg-amber-50 text-amber-700 border-amber-200",
  requested: "bg-blue-50 text-blue-700 border-blue-200",
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-teal-50 text-teal-700 border-teal-200",
  cancelled: "bg-red-50 text-red-600 border-red-200",
  rejected:  "bg-slate-100 text-slate-500 border-slate-200",
};

const STATUS_DOT: Record<string, string> = {
  pending: "bg-amber-400", requested: "bg-blue-500", confirmed: "bg-emerald-500",
  completed: "bg-teal-500", cancelled: "bg-red-400", rejected: "bg-slate-400",
};

const CALENDAR_STATUS: Record<string, string> = {
  pending: "bg-amber-400", requested: "bg-blue-500", confirmed: "bg-emerald-500",
  completed: "bg-teal-500", cancelled: "bg-red-400", rejected: "bg-slate-400",
};

const AVATAR_COLORS = [
  "from-blue-500 to-indigo-600","from-violet-500 to-purple-600",
  "from-teal-500 to-emerald-600","from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600","from-cyan-500 to-sky-600",
];
function avatarColor(name: string) { return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]; }

const CANCELLATION_REASONS = ["تعارض في المواعيد","ظروف طارئة","تغيير في الخطط","مرض","خطأ في الحجز","سبب آخر"];

type TabKey = "list" | "requests" | "calendar";

export default function Bookings() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<TabKey>("list");
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { currencySymbol } = useSettings();

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelBookingId, setCancelBookingId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCELLATION_REASONS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState("");

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewBookingId, setReviewBookingId] = useState<number | null>(null);
  const [reviewBookingData, setReviewBookingData] = useState<{ tutorId: number; studentId: number } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteBookingId, setDeleteBookingId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [rescheduleBookingId, setRescheduleBookingId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("09:00");
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    studentId: "", tutorId: "", date: "", time: "09:00", duration: "60",
    sessionType: "online" as "online" | "in_person", notes: "",
    recurrenceType: "none" as "none" | "weekly" | "monthly",
    recurrenceCount: "1", usePackage: false, studentPackageId: "",
  });

  const { data, isLoading } = useListBookings({ page, limit: 15, ...(statusFilter !== "all" ? { status: statusFilter as any } : {}) });
  const { data: allBookingsData } = useListBookings({ page: 1, limit: 1000 });
  const { data: studentsData } = useListStudents({ page: 1, limit: 200 });
  const { data: tutorsData } = useListTutors({ page: 1, limit: 200, status: "active" });
  const { data: requestedData } = useListBookings({ page: 1, limit: 50, status: "requested" as any });

  const selectedStudentId = parseInt(createForm.studentId) || 0;
  const { data: studentPackagesData } = useListStudentPackages({ studentId: selectedStudentId }, { query: { enabled: !!selectedStudentId && createForm.usePackage } });
  const { data: cancelPreview } = useGetCancelPreview(cancelBookingId ?? 0, { query: { enabled: !!cancelBookingId } });

  const confirmBooking  = useConfirmBooking();
  const rejectBooking   = useRejectBooking();
  const cancelBooking   = useCancelBooking();
  const completeBooking = useCompleteBooking();
  const createReview    = useCreateReview();
  const createBooking   = useCreateBooking();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });

  const handleConfirm = (id: number) => confirmBooking.mutate({ id }, { onSuccess: invalidate });
  const handleReject  = (id: number) => rejectBooking.mutate({ id }, { onSuccess: invalidate });

  const handleOpenCancel = (id: number) => { setCancelBookingId(id); setCancelReason(CANCELLATION_REASONS[0]); setCancelCustomReason(""); setCancelModalOpen(true); };
  const handleConfirmCancel = () => {
    if (!cancelBookingId) return;
    const reason = cancelReason === "سبب آخر" ? cancelCustomReason : cancelReason;
    cancelBooking.mutate({ id: cancelBookingId, data: { reason } }, { onSuccess: () => { setCancelModalOpen(false); setCancelBookingId(null); invalidate(); } });
  };

  const handleComplete = (id: number, tutorId: number, studentId: number) => {
    completeBooking.mutate({ id }, { onSuccess: () => { invalidate(); setReviewBookingId(id); setReviewBookingData({ tutorId, studentId }); setReviewRating(5); setReviewComment(""); setReviewModalOpen(true); } });
  };

  const handleSuspend = (id: number) => {
    fetch(`/api/bookings/${id}/suspend`, { method: "POST" })
      .then(() => { invalidate(); setOpenMenuId(null); })
      .catch(() => {});
  };

  const handleOpenDelete = (id: number) => { setDeleteBookingId(id); setDeleteModalOpen(true); setOpenMenuId(null); };
  const handleConfirmDelete = async () => {
    if (!deleteBookingId) return;
    setDeleteLoading(true);
    try {
      await fetch(`/api/bookings/${deleteBookingId}`, { method: "DELETE" });
      setDeleteModalOpen(false);
      setDeleteBookingId(null);
      invalidate();
    } catch { } finally { setDeleteLoading(false); }
  };

  const handleOpenReschedule = (id: number, date: string) => {
    setRescheduleBookingId(id);
    const d = new Date(date);
    setRescheduleDate(isValid(d) ? format(d, "yyyy-MM-dd") : "");
    setRescheduleTime(isValid(d) ? format(d, "HH:mm") : "09:00");
    setRescheduleModalOpen(true);
    setOpenMenuId(null);
  };
  const handleConfirmReschedule = async () => {
    if (!rescheduleBookingId || !rescheduleDate) return;
    setRescheduleLoading(true);
    try {
      await fetch(`/api/bookings/${rescheduleBookingId}/reschedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newDate: `${rescheduleDate}T${rescheduleTime}` }),
      });
      setRescheduleModalOpen(false);
      invalidate();
    } catch { } finally { setRescheduleLoading(false); }
  };

  const handleSubmitReview = () => {
    if (!reviewBookingId || !reviewBookingData) return;
    createReview.mutate({ data: { bookingId: reviewBookingId, tutorId: reviewBookingData.tutorId, studentId: reviewBookingData.studentId, rating: reviewRating, comment: reviewComment || null } }, { onSuccess: () => { setReviewModalOpen(false); setReviewBookingId(null); setReviewBookingData(null); } });
  };

  const recurringDates = useMemo(() => {
    if (!createForm.date || createForm.recurrenceType === "none") return [];
    const base = new Date(`${createForm.date}T${createForm.time}`);
    const count = Math.min(parseInt(createForm.recurrenceCount) || 1, 12);
    const dates: Date[] = [base];
    for (let i = 1; i < count; i++) {
      dates.push(createForm.recurrenceType === "weekly" ? addWeeks(base, i) : addMonths(base, i));
    }
    return dates;
  }, [createForm.date, createForm.time, createForm.recurrenceType, createForm.recurrenceCount]);

  const handleCreateBooking = () => {
    if (!createForm.studentId || !createForm.tutorId || !createForm.date) return;
    createBooking.mutate({ data: {
      studentId: parseInt(createForm.studentId), tutorId: parseInt(createForm.tutorId),
      date: `${createForm.date}T${createForm.time}`, duration: parseInt(createForm.duration),
      sessionType: createForm.sessionType, notes: createForm.notes || null,
      recurrenceType: createForm.recurrenceType, recurrenceCount: parseInt(createForm.recurrenceCount) || 1,
      studentPackageId: createForm.usePackage && createForm.studentPackageId ? parseInt(createForm.studentPackageId) : null,
    }}, { onSuccess: () => {
      setCreateModalOpen(false);
      setCreateForm({ studentId:"",tutorId:"",date:"",time:"09:00",duration:"60",sessionType:"online",notes:"",recurrenceType:"none",recurrenceCount:"1",usePackage:false,studentPackageId:"" });
      invalidate();
    }});
  };

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: Array<{ date: Date | null; bookings: any[] }> = [];
    for (let i = 0; i < firstDay.getDay(); i++) days.push({ date: null, bookings: [] });
    for (let d = 1; d <= lastDay.getDate(); d++) {
      const date = new Date(year, month, d);
      days.push({ date, bookings: (allBookingsData?.bookings ?? []).filter(b => { const bd = new Date(b.date); return bd.getFullYear() === year && bd.getMonth() === month && bd.getDate() === d; }) });
    }
    while (days.length % 7 !== 0) days.push({ date: null, bookings: [] });
    return days;
  }, [calendarDate, allBookingsData]);

  const dayNames = ["أحد","إثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
  const today = new Date().toDateString();

  const STATUS_FILTER_TABS = [
    { key: "all", label: "الكل" },
    { key: "requested", label: "طلبات جديدة" },
    { key: "confirmed", label: "مؤكد" },
    { key: "pending", label: "معلّق" },
    { key: "completed", label: "مكتمل" },
    { key: "cancelled", label: "ملغي" },
  ];

  return (
    <AdminLayout>
    <div className="space-y-5 pb-6">

      {/* ── Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-2xl">
        <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-400/25">
                <CalendarCheck className="w-4 h-4 text-blue-300" />
              </div>
              <span className="text-blue-300 text-sm font-medium">لوحة الإدارة</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">إدارة الحجوزات</h1>
            <p className="text-white/45 text-sm mt-1">تتبع وإدارة جلسات التدريس والطلاب</p>
          </div>
          <button onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-white text-slate-900 hover:bg-white/90 transition-all px-4 py-2.5 text-sm font-bold shadow-lg shrink-0">
            <Plus className="h-4 w-4" />حجز جديد
          </button>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          {[
            { label: "إجمالي الحجوزات", val: allBookingsData?.total, icon: CalendarCheck, accent: "border-blue-500/40" },
            { label: "طلبات تنتظر القبول", val: requestedData?.bookings?.length, icon: Clock, accent: "border-amber-500/40" },
            { label: "هذا الشهر", val: allBookingsData?.bookings?.filter(b => new Date(b.date).getMonth() === new Date().getMonth()).length, icon: Star, accent: "border-emerald-500/40" },
          ].map(s => (
            <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                <s.icon className="w-4 h-4 text-white/70" />
              </div>
              <div>
                <p className="text-xl font-bold leading-none">{s.val ?? "—"}</p>
                <p className="text-white/45 text-[11px] mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Main Tabs ── */}
      <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1 w-fit">
        {([
          { key: "list" as TabKey, label: "قائمة الحجوزات" },
          { key: "requests" as TabKey, label: "طلبات الحجز", count: requestedData?.bookings?.length },
          { key: "calendar" as TabKey, label: "التقويم" },
        ]).map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={cn("relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
              activeTab === tab.key ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
            {tab.label}
            {(tab.count ?? 0) > 0 && (
              <span className="bg-blue-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ══════════ LIST TAB ══════════ */}
      {activeTab === "list" && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1 flex-wrap">
              {STATUS_FILTER_TABS.map(t => (
                <button key={t.key} onClick={() => { setStatusFilter(t.key); setPage(1); }}
                  className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    statusFilter === t.key ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/30">
                    {["#","الطالب","المدرس","المادة","التاريخ والوقت","المدة","النوع","السعر","الحالة","إجراءات"].map(h => (
                      <th key={h} className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    [...Array(6)].map((_, i) => (
                      <tr key={i} className="border-b border-border/30">
                        {[...Array(10)].map((__, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>)}
                      </tr>
                    ))
                  ) : data?.bookings.map(booking => (
                    <tr key={booking.id}
                      className="border-b border-border/30 hover:bg-muted/20 cursor-pointer transition-colors"
                      onClick={() => navigate(`/bookings/${booking.id}`)}>
                      <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">#{booking.id}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center text-white font-bold text-[11px] shrink-0", avatarColor(booking.studentName ?? ""))}>
                            {(booking.studentName ?? "؟").charAt(0)}
                          </div>
                          <span className="font-medium whitespace-nowrap">{booking.studentName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center text-white font-bold text-[11px] shrink-0", avatarColor(booking.tutorName ?? "ت"))}>
                            {(booking.tutorName ?? "ت").charAt(0)}
                          </div>
                          <span className="font-medium whitespace-nowrap">{booking.tutorName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{booking.subject}</td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">
                        {(() => { try { const d = new Date(booking.date); return isValid(d) ? format(d, "dd/MM/yyyy HH:mm") : "—"; } catch { return "—"; } })()}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{booking.duration} د</td>
                      <td className="px-4 py-3">
                        {booking.sessionType === "online"
                          ? <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-violet-50 text-violet-700 border border-violet-200 rounded-full px-2 py-0.5"><Video className="w-2.5 h-2.5"/>أون</span>
                          : <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-orange-50 text-orange-700 border border-orange-200 rounded-full px-2 py-0.5"><MapPin className="w-2.5 h-2.5"/>حضوري</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium">
                        {booking.studentPackageId
                          ? <span className="inline-flex items-center gap-1 text-[11px] text-violet-700 bg-violet-50 border border-violet-200 rounded-full px-2 py-0.5"><Package className="w-2.5 h-2.5"/>باقة</span>
                          : <span>{booking.price} {currencySymbol}</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center gap-1 text-[11px] font-semibold border rounded-full px-2.5 py-0.5", STATUS_STYLES[booking.status] ?? "")}>
                          <span className={cn("w-1.5 h-1.5 rounded-full", STATUS_DOT[booking.status] ?? "bg-slate-400")} />
                          {STATUS_LABELS[booking.status] ?? booking.status}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <div className="relative">
                          <button
                            onClick={() => setOpenMenuId(openMenuId === booking.id ? null : booking.id)}
                            className="w-8 h-8 rounded-lg bg-muted/50 hover:bg-muted border border-border/50 flex items-center justify-center transition-colors"
                          >
                            <MoreVertical className="w-4 h-4 text-muted-foreground" />
                          </button>
                          {openMenuId === booking.id && (
                            <div className="absolute left-0 top-full mt-1 z-50 bg-card border border-border/60 rounded-xl shadow-xl py-1.5 w-44 text-sm" style={{ direction: "rtl" }}>
                              <button onClick={() => { navigate(`/bookings/${booking.id}`); setOpenMenuId(null); }}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-muted/60 text-foreground transition-colors">
                                <Eye className="w-3.5 h-3.5 text-muted-foreground" />عرض التفاصيل
                              </button>
                              {(booking.status === "requested" || booking.status === "pending") && (
                                <button onClick={() => { handleConfirm(booking.id); setOpenMenuId(null); }}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-emerald-50 text-emerald-700 transition-colors">
                                  <CheckCheck className="w-3.5 h-3.5" />تأكيد الحجز
                                </button>
                              )}
                              {(booking.status === "confirmed" || booking.status === "requested") && (
                                <button onClick={() => handleSuspend(booking.id)}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-amber-50 text-amber-700 transition-colors">
                                  <PauseCircle className="w-3.5 h-3.5" />تعليق الحجز
                                </button>
                              )}
                              {booking.status === "confirmed" && (
                                <button onClick={() => { handleComplete(booking.id, booking.tutorId, booking.studentId); setOpenMenuId(null); }}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-teal-50 text-teal-700 transition-colors">
                                  <Star className="w-3.5 h-3.5" />إكمال الحجز
                                </button>
                              )}
                              {(booking.status === "requested" || booking.status === "pending" || booking.status === "confirmed") && (
                                <button onClick={() => handleOpenReschedule(booking.id, booking.date)}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-blue-50 text-blue-700 transition-colors">
                                  <Calendar className="w-3.5 h-3.5" />تغيير الموعد
                                </button>
                              )}
                              {booking.status === "requested" && (
                                <button onClick={() => { handleReject(booking.id); setOpenMenuId(null); }}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 text-slate-600 transition-colors">
                                  <XCircle className="w-3.5 h-3.5" />رفض الطلب
                                </button>
                              )}
                              {(booking.status === "confirmed" || booking.status === "pending") && (
                                <button onClick={() => { handleOpenCancel(booking.id); setOpenMenuId(null); }}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-orange-50 text-orange-700 transition-colors">
                                  <Ban className="w-3.5 h-3.5" />إلغاء الحجز
                                </button>
                              )}
                              <div className="h-px bg-border/50 my-1 mx-3" />
                              <button onClick={() => handleOpenDelete(booking.id)}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-red-50 text-red-600 transition-colors">
                                <Trash2 className="w-3.5 h-3.5" />حذف الحجز
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!isLoading && (!data?.bookings || data.bookings.length === 0) && (
                    <tr><td colSpan={10}>
                      <div className="flex flex-col items-center py-12 gap-2 text-muted-foreground">
                        <AlertCircle className="w-8 h-8 opacity-25" />
                        <p className="text-sm">لا يوجد حجوزات</p>
                      </div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {data && data.total > 15 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {(page - 1) * 15 + 1} – {Math.min(page * 15, data.total)} من {data.total}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="rounded-xl" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronRight className="w-4 h-4 ml-1" />السابق
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl" disabled={page * 15 >= data.total} onClick={() => setPage(p => p + 1)}>
                  التالي<ChevronLeft className="w-4 h-4 mr-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════ REQUESTS TAB ══════════ */}
      {activeTab === "requests" && (
        <div className="space-y-3">
          {/* Section header */}
          <div className="rounded-2xl bg-gradient-to-l from-blue-50 to-sky-50 border border-blue-100 px-5 py-3.5 flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 border border-blue-200">
              <Clock className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-blue-900 text-sm">طلبات الحجز الجديدة</p>
              <p className="text-xs text-blue-600/70">الحجوزات التي تنتظر القبول أو الرفض</p>
            </div>
          </div>

          {!requestedData?.bookings || requestedData.bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 rounded-2xl border border-dashed border-border/60 bg-muted/20 gap-2 text-muted-foreground">
              <CheckCircle className="w-10 h-10 opacity-20" />
              <p className="text-sm font-medium">لا توجد طلبات حجز جديدة</p>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {requestedData.bookings.map(booking => (
                <div key={booking.id}
                  className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden hover:shadow-md transition-all">
                  {/* Top: student + tutor info */}
                  <div className="p-4 flex items-start gap-3">
                    <div className={cn("w-11 h-11 rounded-xl bg-gradient-to-br shrink-0 flex items-center justify-center text-white font-bold text-base", avatarColor(booking.studentName ?? ""))}>
                      {(booking.studentName ?? "؟").charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm">{booking.studentName}</h3>
                        <span className="text-[10px] font-mono text-muted-foreground/60">#{booking.id}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" />مع: <span className="font-medium text-foreground">{booking.tutorName}</span>
                      </p>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                        <span>{booking.subject}</span>
                        <span>·</span>
                        <span>{booking.duration} دقيقة</span>
                        <span>·</span>
                        {booking.sessionType === "online"
                          ? <span className="flex items-center gap-1"><Video className="w-3 h-3"/>أونلاين</span>
                          : <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/>حضوري</span>}
                      </div>
                      <p className="text-xs text-blue-600 mt-1 font-medium">
                        {(() => { try { const d = new Date(booking.date); return isValid(d) ? format(d, "EEEE، dd MMMM yyyy – HH:mm", { locale: ar }) : "—"; } catch { return "—"; } })()}
                      </p>
                    </div>
                  </div>
                  {/* Action bar */}
                  <div className="border-t border-border/40 px-4 py-3 flex items-center gap-2 bg-muted/10">
                    <button onClick={() => handleConfirm(booking.id)} disabled={confirmBooking.isPending}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 transition-colors disabled:opacity-60">
                      <Check className="w-3.5 h-3.5" />قبول
                    </button>
                    <button onClick={() => handleReject(booking.id)} disabled={rejectBooking.isPending}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold py-2 transition-colors disabled:opacity-60">
                      <X className="w-3.5 h-3.5" />رفض
                    </button>
                    <button onClick={() => navigate(`/bookings/${booking.id}`)}
                      className="w-9 h-9 rounded-xl bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors">
                      <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════ CALENDAR TAB ══════════ */}
      {activeTab === "calendar" && (
        <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
          {/* Calendar header */}
          <div className="bg-gradient-to-l from-slate-900 via-blue-950 to-slate-900 px-6 py-4 flex items-center justify-between">
            <button onClick={() => { const d = new Date(calendarDate); d.setMonth(d.getMonth() - 1); setCalendarDate(d); }}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
              <ChevronRight className="h-4 w-4 text-white" />
            </button>
            <div className="text-center">
              <h3 className="font-bold text-white text-base">{format(calendarDate, "MMMM yyyy", { locale: ar })}</h3>
              <p className="text-white/45 text-xs">{allBookingsData?.bookings?.filter(b => { const d = new Date(b.date); return d.getFullYear() === calendarDate.getFullYear() && d.getMonth() === calendarDate.getMonth(); }).length ?? 0} حجز هذا الشهر</p>
            </div>
            <button onClick={() => { const d = new Date(calendarDate); d.setMonth(d.getMonth() + 1); setCalendarDate(d); }}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
              <ChevronLeft className="h-4 w-4 text-white" />
            </button>
          </div>

          {/* Day names */}
          <div className="grid grid-cols-7 border-b border-border/40">
            {dayNames.map(d => (
              <div key={d} className="text-center py-2.5 text-xs font-semibold text-muted-foreground">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7">
            {calendarDays.map((cell, idx) => {
              const isToday = cell.date?.toDateString() === today;
              const isLast = idx === calendarDays.length - 1;
              const isLastRow = idx >= calendarDays.length - 7;
              return (
                <div key={idx} className={cn(
                  "min-h-[100px] p-2 border-b border-r border-border/30 transition-colors",
                  !isLastRow ? "" : "border-b-0",
                  (idx + 1) % 7 === 0 ? "border-r-0" : "",
                  cell.date ? "hover:bg-muted/20 cursor-default" : "bg-muted/5",
                )}>
                  {cell.date && (
                    <>
                      <div className={cn(
                        "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold mb-1.5 mx-auto",
                        isToday ? "bg-primary text-primary-foreground shadow-md" : "text-foreground/70 hover:bg-muted"
                      )}>
                        {cell.date.getDate()}
                      </div>
                      <div className="space-y-0.5">
                        {cell.bookings.slice(0, 3).map(b => (
                          <button key={b.id} onClick={() => navigate(`/bookings/${b.id}`)}
                            className={cn("w-full text-right text-[10px] px-1.5 py-0.5 rounded-md truncate text-white font-medium leading-tight hover:opacity-80 transition-opacity", CALENDAR_STATUS[b.status] ?? "bg-slate-400")}>
                            {format(new Date(b.date), "HH:mm")} {b.subject}
                          </button>
                        ))}
                        {cell.bookings.length > 3 && (
                          <p className="text-[10px] text-center text-muted-foreground font-medium">+{cell.bookings.length - 3} أخرى</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 px-5 py-3.5 border-t border-border/40 bg-muted/10">
            {Object.entries(CALENDAR_STATUS).map(([status, color]) => (
              <div key={status} className="flex items-center gap-1.5">
                <div className={cn("w-2.5 h-2.5 rounded-full", color)} />
                <span className="text-[11px] font-medium text-muted-foreground">{STATUS_LABELS[status]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>

    {/* ══════ Dialogs ══════ */}

    {/* Cancel */}
    <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>إلغاء الحجز #{cancelBookingId}</DialogTitle>
          <DialogDescription>يرجى تحديد سبب الإلغاء</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">سبب الإلغاء</label>
            <Select value={cancelReason} onValueChange={setCancelReason}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>{CANCELLATION_REASONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {cancelReason === "سبب آخر" && (
            <div>
              <label className="text-sm font-medium mb-2 block">اكتب السبب</label>
              <Input className="rounded-xl" value={cancelCustomReason} onChange={e => setCancelCustomReason(e.target.value)} placeholder="سبب الإلغاء..." />
            </div>
          )}
          {cancelPreview && (
            <div className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-2">
              <p className="text-sm font-semibold">معلومات الاسترداد</p>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">سعر الحجز</span><span>{cancelPreview.bookingPrice} {currencySymbol}</span></div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">قيمة الاسترداد</span>
                <span className={cn("font-bold", cancelPreview.refundAmount > 0 ? "text-emerald-600" : "text-red-500")}>{cancelPreview.refundAmount} {currencySymbol}</span>
              </div>
              <div className="flex justify-between text-sm items-center">
                <span className="text-muted-foreground">نوع الاسترداد</span>
                <span className={cn("text-xs font-semibold rounded-full px-2.5 py-0.5 border",
                  cancelPreview.refundStatus === "full" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                  cancelPreview.refundStatus === "partial" ? "bg-amber-50 text-amber-700 border-amber-200" :
                  "bg-red-50 text-red-600 border-red-200")}>
                  {cancelPreview.refundStatus === "full" ? "استرداد كامل" : cancelPreview.refundStatus === "partial" ? "استرداد جزئي (50%)" : "لا يوجد استرداد"}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                {cancelPreview.hoursUntilSession >= 24 ? "الإلغاء قبل 24 ساعة — استرداد كامل" : cancelPreview.hoursUntilSession >= 1 ? "الإلغاء قبل أقل من 24 ساعة — استرداد 50%" : "الإلغاء بعد بدء الجلسة — لا يوجد استرداد"}
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-xl" onClick={() => setCancelModalOpen(false)}>إلغاء</Button>
          <Button variant="destructive" className="rounded-xl" onClick={handleConfirmCancel}
            disabled={cancelBooking.isPending || (cancelReason === "سبب آخر" && !cancelCustomReason.trim())}>
            تأكيد الإلغاء
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Review */}
    <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>تقييم الجلسة</DialogTitle>
          <DialogDescription>اكتملت الجلسة! أضف تقييماً للمدرس</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-3 block">التقييم</label>
            <div className="flex gap-2" dir="ltr">
              {[1,2,3,4,5].map(star => (
                <button key={star} onClick={() => setReviewRating(star)}
                  className={cn("text-3xl transition-transform hover:scale-110", star <= reviewRating ? "text-amber-400" : "text-muted/40")}>★</button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {reviewRating === 5 ? "ممتاز" : reviewRating === 4 ? "جيد جداً" : reviewRating === 3 ? "جيد" : reviewRating === 2 ? "مقبول" : "ضعيف"}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">تعليق (اختياري)</label>
            <textarea className="w-full border border-border/60 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 bg-background" rows={3}
              placeholder="اكتب تعليقك عن الجلسة..." value={reviewComment} onChange={e => setReviewComment(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-xl" onClick={() => setReviewModalOpen(false)}>تخطي</Button>
          <Button className="rounded-xl" onClick={handleSubmitReview} disabled={createReview.isPending}>إرسال التقييم</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Create Booking */}
    <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>إنشاء حجز جديد</DialogTitle>
          <DialogDescription>أدخل بيانات الحجز</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">الطالب</label>
              <Select value={createForm.studentId} onValueChange={v => setCreateForm(f => ({ ...f, studentId: v, studentPackageId: "", usePackage: false }))}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="اختر الطالب" /></SelectTrigger>
                <SelectContent>{studentsData?.students.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">المدرس</label>
              <Select value={createForm.tutorId} onValueChange={v => setCreateForm(f => ({ ...f, tutorId: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="اختر المدرس" /></SelectTrigger>
                <SelectContent>{tutorsData?.tutors.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.name} - {t.subject}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">التاريخ</label>
              <Input type="date" className="rounded-xl" value={createForm.date} onChange={e => setCreateForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">الوقت</label>
              <Input type="time" className="rounded-xl" value={createForm.time} onChange={e => setCreateForm(f => ({ ...f, time: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">المدة (دقيقة)</label>
              <Select value={createForm.duration} onValueChange={v => setCreateForm(f => ({ ...f, duration: v }))}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{["30","45","60","90","120"].map(v => <SelectItem key={v} value={v}>{v} دقيقة</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">نوع الجلسة</label>
              <Select value={createForm.sessionType} onValueChange={v => setCreateForm(f => ({ ...f, sessionType: v as any }))}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="online">أونلاين</SelectItem><SelectItem value="in_person">حضوري</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">ملاحظات (اختياري)</label>
            <Input className="rounded-xl" placeholder="أي ملاحظات..." value={createForm.notes} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-muted-foreground" />
              <label className="text-sm font-medium">تكرار الحجز</label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">نوع التكرار</label>
                <Select value={createForm.recurrenceType} onValueChange={v => setCreateForm(f => ({ ...f, recurrenceType: v as any, recurrenceCount: v === "none" ? "1" : f.recurrenceCount }))}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="none">غير متكرر</SelectItem><SelectItem value="weekly">أسبوعي</SelectItem><SelectItem value="monthly">شهري</SelectItem></SelectContent>
                </Select>
              </div>
              {createForm.recurrenceType !== "none" && (
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">عدد مرات التكرار</label>
                  <Select value={createForm.recurrenceCount} onValueChange={v => setCreateForm(f => ({ ...f, recurrenceCount: v }))}>
                    <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>{[2,3,4,5,6,8,10,12].map(n => <SelectItem key={n} value={String(n)}>{n} مرات</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
            </div>
            {recurringDates.length > 1 && (
              <div className="bg-card rounded-xl border border-border/60 p-3 space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground mb-2">المواعيد التي ستُنشأ ({recurringDates.length}):</p>
                {recurringDates.map((date, i) => (
                  <div key={i} className="text-xs flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-center leading-5 text-[10px] font-bold shrink-0">{i + 1}</span>
                    <span>{format(date, "EEEE، dd MMMM yyyy — HH:mm", { locale: ar })}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {createForm.studentId && (
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-muted-foreground" />
                  <label className="text-sm font-medium">استخدام باقة مشتراة</label>
                </div>
                <button type="button" onClick={() => setCreateForm(f => ({ ...f, usePackage: !f.usePackage, studentPackageId: "" }))}
                  className={cn("w-10 h-5 rounded-full transition-colors relative", createForm.usePackage ? "bg-primary" : "bg-muted")}>
                  <span className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all", createForm.usePackage ? "left-5" : "left-0.5")} />
                </button>
              </div>
              {createForm.usePackage && (
                !studentPackagesData || studentPackagesData.length === 0
                  ? <p className="text-sm text-muted-foreground">لا توجد باقات نشطة لهذا الطالب</p>
                  : <div className="space-y-2">
                      {studentPackagesData.map(pkg => (
                        <label key={pkg.id} className={cn("flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all",
                          createForm.studentPackageId === String(pkg.id) ? "border-primary bg-primary/5" : "border-border/60 hover:bg-muted/30")}>
                          <input type="radio" name="package" value={pkg.id} checked={createForm.studentPackageId === String(pkg.id)}
                            onChange={() => setCreateForm(f => ({ ...f, studentPackageId: String(pkg.id) }))} className="sr-only" />
                          <div className="flex-1">
                            <p className="font-semibold text-sm">{pkg.packageName}</p>
                            <p className="text-xs text-muted-foreground">{pkg.remainingSessions} جلسة متبقية من {pkg.totalSessions}</p>
                          </div>
                          <span className="text-xs font-bold border border-border/60 rounded-full px-2.5 py-0.5">{pkg.remainingSessions} جلسة</span>
                        </label>
                      ))}
                    </div>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-xl" onClick={() => setCreateModalOpen(false)}>إلغاء</Button>
          <Button className="rounded-xl" onClick={handleCreateBooking}
            disabled={createBooking.isPending || !createForm.studentId || !createForm.tutorId || !createForm.date}>
            {createBooking.isPending ? "جارٍ الإنشاء..." : `إنشاء ${recurringDates.length > 1 ? `${recurringDates.length} حجوزات` : "حجز"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* ── Delete Booking Modal ── */}
    <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <Trash2 className="w-5 h-5" />حذف الحجز
          </DialogTitle>
          <DialogDescription>
            هل أنت متأكد من حذف هذا الحجز؟ لا يمكن التراجع عن هذه العملية.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-xl flex-1" onClick={() => setDeleteModalOpen(false)}>
            إلغاء
          </Button>
          <Button
            className="rounded-xl flex-1 bg-red-600 hover:bg-red-700 text-white"
            onClick={handleConfirmDelete}
            disabled={deleteLoading}
          >
            {deleteLoading ? "جاري الحذف..." : "تأكيد الحذف"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* ── Reschedule Modal ── */}
    <Dialog open={rescheduleModalOpen} onOpenChange={setRescheduleModalOpen}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-blue-600">
            <Calendar className="w-5 h-5" />تغيير موعد الحجز
          </DialogTitle>
          <DialogDescription>اختر الموعد الجديد للحجز</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">التاريخ الجديد</label>
            <Input
              type="date"
              className="rounded-xl"
              value={rescheduleDate}
              onChange={e => setRescheduleDate(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">الوقت</label>
            <Input
              type="time"
              className="rounded-xl"
              value={rescheduleTime}
              onChange={e => setRescheduleTime(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-xl flex-1" onClick={() => setRescheduleModalOpen(false)}>
            إلغاء
          </Button>
          <Button
            className="rounded-xl flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            onClick={handleConfirmReschedule}
            disabled={rescheduleLoading || !rescheduleDate}
          >
            {rescheduleLoading ? "جاري التغيير..." : "تأكيد الموعد"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    </AdminLayout>
  );
}
