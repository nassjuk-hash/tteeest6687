import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetStudent, useUpdateStudentStatus, getGetStudentQueryKey } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  CalendarDays, DollarSign, Mail, Phone, Calendar,
  GraduationCap, Video, MapPin, Navigation, Link2, ExternalLink,
  CheckCircle, XCircle, Clock, Copy, Check, ArrowRight,
  ShieldAlert, UserCheck, BookOpen, User
} from "lucide-react";
import { format } from "date-fns";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/SettingsContext";

const API = "/api";

interface TrialBooking {
  id: number; name: string; phone: string; email?: string; grade: string;
  booking_type: "online" | "in-person"; subject?: string; location?: string;
  status: string; tutor_name?: string; tutor_status?: string;
  tutor_rejection_note?: string; meeting_link?: string; scheduled_at?: string;
  notes?: string; created_at: string;
}

const GRADE_LABELS: Record<string, string> = {
  KG1:"KG1",KG2:"KG2",G1:"صف 1",G2:"صف 2",G3:"صف 3",G4:"صف 4",G5:"صف 5",
  G6:"صف 6",G7:"صف 7",G8:"صف 8",G9:"صف 9",G10:"صف 10",G11:"صف 11",G12:"صف 12",
};

const STATUS_CFG: Record<string, { label: string; cls: string }> = {
  pending:   { label: "قيد الانتظار", cls: "bg-amber-100 text-amber-700 border-amber-200" },
  contacted: { label: "تم التواصل",   cls: "bg-blue-100 text-blue-700 border-blue-200" },
  confirmed: { label: "مؤكد",         cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  cancelled: { label: "ملغي",         cls: "bg-red-100 text-red-700 border-red-200" },
};

const BOOKING_STATUS: Record<string, { label: string; dot: string; badge: string }> = {
  confirmed: { label: "مؤكد",  dot: "bg-blue-500",    badge: "bg-blue-50 text-blue-700 border-blue-200" },
  completed: { label: "مكتمل", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  pending:   { label: "معلّق", dot: "bg-amber-400",   badge: "bg-amber-50 text-amber-700 border-amber-200" },
  cancelled: { label: "ملغي",  dot: "bg-red-400",     badge: "bg-red-50 text-red-600 border-red-200" },
};

function TrialBookingsSection({ phone }: { phone?: string }) {
  const [bookings, setBookings] = useState<TrialBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    if (!phone) return;
    setLoading(true);
    fetch(`${API}/dashboard/trial-bookings-by-phone?phone=${encodeURIComponent(phone)}`)
      .then(r => r.json())
      .then(d => setBookings(Array.isArray(d) ? d : []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [phone]);

  const copyLink = (id: number, link: string) => {
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!phone) return null;

  return (
    <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-border/40 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center">
          <GraduationCap className="w-4 h-4 text-violet-600" />
        </div>
        <h3 className="font-semibold">الحصص التجريبية</h3>
        {!loading && bookings.length > 0 && (
          <span className="text-xs font-bold bg-violet-100 text-violet-700 rounded-full px-2.5 py-0.5">{bookings.length}</span>
        )}
      </div>
      <div className="p-6">
        {loading ? (
          <div className="flex items-center gap-3 text-muted-foreground text-sm py-4">
            <div className="w-5 h-5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
            جاري التحميل...
          </div>
        ) : bookings.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-8">لا توجد حصص تجريبية مرتبطة بهذا الرقم</p>
        ) : (
          <div className="space-y-3">
            {bookings.map(b => {
              const sc = STATUS_CFG[b.status] ?? STATUS_CFG.pending;
              return (
                <div key={b.id} className="border border-border/60 rounded-xl p-4 space-y-3 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{b.name}</span>
                      {b.subject && <span className="text-xs text-muted-foreground">· {b.subject}</span>}
                      {b.grade && <span className="text-xs text-muted-foreground">· {GRADE_LABELS[b.grade] ?? b.grade}</span>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[11px] font-semibold border rounded-full px-2.5 py-0.5 ${sc.cls}`}>{sc.label}</span>
                      {b.booking_type === "online"
                        ? <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 rounded-full px-2.5 py-0.5 flex items-center gap-1"><Video className="w-3 h-3"/>أونلاين</span>
                        : <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full px-2.5 py-0.5 flex items-center gap-1"><MapPin className="w-3 h-3"/>حضوري</span>
                      }
                    </div>
                  </div>
                  {b.tutor_name && (
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="text-muted-foreground">المدرس:</span>
                      <span className="font-semibold text-primary">{b.tutor_name}</span>
                      {b.tutor_status === "accepted" && <span className="flex items-center gap-1 text-emerald-600"><CheckCircle className="w-3 h-3"/>وافق</span>}
                      {b.tutor_status === "rejected" && <span className="flex items-center gap-1 text-red-600"><XCircle className="w-3 h-3"/>رفض{b.tutor_rejection_note && ` · ${b.tutor_rejection_note}`}</span>}
                      {(!b.tutor_status || b.tutor_status === "pending") && <span className="flex items-center gap-1 text-amber-600"><Clock className="w-3 h-3"/>بانتظار الرد</span>}
                    </div>
                  )}
                  {b.scheduled_at && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5"/>
                      <span>موعد الحصة:</span>
                      <span className="font-semibold text-foreground">{new Date(b.scheduled_at).toLocaleString("ar-SA", { year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" })}</span>
                    </div>
                  )}
                  {b.booking_type === "in-person" && b.location && (
                    <a href={`https://maps.google.com/?q=${encodeURIComponent(b.location)}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 hover:bg-emerald-100 transition">
                      <Navigation className="w-3.5 h-3.5 shrink-0"/>
                      <span className="flex-1 truncate">{b.location}</span>
                      <ExternalLink className="w-3 h-3 shrink-0"/>
                    </a>
                  )}
                  {b.booking_type === "online" && b.meeting_link && (
                    <div className="flex items-center gap-2 text-xs bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                      <Link2 className="w-3.5 h-3.5 text-blue-600 shrink-0"/>
                      <a href={b.meeting_link} target="_blank" rel="noopener noreferrer" className="flex-1 truncate text-blue-700 font-semibold hover:underline">
                        {b.meeting_link.replace("https://", "")}
                      </a>
                      <button onClick={() => copyLink(b.id, b.meeting_link!)} className="p-1 rounded hover:bg-blue-200 transition">
                        {copiedId === b.id ? <Check className="w-3 h-3 text-emerald-600"/> : <Copy className="w-3 h-3 text-blue-500"/>}
                      </button>
                      <a href={b.meeting_link} target="_blank" rel="noopener noreferrer" className="p-1 rounded hover:bg-blue-200 transition">
                        <ExternalLink className="w-3 h-3 text-blue-500"/>
                      </a>
                    </div>
                  )}
                  {b.booking_type === "online" && !b.meeting_link && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
                      <Clock className="w-3.5 h-3.5"/>رابط الاجتماع لم يُحدَّد بعد
                    </div>
                  )}
                  {b.notes && (
                    <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2">
                      <span className="font-semibold">ملاحظات: </span>{b.notes}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">تاريخ الطلب: {format(new Date(b.created_at), "yyyy-MM-dd")}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function StudentDetails() {
  const params = useParams();
  const id = Number(params.id);
  const queryClient = useQueryClient();
  const { formatCurrency } = useSettings();
  const [statusPending, setStatusPending] = useState(false);

  const { data: student, isLoading } = useGetStudent(id, { query: { enabled: !!id, queryKey: getGetStudentQueryKey(id) } });
  const updateStatus = useUpdateStudentStatus();

  const handleToggleStatus = () => {
    if (!student) return;
    const newStatus = student.status === "active" ? "banned" : "active";
    setStatusPending(true);
    updateStatus.mutate({ id, data: { status: newStatus } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStudentQueryKey(id) });
        setStatusPending(false);
      },
      onError: () => setStatusPending(false),
    });
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-5">
          <Skeleton className="h-52 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </AdminLayout>
    );
  }

  if (!student) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border/60">
          <User className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">الطالب غير موجود</p>
          <Link href="/students" className="mt-4 text-sm text-primary hover:underline flex items-center gap-1.5">
            <ArrowRight className="w-4 h-4" />العودة إلى الطلاب
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const isActive = student.status === "active";

  return (
    <AdminLayout>
      <div className="space-y-5 pb-6">

        {/* ── Breadcrumb ── */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/students" className="hover:text-foreground transition-colors">الطلاب</Link>
          <ArrowRight className="w-3.5 h-3.5 rotate-180" />
          <span className="text-foreground font-medium">{student.name}</span>
        </div>

        {/* ── Hero Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-cyan-950 to-slate-900 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 left-12 w-52 h-52 rounded-full bg-teal-500/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />

          <div className="relative p-6 flex items-start gap-6">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-2xl ring-4 ring-white/10 overflow-hidden">
                <Avatar className="w-full h-full rounded-2xl">
                  <AvatarImage src={student.avatarUrl || ""} alt={student.name} />
                  <AvatarFallback className="rounded-2xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white text-3xl font-bold">
                    {student.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </div>
              <span className={cn("absolute -bottom-1 -left-1 w-5 h-5 rounded-full border-2 border-slate-900",
                isActive ? "bg-emerald-400" : "bg-red-400")} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-2xl font-bold">{student.name}</h1>
                    <span className={cn("text-[11px] font-bold rounded-full border px-2.5 py-0.5",
                      isActive ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300" : "border-red-400/40 bg-red-500/15 text-red-300")}>
                      {isActive ? "نشط" : "محظور"}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-white/55 text-sm flex-wrap mt-1">
                    <span className="flex items-center gap-1.5" dir="ltr"><Mail className="w-3.5 h-3.5" />{student.email}</span>
                    {student.phone && <span className="flex items-center gap-1.5" dir="ltr"><Phone className="w-3.5 h-3.5" />{student.phone}</span>}
                    <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />انضم {format(new Date(student.createdAt), "yyyy-MM-dd")}</span>
                  </div>
                </div>

                {/* Action */}
                <button
                  onClick={handleToggleStatus}
                  disabled={statusPending}
                  className={cn("flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition-all shrink-0",
                    isActive
                      ? "bg-red-500/15 border-red-400/30 text-red-300 hover:bg-red-500/25"
                      : "bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25"
                  )}>
                  {isActive ? <ShieldAlert className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                  {statusPending ? "جارٍ..." : isActive ? "حظر الحساب" : "تفعيل الحساب"}
                </button>
              </div>

              {/* Quick KPIs */}
              <div className="mt-5 grid grid-cols-3 gap-3">
                {[
                  { icon: CalendarDays, label: "إجمالي الحجوزات", val: String(student.totalBookings) },
                  { icon: DollarSign, label: "إجمالي المدفوعات", val: formatCurrency(student.totalPaid ?? 0) },
                  { icon: BookOpen, label: "الحجوزات الأخيرة", val: String(student.recentBookings?.length ?? 0) },
                ].map(k => (
                  <div key={k.label} className="rounded-xl bg-white/5 border border-white/10 px-4 py-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 mb-2">
                      <k.icon className="w-3.5 h-3.5 text-white/70" />
                    </div>
                    <p className="text-lg font-bold leading-none">{k.val}</p>
                    <p className="text-white/40 text-[11px] mt-0.5">{k.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Contact Card ── */}
        <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border/40 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-100 flex items-center justify-center">
              <User className="w-4 h-4 text-cyan-600" />
            </div>
            <h3 className="font-semibold">معلومات الحساب</h3>
          </div>
          <div className="p-6 grid sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 rounded-xl bg-muted/30 px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-cyan-50 border border-cyan-100 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-cyan-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground mb-0.5">البريد الإلكتروني</p>
                <p className="text-sm font-medium truncate" dir="ltr">{student.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-muted/30 px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground mb-0.5">رقم الهاتف</p>
                <p className="text-sm font-medium" dir="ltr">{student.phone || "—"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-muted/30 px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 text-violet-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground mb-0.5">تاريخ الانضمام</p>
                <p className="text-sm font-medium">{format(new Date(student.createdAt), "yyyy-MM-dd")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Recent Bookings ── */}
        <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-border/40 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
              <CalendarDays className="w-4 h-4 text-blue-600" />
            </div>
            <h3 className="font-semibold">أحدث الحجوزات</h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="text-xs">المدرس</TableHead>
                  <TableHead className="text-xs">المادة</TableHead>
                  <TableHead className="text-xs">التاريخ</TableHead>
                  <TableHead className="text-xs">السعر</TableHead>
                  <TableHead className="text-xs">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {student.recentBookings && student.recentBookings.length > 0 ? (
                  student.recentBookings.map(booking => {
                    const statusCfg = BOOKING_STATUS[booking.status] ?? { label: booking.status, dot: "bg-muted", badge: "bg-muted text-muted-foreground border-border" };
                    return (
                      <TableRow key={booking.id} className="hover:bg-muted/20">
                        <TableCell className="font-medium text-sm">{booking.tutorName}</TableCell>
                        <TableCell className="text-sm">{booking.subject}</TableCell>
                        <TableCell className="text-xs text-muted-foreground" dir="ltr">
                          {(() => {
                            try { const d = new Date(booking.date); return isNaN(d.getTime()) ? "—" : format(d, "yyyy-MM-dd HH:mm"); }
                            catch { return "—"; }
                          })()}
                        </TableCell>
                        <TableCell className="text-sm font-semibold">{formatCurrency(booking.price)}</TableCell>
                        <TableCell>
                          <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold border rounded-full px-2.5 py-0.5", statusCfg.badge)}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", statusCfg.dot)} />
                            {statusCfg.label}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-10 text-muted-foreground text-sm">لا توجد حجوزات سابقة</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* ── Trial Bookings ── */}
        <TrialBookingsSection phone={student.phone || undefined} />

      </div>
    </AdminLayout>
  );
}
