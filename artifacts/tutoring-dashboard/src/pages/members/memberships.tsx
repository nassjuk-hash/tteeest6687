import { useState, useEffect } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus, Trash2, Package, Loader2, Search, Shield, Calendar,
  CheckCircle, Clock, XCircle, Eye, RefreshCw, FileCheck,
  User, Mail, ExternalLink, Receipt, Pencil, PowerOff, Power,
  StickyNote,
} from "lucide-react";

interface Membership {
  id: number; studentId: number; studentName: string | null; studentEmail: string | null;
  packageId: number; packageName: string; permissions: string[];
  remainingSessions: number; totalSessions: number;
  purchasedAt: string; expiresAt: string | null; isActive: boolean;
  receiptUrl: string | null; receiptStatus: string;
  upgradeFromId: number | null; upgradePrice: string | null;
}

interface PendingMembership {
  id: number; student_id: number; package_id: number; package_name: string;
  purchased_at: string; expires_at: string | null; is_active: boolean;
  receipt_url: string | null; receipt_status: string; admin_notes: string | null;
  remaining_sessions: number; total_sessions: number;
  student_name: string | null; student_email: string | null; student_phone: string | null;
  price: string | null; permissions: string[] | null;
  upgrade_from_id: number | null; upgrade_price: string | null; from_package_name: string | null;
}

interface Student { id: number; name: string; email: string; }
interface Package { id: number; name: string; permissions: string[]; validityDays: number; sessions: number; price: number; }

const BASE = "/api";

const PERMISSION_LABELS: Record<string, string> = {
  cme_courses:       "كورسات CME المعتمدة",
  workshops:         "ورش العمل",
  risk_management:   "إدارة المخاطر",
  ai_tools:          "الأدوات الذكية",
  research_library:  "المكتبة البحثية",
  live_sessions:     "الجلسات المباشرة",
  certificates:      "الشهادات الإلكترونية",
  expert_consult:    "استشارات الخبراء",
  premium_content:   "المحتوى المميز",
  quizzes:           "الاختبارات",
  all_courses:       "جميع الدورات",
};

const RECEIPT_STATUS: Record<string, { label: string; color: string }> = {
  none:           { label: "لا إيصال",       color: "bg-slate-100 text-slate-500" },
  pending_review: { label: "قيد المراجعة",   color: "bg-amber-50 text-amber-700" },
  approved:       { label: "موافق عليه",     color: "bg-emerald-50 text-emerald-700" },
  rejected:       { label: "مرفوض",          color: "bg-red-50 text-red-700" },
};

type TabType = "active" | "pending";

