import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetTutor, useGetTutorEarnings, useUpdateTutorStatus, useDeleteTutor, useUpdateTutor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  ArrowRight, Star, DollarSign, CalendarCheck, CheckCircle2, XCircle,
  Trash2, Edit, Percent, TrendingUp, GraduationCap, Mail, Phone,
  Wifi, MapPin, Clock, BookOpen, Award, MessageCircle, Briefcase,
  ShieldCheck, AlertTriangle
} from "lucide-react";
import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/SettingsContext";

const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string; dot: string }> = {
    active:   { label: "مفعّل",        cls: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
    pending:  { label: "قيد المراجعة", cls: "bg-amber-50 text-amber-700 border-amber-200",       dot: "bg-amber-400" },
    rejected: { label: "مرفوض",        cls: "bg-red-50 text-red-600 border-red-200",             dot: "bg-red-400" },
  };
  const s = map[status] ?? { label: status, cls: "bg-gray-50 text-gray-600 border-gray-200", dot: "bg-gray-400" };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold", s.cls)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

export default function TutorDetail() {
  const params = useParams() as { id: string };
  const id = parseInt(params.id, 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { formatCurrency } = useSettings();

  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; action: "approve" | "reject" | "delete" }>({ open: false, action: "approve" });
  const [editDialog, setEditDialog] = useState(false);
  const [editForm, setEditForm] = useState<Record<string, string | boolean>>({});
  const [editError, setEditError] = useState("");
  const [financialEdit, setFinancialEdit] = useState(false);
  const [financialForm, setFinancialForm] = useState({ sessionPrice: "", commissionRate: "" });
  const [financialError, setFinancialError] = useState("");

  const { data: tutor, isLoading } = useGetTutor(id);
  const { data: earnings, isLoading: earningsLoading } = useGetTutorEarnings(id);
  const updateStatus = useUpdateTutorStatus();
  const deleteTutor = useDeleteTutor();
  const updateTutor = useUpdateTutor();

  function handleAction() {
    if (confirmDialog.action === "delete") {
      deleteTutor.mutate({ id }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/tutors"] }); setLocation("/tutors"); }
      });
    } else {
      const status = confirmDialog.action === "approve" ? "active" : "rejected";
      updateStatus.mutate({ id, data: { status } }, {
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/tutors/${id}`] }); setConfirmDialog({ ...confirmDialog, open: false }); }
      });
    }
  }

  function openEditDialog() {
    if (!tutor) return;
    setEditForm({
      name: tutor.name, phone: tutor.phone ?? "", subject: tutor.subject,
      bio: tutor.bio ?? "", hourlyRate: String(tutor.hourlyRate),
      qualifications: tutor.qualifications ?? "",
      experience: tutor.experience != null ? String(tutor.experience) : "",
      availableOnline: tutor.availableOnline, availableInPerson: tutor.availableInPerson,
    });
    setEditError(""); setEditDialog(true);
  }

  function handleEditChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    if (type === "checkbox") setEditForm(p => ({ ...p, [name]: (e.target as HTMLInputElement).checked }));
    else setEditForm(p => ({ ...p, [name]: value }));
  }

  function handleEditSubmit() {
    setEditError("");
    if (!editForm.name || !editForm.subject || !editForm.hourlyRate) { setEditError("يرجى تعبئة الحقول المطلوبة."); return; }
    updateTutor.mutate({
      id, data: {
        name: String(editForm.name), phone: editForm.phone ? String(editForm.phone) : null,
        subject: String(editForm.subject), bio: editForm.bio ? String(editForm.bio) : null,
        hourlyRate: parseFloat(String(editForm.hourlyRate)),
        qualifications: editForm.qualifications ? String(editForm.qualifications) : null,
        experience: editForm.experience ? parseInt(String(editForm.experience)) : null,
        availableOnline: Boolean(editForm.availableOnline), availableInPerson: Boolean(editForm.availableInPerson),
      },
    }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: [`/api/tutors/${id}`] }); setEditDialog(false); },
      onError: (err: unknown) => setEditError(err instanceof Error ? err.message : "حدث خطأ."),
    });
  }

  function openFinancialEdit() {
    if (!tutor) return;
    setFinancialForm({ sessionPrice: tutor.sessionPrice != null ? String(tutor.sessionPrice) : "", commissionRate: String(tutor.commissionRate) });
    setFinancialError(""); setFinancialEdit(true);
  }

  function handleFinancialSubmit() {
    setFinancialError("");
    updateTutor.mutate({
      id, data: {
        sessionPrice: financialForm.sessionPrice ? parseFloat(financialForm.sessionPrice) : null,
        commissionRate: financialForm.commissionRate ? parseFloat(financialForm.commissionRate) : 20,
      },
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/tutors/${id}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/tutors/${id}/earnings`] });
        setFinancialEdit(false);
      },
      onError: (err: unknown) => setFinancialError(err instanceof Error ? err.message : "حدث خطأ."),
    });
  }

  /* ── Loading ── */
  if (isLoading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-2xl" />
          <div className="grid lg:grid-cols-3 gap-6">
            <Skeleton className="h-80 rounded-2xl" />
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-3 gap-4"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-24 rounded-2xl" /></div>
              <Skeleton className="h-48 rounded-2xl" />
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!tutor) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
            <GraduationCap className="w-7 h-7 text-muted-foreground/40" />
          </div>
          <p className="text-muted-foreground font-medium">المدرس غير موجود</p>
          <Button variant="outline" className="rounded-xl" onClick={() => setLocation("/tutors")}>العودة للقائمة</Button>
        </div>
      </AdminLayout>
    );
  }

  const tutorNet = (tutor.sessionPrice ?? tutor.hourlyRate) * (1 - tutor.commissionRate / 100);
  const ratingRounded = Math.round(tutor.rating);

  return (
    <AdminLayout>
      <div className="space-y-6 pb-6">

        {/* ── Hero Profile Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-indigo-950 to-slate-900 shadow-2xl">
          <div className="pointer-events-none absolute -top-20 -right-10 w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-20 w-56 h-56 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }}
          />

          {/* top nav */}
          <div className="relative flex items-center justify-between px-6 pt-5">
            <button
              onClick={() => setLocation("/tutors")}
              className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm"
            >
              <ArrowRight className="w-4 h-4" />
              إدارة المدرسين
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={openEditDialog}
                className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 px-4 py-2 text-sm font-medium text-white transition-all"
              >
                <Edit className="w-3.5 h-3.5" />
                تعديل
              </button>
              <button
                onClick={() => setConfirmDialog({ open: true, action: "delete" })}
                className="flex items-center gap-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/20 px-4 py-2 text-sm font-medium text-red-300 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                حذف
              </button>
            </div>
          </div>

          {/* Profile info */}
          <div className="relative flex items-end gap-6 px-6 pb-6 pt-4">
            <div className="relative shrink-0">
              <Avatar className="h-20 w-20 rounded-2xl ring-4 ring-white/10 shadow-xl">
                <AvatarImage src={tutor.avatarUrl || ""} alt={tutor.name} />
                <AvatarFallback className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-2xl font-bold">
                  {tutor.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className={cn(
                "absolute -bottom-1 -left-1 w-4 h-4 rounded-full border-2 border-slate-900",
                tutor.status === "active" ? "bg-emerald-500" : tutor.status === "pending" ? "bg-amber-400" : "bg-red-400"
              )} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-white truncate">{tutor.name}</h1>
                <StatusPill status={tutor.status} />
              </div>
              <div className="flex items-center gap-4 text-sm text-white/55">
                <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" />{tutor.subject}</span>
                {tutor.experience && <span className="flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" />{tutor.experience} سنوات خبرة</span>}
                <span className="flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  {tutor.rating} / 5
                </span>
              </div>
              {/* Stars visual */}
              <div className="flex items-center gap-1 mt-2">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={cn("w-4 h-4", i < ratingRounded ? "text-amber-400 fill-amber-400" : "text-white/15")} />
                ))}
              </div>
            </div>

            {/* Action buttons for pending */}
            {tutor.status === "pending" && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setConfirmDialog({ open: true, action: "approve" })}
                  className="flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  قبول المدرس
                </button>
                <button
                  onClick={() => setConfirmDialog({ open: true, action: "reject" })}
                  className="flex items-center gap-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/25 px-4 py-2.5 text-sm font-semibold text-red-300 transition-all"
                >
                  <XCircle className="w-4 h-4" />
                  رفض
                </button>
              </div>
            )}
            {tutor.status === "active" && (
              <button
                onClick={() => setConfirmDialog({ open: true, action: "reject" })}
                className="flex items-center gap-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/20 px-4 py-2.5 text-sm font-semibold text-amber-300 transition-all"
              >
                <XCircle className="w-4 h-4" />
                تعليق الحساب
              </button>
            )}
          </div>
        </div>

        {/* ── Main Grid ── */}
        <div className="grid lg:grid-cols-3 gap-6">

          {/* ── Left: Profile Details ── */}
          <div className="space-y-4">

            {/* Contact info */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-border/40">
                <h3 className="font-semibold text-sm">معلومات الاتصال</h3>
              </div>
              <div className="p-5 space-y-3">
                <InfoRow icon={<Mail className="w-4 h-4 text-indigo-500" />} label="البريد الإلكتروني" value={tutor.email} mono />
                {tutor.phone && <InfoRow icon={<Phone className="w-4 h-4 text-emerald-500" />} label="الهاتف" value={tutor.phone} />}
                <InfoRow icon={<CalendarCheck className="w-4 h-4 text-violet-500" />} label="تاريخ التسجيل" value={new Date(tutor.createdAt).toLocaleDateString('ar-SA')} />
                <InfoRow icon={<Award className="w-4 h-4 text-amber-500" />} label="إجمالي الحجوزات" value={`${tutor.totalBookings} حجز`} />
              </div>
            </div>

            {/* Availability */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-border/40">
                <h3 className="font-semibold text-sm">طريقة التدريس</h3>
              </div>
              <div className="p-5 flex gap-3">
                <div className={cn(
                  "flex-1 flex flex-col items-center gap-2 rounded-xl border py-4 transition-all",
                  tutor.availableOnline ? "bg-sky-50 border-sky-200" : "bg-muted/30 border-border/40 opacity-50"
                )}>
                  <Wifi className={cn("w-5 h-5", tutor.availableOnline ? "text-sky-600" : "text-muted-foreground")} />
                  <span className={cn("text-xs font-medium", tutor.availableOnline ? "text-sky-700" : "text-muted-foreground")}>أونلاين</span>
                </div>
                <div className={cn(
                  "flex-1 flex flex-col items-center gap-2 rounded-xl border py-4 transition-all",
                  tutor.availableInPerson ? "bg-violet-50 border-violet-200" : "bg-muted/30 border-border/40 opacity-50"
                )}>
                  <MapPin className={cn("w-5 h-5", tutor.availableInPerson ? "text-violet-600" : "text-muted-foreground")} />
                  <span className={cn("text-xs font-medium", tutor.availableInPerson ? "text-violet-700" : "text-muted-foreground")}>حضوري</span>
                </div>
              </div>
            </div>

            {/* Bio */}
            {tutor.bio && (
              <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-border/40">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><MessageCircle className="w-4 h-4 text-muted-foreground" />النبذة التعريفية</h3>
                </div>
                <p className="px-5 py-4 text-sm text-muted-foreground leading-relaxed">{tutor.bio}</p>
              </div>
            )}

            {/* Qualifications */}
            {tutor.qualifications && (
              <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-border/40">
                  <h3 className="font-semibold text-sm flex items-center gap-2"><GraduationCap className="w-4 h-4 text-muted-foreground" />المؤهلات</h3>
                </div>
                <p className="px-5 py-4 text-sm text-muted-foreground leading-relaxed">{tutor.qualifications}</p>
              </div>
            )}
          </div>

          {/* ── Right: Stats + Financial + Schedule + Reviews ── */}
          <div className="lg:col-span-2 space-y-5">

            {/* KPI stats */}
            <div className="grid grid-cols-3 gap-4">
              {[
                {
                  label: "إجمالي الحجوزات",
                  value: tutor.totalBookings,
                  icon: CalendarCheck,
                  iconCls: "text-blue-600",
                  bgCls: "bg-blue-50 border-blue-100",
                  suffix: "حجز",
                },
                {
                  label: "الأرباح الكلية",
                  value: earningsLoading ? null : formatCurrency(earnings?.total ?? 0),
                  icon: DollarSign,
                  iconCls: "text-emerald-600",
                  bgCls: "bg-emerald-50 border-emerald-100",
                  isFormatted: true,
                },
                {
                  label: "أرباح هذا الشهر",
                  value: earningsLoading ? null : formatCurrency(earnings?.thisMonth ?? 0),
                  icon: TrendingUp,
                  iconCls: "text-violet-600",
                  bgCls: "bg-violet-50 border-violet-100",
                  isFormatted: true,
                },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-card border border-border/60 shadow-sm p-5 flex flex-col gap-3">
                  <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center", s.bgCls)}>
                    <s.icon className={cn("w-5 h-5", s.iconCls)} />
                  </div>
                  {s.value === null ? (
                    <Skeleton className="h-7 w-20" />
                  ) : (
                    <p className="text-xl font-bold">{s.isFormatted ? s.value : `${s.value} ${s.suffix ?? ""}`}</p>
                  )}
                  <p className="text-xs text-muted-foreground -mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Financial Settings */}
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center">
                    <Percent className="w-3.5 h-3.5 text-orange-600" />
                  </div>
                  الإعدادات المالية
                </h3>
                {!financialEdit && (
                  <button
                    onClick={openFinancialEdit}
                    className="flex items-center gap-1.5 rounded-xl bg-muted/60 hover:bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-all"
                  >
                    <Edit className="w-3 h-3" />
                    تعديل
                  </button>
                )}
              </div>
              <div className="p-6">
                {financialEdit ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-sm">سعر الحصة</Label>
                        <Input type="number" min="0" className="rounded-xl" value={financialForm.sessionPrice}
                          onChange={(e) => setFinancialForm(p => ({ ...p, sessionPrice: e.target.value }))}
                          placeholder="اتركه فارغاً لاستخدام سعر الساعة" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-sm">نسبة العمولة (%)</Label>
                        <Input type="number" min="0" max="100" className="rounded-xl" value={financialForm.commissionRate}
                          onChange={(e) => setFinancialForm(p => ({ ...p, commissionRate: e.target.value }))} />
                      </div>
                    </div>
                    {financialError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2">{financialError}</p>}
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-xl" onClick={handleFinancialSubmit} disabled={updateTutor.isPending}>
                        {updateTutor.isPending ? "جاري الحفظ..." : "حفظ التغييرات"}
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setFinancialEdit(false)}>إلغاء</Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4">
                    <FinancialStat label="سعر الحصة" value={formatCurrency(tutor.sessionPrice ?? tutor.hourlyRate)} sub={tutor.sessionPrice == null ? "(سعر الساعة)" : undefined} cls="text-foreground" />
                    <FinancialStat label="نسبة العمولة" value={`${tutor.commissionRate}%`} cls="text-orange-600" />
                    <FinancialStat label="صافي المدرس" value={formatCurrency(tutorNet)} sub="بعد خصم العمولة" cls="text-emerald-600" highlight />
                  </div>
                )}
              </div>
            </div>

            {/* Schedule */}
            {tutor.schedule.length > 0 && (
              <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-border/40">
                  <h3 className="font-semibold flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    جدول الحصص
                  </h3>
                </div>
                <div className="p-4 grid gap-2">
                  {tutor.schedule.map((slot) => (
                    <div key={slot.id} className={cn(
                      "flex items-center justify-between rounded-xl px-4 py-3",
                      slot.isAvailable ? "bg-emerald-50 border border-emerald-100" : "bg-muted/30 border border-border/40 opacity-60"
                    )}>
                      <span className="font-medium text-sm">{dayNames[slot.dayOfWeek]}</span>
                      <span className="text-sm text-muted-foreground">{slot.startTime} — {slot.endTime}</span>
                      <span className={cn(
                        "text-[11px] font-semibold rounded-full px-2.5 py-0.5",
                        slot.isAvailable ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
                      )}>
                        {slot.isAvailable ? "متاح" : "غير متاح"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews */}
            {tutor.reviews.length > 0 && (
              <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center">
                      <Star className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    آراء الطلاب
                  </h3>
                  <span className="text-xs font-semibold bg-muted px-2.5 py-1 rounded-full text-muted-foreground">{tutor.reviews.length} تقييم</span>
                </div>
                <div className="divide-y divide-border/40">
                  {tutor.reviews.map((review) => (
                    <div key={review.id} className="px-6 py-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {review.studentName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-sm">{review.studentName}</p>
                            <div className="flex items-center gap-0.5 mt-0.5">
                              {Array.from({ length: 5 }, (_, i) => (
                                <Star key={i} className={cn("w-3 h-3", i < review.rating ? "text-amber-400 fill-amber-400" : "text-gray-200")} />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString('ar-SA')}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed mr-11">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Confirm Dialog ── */}
      <Dialog open={confirmDialog.open} onOpenChange={(o) => setConfirmDialog({ ...confirmDialog, open: o })}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader>
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center mb-3",
              confirmDialog.action === "approve" ? "bg-emerald-50" : "bg-red-50"
            )}>
              {confirmDialog.action === "approve"
                ? <ShieldCheck className="w-6 h-6 text-emerald-600" />
                : <AlertTriangle className="w-6 h-6 text-red-500" />}
            </div>
            <DialogTitle className="text-lg">
              {confirmDialog.action === "approve" ? "قبول المدرس" : confirmDialog.action === "reject" ? "رفض / تعليق" : "حذف المدرس"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {confirmDialog.action === "approve" && "هل تريد قبول هذا المدرس وتفعيل حسابه على المنصة؟"}
            {confirmDialog.action === "reject" && "هل تريد رفض / تعليق هذا المدرس؟ يمكنك إعادة تفعيله لاحقاً."}
            {confirmDialog.action === "delete" && "هل أنت متأكد من حذف هذا المدرس نهائياً؟ لا يمكن التراجع عن هذا الإجراء."}
          </p>
          <DialogFooter className="gap-2 mt-1">
            <Button variant="outline" className="rounded-xl" onClick={() => setConfirmDialog({ ...confirmDialog, open: false })}>إلغاء</Button>
            <Button
              className={cn("rounded-xl", confirmDialog.action === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700")}
              onClick={handleAction}
              disabled={updateStatus.isPending || deleteTutor.isPending}
            >
              {confirmDialog.action === "approve" ? "قبول" : confirmDialog.action === "reject" ? "تعليق" : "حذف نهائياً"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ── */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">تعديل بيانات المدرس</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            {[
              { label: "الاسم الكامل *", name: "name", type: "text" },
              { label: "رقم الهاتف", name: "phone", type: "text", placeholder: "+966..." },
              { label: "المادة / التخصص *", name: "subject", type: "text" },
              { label: "سعر الساعة *", name: "hourlyRate", type: "number" },
              { label: "سنوات الخبرة", name: "experience", type: "number" },
            ].map(f => (
              <div key={f.name} className="space-y-1.5">
                <Label className="text-sm font-medium">{f.label}</Label>
                <Input name={f.name} type={f.type} value={String(editForm[f.name] ?? "")}
                  onChange={handleEditChange} placeholder={f.placeholder} className="rounded-xl" />
              </div>
            ))}
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-sm font-medium">النبذة التعريفية</Label>
              <Input name="bio" value={String(editForm.bio ?? "")} onChange={handleEditChange} className="rounded-xl" />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-sm font-medium">المؤهلات</Label>
              <Input name="qualifications" value={String(editForm.qualifications ?? "")} onChange={handleEditChange} className="rounded-xl" />
            </div>
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-4 py-3">
              <input type="checkbox" id="edit-online" name="availableOnline" checked={Boolean(editForm.availableOnline)} onChange={handleEditChange} className="h-4 w-4 accent-primary" />
              <Label htmlFor="edit-online" className="cursor-pointer">متاح أونلاين</Label>
            </div>
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-4 py-3">
              <input type="checkbox" id="edit-inperson" name="availableInPerson" checked={Boolean(editForm.availableInPerson)} onChange={handleEditChange} className="h-4 w-4 accent-primary" />
              <Label htmlFor="edit-inperson" className="cursor-pointer">متاح حضورياً</Label>
            </div>
          </div>
          {editError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 mt-1">{editError}</p>}
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setEditDialog(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleEditSubmit} disabled={updateTutor.isPending}>
              {updateTutor.isPending ? "جاري الحفظ..." : "حفظ التغييرات"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

/* ── Helper components ── */
function InfoRow({ icon, label, value, mono }: { icon: React.ReactNode; label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-muted/60 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className={cn("text-sm font-medium truncate", mono && "font-mono text-xs")}>{value}</p>
      </div>
    </div>
  );
}

function FinancialStat({ label, value, sub, cls, highlight }: { label: string; value: string; sub?: string; cls?: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-xl p-4 text-center border", highlight ? "bg-emerald-50 border-emerald-100" : "bg-muted/30 border-border/40")}>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className={cn("text-lg font-bold", cls)}>{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}
