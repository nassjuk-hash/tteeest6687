import { useState, useEffect } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import {
  Receipt, Search, Loader2, CheckCircle, Clock, XCircle,
  ArrowUpCircle, ExternalLink, RefreshCw, Filter, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/member-memberships`);
      if (res.ok) setPayments(await res.json());
    } catch {
      toast({ title: "خطأ", description: "تعذّر تحميل المدفوعات", variant: "destructive" });
    }
    setLoading(false);
  };

  useEffect(() => { fetchPayments(); }, []);

  const filtered = payments.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (p.studentName ?? "").toLowerCase().includes(q) ||
      (p.studentEmail ?? "").toLowerCase().includes(q) ||
      p.packageName.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || p.receiptStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  // stats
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
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">#</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">العضو</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">الباقة</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">تاريخ الاشتراك</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">الانتهاء</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">حالة الإيصال</th>
                  <th className="text-right px-5 py-3 font-semibold text-slate-600">الاشتراك</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const expired = isExpired(p.expiresAt);
                  const rs = RECEIPT_STATUS[p.receiptStatus] ?? RECEIPT_STATUS.none;
                  return (
                    <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3 text-slate-400 text-xs">#{p.id}</td>
                      <td className="px-5 py-3">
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
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-700">{p.packageName}</span>
                          {p.upgradeFromId && (
                            <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold">
                              <ArrowUpCircle className="w-2.5 h-2.5" /> ترقية
                            </span>
                          )}
                        </div>
                        {p.upgradePrice && (
                          <div className="text-[10px] text-slate-400">فرق السعر: {p.upgradePrice} ر.س</div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {new Date(p.purchasedAt).toLocaleDateString("ar-SA")}
                      </td>
                      <td className="px-5 py-3 text-xs">
                        {p.expiresAt ? (
                          <span className={expired ? "text-red-500" : "text-slate-500"}>
                            {new Date(p.expiresAt).toLocaleDateString("ar-SA")}
                            {expired && " ✗"}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${rs.color}`}>
                          {rs.label}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {p.isActive && !expired ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <CheckCircle className="w-3.5 h-3.5" /> نشط
                          </span>
                        ) : expired ? (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <Clock className="w-3.5 h-3.5" /> منتهي
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-red-400">
                            <XCircle className="w-3.5 h-3.5" /> غير نشط
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {p.receiptUrl && (
                          <button
                            onClick={() => setReceiptPreview(p.receiptUrl)}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 border border-blue-200 transition-colors">
                            <Receipt className="w-3 h-3" /> عرض
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {!loading && filtered.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 text-xs text-slate-400 text-left">
              {filtered.length} من {payments.length} اشتراك
            </div>
          )}
        </div>
      </div>

      {/* receipt modal */}
      {receiptPreview && (
        <ReceiptModal url={receiptPreview} onClose={() => setReceiptPreview(null)} />
      )}
    </AdminLayout>
  );
}
