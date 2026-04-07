import { useState, useEffect } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import {
  Receipt, Search, Loader2, CheckCircle, Clock, XCircle,
  ArrowUpCircle, ExternalLink, RefreshCw, Filter, Eye,
  CheckCheck, Ban, CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const API = import.meta.env.VITE_API_URL ?? "";

interface Payment {
  id: number;
  studentId: number;
  studentName: string | null;
  studentEmail: string | null;
  packageId: number;
  packageName: string;
  purchasedAt: string;
  expiresAt: string | null;
  isActive: boolean;
  receiptUrl: string | null;
  receiptStatus: string;
  upgradeFromId: number | null;
  upgradePrice: string | null;
}

const RECEIPT_STATUS: Record<string, { label: string; color: string }> = {
  none:           { label: "بدون إيصال",     color: "bg-slate-100 text-slate-500" },
  pending_review: { label: "قيد المراجعة",   color: "bg-amber-100 text-amber-700" },
  approved:       { label: "موافق عليه",     color: "bg-emerald-100 text-emerald-700" },
  rejected:       { label: "مرفوض",          color: "bg-red-100 text-red-600" },
};

const STATUS_FILTERS = [
  { value: "all",            label: "الكل" },
  { value: "pending_review", label: "قيد المراجعة" },
  { value: "approved",       label: "موافق عليه" },
  { value: "rejected",       label: "مرفوض" },
  { value: "none",           label: "بدون إيصال" },
];

function isExpired(expiresAt: string | null) {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

function ReceiptModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [imgError, setImgError] = useState(false);
  const isPdf = url.toLowerCase().includes(".pdf");
  const isImage = !isPdf && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}>
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b bg-slate-50">
          <span className="font-bold text-[#0B2447] flex items-center gap-2 text-sm">
            <Receipt className="w-4 h-4 text-[#19A7CE]" /> معاينة الإيصال
          </span>
          <div className="flex items-center gap-2">
            <a href={url} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2447] text-white text-xs font-semibold hover:bg-[#19A7CE] transition-colors">
              <Eye className="w-3.5 h-3.5" /> فتح في تبويب
            </a>
            <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="p-4 flex items-center justify-center bg-slate-100 min-h-72">
          {isPdf ? (
            <iframe src={url} className="w-full rounded-lg border bg-white" style={{ height: "60vh" }} title="إيصال PDF" />
          ) : isImage && !imgError ? (
            <img src={url} alt="إيصال التحويل" className="max-w-full rounded-lg object-contain shadow-md" style={{ maxHeight: "60vh" }} onError={() => setImgError(true)} />
          ) : (
            <div className="text-center py-10">
              <Receipt className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-sm mb-5">{imgError ? "تعذّر تحميل الصورة" : "ملف مرفق"}</p>
              <a href={url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2447] text-white text-sm font-bold hover:bg-[#19A7CE] transition-colors">
                <Eye className="w-4 h-4" /> فتح الملف
              </a>
            </div>
          )}
        </div>
        <div className="px-5 py-3 border-t bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-400 truncate max-w-xs">{url.split("/").pop()}</span>
          <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 font-medium">إغلاق</button>
        </div>
      </div>
    </div>
  );
}