/* ── Receipt Preview Modal ───────────────────────────────────────── */
function ReceiptModal({ url, onClose }: { url: string; onClose: () => void }) {
  const [imgError, setImgError] = useState(false);
  const isPdf = url.toLowerCase().includes(".pdf");
  const isImage = !isPdf && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}>
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b bg-slate-50">
          <span className="font-bold text-[#0B2447] flex items-center gap-2 text-sm">
            <FileCheck className="w-4 h-4 text-[#19A7CE]" /> معاينة الإيصال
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

        {/* Content */}
        <div className="p-4 flex items-center justify-center bg-slate-100 min-h-72">
          {isPdf ? (
            <iframe
              src={url}
              className="w-full rounded-lg border bg-white"
              style={{ height: "60vh" }}
              title="إيصال PDF"
            />
          ) : isImage && !imgError ? (
            <img
              src={url}
              alt="إيصال التحويل"
              className="max-w-full rounded-lg object-contain shadow-md"
              style={{ maxHeight: "60vh" }}
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="text-center py-10">
              <FileCheck className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-sm mb-5">
                {imgError ? "تعذّر تحميل الصورة" : "ملف مرفق"}
              </p>
              <a href={url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2447] text-white text-sm font-bold hover:bg-[#19A7CE] transition-colors">
                <Eye className="w-4 h-4" /> فتح الملف
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-400 truncate max-w-xs" title={url}>{url.split("/").pop()}</span>
          <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 font-medium">إغلاق</button>
        </div>
      </div>
    </div>
  );
}

export default function MembershipsPage() {
  const { toast } = useToast();

  /* ── shared state ──────────────────────────────────────────── */
  const [tab, setTab] = useState<TabType>("active");

  /* ── active memberships ────────────────────────────────────── */
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ studentId: "", packageId: "", expiresAt: "" });
  const [studentSearch, setStudentSearch] = useState("");

  /* ── pending memberships ───────────────────────────────────── */
  const [pending, setPending] = useState<PendingMembership[]>([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingSearch, setPendingSearch] = useState("");
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [actionNotes, setActionNotes] = useState("");
  const [actionDialog, setActionDialog] = useState<{ id: number; type: "activate" | "reject" } | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  /* ── edit membership dialog ────────────────────────────────── */
  const [editDialog, setEditDialog] = useState<{
    id: number;
    packageName: string;
    studentName: string | null;
    expiresAt: string;
    remainingSessions: number;
    totalSessions: number;
    isActive: boolean;
    adminNotes: string;
  } | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  /* ── fetch active memberships ──────────────────────────────── */
  const fetchAll = async () => {
    setLoading(true);
    try {
      const opts: RequestInit = { cache: "no-store" };
      const [mRes, sRes, pRes] = await Promise.all([
        fetch(`${BASE}/member-memberships`, opts),
        fetch(`${BASE}/students?limit=500`, opts),
        fetch(`${BASE}/packages`, opts),
      ]);
      const mData = mRes.ok ? await mRes.json() : [];
      const sData = sRes.ok ? await sRes.json() : {};
      const pData = pRes.ok ? await pRes.json() : [];
      setMemberships(Array.isArray(mData) ? mData : []);
      const studentsArr = Array.isArray(sData) ? sData : (sData?.students ?? []);
      setStudents(studentsArr);
      setPackages(Array.isArray(pData) ? pData.filter((p: Package & { isActive: boolean }) => p.isActive) : []);
    } catch { toast({ title: "خطأ في التحميل", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  /* ── fetch pending memberships ─────────────────────────────── */
  const fetchPending = async () => {
    setPendingLoading(true);
    try {
      const r = await fetch(`${BASE}/members/pending-memberships`, { cache: "no-store" });
      const d = r.ok ? await r.json() : [];
      setPending(Array.isArray(d) ? d : []);
    } catch { toast({ title: "خطأ في تحميل الطلبات", variant: "destructive" }); }
    finally { setPendingLoading(false); }
  };

  useEffect(() => { fetchAll(); fetchPending(); }, []);

  const refresh = async () => {
    const r = await fetch(`${BASE}/member-memberships`, { cache: "no-store" });
    const d = r.ok ? await r.json() : [];
    setMemberships(Array.isArray(d) ? d : []);
  };

  /* ── assign membership ─────────────────────────────────────── */
  const selectedPackage = packages.find(p => String(p.id) === form.packageId);

  const handleAssign = async () => {
    if (!form.studentId || !form.packageId) {
      toast({ title: "اختر العضو والباقة", variant: "destructive" }); return;
    }
    setSaving(true);
    try {
      const r = await fetch(`${BASE}/member-memberships`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: parseInt(form.studentId),
          packageId: parseInt(form.packageId),
          expiresAt: form.expiresAt || null,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "خطأ");
      toast({ title: "تم تعيين العضوية وتفعيل الصلاحيات" });
      setDialogOpen(false);
      setForm({ studentId: "", packageId: "", expiresAt: "" });
      setStudentSearch("");
      refresh();
    } catch (err: any) {
      toast({ title: err.message ?? "حدث خطأ", variant: "destructive" });
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await fetch(`${BASE}/member-memberships/${deleteId}`, { method: "DELETE" });
    toast({ title: "تم إلغاء العضوية" });
    setDeleteId(null);
    refresh();
  };

  /* ── edit membership ───────────────────────────────────────── */
  const openEdit = (m: Membership) => {
    setEditDialog({
      id: m.id,
      packageName: m.packageName,
      studentName: m.studentName,
      expiresAt: m.expiresAt ? m.expiresAt.slice(0, 10) : "",
      remainingSessions: m.remainingSessions,
      totalSessions: m.totalSessions,
      isActive: m.isActive,
      adminNotes: "",
    });
  };

  const handleEditSave = async () => {
    if (!editDialog) return;
    setEditSaving(true);
    try {
      const r = await fetch(`${BASE}/member-memberships/${editDialog.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expiresAt: editDialog.expiresAt || null,
          remainingSessions: editDialog.remainingSessions,
          totalSessions: editDialog.totalSessions,
          adminNotes: editDialog.adminNotes || null,
        }),
      });
      if (!r.ok) throw new Error((await r.json()).error ?? "خطأ");
      toast({ title: "تم تحديث العضوية بنجاح" });
      setEditDialog(null);
      refresh();
    } catch (err: any) {
      toast({ title: err.message ?? "حدث خطأ", variant: "destructive" });
    } finally { setEditSaving(false); }
  };

  /* ── toggle active/inactive ────────────────────────────────── */
  const handleToggleActive = async (m: Membership) => {
    setTogglingId(m.id);
    try {
      const r = await fetch(`${BASE}/member-memberships/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !m.isActive }),
      });
      if (!r.ok) throw new Error((await r.json()).error ?? "خطأ");
      toast({ title: m.isActive ? "تم إيقاف العضوية" : "تم إعادة تفعيل العضوية" });
      refresh();
    } catch (err: any) {
      toast({ title: err.message ?? "حدث خطأ", variant: "destructive" });
    } finally { setTogglingId(null); }
  };

  /* ── activate / reject pending membership ──────────────────── */
  const handleAction = async () => {
    if (!actionDialog) return;
    const { id, type } = actionDialog;
    const url = `${BASE}/members/memberships/${id}/${type}`;
    try {
      const r = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_notes: actionNotes || null }),
      });
      if (!r.ok) throw new Error("خطأ");
      toast({ title: type === "activate" ? "تم تفعيل العضوية والصلاحيات ✓" : "تم رفض الطلب" });
      setActionDialog(null);
      setActionNotes("");
      fetchPending();
      if (type === "activate") refresh();
    } catch { toast({ title: "حدث خطأ", variant: "destructive" }); }
  };

  /* ── derived ───────────────────────────────────────────────── */
  const filtered = memberships.filter(m => {
    if (!search) return true;
    return (m.studentName ?? "").includes(search) || (m.studentEmail ?? "").includes(search) || m.packageName.includes(search);
  });

  const filteredStudents = students.filter(s =>
    !studentSearch || s.name.includes(studentSearch) || s.email.includes(studentSearch)
  );

  const filteredPending = pending.filter(p =>
    !pendingSearch ||
    (p.student_name ?? "").includes(pendingSearch) ||
    (p.student_email ?? "").includes(pendingSearch) ||
    p.package_name.includes(pendingSearch)
  );

  const isExpired = (expiresAt: string | null) => expiresAt && new Date(expiresAt) < new Date();

  const pendingWithoutReceipt = pending.filter(p => p.receipt_status === "none").length;
  const pendingWithReceipt    = pending.filter(p => p.receipt_status === "pending_review").length;

  /* ══ RENDER ═══════════════════════════════════════════════════ */
  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Package className="w-6 h-6 text-[#19A7CE]" />
              عضويات الأعضاء
            </h1>
            <p className="text-slate-500 text-sm mt-1">تعيين وإدارة عضويات الأعضاء والصلاحيات</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { fetchAll(); fetchPending(); }}
              className="p-2 rounded-xl border hover:bg-slate-50 text-slate-500 transition-colors">
              <RefreshCw className="w-4 h-4" />
            </button>
            <Button onClick={() => setDialogOpen(true)} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white gap-2">
              <Plus className="w-4 h-4" /> تعيين عضوية يدوي
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "عضويات نشطة",       val: memberships.length,                                                    color: "text-emerald-600" },
            { label: "طلبات انتظار",       val: pending.length,                                                        color: "text-amber-600" },
            { label: "إيصال مرفوع",        val: pendingWithReceipt,                                                    color: "text-blue-600" },
            { label: "أعضاء مميزون",       val: new Set(memberships.map(m => m.studentId)).size,                       color: "text-purple-600" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <div className={`text-3xl font-black ${s.color}`}>{s.val}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
          <button onClick={() => setTab("active")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${tab === "active" ? "bg-white shadow-sm text-[#0B2447]" : "text-slate-500 hover:text-slate-700"}`}>
            <CheckCircle className="w-4 h-4" />
            العضويات النشطة
            <span className="text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold">{memberships.length}</span>
          </button>
          <button onClick={() => setTab("pending")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all relative ${tab === "pending" ? "bg-white shadow-sm text-[#0B2447]" : "text-slate-500 hover:text-slate-700"}`}>
            <Clock className="w-4 h-4" />
            طلبات الانتظار
            {pending.length > 0 && (
              <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">{pending.length}</span>
            )}
          </button>
        </div>

        {/* ══════════════════════════════════════════════════
            TAB: ACTIVE MEMBERSHIPS
        ══════════════════════════════════════════════════ */}
        {tab === "active" && (
          <>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو البريد أو الباقة..." className="pr-9" />
            </div>

            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20 text-slate-400">
                <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد عضويات مسجلة.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">العضو</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الباقة</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الصلاحيات</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الجلسات</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الانتهاء</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الإيصال</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(m => {
                      const expired = isExpired(m.expiresAt);
                      return (
                        <tr key={m.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${expired ? "opacity-60" : ""}`}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                {(m.studentName ?? "؟").charAt(0)}
                              </div>
                              <div>
                                <Link href={`/students/${m.studentId}`}
                                  className="font-medium text-[#0B2447] hover:text-[#19A7CE] flex items-center gap-1 transition-colors">
                                  {m.studentName ?? `#${m.studentId}`}
                                  <ExternalLink className="w-3 h-3 opacity-40" />
                                </Link>
                                <div className="text-xs text-slate-400">{m.studentEmail ?? ""}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-[#0B2447]/10 text-[#0B2447]">
                              {m.packageName}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {m.permissions.length === 0 ? (
                              <span className="text-slate-400 text-xs">لا صلاحيات محددة</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {m.permissions.slice(0, 3).map(p => (
                                  <span key={p} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                                    <CheckCircle className="w-2.5 h-2.5" />
                                    {PERMISSION_LABELS[p] ?? p}
                                  </span>
                                ))}
                                {m.permissions.length > 3 && (
                                  <span className="text-[10px] text-slate-400">+{m.permissions.length - 3}</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {m.remainingSessions} / {m.totalSessions}
                          </td>
                          <td className="px-4 py-3">
                            {m.expiresAt ? (
                              <span className={`flex items-center gap-1 text-xs ${expired ? "text-red-500" : "text-slate-500"}`}>
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(m.expiresAt).toLocaleDateString("ar-SA")}
                                {expired && " (منتهية)"}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">غير محدد</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {m.receiptUrl ? (
                              <button
                                onClick={() => setReceiptPreview(m.receiptUrl)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors border border-blue-200">
                                <Receipt className="w-3 h-3" />
                                عرض
                              </button>
                            ) : (
                              <span className="text-xs text-slate-300">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              {/* Edit */}
                              <button
                                title="تعديل"
                                onClick={() => openEdit(m)}
                                className="p-1.5 rounded-lg hover:bg-[#19A7CE]/10 text-slate-400 hover:text-[#19A7CE] transition-colors">
                                <Pencil className="w-4 h-4" />
                              </button>
                              {/* Toggle active */}
                              <button
                                title={m.isActive ? "إيقاف العضوية" : "إعادة تفعيل العضوية"}
                                onClick={() => handleToggleActive(m)}
                                disabled={togglingId === m.id}
                                className={`p-1.5 rounded-lg transition-colors ${m.isActive
                                  ? "hover:bg-amber-50 text-amber-400 hover:text-amber-600"
                                  : "hover:bg-emerald-50 text-slate-300 hover:text-emerald-600"}`}>
                                {togglingId === m.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : m.isActive ? (
                                  <PowerOff className="w-4 h-4" />
                                ) : (
                                  <Power className="w-4 h-4" />
                                )}
                              </button>
                              {/* Delete */}
                              <button
                                title="حذف العضوية"
                                onClick={() => setDeleteId(m.id)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 hover:text-red-500 transition-colors">
                                <Trash2 className="w-4 h-4" />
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
          </>
        )}

        {/* ══════════════════════════════════════════════════
            TAB: PENDING MEMBERSHIPS
        ══════════════════════════════════════════════════ */}
        {tab === "pending" && (
          <>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={pendingSearch} onChange={e => setPendingSearch(e.target.value)}
                placeholder="بحث بالاسم أو البريد أو الباقة..." className="pr-9" />
            </div>

            {pendingLoading ? (
              <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
            ) : filteredPending.length === 0 ? (
              <div className="text-center py-20 text-slate-400">
                <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="font-semibold">لا توجد طلبات انتظار</p>
                <p className="text-xs mt-1">عندما يشترك عضو ويرفع إيصال تحويل، ستظهر طلباته هنا.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPending.map(p => {
                  const statusCfg = RECEIPT_STATUS[p.receipt_status] ?? RECEIPT_STATUS.none;
                  const perms = Array.isArray(p.permissions) ? p.permissions : [];
                  return (
                    <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                      <div className="flex flex-col sm:flex-row items-start gap-4">
                        {/* Member info */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                            {(p.student_name ?? "؟").charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                              {p.student_name ?? `#${p.student_id}`}
                              {p.upgrade_from_id && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                                  ⬆ ترقية
                                </span>
                              )}
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusCfg.color}`}>
                                {statusCfg.label}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5 flex-wrap">
                              {p.student_email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{p.student_email}</span>}
                              {p.student_phone && <span>{p.student_phone}</span>}
                            </div>
                          </div>
                        </div>

                        {/* Package + date */}
                        <div className="flex flex-col gap-1 text-right sm:text-left flex-shrink-0">
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#0B2447]/10 text-[#0B2447]">
                            {p.package_name}
                          </span>
                          <span className="text-xs text-slate-400 flex items-center gap-1 justify-end">
                            <Calendar className="w-3 h-3" />
                            {new Date(p.purchased_at).toLocaleDateString("ar-SA")}
                          </span>
                          {p.upgrade_from_id && p.upgrade_price ? (
                            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                              فرق الترقية: {parseFloat(p.upgrade_price).toLocaleString()} $
                            </span>
                          ) : p.price ? (
                            <span className="text-xs font-bold text-slate-600">{parseFloat(p.price).toLocaleString()} $</span>
                          ) : null}
                          {p.upgrade_from_id && p.from_package_name && (
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              من: {p.from_package_name} ← {p.package_name}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Permissions preview */}
                      {perms.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {perms.map(perm => (
                            <span key={perm} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                              <CheckCircle className="w-2.5 h-2.5" />
                              {PERMISSION_LABELS[perm] ?? perm}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Admin notes */}
                      {p.admin_notes && (
                        <div className="mt-3 bg-slate-50 rounded-lg p-3 text-xs text-slate-500 border border-slate-100">
                          ملاحظات: {p.admin_notes}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="mt-4 flex items-center gap-2 flex-wrap">
                        {/* Receipt */}
                        {p.receipt_url ? (
                          <button
                            onClick={() => setReceiptPreview(p.receipt_url)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors">
                            <Eye className="w-3.5 h-3.5" />
                            عرض الإيصال
                          </button>
                        ) : (
                          <span className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-400 text-xs">
                            <FileCheck className="w-3.5 h-3.5" />
                            لم يُرفع إيصال بعد
                          </span>
                        )}

                        {/* Activate */}
                        <button
                          onClick={() => { setActionDialog({ id: p.id, type: "activate" }); setActionNotes(""); }}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold transition-colors"
                          style={{ background: "linear-gradient(135deg,#059669,#10b981)" }}>
                          <CheckCircle className="w-3.5 h-3.5" />
                          تفعيل العضوية
                        </button>

                        {/* Reject */}
                        <button
                          onClick={() => { setActionDialog({ id: p.id, type: "reject" }); setActionNotes(""); }}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 text-xs font-bold transition-colors">
                          <XCircle className="w-3.5 h-3.5" />
                          رفض
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── Assign Dialog ─────────────────────────────────── */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#19A7CE]" />
                تعيين عضوية يدوي
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label className="mb-2 block">بحث عن العضو *</Label>
                <Input value={studentSearch} onChange={e => setStudentSearch(e.target.value)} placeholder="اسم أو بريد إلكتروني..." />
                <div className="mt-2 max-h-40 overflow-y-auto border rounded-lg bg-white">
                  {filteredStudents.slice(0, 10).map(s => (
                    <button key={s.id} onClick={() => { setForm(p => ({ ...p, studentId: String(s.id) })); setStudentSearch(s.name); }}
                      className={`w-full text-right px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2 transition-colors ${form.studentId === String(s.id) ? "bg-blue-50 text-blue-700" : ""}`}>
                      <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold">{s.name.charAt(0)}</div>
                      <span className="font-medium">{s.name}</span>
                      <span className="text-slate-400 text-xs mr-auto">{s.email}</span>
                    </button>
                  ))}
                  {filteredStudents.length === 0 && <p className="text-slate-400 text-sm text-center py-3">لا نتائج</p>}
                </div>
              </div>

              <div>
                <Label>الباقة / خطة العضوية *</Label>
                <select value={form.packageId} onChange={e => setForm(p => ({ ...p, packageId: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm bg-white">
                  <option value="">— اختر الباقة —</option>
                  {packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              {selectedPackage && selectedPackage.permissions.length > 0 && (
                <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                  <p className="text-xs font-semibold text-emerald-700 mb-2">صلاحيات هذه الباقة:</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedPackage.permissions.map(p => (
                      <span key={p} className="text-[10px] px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle className="w-2.5 h-2.5" />
                        {PERMISSION_LABELS[p] ?? p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <Label>تاريخ انتهاء الصلاحية (اختياري — الافتراضي حسب الباقة)</Label>
                <Input type="date" value={form.expiresAt} onChange={e => setForm(p => ({ ...p, expiresAt: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleAssign} disabled={saving || !form.studentId || !form.packageId}
                style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "تعيين العضوية"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Activate / Reject Dialog ─────────────────────── */}
        <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
          <DialogContent className="sm:max-w-sm" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {actionDialog?.type === "activate"
                  ? <><CheckCircle className="w-5 h-5 text-emerald-500" /> تفعيل العضوية والصلاحيات</>
                  : <><XCircle className="w-5 h-5 text-red-500" /> رفض طلب الاشتراك</>}
              </DialogTitle>
            </DialogHeader>
            <div className="py-2 space-y-3">
              {actionDialog?.type === "activate" && (
                <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100 text-sm text-emerald-700">
                  سيتم تفعيل العضوية فوراً وستُفتح جميع الصلاحيات المرتبطة بباقة العضو.
                </div>
              )}
              <div>
                <Label className="mb-1 block text-sm">ملاحظات للعضو (اختياري)</Label>
                <Textarea value={actionNotes} onChange={e => setActionNotes(e.target.value)}
                  placeholder="أي ملاحظة..." rows={2} />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setActionDialog(null)}>إلغاء</Button>
              <Button onClick={handleAction}
                className={`text-white ${actionDialog?.type === "activate" ? "" : "bg-red-500 hover:bg-red-600"}`}
                style={actionDialog?.type === "activate" ? { background: "linear-gradient(135deg,#059669,#10b981)" } : {}}>
                {actionDialog?.type === "activate" ? "تفعيل العضوية" : "رفض الطلب"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Edit Membership Dialog ────────────────────────── */}
        <Dialog open={!!editDialog} onOpenChange={() => setEditDialog(null)}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-[#0B2447]">
                <Pencil className="w-4 h-4 text-[#19A7CE]" />
                تعديل العضوية
              </DialogTitle>
            </DialogHeader>
            {editDialog && (
              <div className="space-y-4 pt-2">
                <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600 flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#19A7CE]" />
                  <span className="font-semibold text-[#0B2447]">{editDialog.packageName}</span>
                  <span className="text-slate-400">—</span>
                  <span>{editDialog.studentName ?? "—"}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-semibold text-slate-600 mb-1 block">الجلسات المتبقية</Label>
                    <Input
                      type="number" min={0}
                      value={editDialog.remainingSessions}
                      onChange={e => setEditDialog(d => d ? { ...d, remainingSessions: parseInt(e.target.value) || 0 } : d)}
                      className="text-center"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-semibold text-slate-600 mb-1 block">إجمالي الجلسات</Label>
                    <Input
                      type="number" min={0}
                      value={editDialog.totalSessions}
                      onChange={e => setEditDialog(d => d ? { ...d, totalSessions: parseInt(e.target.value) || 0 } : d)}
                      className="text-center"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-600 mb-1 block">تاريخ انتهاء العضوية</Label>
                  <Input
                    type="date"
                    value={editDialog.expiresAt}
                    onChange={e => setEditDialog(d => d ? { ...d, expiresAt: e.target.value } : d)}
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                    <StickyNote className="w-3.5 h-3.5" /> ملاحظات إدارية
                  </Label>
                  <Textarea
                    placeholder="ملاحظات داخلية (اختيارية)…"
                    value={editDialog.adminNotes}
                    onChange={e => setEditDialog(d => d ? { ...d, adminNotes: e.target.value } : d)}
                    className="resize-none h-20 text-sm"
                  />
                </div>
              </div>
            )}
            <DialogFooter className="gap-2">
              <button onClick={() => setEditDialog(null)} className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-colors">
                إلغاء
              </button>
              <button
                onClick={handleEditSave}
                disabled={editSaving}
                className="px-5 py-2 rounded-xl text-sm font-bold text-white transition-colors disabled:opacity-60 flex items-center gap-2"
                style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                {editSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                حفظ التعديلات
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Receipt Preview Modal ─────────────────────────── */}
        {receiptPreview && (
          <ReceiptModal url={receiptPreview} onClose={() => setReceiptPreview(null)} />
        )}

        {/* ── Delete Confirm ─────────────────────────────────── */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>إلغاء العضوية</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من إلغاء هذه العضوية؟</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">إلغاء العضوية</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
