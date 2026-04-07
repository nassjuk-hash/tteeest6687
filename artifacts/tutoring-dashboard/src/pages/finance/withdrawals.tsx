import { useState, useRef } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import {
  useListWithdrawals,
  useUpdateWithdrawalStatus,
  getListWithdrawalsQueryKey,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle, XCircle, CreditCard, Smartphone, Globe, Info,
  Upload, Eye, Trash2, FileImage, Loader2, Download, Clock,
  TrendingUp, Banknote, AlertCircle, ArrowDownCircle,
} from "lucide-react";
import { format } from "date-fns";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "pending" | "approved" | "rejected";

const METHOD_LABELS: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  bank:    { label: "تحويل بنكي", icon: CreditCard,  color: "text-blue-600",   bg: "bg-blue-50 border-blue-100" },
  stc_pay: { label: "STC Pay",    icon: Smartphone,  color: "text-purple-600", bg: "bg-purple-50 border-purple-100" },
  paypal:  { label: "PayPal",     icon: Globe,       color: "text-sky-600",    bg: "bg-sky-50 border-sky-100" },
};

const STATUS_CFG = {
  pending:  { label: "قيد المراجعة", dot: "bg-amber-400",  badge: "bg-amber-50 text-amber-700 border-amber-200" },
  approved: { label: "موافق عليه",   dot: "bg-emerald-400", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "مرفوض",        dot: "bg-red-400",     badge: "bg-red-50 text-red-700 border-red-200" },
};

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all",      label: "الكل" },
  { value: "pending",  label: "قيد المراجعة" },
  { value: "approved", label: "موافق عليه" },
  { value: "rejected", label: "مرفوض" },
];

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") + "/api";

async function uploadReceipt(withdrawalId: number, file: File): Promise<void> {
  const fd = new FormData();
  fd.append("receipt", file);
  const res = await fetch(`${API_BASE}/finance/withdrawals/${withdrawalId}/receipt`, { method: "POST", body: fd });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "فشل الرفع" }));
    throw new Error(err.error);
  }
}

