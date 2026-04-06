import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useListBookings,
  useConfirmBooking,
  useRejectBooking,
  useCancelBooking,
  useCompleteBooking,
  getListBookingsQueryKey,
} from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, CalendarDays, Clock, CheckCircle, AlertCircle, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";

const STATUS_META: Record<string, { label: string; badge: string; pill: string; dot: string }> = {
  pending:   { label: "معلّق",    badge: "bg-amber-50 text-amber-700 border-amber-200",      pill: "bg-amber-400/90",   dot: "bg-amber-400" },
  requested: { label: "طلب جديد", badge: "bg-blue-50 text-blue-700 border-blue-200",         pill: "bg-blue-500/90",    dot: "bg-blue-500" },
  confirmed: { label: "مؤكد",     badge: "bg-emerald-50 text-emerald-700 border-emerald-200", pill: "bg-emerald-500/90", dot: "bg-emerald-500" },
  completed: { label: "مكتمل",    badge: "bg-teal-50 text-teal-700 border-teal-200",          pill: "bg-teal-500/90",    dot: "bg-teal-500" },
  cancelled: { label: "ملغي",     badge: "bg-red-50 text-red-600 border-red-200",             pill: "bg-red-400/90",     dot: "bg-red-400" },
  rejected:  { label: "مرفوض",   badge: "bg-slate-100 text-slate-500 border-slate-200",      pill: "bg-slate-400/90",   dot: "bg-slate-400" },
};

const AVATAR_COLORS = [
  "from-blue-500 to-indigo-600","from-violet-500 to-purple-600",
  "from-teal-500 to-emerald-600","from-amber-500 to-orange-600","from-rose-500 to-pink-600",
];
const avatarColor = (name: string) => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

const CHANGEABLE_STATUSES = ["pending", "requested", "confirmed", "completed", "cancelled"];
const DAY_NAMES = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

