import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import { useAuth } from "@/contexts/AuthContext";
import {
  useGetFinanceSummary, useListTransactions,
  useGetCommissionSettings, useUpdateCommissionSettings,
  getGetCommissionSettingsQueryKey,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DollarSign, Wallet, ArrowUpRight, Percent,
  Download, Save, RefreshCw, TrendingUp, CreditCard,
  Banknote, CheckCircle2, XCircle, Clock, ExternalLink, Loader2,
  BookOpen, GraduationCap, Search, X
} from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";

type TxType = "all" | "payment" | "withdrawal" | "refund" | "commission";

const TX_BADGES: Record<string, { label: string; cls: string }> = {
  payment:    { label: "دفع",      cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  withdrawal: { label: "سحب",      cls: "bg-blue-50 text-blue-700 border-blue-200" },
  refund:     { label: "استرداد", cls: "bg-red-50 text-red-600 border-red-200" },
  commission: { label: "عمولة",   cls: "bg-violet-50 text-violet-700 border-violet-200" },
};

type TutorEarning = {
  tutorId: number;
  tutorName: string;
  subject: string;
  totalEarned: string;
  pendingAmount: string;
  pendingWithdrawal: string;
  approvedWithdrawal: string;
  completedSessions: number;
  confirmedSessions: number;
  totalBookings: number;
};

type WamidPayment = {
  id: number;
  bookingId: number;
  amount: string;
  receiptUrl: string | null;
  receiptStatus: string;
  createdAt: string;
  studentName: string | null;
  tutorName: string | null;
};

type WithdrawalRow = {
  id: number;
  tutorId: number;
  tutorName: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  processedAt: string | null;
  rejectionNote: string | null;
};

export default function Finance() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { formatCurrency, currencySymbol } = useSettings();
  const { token } = useAuth();

  const [activeTab, setActiveTab] = useState("payments");

  const [txType, setTxType] = useState<TxType>("payment");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [commissionInput, setCommissionInput] = useState("");

  const [tutorSearch, setTutorSearch] = useState("");
  const [tutorEarnings, setTutorEarnings] = useState<TutorEarning[]>([]);
  const [earningsLoading, setEarningsLoading] = useState(true);

  const [wamidFilter, setWamidFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [wamidPayments, setWamidPayments] = useState<WamidPayment[]>([]);
  const [wamidLoading, setWamidLoading] = useState(false);
  const [wamidUpdating, setWamidUpdating] = useState<number | null>(null);

  const [withdrawalFilter, setWithdrawalFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);

  const fetchTutorEarnings = useCallback(async () => {
    setEarningsLoading(true);
    try {
      const r = await fetch("/api/finance/tutor-earnings");
      const data = await r.json();
      setTutorEarnings(Array.isArray(data) ? data : []);
    } catch { } finally { setEarningsLoading(false); }
  }, []);

  const fetchWamidPayments = useCallback(async () => {
    if (!token) return;
    setWamidLoading(true);
    try {
      const r = await fetch("/api/finance/wamid-payments", { headers: { Authorization: `Bearer ${token}` } });
      const data = await r.json();
      setWamidPayments(Array.isArray(data) ? data : data.payments ?? []);
    } catch { } finally { setWamidLoading(false); }
  }, [token]);

  const fetchWithdrawals = useCallback(async () => {
    setWithdrawalsLoading(true);
    try {
      const r = await fetch("/api/finance/withdrawals");
      const data = await r.json();
      setWithdrawals(Array.isArray(data) ? data : []);
    } catch { } finally { setWithdrawalsLoading(false); }
  }, []);

  useEffect(() => { fetchTutorEarnings(); fetchWamidPayments(); fetchWithdrawals(); }, [fetchTutorEarnings, fetchWamidPayments, fetchWithdrawals]);

  const handleWamidAction = async (paymentId: number, action: "approved" | "rejected") => {
    if (!token) return;
    setWamidUpdating(paymentId);
    try {
      const r = await fetch(`/api/finance/wamid-payments/${paymentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      if (!r.ok) throw new Error((await r.json()).error ?? "فشل");
      toast({ title: action === "approved" ? "تم قبول التحويل ✓" : "تم رفض التحويل" });
      fetchWamidPayments();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally { setWamidUpdating(null); }
  };

  const txParams = {
    limit: 30,
    ...(txType !== "all" ? { type: txType as "payment" | "withdrawal" | "refund" | "commission" } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  };

  const { data: summary, isLoading: summaryLoading } = useGetFinanceSummary();
  const { data: transactionsData, isLoading: txLoading } = useListTransactions(txParams);
  const { data: commissionData } = useGetCommissionSettings();
  const updateCommission = useUpdateCommissionSettings();

  const handleSaveCommission = () => {
    const rate = parseFloat(commissionInput);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      toast({ title: "خطأ", description: "يرجى إدخال نسبة صحيحة بين 0 و 100", variant: "destructive" });
      return;
    }
    updateCommission.mutate({ commissionRate: rate }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCommissionSettingsQueryKey() });
        toast({ title: "تم الحفظ", description: "تم تحديث نسبة العمولة بنجاح" });
        setCommissionInput("");
      },
      onError: () => toast({ title: "خطأ", description: "فشل تحديث نسبة العمولة", variant: "destructive" }),
    });
  };

  const handleExportCSV = () => {
    const params = new URLSearchParams();
    if (txType !== "all") params.set("type", txType);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
    window.open(`${baseUrl}/api/finance/transactions/export${params.toString() ? "?" + params.toString() : ""}`, "_blank");
  };

  const filteredTutors = tutorEarnings.filter(t =>
    !tutorSearch || t.tutorName.includes(tutorSearch) || t.subject.includes(tutorSearch)
  );

  const filteredWamid = wamidFilter === "all"
    ? wamidPayments
    : wamidPayments.filter(w => w.receiptStatus === wamidFilter);

  const filteredWithdrawals = withdrawalFilter === "all"
    ? withdrawals
    : withdrawals.filter(w => w.status === withdrawalFilter);

  const KPI_CARDS = [
    { title: "إيرادات المنصة",       val: summary?.platformRevenue,    icon: TrendingUp,   color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
    { title: "أرباح المدرسين",        val: summary?.tutorEarnings,      icon: Wallet,       color: "text-blue-600",    bg: "bg-blue-50 border-blue-100" },
    { title: "طلبات السحب المعلقة",  val: summary?.pendingWithdrawals, icon: ArrowUpRight, color: "text-amber-600",   bg: "bg-amber-50 border-amber-100" },
    { title: "نسبة العمولة", val: null, icon: Percent, color: "text-violet-600", bg: "bg-violet-50 border-violet-100", custom: summary?.commissionRate != null ? `${summary.commissionRate}%` : undefined },
  ];

  const statusWamidMap: Record<string, { label: string; icon: any; cls: string }> = {
    none:           { label: "انتظار الإيصال", icon: Clock,        cls: "bg-slate-50 text-slate-600 border-slate-200" },
    pending_review: { label: "بانتظار المراجعة", icon: Clock,       cls: "bg-amber-50 text-amber-700 border-amber-200" },
    pending:        { label: "معلق",            icon: Clock,        cls: "bg-amber-50 text-amber-700 border-amber-200" },
    approved:       { label: "مقبول",           icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    rejected:       { label: "مرفوض",           icon: XCircle,      cls: "bg-red-50 text-red-600 border-red-200" },
  };

  const statusWdMap: Record<string, { label: string; cls: string }> = {
    pending:  { label: "معلق",   cls: "bg-amber-50 text-amber-700 border-amber-200" },
    approved: { label: "مقبول",  cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    rejected: { label: "مرفوض", cls: "bg-red-50 text-red-600 border-red-200" },
  };

  return (
    <AdminLayout>
      <MaintenanceScreen />
      {false && <div className="space-y-5 pb-6">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-emerald-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-teal-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/25">
                <DollarSign className="w-4 h-4 text-emerald-300" />
              </div>
              <span className="text-emerald-300 text-sm font-medium">لوحة الإدارة</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">النظام المالي</h1>
            <p className="text-white/45 text-sm mt-1">نظرة شاملة على الإيرادات والمعاملات المالية</p>
          </div>
          <div className="relative mt-5 grid grid-cols-4 gap-3">
            {KPI_CARDS.map(k => (
              <div key={k.title} className="rounded-xl bg-white/5 border border-emerald-500/25 px-4 py-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 mb-2">
                  <k.icon className="w-3.5 h-3.5 text-white/70" />
                </div>
                {summaryLoading
                  ? <div className="h-5 w-16 bg-white/15 rounded animate-pulse mb-0.5" />
                  : <p className="text-lg font-bold leading-none">{k.custom ?? (k.val != null ? formatCurrency(k.val) : "—")}</p>}
                <p className="text-white/40 text-[10px] mt-1 leading-tight">{k.title}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Tabs ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="w-full bg-card border border-border/60 rounded-2xl p-1.5 h-auto gap-1 shadow-sm">
            {[
              { value: "payments",  label: "المدفوعات",      icon: CreditCard,    color: "data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700" },
              { value: "withdrawals", label: "السحوبات",     icon: Wallet,        color: "data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700" },
              { value: "commissions", label: "العمولات",      icon: Percent,       color: "data-[state=active]:bg-violet-50 data-[state=active]:text-violet-700" },
              { value: "wamid",     label: "تحويلات ومض",   icon: Banknote,      color: "data-[state=active]:bg-amber-50 data-[state=active]:text-amber-700" },
              { value: "earnings",  label: "أرباح المدرسين", icon: GraduationCap, color: "data-[state=active]:bg-sky-50 data-[state=active]:text-sky-700" },
              { value: "commission-settings", label: "إعدادات العمولة", icon: Percent, color: "data-[state=active]:bg-violet-50 data-[state=active]:text-violet-700" },
            ].map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold py-2 transition-all",
                  "data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted/50",
                  tab.color
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── TAB: المدفوعات ── */}
          <TabsContent value="payments" className="mt-4">
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold ml-auto">سجل المدفوعات</span>
                <Select value={txType} onValueChange={v => setTxType(v as TxType)}>
                  <SelectTrigger className="w-28 rounded-xl h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="payment">دفع</SelectItem>
                    <SelectItem value="refund">استرداد</SelectItem>
                  </SelectContent>
                </Select>
                <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-36 rounded-xl h-8 text-xs" />
                <Input type="date" value={dateTo}   onChange={e => setDateTo(e.target.value)}   className="w-36 rounded-xl h-8 text-xs" />
                <button onClick={() => { setTxType("payment"); setDateFrom(""); setDateTo(""); }}
                  className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors" title="مسح">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button onClick={handleExportCSV}
                  className="h-8 flex items-center gap-1.5 px-3 rounded-xl border border-border/60 hover:bg-muted transition-colors text-xs font-medium">
                  <Download className="w-3.5 h-3.5" />تصدير
                </button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-xs">النوع</TableHead>
                      <TableHead className="text-xs">المبلغ</TableHead>
                      <TableHead className="text-xs">الوصف</TableHead>
                      <TableHead className="text-xs">التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {txLoading ? (
                      [...Array(5)].map((_, i) => (
                        <TableRow key={i}>{[...Array(4)].map((__, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                      ))
                    ) : !transactionsData?.transactions.length ? (
                      <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">لا توجد معاملات</TableCell></TableRow>
                    ) : transactionsData.transactions.map(tx => {
                      const badge = TX_BADGES[tx.type] ?? { label: tx.type, cls: "bg-muted text-muted-foreground border-border" };
                      return (
                        <TableRow key={tx.id} className="hover:bg-muted/20">
                          <TableCell>
                            <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", badge.cls)}>
                              {badge.label}
                            </span>
                          </TableCell>
                          <TableCell className="font-semibold" dir="ltr">
                            <span className={tx.type === "withdrawal" || tx.type === "refund" ? "text-red-600" : "text-emerald-600"}>
                              {tx.type === "withdrawal" || tx.type === "refund" ? "−" : "+"}
                              {tx.amount} {currencySymbol}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{tx.description}</TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{format(new Date(tx.createdAt), "yyyy-MM-dd HH:mm")}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              {transactionsData && (
                <div className="px-5 py-2.5 border-t border-border/40 text-xs text-muted-foreground">
                  إجمالي: {transactionsData.total} معاملة
                </div>
              )}
            </div>
          </TabsContent>

          {/* ── TAB: السحوبات ── */}
          <TabsContent value="withdrawals" className="mt-4">
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold ml-auto">طلبات سحب المدرسين</span>
                <Select value={withdrawalFilter} onValueChange={v => setWithdrawalFilter(v as any)}>
                  <SelectTrigger className="w-28 rounded-xl h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="pending">معلق</SelectItem>
                    <SelectItem value="approved">مقبول</SelectItem>
                    <SelectItem value="rejected">مرفوض</SelectItem>
                  </SelectContent>
                </Select>
                <button onClick={() => setWithdrawalFilter("all")} className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button onClick={fetchWithdrawals} className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                  <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-xs">المدرس</TableHead>
                      <TableHead className="text-xs">المبلغ</TableHead>
                      <TableHead className="text-xs">الحالة</TableHead>
                      <TableHead className="text-xs">تاريخ الطلب</TableHead>
                      <TableHead className="text-xs">تاريخ المعالجة</TableHead>
                      <TableHead className="text-xs">ملاحظة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {withdrawalsLoading ? (
                      [...Array(4)].map((_, i) => (
                        <TableRow key={i}>{[...Array(6)].map((__, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                      ))
                    ) : !filteredWithdrawals.length ? (
                      <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">لا توجد طلبات سحب</TableCell></TableRow>
                    ) : filteredWithdrawals.map(w => {
                      const st = statusWdMap[w.status] ?? statusWdMap.pending;
                      return (
                        <TableRow key={w.id} className="hover:bg-muted/20">
                          <TableCell className="font-medium text-sm">{w.tutorName}</TableCell>
                          <TableCell className="font-bold text-blue-600" dir="ltr">{formatCurrency(w.amount)}</TableCell>
                          <TableCell>
                            <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", st.cls)}>
                              {st.label}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{format(new Date(w.requestedAt), "yyyy-MM-dd")}</TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {w.processedAt ? format(new Date(w.processedAt), "yyyy-MM-dd") : "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[180px] truncate">{w.rejectionNote ?? "—"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* ── TAB: العمولات ── */}
          <TabsContent value="commissions" className="mt-4">
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold ml-auto">سجل العمولات</span>
                <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-36 rounded-xl h-8 text-xs" />
                <Input type="date" value={dateTo}   onChange={e => setDateTo(e.target.value)}   className="w-36 rounded-xl h-8 text-xs" />
                <button onClick={() => { setDateFrom(""); setDateTo(""); }}
                  className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-xs">المبلغ</TableHead>
                      <TableHead className="text-xs">الوصف</TableHead>
                      <TableHead className="text-xs">التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {txLoading ? (
                      [...Array(4)].map((_, i) => (
                        <TableRow key={i}>{[...Array(3)].map((__, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                      ))
                    ) : (() => {
                      const commTx = (transactionsData?.transactions ?? []).filter(t => t.type === "commission");
                      return !commTx.length
                        ? <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground">لا توجد عمولات</TableCell></TableRow>
                        : commTx.map(tx => (
                          <TableRow key={tx.id} className="hover:bg-muted/20">
                            <TableCell className="font-bold text-violet-600" dir="ltr">+{tx.amount} {currencySymbol}</TableCell>
                            <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{tx.description}</TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{format(new Date(tx.createdAt), "yyyy-MM-dd HH:mm")}</TableCell>
                          </TableRow>
                        ));
                    })()}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* ── TAB: تحويلات ومض ── */}
          <TabsContent value="wamid" className="mt-4">
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold ml-auto">تحويلات ومض</span>
                <Select value={wamidFilter} onValueChange={v => setWamidFilter(v as any)}>
                  <SelectTrigger className="w-28 rounded-xl h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="pending">معلق</SelectItem>
                    <SelectItem value="approved">مقبول</SelectItem>
                    <SelectItem value="rejected">مرفوض</SelectItem>
                  </SelectContent>
                </Select>
                <button onClick={() => setWamidFilter("all")} className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button onClick={fetchWamidPayments} className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                  <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-xs">الطالب</TableHead>
                      <TableHead className="text-xs">المدرس</TableHead>
                      <TableHead className="text-xs">المبلغ</TableHead>
                      <TableHead className="text-xs">الإيصال</TableHead>
                      <TableHead className="text-xs">الحالة</TableHead>
                      <TableHead className="text-xs">التاريخ</TableHead>
                      <TableHead className="text-xs">إجراء</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {wamidLoading ? (
                      [...Array(3)].map((_, i) => (
                        <TableRow key={i}>{[...Array(7)].map((__, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                      ))
                    ) : !filteredWamid.length ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">لا توجد تحويلات ومض</TableCell></TableRow>
                    ) : filteredWamid.map(wp => {
                      const st = statusWamidMap[wp.receiptStatus] ?? statusWamidMap.pending;
                      return (
                        <TableRow key={wp.id} className="hover:bg-muted/20">
                          <TableCell className="text-sm font-medium">{wp.studentName ?? "—"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{wp.tutorName ?? "—"}</TableCell>
                          <TableCell className="font-bold text-emerald-600" dir="ltr">{wp.amount} {currencySymbol}</TableCell>
                          <TableCell>
                            {wp.receiptUrl
                              ? <a href={wp.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"><ExternalLink className="w-3 h-3" />عرض</a>
                              : <span className="text-xs text-muted-foreground">لم يُرفع</span>}
                          </TableCell>
                          <TableCell>
                            <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", st.cls)}>
                              <st.icon className="w-3 h-3" />{st.label}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{format(new Date(wp.createdAt), "yyyy-MM-dd HH:mm")}</TableCell>
                          <TableCell>
                            {(wp.receiptStatus === "none" || wp.receiptStatus === "pending_review" || wp.receiptStatus === "pending") ? (
                              <div className="flex items-center gap-1.5">
                                <Button size="sm" onClick={() => handleWamidAction(wp.id, "approved")} disabled={wamidUpdating === wp.id}
                                  className="h-7 text-xs px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white gap-1">
                                  {wamidUpdating === wp.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}قبول
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => handleWamidAction(wp.id, "rejected")} disabled={wamidUpdating === wp.id}
                                  className="h-7 text-xs px-2.5 border-red-200 text-red-600 hover:bg-red-50 gap-1">
                                  <XCircle className="w-3 h-3" />رفض
                                </Button>
                              </div>
                            ) : <span className="text-xs text-muted-foreground">—</span>}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* ── TAB: أرباح المدرسين ── */}
          <TabsContent value="earnings" className="mt-4">
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border/40 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold ml-auto">أرباح المدرسين</span>
                <div className="relative">
                  <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                  <Input
                    value={tutorSearch}
                    onChange={e => setTutorSearch(e.target.value)}
                    placeholder="بحث عن مدرس..."
                    className="w-44 rounded-xl h-8 text-xs pr-8"
                  />
                </div>
                {tutorSearch && (
                  <button onClick={() => setTutorSearch("")} className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                    <X className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                )}
                <button onClick={fetchTutorEarnings} className="h-8 w-8 flex items-center justify-center rounded-xl border border-border/60 hover:bg-muted transition-colors">
                  <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>

              {!earningsLoading && tutorEarnings.length > 0 && (
                <div className="grid grid-cols-3 gap-3 p-4 border-b border-border/30 bg-muted/20">
                  <div className="bg-white rounded-xl border border-border/50 px-4 py-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">إجمالي الأرباح</p>
                    <p className="text-lg font-black text-blue-600">{formatCurrency(tutorEarnings.reduce((s, t) => s + parseFloat(t.totalEarned), 0))}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-border/50 px-4 py-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">طلبات سحب معلقة</p>
                    <p className="text-lg font-black text-amber-600">{formatCurrency(tutorEarnings.reduce((s, t) => s + parseFloat(t.pendingWithdrawal), 0))}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-border/50 px-4 py-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">مدرسون نشطون</p>
                    <p className="text-lg font-black text-emerald-600">{tutorEarnings.filter(t => parseFloat(t.totalEarned) > 0).length}</p>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-xs">المدرس</TableHead>
                      <TableHead className="text-xs">التخصص</TableHead>
                      <TableHead className="text-xs">إجمالي الأرباح</TableHead>
                      <TableHead className="text-xs">مبالغ معلقة</TableHead>
                      <TableHead className="text-xs">طلبات سحب</TableHead>
                      <TableHead className="text-xs">حصص مكتملة</TableHead>
                      <TableHead className="text-xs">إجمالي الحجوزات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {earningsLoading ? (
                      [...Array(4)].map((_, i) => (
                        <TableRow key={i}>{[...Array(7)].map((__, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                      ))
                    ) : !filteredTutors.length ? (
                      <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">لا توجد بيانات</TableCell></TableRow>
                    ) : filteredTutors.map(t => {
                      const earned = parseFloat(t.totalEarned);
                      const pending = parseFloat(t.pendingWithdrawal);
                      return (
                        <TableRow key={t.tutorId} className="hover:bg-muted/20">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-sky-100 flex items-center justify-center text-sky-700 font-bold text-xs">
                                {t.tutorName.charAt(0)}
                              </div>
                              <span className="font-medium text-sm">{t.tutorName}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{t.subject || "—"}</TableCell>
                          <TableCell>
                            <span className={cn("font-bold text-sm", earned > 0 ? "text-emerald-600" : "text-muted-foreground")}>
                              {earned > 0 ? formatCurrency(earned) : "—"}
                            </span>
                          </TableCell>
                          <TableCell>
                            {parseFloat(t.pendingAmount) > 0
                              ? <span className="text-amber-600 font-semibold text-sm">{formatCurrency(parseFloat(t.pendingAmount))}</span>
                              : <span className="text-muted-foreground text-sm">—</span>}
                          </TableCell>
                          <TableCell>
                            {pending > 0
                              ? <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border-amber-200"><Clock className="w-3 h-3" />{formatCurrency(pending)}</span>
                              : <span className="text-muted-foreground text-sm">—</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-sm font-medium">{t.completedSessions}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{t.totalBookings}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* ── TAB: إعدادات العمولة ── */}
          <TabsContent value="commission-settings" className="mt-4">
            <div className="rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-border/40 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center">
                  <Percent className="w-4 h-4 text-violet-600" />
                </div>
                <h3 className="font-semibold">إعدادات نسبة العمولة</h3>
              </div>
              <div className="p-8 max-w-md">
                <p className="text-sm text-muted-foreground mb-6">نسبة العمولة التي تأخذها المنصة من كل حجز مكتمل.</p>
                <div className="flex items-end gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">النسبة الحالية</Label>
                    <div className="text-4xl font-black text-violet-600">
                      {commissionData ? `${commissionData.commissionRate}%` : <Skeleton className="h-10 w-16" />}
                    </div>
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <Label htmlFor="commission-input" className="text-xs text-muted-foreground">النسبة الجديدة (%)</Label>
                    <Input id="commission-input" type="number" min={0} max={100} step={0.5}
                      placeholder={commissionData ? String(commissionData.commissionRate) : "0"}
                      value={commissionInput} onChange={e => setCommissionInput(e.target.value)}
                      className="rounded-xl" />
                  </div>
                  <Button onClick={handleSaveCommission} disabled={updateCommission.isPending || !commissionInput}
                    className="rounded-xl gap-2 mb-0.5 bg-violet-600 hover:bg-violet-700">
                    <Save className="h-4 w-4" />
                    {updateCommission.isPending ? "جاري الحفظ..." : "حفظ"}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

      </div>}
    </AdminLayout>
  );
}
