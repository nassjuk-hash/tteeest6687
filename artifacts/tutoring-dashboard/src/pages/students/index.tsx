import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListStudents, useUpdateStudentStatus, getListStudentsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, Users, Search, UserCheck, UserX, Phone, Mail, BookOpen, ShieldAlert } from "lucide-react";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/SettingsContext";

type StatusFilter = "all" | "active" | "banned";

interface StatusDialog {
  open: boolean;
  studentId: number | null;
  studentName: string;
  newStatus: "active" | "banned" | null;
}

function StatusPill({ status }: { status: string }) {
  return status === "active" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />نشط
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-600">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400" />محظور
    </span>
  );
}

export default function Students() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const { formatCurrency } = useSettings();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading } = useListStudents({ page, limit: 12, search: debouncedSearch || undefined });
  const queryClient = useQueryClient();
  const updateStatus = useUpdateStudentStatus();

  const [statusDialog, setStatusDialog] = useState<StatusDialog>({ open: false, studentId: null, studentName: "", newStatus: null });

  const handleConfirm = () => {
    if (!statusDialog.studentId || !statusDialog.newStatus) return;
    updateStatus.mutate({ id: statusDialog.studentId, data: { status: statusDialog.newStatus } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
        setStatusDialog({ open: false, studentId: null, studentName: "", newStatus: null });
      },
    });
  };

  const filteredStudents = data?.students?.filter(s => statusFilter === "all" || s.status === statusFilter) ?? [];
  const activeCount = data?.students?.filter(s => s.status === "active").length ?? 0;
  const bannedCount = data?.students?.filter(s => s.status === "banned").length ?? 0;

  const TABS: { key: StatusFilter; label: string }[] = [
    { key: "all", label: "الكل" },
    { key: "active", label: "نشط" },
    { key: "banned", label: "محظور" },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-4">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-cyan-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-teal-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/25">
                  <Users className="w-4 h-4 text-cyan-300" />
                </div>
                <span className="text-cyan-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">إدارة الطلاب</h1>
              <p className="text-white/45 text-sm mt-1">عرض وإدارة حسابات الطلاب المسجلين</p>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "إجمالي الطلاب", val: data?.total, icon: Users, accent: "border-cyan-500/40" },
              { label: "الطلاب النشطين", val: activeCount, icon: UserCheck, accent: "border-emerald-500/40" },
              { label: "الطلاب المحظورين", val: bannedCount, icon: UserX, accent: "border-red-500/40" },
            ].map(s => (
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

        {/* ── Filters ── */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو البريد..." className="pr-9 rounded-xl" value={searchInput}
              onChange={e => { setSearchInput(e.target.value); setPage(1); }} />
          </div>
          <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1">
            {TABS.map(tab => (
              <button key={tab.key} onClick={() => { setStatusFilter(tab.key); setPage(1); }}
                className={cn("px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200",
                  statusFilter === tab.key ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Cards ── */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-card border p-5 space-y-4">
                <div className="flex items-center gap-3"><Skeleton className="h-12 w-12 rounded-xl" /><div className="space-y-2 flex-1"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /></div></div>
                <Skeleton className="h-px w-full" />
                <div className="grid grid-cols-2 gap-2"><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-10 rounded-xl" /></div>
              </div>
            ))}
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border/60 bg-muted/20">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4"><Users className="w-7 h-7 text-muted-foreground/40" /></div>
            <p className="font-semibold text-muted-foreground">لا يوجد طلاب</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredStudents.map(student => (
              <div key={student.id} className="group rounded-2xl bg-card border border-border/60 shadow-sm hover:shadow-md hover:border-border transition-all duration-200 flex flex-col overflow-hidden">
                <div className="p-5 flex items-start gap-3">
                  <div className="relative shrink-0">
                    <Avatar className="h-12 w-12 rounded-xl ring-2 ring-border/40">
                      <AvatarImage src={student.avatarUrl || ""} alt={student.name} />
                      <AvatarFallback className="rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white font-bold text-sm">
                        {student.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className={cn("absolute -bottom-1 -left-1 w-3.5 h-3.5 rounded-full border-2 border-card",
                      student.status === "active" ? "bg-emerald-500" : "bg-red-400")} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{student.name}</p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{student.email}</p>
                      </div>
                      <StatusPill status={student.status} />
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-4 grid grid-cols-2 gap-2">
                  <div className="flex flex-col items-center bg-muted/40 rounded-xl py-2.5">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-500 mb-1" />
                    <p className="text-sm font-bold">{student.totalBookings}</p>
                    <p className="text-[10px] text-muted-foreground">حجز</p>
                  </div>
                  <div className="flex flex-col items-center bg-muted/40 rounded-xl py-2.5">
                    <p className="text-sm font-bold">{formatCurrency(student.totalPaid ?? 0)}</p>
                    <p className="text-[10px] text-muted-foreground">إجمالي المدفوعات</p>
                  </div>
                </div>

                {student.phone && (
                  <div className="px-5 pb-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="w-3 h-3" />
                      <span>{student.phone}</span>
                    </div>
                  </div>
                )}

                <div className="mt-auto border-t border-border/40 p-3 flex items-center gap-2">
                  <Link href={`/students/${student.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-muted-foreground hover:text-primary hover:bg-primary/8 transition-all">
                    <Eye className="w-3.5 h-3.5" />عرض الملف
                  </Link>
                  {student.status === "active" ? (
                    <button onClick={() => setStatusDialog({ open: true, studentId: student.id, studentName: student.name, newStatus: "banned" })}
                      className="flex items-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-all">
                      <ShieldAlert className="w-3.5 h-3.5" />حظر
                    </button>
                  ) : (
                    <button onClick={() => setStatusDialog({ open: true, studentId: student.id, studentName: student.name, newStatus: "active" })}
                      className="flex items-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-emerald-200 transition-all">
                      <UserCheck className="w-3.5 h-3.5" />تفعيل
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Pagination ── */}
        {data && data.total > 12 && (
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" className="rounded-xl" disabled={page === 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
            <span className="text-sm text-muted-foreground px-3">صفحة {page} من {Math.ceil(data.total / 12)}</span>
            <Button variant="outline" size="sm" className="rounded-xl" disabled={page * 12 >= data.total} onClick={() => setPage(p => p + 1)}>التالي</Button>
          </div>
        )}
      </div>

      {/* ── Confirm Dialog ── */}
      <Dialog open={statusDialog.open} onOpenChange={o => !o && setStatusDialog({ open: false, studentId: null, studentName: "", newStatus: null })}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>تأكيد تغيير الحالة</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من تغيير حالة الطالب{" "}
              <span className="font-semibold text-foreground">{statusDialog.studentName}</span> إلى{" "}
              <span className={statusDialog.newStatus === "active" ? "text-emerald-600 font-semibold" : "text-red-600 font-semibold"}>
                {statusDialog.newStatus === "active" ? "نشط" : "محظور"}
              </span>؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setStatusDialog({ open: false, studentId: null, studentName: "", newStatus: null })} disabled={updateStatus.isPending}>إلغاء</Button>
            <Button className={cn("rounded-xl", statusDialog.newStatus === "banned" ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700")}
              onClick={handleConfirm} disabled={updateStatus.isPending}>
              {updateStatus.isPending ? "جارٍ التحديث..." : "تأكيد"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