export default function MemberPayments() {
  const { toast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  /* ── action states ── */
  const [actionId, setActionId] = useState<number | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [actionSaving, setActionSaving] = useState(false);

  /* ── expiry dialog ── */
  const [expiryTarget, setExpiryTarget] = useState<Payment | null>(null);
  const [newExpiry, setNewExpiry] = useState("");
  const [expirySaving, setExpirySaving] = useState(false);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/member-memberships`, { cache: "no-store" });
      if (res.ok) setPayments(await res.json());
    } catch {
      toast({ title: "خطأ", description: "تعذّر تحميل المدفوعات", variant: "destructive" });
    }
    setLoading(false);
  };

  useEffect(() => { fetchPayments(); }, []);

  const patch = async (id: number, body: Record<string, unknown>) => {
    const res = await fetch(`${API}/api/member-memberships/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("فشل التحديث");
  };

  /* ── approve / reject ── */
  const handleAction = async () => {
    if (!actionId || !actionType) return;
    setActionSaving(true);
    try {
      if (actionType === "approve") {
        await patch(actionId, { receiptStatus: "approved" });
        toast({ title: "✅ تم القبول", description: "تمت الموافقة على الإيصال وتفعيل العضوية" });
      } else {
        await patch(actionId, { receiptStatus: "rejected", isActive: false });
        toast({ title: "🚫 تم الرفض", description: "تم رفض الإيصال وتعطيل العضوية" });
      }
      await fetchPayments();
    } catch {
      toast({ title: "خطأ", variant: "destructive" });
    }
    setActionSaving(false);
    setActionId(null);
    setActionType(null);
  };

  /* ── change expiry ── */
  const openExpiryDialog = (p: Payment) => {
    setExpiryTarget(p);
    setNewExpiry(p.expiresAt ? p.expiresAt.split("T")[0] : "");
  };

  const handleSaveExpiry = async () => {
    if (!expiryTarget) return;
    setExpirySaving(true);
    try {
      await patch(expiryTarget.id, { expiresAt: newExpiry ? new Date(newExpiry).toISOString() : null });
      toast({ title: "✅ تم تحديث التاريخ" });
      await fetchPayments();
      setExpiryTarget(null);
    } catch {
      toast({ title: "خطأ", variant: "destructive" });
    }
    setExpirySaving(false);
  };

  const filtered = payments.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (p.studentName ?? "").toLowerCase().includes(q) ||
      (p.studentEmail ?? "").toLowerCase().includes(q) ||
      p.packageName.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || p.receiptStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  const total = payments.length;
  const pending = payments.filter(p => p.receiptStatus === "pending_review").length;
  const approved = payments.filter(p => p.receiptStatus === "approved").length;
  const noReceipt = payments.filter(p => p.receiptStatus === "none").length;

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0B2447] flex items-center gap-2">
              <Receipt className="w-6 h-6 text-[#19A7CE]" />
              مدفوعات العضويات
            </h1>
            <p className="text-slate-500 text-sm mt-0.5">سجل كامل بجميع اشتراكات الأعضاء وحالة إيصالاتهم</p>
          </div>
          <Button variant="outline" onClick={fetchPayments} disabled={loading}
            className="flex items-center gap-2 border-slate-200">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            تحديث
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "إجمالي الاشتراكات", value: total,     color: "text-[#0B2447]", bg: "bg-[#0B2447]/5" },
            { label: "قيد المراجعة",       value: pending,   color: "text-amber-600",  bg: "bg-amber-50" },
            { label: "موافق عليها",         value: approved,  color: "text-emerald-600",bg: "bg-emerald-50" },
            { label: "بدون إيصال",          value: noReceipt, color: "text-slate-500",  bg: "bg-slate-50" },
          ].map(s => (
            <div key={s.label} className={`rounded-2xl border border-slate-100 shadow-sm p-4 ${s.bg}`}>
              <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="بحث بالاسم أو الإيميل أو الباقة…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pr-9 text-sm"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
            {STATUS_FILTERS.map(f => (
              <button key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  statusFilter === f.value
                    ? "bg-[#0B2447] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-slate-400">
              <Receipt className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>لا توجد نتائج</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">#</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">العضو</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">الباقة</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">الاشتراك</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">الانتهاء</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">حالة الإيصال</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">الحالة</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => {
                    const expired = isExpired(p.expiresAt);
                    const rs = RECEIPT_STATUS[p.receiptStatus] ?? RECEIPT_STATUS.none;
                    return (
                      <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3 text-slate-400 text-xs">#{p.id}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                              {(p.studentName ?? "؟").charAt(0)}
                            </div>
                            <div>
                              <Link href={`/members/${p.studentId}`}
                                className="font-medium text-[#0B2447] hover:text-[#19A7CE] flex items-center gap-1 transition-colors">
                                {p.studentName ?? `#${p.studentId}`}
                                <ExternalLink className="w-3 h-3 opacity-40" />
                              </Link>
                              <div className="text-[10px] text-slate-400">{p.studentEmail}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-700 whitespace-nowrap">{p.packageName}</span>
                            {p.upgradeFromId && (
                              <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold whitespace-nowrap">
                                <ArrowUpCircle className="w-2.5 h-2.5" /> ترقية
                              </span>
                            )}
                          </div>
                          {p.upgradePrice && (
                            <div className="text-[10px] text-slate-400">فرق: {p.upgradePrice} ر.س</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(p.purchasedAt).toLocaleDateString("ar-SA")}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          {p.expiresAt ? (
                            <span className={expired ? "text-red-500 font-semibold" : "text-slate-500"}>
                              {new Date(p.expiresAt).toLocaleDateString("ar-SA")}
                              {expired && " ✗"}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${rs.color}`}>
                            {rs.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {p.isActive && !expired ? (
                            <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium whitespace-nowrap">
                              <CheckCircle className="w-3.5 h-3.5" /> نشط
                            </span>
                          ) : expired ? (
                            <span className="flex items-center gap-1 text-xs text-slate-400 whitespace-nowrap">
                              <Clock className="w-3.5 h-3.5" /> منتهي
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-xs text-red-400 whitespace-nowrap">
                              <XCircle className="w-3.5 h-3.5" /> غير نشط
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {/* عرض الإيصال */}
                            {p.receiptUrl && (
                              <button
                                onClick={() => setReceiptPreview(p.receiptUrl)}
                                title="عرض الإيصال"
                                className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 transition-colors">
                                <Receipt className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {/* قبول */}
                            <button
                              disabled={p.receiptStatus === "approved"}
                              onClick={() => { setActionId(p.id); setActionType("approve"); }}
                              title="قبول الإيصال وتفعيل العضوية"
                              className={`p-1.5 rounded-lg border transition-colors ${
                                p.receiptStatus === "approved"
                                  ? "bg-emerald-50 text-emerald-300 border-emerald-100 cursor-not-allowed opacity-50"
                                  : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200"
                              }`}>
                              <CheckCheck className="w-3.5 h-3.5" />
                            </button>
                            {/* رفض */}
                            <button
                              disabled={p.receiptStatus === "rejected"}
                              onClick={() => { setActionId(p.id); setActionType("reject"); }}
                              title="رفض الإيصال"
                              className={`p-1.5 rounded-lg border transition-colors ${
                                p.receiptStatus === "rejected"
                                  ? "bg-red-50 text-red-300 border-red-100 cursor-not-allowed opacity-50"
                                  : "bg-red-50 text-red-500 hover:bg-red-100 border-red-200"
                              }`}>
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                            {/* تغيير تاريخ الانتهاء */}
                            <button
                              onClick={() => openExpiryDialog(p)}
                              title="تغيير تاريخ الانتهاء"
                              className="p-1.5 rounded-lg bg-violet-50 text-violet-600 hover:bg-violet-100 border border-violet-200 transition-colors">
                              <CalendarDays className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!loading && filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 text-xs text-slate-400 text-left">
              {filtered.length} من {payments.length} اشتراك
            </div>
          )}
        </div>
      </div>

      {/* ── Receipt Modal ── */}
      {receiptPreview && (
        <ReceiptModal url={receiptPreview} onClose={() => setReceiptPreview(null)} />
      )}

      {/* ── Approve / Reject Confirm Dialog ── */}
      <AlertDialog open={!!actionId} onOpenChange={open => { if (!open) { setActionId(null); setActionType(null); } }}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className={actionType === "approve" ? "text-emerald-700" : "text-red-600"}>
              {actionType === "approve" ? "✅ تأكيد القبول" : "🚫 تأكيد الرفض"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {actionType === "approve"
                ? "سيتم قبول الإيصال وتفعيل العضوية تلقائياً. هل أنت متأكد؟"
                : "سيتم رفض الإيصال وتعطيل العضوية. هل أنت متأكد؟"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel disabled={actionSaving}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionSaving}
              onClick={handleAction}
              className={actionType === "approve"
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-red-600 hover:bg-red-700 text-white"}>
              {actionSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : actionType === "approve" ? "قبول" : "رفض"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Change Expiry Dialog ── */}
      <Dialog open={!!expiryTarget} onOpenChange={open => { if (!open) setExpiryTarget(null); }}>
        <DialogContent dir="rtl" className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#0B2447]">
              <CalendarDays className="w-5 h-5 text-[#19A7CE]" />
              تغيير تاريخ انتهاء العضوية
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {expiryTarget && (
              <p className="text-sm text-slate-500">
                العضو: <span className="font-semibold text-slate-700">{expiryTarget.studentName}</span>
                {" — "}
                <span className="text-[#19A7CE]">{expiryTarget.packageName}</span>
              </p>
            )}
            <div className="space-y-1.5">
              <Label className="text-slate-700 text-sm">تاريخ الانتهاء الجديد</Label>
              <Input
                type="date"
                value={newExpiry}
                onChange={e => setNewExpiry(e.target.value)}
                className="text-sm"
              />
              <p className="text-[11px] text-slate-400">اتركه فارغاً لإزالة تاريخ الانتهاء (عضوية مفتوحة)</p>
            </div>
          </div>
          <DialogFooter className="flex-row-reverse gap-2">
            <Button variant="outline" onClick={() => setExpiryTarget(null)} disabled={expirySaving}>
              إلغاء
            </Button>
            <Button
              onClick={handleSaveExpiry}
              disabled={expirySaving}
              className="bg-[#0B2447] hover:bg-[#19A7CE] text-white">
              {expirySaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "حفظ التاريخ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
