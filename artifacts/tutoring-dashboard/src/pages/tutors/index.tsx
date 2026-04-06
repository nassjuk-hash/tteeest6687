import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListTutors, useCreateTutor } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Eye, Plus, GraduationCap, Users, Clock, XCircle,
  Search, CheckCircle2, Star, BookOpen,
  Wifi, MapPin, TrendingUp, UserCheck
} from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/SettingsContext";

const DEFAULT_FORM = {
  name: "", email: "", phone: "", subject: "", bio: "",
  hourlyRate: "", sessionPrice: "", commissionRate: "20",
  qualifications: "", experience: "",
  availableOnline: true, availableInPerson: false,
};

type StatusFilter = "all" | "active" | "pending" | "rejected";

const STATUS_TABS: { key: StatusFilter; label: string; color: string }[] = [
  { key: "all",      label: "الكل",           color: "" },
  { key: "active",   label: "مفعّل",          color: "text-emerald-600" },
  { key: "pending",  label: "قيد المراجعة",   color: "text-amber-600" },
  { key: "rejected", label: "مرفوض",          color: "text-red-500" },
];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    active:   { label: "مفعّل",        cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    pending:  { label: "قيد المراجعة", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    rejected: { label: "مرفوض",        cls: "bg-red-50 text-red-600 border-red-200" },
  };
  const s = map[status] ?? { label: status, cls: "bg-gray-50 text-gray-600 border-gray-200" };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", s.cls)}>
      {s.label}
    </span>
  );
}