export default function BookingsCalendar() {
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [statusSaving, setStatusSaving] = useState(false);

  const { data: allBookingsData } = useListBookings({ page: 1, limit: 1000 });

  const confirmBooking  = useConfirmBooking();
  const rejectBooking   = useRejectBooking();
  const cancelBooking   = useCancelBooking();
  const completeBooking = useCompleteBooking();

  const invalidateBookings = () => queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() });

  const bookings = allBookingsData?.bookings ?? [];

  // Monthly stats
  const monthBookings = useMemo(() => bookings.filter(b => {
    const d = new Date(b.date);
    return d.getFullYear() === calendarDate.getFullYear() && d.getMonth() === calendarDate.getMonth();
  }), [bookings, calendarDate]);

  const confirmedCount  = monthBookings.filter(b => b.status === "confirmed").length;
  const pendingCount    = monthBookings.filter(b => b.status === "requested" || b.status === "pending").length;

  // Calendar grid
  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const days: { date: Date | null; bookings: any[] }[] = [];

    for (let i = 0; i < firstDay; i++) days.push({ date: null, bookings: [] });
    for (let d = 1; d <= lastDate; d++) {
      const date = new Date(year, month, d);
      const dayBookings = bookings.filter(b => {
        const bd = new Date(b.date);
        return bd.getFullYear() === year && bd.getMonth() === month && bd.getDate() === d;
      });
      days.push({ date, bookings: dayBookings });
    }
    while (days.length % 7 !== 0) days.push({ date: null, bookings: [] });
    return days;
  }, [calendarDate, bookings]);

  const selectedDayBookings = useMemo(() => {
    if (!selectedDate) return [];
    return bookings.filter(b => {
      const bd = new Date(b.date);
      return bd.getFullYear() === selectedDate.getFullYear() &&
        bd.getMonth() === selectedDate.getMonth() &&
        bd.getDate() === selectedDate.getDate();
    });
  }, [selectedDate, bookings]);

  const prevMonth = () => { const d = new Date(calendarDate); d.setMonth(d.getMonth() - 1); setCalendarDate(d); setSelectedDate(null); };
  const nextMonth = () => { const d = new Date(calendarDate); d.setMonth(d.getMonth() + 1); setCalendarDate(d); setSelectedDate(null); };

  const handleBookingClick = (b: any) => { setSelectedBooking(b); setNewStatus(b.status); setStatusModalOpen(true); };

  const handleSaveStatus = async () => {
    if (!selectedBooking || newStatus === selectedBooking.status) { setStatusModalOpen(false); return; }
    setStatusSaving(true);
    try {
      if (newStatus === "confirmed") await confirmBooking.mutateAsync({ id: selectedBooking.id });
      else if (newStatus === "rejected") await rejectBooking.mutateAsync({ id: selectedBooking.id });
      else if (newStatus === "cancelled") await cancelBooking.mutateAsync({ id: selectedBooking.id, data: { reason: "تعديل يدوي من التقويم" } });
      else if (newStatus === "completed") await completeBooking.mutateAsync({ id: selectedBooking.id });
      invalidateBookings();
      setStatusModalOpen(false);
    } finally { setStatusSaving(false); }
  };

  const today = new Date();

  return (
    <AdminLayout>
      <div className="space-y-5 pb-6">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-14 -right-8 w-52 h-52 rounded-full bg-blue-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-8 w-44 h-44 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />

          <div className="relative flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <CalendarDays className="w-4 h-4 text-blue-300" />
                <span className="text-blue-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold">تقويم الحجوزات</h1>
              <p className="text-white/50 text-sm mt-0.5">عرض شهري للحجوزات مع إمكانية تعديل الحالة</p>
            </div>
            {/* Month navigator in banner */}
            <div className="flex items-center gap-2 bg-white/8 rounded-xl border border-white/12 px-4 py-2">
              <button onClick={prevMonth} className="w-7 h-7 rounded-lg hover:bg-white/12 flex items-center justify-center transition">
                <ChevronRight className="w-4 h-4 text-white/70" />
              </button>
              <span className="text-sm font-bold min-w-[110px] text-center">
                {format(calendarDate, "MMMM yyyy", { locale: ar })}
              </span>
              <button onClick={nextMonth} className="w-7 h-7 rounded-lg hover:bg-white/12 flex items-center justify-center transition">
                <ChevronLeft className="w-4 h-4 text-white/70" />
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="relative grid grid-cols-3 gap-3">
            {[
              { label: "إجمالي الشهر",    val: monthBookings.length, icon: CalendarDays, accent: "border-blue-500/40" },
              { label: "مؤكدة",           val: confirmedCount,        icon: CheckCircle,  accent: "border-emerald-500/40" },
              { label: "تنتظر القبول",    val: pendingCount,          icon: AlertCircle,  accent: "border-amber-500/40" },
            ].map(s => (
              <div key={s.label} className={cn("rounded-xl bg-white/5 border px-3 py-2.5 flex items-center gap-2.5", s.accent)}>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 shrink-0">
                  <s.icon className="w-3.5 h-3.5 text-white/70" />
                </div>
                <div>
                  <p className="text-lg font-bold leading-tight">{s.val}</p>
                  <p className="text-white/40 text-[10px]">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Calendar + Side Panel ── */}
        <div className="flex gap-4 items-start">

          {/* Calendar Grid */}
          <div className="flex-1 rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-border/40">
              {DAY_NAMES.map(day => (
                <div key={day} className="text-center text-xs font-semibold text-muted-foreground py-2.5">
                  {day}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7">
              {calendarDays.map((cell, idx) => {
                const isSelected = selectedDate && cell.date && cell.date.toDateString() === selectedDate.toDateString();
                const isToday    = cell.date && cell.date.toDateString() === today.toDateString();
                const isLastRow  = idx >= calendarDays.length - 7;
                const isLastCol  = (idx + 1) % 7 === 0;

                return (
                  <div
                    key={idx}
                    onClick={() => cell.date && setSelectedDate(cell.date)}
                    className={cn(
                      "min-h-[88px] p-1.5 transition-colors border-b border-r border-border/30",
                      isLastRow && "border-b-0",
                      isLastCol && "border-r-0",
                      !cell.date && "bg-muted/10",
                      cell.date && !isSelected && "cursor-pointer hover:bg-primary/3",
                      isSelected && "bg-primary/8 cursor-pointer",
                    )}
                  >
                    {cell.date && (
                      <>
                        {/* Date number */}
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold mb-1 mx-auto",
                          isToday && "bg-blue-600 text-white",
                          !isToday && isSelected && "bg-primary/15 text-primary font-bold",
                          !isToday && !isSelected && "text-muted-foreground",
                        )}>
                          {cell.date.getDate()}
                        </div>

                        {/* Booking pills */}
                        <div className="space-y-0.5">
                          {cell.bookings.slice(0, 2).map(b => {
                            const meta = STATUS_META[b.status] ?? STATUS_META.pending;
                            return (
                              <div key={b.id} className={cn("rounded-md px-1.5 py-0.5 text-white text-[10px] font-medium truncate leading-tight", meta.pill)}>
                                {format(new Date(b.date), "HH:mm")} {b.subject}
                              </div>
                            );
                          })}
                          {cell.bookings.length > 2 && (
                            <div className="text-[10px] text-center text-muted-foreground font-medium">
                              +{cell.bookings.length - 2} أكثر
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-4 py-3 border-t border-border/40 bg-muted/20">
              {Object.entries(STATUS_META).map(([status, meta]) => (
                <div key={status} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className={cn("w-2.5 h-2.5 rounded-sm inline-block", meta.pill)} />
                  {meta.label}
                </div>
              ))}
            </div>
          </div>

          {/* Day Panel */}
          {selectedDate ? (
            <div className="w-72 rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden flex flex-col" style={{ maxHeight: "calc(100vh - 260px)", minHeight: 320 }}>
              {/* Header */}
              <div className="px-4 py-3 bg-gradient-to-bl from-slate-900 via-blue-950 to-slate-900 text-white relative overflow-hidden shrink-0">
                <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
                  style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "20px 20px" }} />
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-white/50 text-[10px] font-medium mb-0.5">اليوم المحدد</p>
                    <p className="font-bold text-sm leading-snug">
                      {format(selectedDate, "EEEE", { locale: ar })}
                    </p>
                    <p className="text-white/60 text-xs">{format(selectedDate, "dd MMMM yyyy", { locale: ar })}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold">
                      {selectedDayBookings.length} حجز
                    </div>
                    <button onClick={() => setSelectedDate(null)} className="w-7 h-7 rounded-lg hover:bg-white/12 flex items-center justify-center transition">
                      <X className="w-3.5 h-3.5 text-white/50" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bookings list */}
              <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {selectedDayBookings.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-36 text-muted-foreground gap-2">
                    <CalendarDays className="w-7 h-7 opacity-20" />
                    <p className="text-xs">لا توجد حجوزات في هذا اليوم</p>
                  </div>
                ) : (
                  selectedDayBookings.map(booking => {
                    const meta = STATUS_META[booking.status] ?? STATUS_META.pending;
                    return (
                      <button
                        key={booking.id}
                        onClick={() => handleBookingClick(booking)}
                        className="w-full text-right p-3 rounded-xl border border-border/60 bg-card hover:bg-muted/40 hover:border-primary/20 transition-all group"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={cn("w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center text-white text-sm font-bold shrink-0", avatarColor(booking.studentName ?? ""))}>
                            {(booking.studentName ?? "؟").charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <p className="font-bold text-xs truncate">{booking.studentName}</p>
                              <span className={cn("text-[10px] font-bold border rounded-full px-1.5 py-0.5 shrink-0", meta.badge)}>{meta.label}</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground truncate">{booking.tutorName} · {booking.subject}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <Clock className="w-2.5 h-2.5 text-muted-foreground" />
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {format(new Date(booking.date), "HH:mm")} ({booking.duration} د)
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer: navigate to bookings */}
              {selectedDayBookings.length > 0 && (
                <div className="px-3 py-2 border-t border-border/40 shrink-0">
                  <button onClick={() => navigate("/bookings")}
                    className="w-full text-center text-xs text-muted-foreground hover:text-primary font-medium transition-colors py-1">
                    عرض كل الحجوزات ←
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="w-72 rounded-2xl border-2 border-dashed border-border/40 flex flex-col items-center justify-center text-center p-8 gap-3 min-h-[320px]">
              <div className="w-12 h-12 rounded-2xl bg-muted/50 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-muted-foreground/50" />
              </div>
              <div>
                <p className="text-sm font-semibold text-muted-foreground">اختر يوماً</p>
                <p className="text-xs text-muted-foreground/60 mt-1">انقر على أي يوم في التقويم لعرض حجوزاته</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Change Dialog */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="max-w-sm rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">تعديل حالة الحجز #{selectedBooking?.id}</DialogTitle>
            {selectedBooking && (
              <div className="flex items-center gap-2 mt-1.5">
                <div className={cn("w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold shrink-0", avatarColor(selectedBooking.studentName ?? ""))}>
                  {(selectedBooking.studentName ?? "؟").charAt(0)}
                </div>
                <p className="text-sm text-muted-foreground">{selectedBooking.studentName} — {selectedBooking.tutorName}</p>
              </div>
            )}
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground">الحالة الحالية</p>
              {selectedBooking && (
                <span className={cn("inline-flex items-center gap-1.5 border rounded-full px-3 py-1 text-xs font-bold", STATUS_META[selectedBooking.status]?.badge)}>
                  <span className={cn("w-1.5 h-1.5 rounded-full", STATUS_META[selectedBooking.status]?.dot)} />
                  {STATUS_META[selectedBooking.status]?.label ?? selectedBooking.status}
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground">الحالة الجديدة</p>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CHANGEABLE_STATUSES.map(s => (
                    <SelectItem key={s} value={s}>
                      <span className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full", STATUS_META[s]?.dot)} />
                        {STATUS_META[s]?.label ?? s}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setStatusModalOpen(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleSaveStatus}
              disabled={statusSaving || newStatus === selectedBooking?.status}>
              {statusSaving ? "جاري الحفظ..." : "حفظ التغيير"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