async function deleteReceipt(withdrawalId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/finance/withdrawals/${withdrawalId}/receipt`, { method: "DELETE" });
  if (!res.ok) throw new Error("فشل حذف الإيصال");
}

function ReceiptCell({ withdrawalId, receiptUrl, onDone }: {
  withdrawalId: number;
  receiptUrl: string | null;
  onDone: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const uploadMut = useMutation({
    mutationFn: (file: File) => uploadReceipt(withdrawalId, file),
    onSuccess: () => { toast({ title: "تم رفع الإيصال ✓" }); onDone(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: () => deleteReceipt(withdrawalId),
    onSuccess: () => { toast({ title: "تم حذف الإيصال" }); onDone(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadMut.mutate(file);
    e.target.value = "";
  };

  if (receiptUrl) {
    const fullUrl = receiptUrl.startsWith("http") ? receiptUrl : `${import.meta.env.BASE_URL?.replace(/\/$/, "") ?? ""}${receiptUrl}`;
    return (
      <div className="flex items-center gap-1">
        <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-100 px-2 py-1 text-emerald-700 text-xs font-medium">
          <FileImage className="h-3 w-3" />
          إيصال مرفق
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" asChild>
                <a href={fullUrl} target="_blank" rel="noreferrer">
                  <Eye className="h-3.5 w-3.5 text-blue-500" />
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>عرض الإيصال</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg"
                onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}
                data-testid={`delete-receipt-${withdrawalId}`}
              >
                {deleteMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5 text-red-400" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>حذف الإيصال</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFile} />
      </div>
    );
  }

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFile}
        data-testid={`receipt-file-input-${withdrawalId}`} />
      <button
        className="flex items-center gap-1.5 rounded-lg border border-dashed border-border hover:border-primary/50 bg-muted/30 hover:bg-primary/5 transition-all px-2.5 py-1.5 text-xs text-muted-foreground hover:text-primary font-medium"
        onClick={() => fileRef.current?.click()}
        disabled={uploadMut.isPending}
        data-testid={`upload-receipt-btn-${withdrawalId}`}
      >
        {uploadMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
        {uploadMut.isPending ? "جارٍ الرفع..." : "رفع إيصال"}
      </button>
    </>
  );
}

function TransferMethodCell({ method, details }: { method: string | null; details: Record<string, string> | null }) {
  if (!method) return <span className="text-muted-foreground text-xs">—</span>;
  const cfg = METHOD_LABELS[method];
  if (!cfg) return <span className="text-muted-foreground text-xs">{method}</span>;
  const Icon = cfg.icon;

  const detailLines: string[] = [];
  if (details) {
    if (method === "bank") {
      if (details.iban)       detailLines.push(`IBAN: ${details.iban}`);
      if (details.bankName)   detailLines.push(`البنك: ${details.bankName}`);
      if (details.holderName) detailLines.push(`صاحب الحساب: ${details.holderName}`);
    } else if (method === "stc_pay" && details.phone) {
      detailLines.push(`رقم الجوال: ${details.phone}`);
    } else if (method === "paypal" && details.email) {
      detailLines.push(`البريد: ${details.email}`);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <div className={cn("flex items-center gap-1.5 rounded-lg border px-2 py-1", cfg.bg)}>
        <Icon className={cn("h-3.5 w-3.5", cfg.color)} />
        <span className={cn("text-xs font-medium", cfg.color)}>{cfg.label}</span>
      </div>
      {detailLines.length > 0 && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-muted-foreground/60 hover:text-muted-foreground transition-colors">
                <Info className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs text-right" dir="rtl">
              <div className="space-y-1">
                {detailLines.map((line, i) => <div key={i} className="text-xs">{line}</div>)}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status as keyof typeof STATUS_CFG] ?? { label: status, dot: "bg-muted", badge: "bg-muted text-muted-foreground border-border" };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", cfg.badge)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export default function Withdrawals() {
  const queryClient = useQueryClient();
  const { formatCurrency } = useSettings();
  const { data: withdrawalsData, isLoading } = useListWithdrawals();
  const updateWithdrawal = useUpdateWithdrawalStatus();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [rejectionNote, setRejectionNote] = useState("");

  const refetch = () => queryClient.invalidateQueries({ queryKey: getListWithdrawalsQueryKey() });

  const all = withdrawalsData ?? [];
  const filtered = all.filter((w) => statusFilter === "all" || w.status === statusFilter);

  const pendingItems  = all.filter(w => w.status === "pending");
  const approvedItems = all.filter(w => w.status === "approved");
  const pendingCount  = pendingItems.length;
  const approvedCount = approvedItems.length;
  const totalPending  = pendingItems.reduce((s, w) => s + w.amount, 0);
  const totalApproved = approvedItems.reduce((s, w) => s + w.amount, 0);

  const handleApprove = (id: number) => {
    updateWithdrawal.mutate({ id, data: { status: "approved" } }, { onSuccess: refetch });
  };

  const openRejectDialog = (id: number) => { setRejectionNote(""); setRejectDialog({ open: true, id }); };

  const handleConfirmReject = () => {
    if (rejectDialog.id === null) return;
    updateWithdrawal.mutate(
      { id: rejectDialog.id, data: { status: "rejected", rejectionNote: rejectionNote.trim() || undefined } },
      {
        onSuccess: () => {
          refetch();
          setRejectDialog({ open: false, id: null });
          setRejectionNote("");
        },
      }
    );
  };

  return (
    <AdminLayout>
      <MaintenanceScreen />
      {false && <div className="space-y-6 pb-4" dir="rtl">

        {/* ── Hero Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-emerald-950 to-slate-900 p-6 text-white shadow-2xl">
          {/* Orbs */}
          <div className="anim-orb-float pointer-events-none absolute -top-14 -left-14 w-60 h-60 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="anim-orb-float-slow pointer-events-none absolute -bottom-10 right-8 w-48 h-48 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="anim-orb-float pointer-events-none absolute top-4 left-1/3 w-28 h-28 rounded-full bg-cyan-400/10 blur-2xl anim-delay-300" />
          {/* Grid */}
          <div className="anim-grid-pulse pointer-events-none absolute inset-0"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.4) 1px,transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          {/* Top row */}
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="anim-fade-up flex items-center gap-2 mb-3">
                <div className="shimmer-badge flex items-center gap-1.5 rounded-full border border-emerald-400/30 px-3 py-1">
                  <Download className="w-3 h-3 text-emerald-300" />
                  <span className="text-emerald-200 text-[11px] font-medium">النظام المالي</span>
                </div>
              </div>
              <h1 className="anim-fade-up anim-delay-100 text-2xl font-bold tracking-tight">طلبات السحب</h1>
              <p className="anim-fade-up anim-delay-200 text-white/45 text-sm mt-1">
                إدارة طلبات سحب أرباح المدرسين مع رفع إيصالات التحويل
              </p>
            </div>
          </div>

          {/* KPI strip */}
          <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "طلبات معلقة",   val: isLoading ? null : pendingCount,           sub: isLoading ? null : formatCurrency(totalPending),  icon: Clock,        accent: "border-amber-500/40",   iconColor: "text-amber-300",   delay: "anim-delay-300" },
              { label: "طلبات موافقة",  val: isLoading ? null : approvedCount,          sub: isLoading ? null : formatCurrency(totalApproved), icon: CheckCircle,  accent: "border-emerald-500/40", iconColor: "text-emerald-300", delay: "anim-delay-400" },
              { label: "إجمالي الطلبات",val: isLoading ? null : all.length,             sub: null,                                              icon: Banknote,     accent: "border-cyan-500/40",    iconColor: "text-cyan-300",    delay: "anim-delay-500" },
              { label: "مرفوضة",        val: isLoading ? null : all.filter(w=>w.status==="rejected").length, sub: null,              icon: XCircle,      accent: "border-rose-500/40",    iconColor: "text-rose-300",    delay: "anim-delay-600" },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className={cn("anim-fade-up rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3", s.accent, s.delay)}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-white/45 text-[11px]">{s.label}</p>
                    <Icon className={cn("w-3.5 h-3.5", s.iconColor)} />
                  </div>
                  {s.val === null ? (
                    <div className="h-6 w-10 bg-white/15 rounded animate-pulse" />
                  ) : (
                    <p className="text-2xl font-bold text-white tabular-nums">{s.val}</p>
                  )}
                  {s.sub !== null && (
                    <p className="text-white/35 text-[10px] mt-0.5 tabular-nums">{s.sub}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Pending Alert Banner ── */}
        {!isLoading && pendingCount > 0 && (
          <div className="flex items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800/40 px-5 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-700">
              <AlertCircle className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">
                {pendingCount} طلب{pendingCount > 1 ? "ات" : ""} تنتظر المراجعة
              </p>
              <p className="text-amber-600 dark:text-amber-500 text-xs mt-0.5">
                إجمالي المبالغ المعلقة: <span className="font-bold">{formatCurrency(totalPending)}</span>
              </p>
            </div>
          </div>
        )}

        {/* ── Table Card ── */}
        <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">

          {/* Card Header with filter tabs */}
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border/40 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900 flex items-center justify-center">
                <ArrowDownCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-semibold">جميع الطلبات</h3>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {filtered.length}
              </span>
            </div>

            {/* Filter pill tabs */}
            <div className="flex items-center gap-1 rounded-xl bg-muted/50 border border-border/40 p-1">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150",
                    statusFilter === tab.value
                      ? "bg-background text-foreground shadow-sm border border-border/50"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/20 hover:bg-muted/20">
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">المدرس</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">المبلغ</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">الحالة</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">طريقة التحويل</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">إيصال التحويل</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">تاريخ الطلب</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">تاريخ المعالجة</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">ملاحظة الرفض</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-muted-foreground">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      {[...Array(9)].map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-20 rounded-lg" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-14 h-14 rounded-2xl bg-muted/50 border border-border/40 flex items-center justify-center">
                          <Banknote className="w-6 h-6 text-muted-foreground/50" />
                        </div>
                        <p className="text-muted-foreground text-sm font-medium">لا توجد طلبات سحب</p>
                        <p className="text-muted-foreground/60 text-xs">ستظهر طلبات السحب من المدرسين هنا</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((w) => {
                    const tDetails = w.transferDetails as Record<string, string> | null;
                    const receiptUrl = (w as any).receiptUrl as string | null;
                    return (
                      <TableRow key={w.id} className="hover:bg-muted/20 transition-colors" data-testid={`admin-withdrawal-${w.id}`}>

                        {/* Tutor name */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                              {w.tutorName?.[0] ?? "؟"}
                            </div>
                            <span className="font-medium text-sm">{w.tutorName}</span>
                          </div>
                        </TableCell>

                        {/* Amount */}
                        <TableCell>
                          <span className="font-bold text-sm tabular-nums" dir="ltr">
                            {formatCurrency(w.amount)}
                          </span>
                        </TableCell>

                        {/* Status badge */}
                        <TableCell><StatusBadge status={w.status} /></TableCell>

                        {/* Transfer method */}
                        <TableCell>
                          <TransferMethodCell method={w.transferMethod as string | null} details={tDetails} />
                        </TableCell>

                        {/* Receipt */}
                        <TableCell>
                          <ReceiptCell withdrawalId={w.id} receiptUrl={receiptUrl} onDone={refetch} />
                        </TableCell>

                        {/* Requested date */}
                        <TableCell className="text-muted-foreground text-xs whitespace-nowrap" dir="ltr">
                          {format(new Date(w.requestedAt), "yyyy-MM-dd")}
                        </TableCell>

                        {/* Processed date */}
                        <TableCell className="text-muted-foreground text-xs whitespace-nowrap" dir="ltr">
                          {w.processedAt ? format(new Date(w.processedAt), "yyyy-MM-dd") : (
                            <span className="text-muted-foreground/40">—</span>
                          )}
                        </TableCell>

                        {/* Rejection note */}
                        <TableCell className="max-w-40">
                          {w.rejectionNote ? (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="block truncate text-xs text-red-500 cursor-help">{w.rejectionNote}</span>
                                </TooltipTrigger>
                                <TooltipContent side="top" dir="rtl" className="max-w-64 text-right">
                                  {w.rejectionNote}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            <span className="text-muted-foreground/40 text-xs">—</span>
                          )}
                        </TableCell>

                        {/* Actions */}
                        <TableCell>
                          {w.status === "pending" ? (
                            <div className="flex items-center gap-1">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      className="flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 px-2.5 py-1.5 text-xs font-semibold transition-all active:scale-95 disabled:opacity-50"
                                      onClick={() => handleApprove(w.id)}
                                      disabled={updateWithdrawal.isPending}
                                      data-testid={`approve-withdrawal-${w.id}`}
                                    >
                                      <CheckCircle className="h-3.5 w-3.5" />
                                      قبول
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>الموافقة على طلب السحب</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      className="flex items-center gap-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 px-2.5 py-1.5 text-xs font-semibold transition-all active:scale-95 disabled:opacity-50"
                                      onClick={() => openRejectDialog(w.id)}
                                      disabled={updateWithdrawal.isPending}
                                      data-testid={`reject-withdrawal-${w.id}`}
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      رفض
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>رفض طلب السحب</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          ) : (
                            <span className="text-muted-foreground/40 text-xs">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* ── Reject Dialog ── */}
      <Dialog open={rejectDialog.open} onOpenChange={(open) => setRejectDialog((prev) => ({ ...prev, open }))}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                <XCircle className="w-4.5 h-4.5 text-red-500" />
              </div>
              <DialogTitle className="text-base">رفض طلب السحب</DialogTitle>
            </div>
            <DialogDescription className="text-right text-sm text-muted-foreground">
              يرجى كتابة سبب الرفض قبل التأكيد. ستُحفظ الملاحظة وتظهر في الجدول.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-1">
            <Label htmlFor="rejection-note" className="text-sm font-medium">ملاحظة الرفض</Label>
            <Textarea
              id="rejection-note"
              placeholder="اكتب سبب الرفض هنا..."
              value={rejectionNote}
              onChange={(e) => setRejectionNote(e.target.value)}
              rows={3}
              className="resize-none text-sm"
            />
          </div>
          <DialogFooter className="flex gap-2 flex-row-reverse sm:flex-row-reverse">
            <Button
              variant="destructive"
              onClick={handleConfirmReject}
              disabled={updateWithdrawal.isPending}
              className="gap-2"
            >
              {updateWithdrawal.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              تأكيد الرفض
            </Button>
            <Button variant="outline" onClick={() => setRejectDialog({ open: false, id: null })}>
              إلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </AdminLayout>
  );
}