export default function Tutors() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { formatCurrency } = useSettings();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading } = useListTutors({
    page, limit: 12,
    search: debouncedSearch || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const createTutor = useCreateTutor();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [formError, setFormError] = useState("");

  const totalTutors = data?.total ?? 0;
  const activeTutors = data?.tutors?.filter(t => t.status === "active").length ?? 0;
  const pendingTutors = data?.tutors?.filter(t => t.status === "pending").length ?? 0;

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      setForm(p => ({ ...p, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setForm(p => ({ ...p, [name]: value }));
    }
  }

  function handleSubmit() {
    setFormError("");
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.hourlyRate) {
      setFormError("يرجى تعبئة الحقول المطلوبة: الاسم، البريد الإلكتروني، المادة، سعر الساعة.");
      return;
    }
    createTutor.mutate({
      name: form.name.trim(), email: form.email.trim(),
      phone: form.phone.trim() || null, subject: form.subject.trim(),
      bio: form.bio.trim() || null, hourlyRate: parseFloat(form.hourlyRate),
      sessionPrice: form.sessionPrice ? parseFloat(form.sessionPrice) : null,
      commissionRate: form.commissionRate ? parseFloat(form.commissionRate) : 20,
      qualifications: form.qualifications.trim() || null,
      experience: form.experience ? parseInt(form.experience) : null,
      availableOnline: form.availableOnline, availableInPerson: form.availableInPerson,
    }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/tutors"] }); setShowCreateDialog(false); },
      onError: (err: unknown) => setFormError(err instanceof Error ? err.message : "حدث خطأ."),
    });
  }

  async function updateStatus(id: number, status: string) {
    await fetch(`/api/tutors/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ["/api/tutors"] });
  }

  function handleApprove(id: number) { updateStatus(id, "active"); }
  function handleReject(id: number)  { updateStatus(id, "rejected"); }

  return (
    <AdminLayout>
      <div className="space-y-6 pb-4">

        {/* ── Header ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-violet-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.5) 1px,transparent 1px)", backgroundSize: "32px 32px" }}
          />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/25 border border-violet-400/30">
                  <GraduationCap className="w-4.5 h-4.5 text-violet-300" />
                </div>
                <span className="text-violet-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">إدارة المدرسين</h1>
              <p className="text-white/45 text-sm mt-1">عرض وإدارة حسابات المدرسين المسجلين</p>
            </div>
            <button
              onClick={() => { setForm({ ...DEFAULT_FORM }); setFormError(""); setShowCreateDialog(true); }}
              className="flex items-center gap-2 rounded-xl bg-white text-slate-900 hover:bg-white/90 transition-all px-4 py-2.5 text-sm font-semibold shadow-lg shrink-0"
            >
              <Plus className="h-4 w-4" />
              إضافة مدرس
            </button>
          </div>

          {/* Quick stats */}
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "إجمالي المدرسين", val: data?.total, icon: Users, accent: "border-violet-500/40" },
              { label: "المدرسين النشطين", val: data?.tutors?.filter(t => t.status === "active").length, icon: UserCheck, accent: "border-emerald-500/40" },
              { label: "بانتظار الموافقة", val: data?.tutors?.filter(t => t.status === "pending").length, icon: Clock, accent: "border-amber-500/40" },
            ].map((s) => (
              <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                  <s.icon className="w-4 h-4 text-white/70" />
                </div>
                <div>
                  {isLoading ? <div className="h-5 w-8 bg-white/15 rounded animate-pulse mb-0.5" /> : <p className="text-lg font-bold leading-none">{s.val ?? "—"}</p>}
                  <p className="text-white/45 text-[11px] mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Filter Bar ── */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالاسم أو البريد أو المادة..."
              className="pr-9 rounded-xl border-border/60 bg-card"
              value={searchInput}
              onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
            />
          </div>
          <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1">
            {STATUS_TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => { setStatusFilter(tab.key); setPage(1); }}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200",
                  statusFilter === tab.key
                    ? "bg-card shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Cards Grid ── */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-card border border-border/60 p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-px w-full" />
                <div className="grid grid-cols-3 gap-2">
                  <Skeleton className="h-12 rounded-xl" />
                  <Skeleton className="h-12 rounded-xl" />
                  <Skeleton className="h-12 rounded-xl" />
                </div>
                <Skeleton className="h-8 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : !data?.tutors?.length ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border/60 bg-muted/20">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <GraduationCap className="w-7 h-7 text-muted-foreground/40" />
            </div>
            <p className="font-semibold text-muted-foreground">لا يوجد مدرسون</p>
            <p className="text-sm text-muted-foreground/60 mt-1">جرّب تغيير كلمة البحث أو الفلتر</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.tutors.map((tutor) => (
              <TutorCard
                key={tutor.id}
                tutor={tutor}
                onView={() => setLocation(`/tutors/${tutor.id}`)}
                onApprove={() => handleApprove(tutor.id)}
                onReject={() => handleReject(tutor.id)}
                formatCurrency={formatCurrency}
              />
            ))}
          </div>
        )}

        {/* ── Pagination ── */}
        {data && data.total > 12 && (
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" className="rounded-xl" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              السابق
            </Button>
            <span className="text-sm text-muted-foreground px-3">
              صفحة {page} من {Math.ceil(data.total / 12)}
            </span>
            <Button variant="outline" size="sm" className="rounded-xl" disabled={page * 12 >= data.total} onClick={() => setPage(p => p + 1)}>
              التالي
            </Button>
          </div>
        )}
      </div>

      {/* ── Create Dialog ── */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">إضافة مدرس جديد</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            {[
              { label: "الاسم الكامل *", name: "name", placeholder: "اسم المدرس", type: "text" },
              { label: "البريد الإلكتروني *", name: "email", placeholder: "example@email.com", type: "email" },
              { label: "رقم الهاتف", name: "phone", placeholder: "+966...", type: "text" },
              { label: "المادة / التخصص *", name: "subject", placeholder: "الرياضيات", type: "text" },
              { label: "سعر الساعة *", name: "hourlyRate", placeholder: "150", type: "number" },
              { label: "سعر الحصة", name: "sessionPrice", placeholder: "اختياري", type: "number" },
              { label: "نسبة العمولة (%)", name: "commissionRate", placeholder: "20", type: "number" },
              { label: "سنوات الخبرة", name: "experience", placeholder: "5", type: "number" },
            ].map(f => (
              <div key={f.name} className="space-y-1.5">
                <Label className="text-sm font-medium">{f.label}</Label>
                <Input name={f.name} type={f.type} value={(form as Record<string, string>)[f.name]} onChange={handleChange} placeholder={f.placeholder} className="rounded-xl" />
              </div>
            ))}
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-sm font-medium">النبذة التعريفية</Label>
              <Input name="bio" value={form.bio} onChange={handleChange} placeholder="وصف مختصر عن المدرس..." className="rounded-xl" />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-sm font-medium">المؤهلات</Label>
              <Input name="qualifications" value={form.qualifications} onChange={handleChange} placeholder="بكالوريوس رياضيات..." className="rounded-xl" />
            </div>
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-4 py-3">
              <input type="checkbox" id="availableOnline" name="availableOnline" checked={form.availableOnline} onChange={handleChange} className="h-4 w-4 accent-primary" />
              <Label htmlFor="availableOnline" className="cursor-pointer">متاح أونلاين</Label>
            </div>
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-4 py-3">
              <input type="checkbox" id="availableInPerson" name="availableInPerson" checked={form.availableInPerson} onChange={handleChange} className="h-4 w-4 accent-primary" />
              <Label htmlFor="availableInPerson" className="cursor-pointer">متاح حضورياً</Label>
            </div>
          </div>
          {formError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 mt-1">{formError}</p>
          )}
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setShowCreateDialog(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleSubmit} disabled={createTutor.isPending}>
              {createTutor.isPending ? "جاري الإضافة..." : "إضافة المدرس"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

interface TutorCardProps {
  tutor: {
    id: number; name: string; email: string; subject: string;
    avatarUrl?: string | null; rating: number; totalBookings: number;
    commissionRate: number; status: string;
    availableOnline?: boolean; availableInPerson?: boolean;
    hourlyRate?: number; phone?: string | null;
  };
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  formatCurrency: (n: number) => string;
}

function TutorCard({ tutor, onView, onApprove, onReject, formatCurrency }: TutorCardProps) {
  const isActive = tutor.status === "active";
  const isPending = tutor.status === "pending";

  return (
    <div className="group rounded-2xl bg-card border border-border/60 shadow-sm hover:shadow-md hover:border-border transition-all duration-200 overflow-hidden flex flex-col">
      {/* Card top */}
      <div className="p-5 flex items-start gap-3">
        <div className="relative shrink-0">
          <Avatar className="h-12 w-12 rounded-xl ring-2 ring-border/40">
            <AvatarImage src={tutor.avatarUrl || ""} alt={tutor.name} />
            <AvatarFallback className="rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold text-sm">
              {tutor.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <span className={cn(
            "absolute -bottom-1 -left-1 w-3.5 h-3.5 rounded-full border-2 border-card",
            isActive ? "bg-emerald-500" : isPending ? "bg-amber-400" : "bg-red-400"
          )} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">{tutor.name}</p>
              <p className="text-xs text-muted-foreground truncate mt-0.5">{tutor.email}</p>
            </div>
            <StatusBadge status={tutor.status} />
          </div>
        </div>
      </div>

      {/* Subject + availability */}
      <div className="px-5 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-sm font-medium">{tutor.subject}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {tutor.availableOnline && (
            <span className="flex items-center gap-1 text-[10px] font-medium text-sky-600 bg-sky-50 border border-sky-200 rounded-full px-2 py-0.5">
              <Wifi className="w-2.5 h-2.5" />
              أونلاين
            </span>
          )}
          {tutor.availableInPerson && (
            <span className="flex items-center gap-1 text-[10px] font-medium text-violet-600 bg-violet-50 border border-violet-200 rounded-full px-2 py-0.5">
              <MapPin className="w-2.5 h-2.5" />
              حضوري
            </span>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="mx-4 mb-4 grid grid-cols-3 gap-2">
        <div className="flex flex-col items-center justify-center bg-muted/40 rounded-xl py-2.5 gap-0.5">
          <Star className="w-3.5 h-3.5 text-amber-500 mb-0.5" />
          <p className="text-sm font-bold">{tutor.rating}</p>
          <p className="text-[10px] text-muted-foreground">تقييم</p>
        </div>
        <div className="flex flex-col items-center justify-center bg-muted/40 rounded-xl py-2.5 gap-0.5">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-500 mb-0.5" />
          <p className="text-sm font-bold">{tutor.totalBookings}</p>
          <p className="text-[10px] text-muted-foreground">حجز</p>
        </div>
        <div className="flex flex-col items-center justify-center bg-muted/40 rounded-xl py-2.5 gap-0.5">
          <span className="text-xs text-muted-foreground mb-0.5">عمولة</span>
          <p className="text-sm font-bold">{tutor.commissionRate}%</p>
          <p className="text-[10px] text-muted-foreground">المنصة</p>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-auto border-t border-border/40 p-3 flex items-center gap-2">
        <button
          onClick={onView}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-muted-foreground hover:text-primary hover:bg-primary/8 transition-all"
        >
          <Eye className="w-3.5 h-3.5" />
          عرض الملف
        </button>
        {isPending && (
          <>
            <button
              onClick={onApprove}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200 transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              قبول
            </button>
            <button
              onClick={onReject}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-all"
            >
              <XCircle className="w-3.5 h-3.5" />
              رفض
            </button>
          </>
        )}
        {isActive && (
          <button
            onClick={onReject}
            className="flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-all"
          >
            <XCircle className="w-3.5 h-3.5" />
            تعليق
          </button>
        )}
      </div>
    </div>
  );
}
