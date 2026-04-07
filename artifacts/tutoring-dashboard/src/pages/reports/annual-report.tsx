import { useState, useEffect } from "react";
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
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  FileText, Plus, Trash2, Edit, Lock, Unlock, Eye, EyeOff,
  Loader2, Search, Mail, Building2, CheckCircle, Clock,
  XCircle, ChevronUp, ChevronDown, RefreshCw, MessageSquare,
  Download, BarChart3, BookOpen, Globe,
} from "lucide-react";

const BASE = "/api";
const NAVY = "#0B2447";
const TEAL = "#19A7CE";
const GOLD = "#F5A623";

interface Chapter {
  id: number; title: string; description: string | null;
  chapter_number: number; is_locked: boolean; is_visible: boolean;
  pdf_url: string | null; sort_order: number;
  created_at: string; updated_at: string;
}

interface AccessRequest {
  id: number; full_name: string; email: string;
  organization: string | null; message: string | null;
  status: "pending" | "contacted" | "approved" | "rejected";
  notes: string | null; created_at: string;
}

type Tab = "chapters" | "requests" | "stats";

/* ─── Status badge ─────────────────────────────────────────────── */
const STATUS_CONFIG = {
  pending:   { label: "قيد الانتظار",  color: "bg-amber-50 text-amber-700 border-amber-200",   icon: Clock },
  contacted: { label: "تم التواصل",    color: "bg-blue-50 text-blue-700 border-blue-200",       icon: MessageSquare },
  approved:  { label: "تمت الموافقة",  color: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle },
  rejected:  { label: "مرفوض",         color: "bg-red-50 text-red-700 border-red-200",           icon: XCircle },
};

/* ─── Stats card ───────────────────────────────────────────────── */
function StatCard({ label, val, sub, color }: { label: string; val: string | number; sub?: string; color: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
      <div className="text-3xl font-black mb-1" style={{ color }}>{val}</div>
      <div className="text-sm font-semibold text-slate-700">{label}</div>
      {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════════════════ */
export default function AnnualReportAdminPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("chapters");

  /* chapters state */
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [chaptersLoading, setChaptersLoading] = useState(true);
  const [chapterDialog, setChapterDialog] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [deleteChapterId, setDeleteChapterId] = useState<number | null>(null);
  const [chapterForm, setChapterForm] = useState({
    title: "", description: "", chapter_number: 1, is_locked: false, is_visible: true, sort_order: 0,
  });
  const [savingChapter, setSavingChapter] = useState(false);

  /* requests state */
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestSearch, setRequestSearch] = useState("");
  const [requestFilter, setRequestFilter] = useState<string>("all");
  const [editingRequest, setEditingRequest] = useState<AccessRequest | null>(null);
  const [requestNotes, setRequestNotes] = useState("");
  const [requestStatus, setRequestStatus] = useState<string>("pending");
  const [deleteRequestId, setDeleteRequestId] = useState<number | null>(null);

  /* ── Fetch chapters ──────────────────────────────────────────── */
  const fetchChapters = async () => {
    setChaptersLoading(true);
    try {
      const r = await fetch(`${BASE}/annual-report/chapters`);
      const d = await r.json();
      setChapters(Array.isArray(d) ? d : []);
    } catch { toast({ title: "خطأ في تحميل الفصول", variant: "destructive" }); }
    finally { setChaptersLoading(false); }
  };

  /* ── Fetch requests ──────────────────────────────────────────── */
  const fetchRequests = async () => {
    setRequestsLoading(true);
    try {
      const r = await fetch(`${BASE}/annual-report/requests`);
      const d = await r.json();
      setRequests(Array.isArray(d) ? d : []);
    } catch { toast({ title: "خطأ في تحميل الطلبات", variant: "destructive" }); }
    finally { setRequestsLoading(false); }
  };

  useEffect(() => { fetchChapters(); fetchRequests(); }, []);

  /* ── Chapter actions ─────────────────────────────────────────── */
  const openAddChapter = () => {
    setEditingChapter(null);
    const nextNum = Math.max(0, ...chapters.map(c => c.chapter_number)) + 1;
    setChapterForm({ title: "", description: "", chapter_number: nextNum, is_locked: false, is_visible: true, sort_order: nextNum });
    setChapterDialog(true);
  };

  const openEditChapter = (c: Chapter) => {
    setEditingChapter(c);
    setChapterForm({
      title: c.title, description: c.description ?? "",
      chapter_number: c.chapter_number, is_locked: c.is_locked,
      is_visible: c.is_visible, sort_order: c.sort_order,
    });
    setChapterDialog(true);
  };

  const saveChapter = async () => {
    if (!chapterForm.title.trim()) { toast({ title: "العنوان مطلوب", variant: "destructive" }); return; }
    setSavingChapter(true);
    try {
      const url = editingChapter ? `${BASE}/annual-report/chapters/${editingChapter.id}` : `${BASE}/annual-report/chapters`;
      const method = editingChapter ? "PUT" : "POST";
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(chapterForm) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "خطأ");
      toast({ title: editingChapter ? "تم تحديث الفصل" : "تم إضافة الفصل" });
      setChapterDialog(false);
      fetchChapters();
    } catch (err: any) { toast({ title: err.message, variant: "destructive" }); }
    finally { setSavingChapter(false); }
  };

  const toggleLock = async (c: Chapter) => {
    try {
      await fetch(`${BASE}/annual-report/chapters/${c.id}/lock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_locked: !c.is_locked }),
      });
      setChapters(prev => prev.map(ch => ch.id === c.id ? { ...ch, is_locked: !c.is_locked } : ch));
      toast({ title: !c.is_locked ? "تم قفل الفصل" : "تم فتح الفصل" });
    } catch { toast({ title: "خطأ", variant: "destructive" }); }
  };

  const deleteChapter = async () => {
    if (!deleteChapterId) return;
    await fetch(`${BASE}/annual-report/chapters/${deleteChapterId}`, { method: "DELETE" });
    toast({ title: "تم حذف الفصل" });
    setDeleteChapterId(null);
    fetchChapters();
  };

  /* ── Request actions ─────────────────────────────────────────── */
  const openEditRequest = (r: AccessRequest) => {
    setEditingRequest(r);
    setRequestStatus(r.status);
    setRequestNotes(r.notes ?? "");
  };

  const saveRequest = async () => {
    if (!editingRequest) return;
    try {
      const r = await fetch(`${BASE}/annual-report/requests/${editingRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: requestStatus, notes: requestNotes }),
      });
      if (!r.ok) throw new Error("خطأ");
      toast({ title: "تم تحديث الطلب" });
      setEditingRequest(null);
      fetchRequests();
    } catch { toast({ title: "خطأ", variant: "destructive" }); }
  };

  const deleteRequest = async () => {
    if (!deleteRequestId) return;
    await fetch(`${BASE}/annual-report/requests/${deleteRequestId}`, { method: "DELETE" });
    toast({ title: "تم حذف الطلب" });
    setDeleteRequestId(null);
    fetchRequests();
  };

  /* ── Derived ─────────────────────────────────────────────────── */
  const filteredRequests = requests.filter(r => {
    const matchSearch = !requestSearch || r.full_name.includes(requestSearch) || r.email.includes(requestSearch) || (r.organization ?? "").includes(requestSearch);
    const matchFilter = requestFilter === "all" || r.status === requestFilter;
    return matchSearch && matchFilter;
  });

  const requestStats = {
    total: requests.length,
    pending: requests.filter(r => r.status === "pending").length,
    contacted: requests.filter(r => r.status === "contacted").length,
    approved: requests.filter(r => r.status === "approved").length,
  };

  /* ══ RENDER ══════════════════════════════════════════════════ */
  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-[#19A7CE]" />
              إدارة التقرير السنوي
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              تقرير مخاطر المسؤولية الطبية في غرب آسيا 2026
            </p>
          </div>
          <a href="/annual-report" target="_blank"
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors">
            <Globe className="w-4 h-4" />
            معاينة الصفحة
          </a>
        </div>

        {/* ── Tabs ───────────────────────────────────────────── */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit">
          {([
            { id: "chapters", label: "فصول التقرير", icon: BookOpen },
            { id: "requests", label: "طلبات الوصول", icon: Mail, badge: requestStats.pending },
            { id: "stats",    label: "الإحصائيات",   icon: BarChart3 },
          ] as const).map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all relative ${tab === t.id ? "bg-white shadow-sm text-[#0B2447]" : "text-slate-500 hover:text-slate-700"}`}>
              <t.icon className="w-4 h-4" />
              {t.label}
              {t.badge ? (
                <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center">
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════
            TAB 1: CHAPTERS
        ══════════════════════════════════════════════════════ */}
        {tab === "chapters" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-slate-500 text-sm">{chapters.length} فصل مسجّل</p>
              <Button onClick={openAddChapter} className="gap-2 text-white" style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                <Plus className="w-4 h-4" /> إضافة فصل
              </Button>
            </div>

            {chaptersLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
            ) : (
              <div className="space-y-3">
                {chapters.map((c, idx) => (
                  <div key={c.id} className={`bg-white rounded-2xl border p-4 flex items-center gap-4 transition-all ${c.is_locked ? "border-amber-100 bg-amber-50/30" : "border-slate-100"} ${!c.is_visible ? "opacity-50" : ""}`}>
                    {/* chapter number */}
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0"
                      style={{ background: c.is_locked ? GOLD : c.is_visible ? TEAL : "#94a3b8" }}>
                      {c.chapter_number}
                    </div>

                    {/* info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-800 text-sm">{c.title}</span>
                        {c.is_locked && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> مقفل
                          </span>
                        )}
                        {!c.is_visible && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-semibold flex items-center gap-1">
                            <EyeOff className="w-2.5 h-2.5" /> مخفي
                          </span>
                        )}
                      </div>
                      {c.description && <p className="text-xs text-slate-400 mt-0.5 truncate">{c.description}</p>}
                    </div>

                    {/* actions */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button onClick={() => toggleLock(c)} title={c.is_locked ? "فتح" : "قفل"}
                        className={`p-2 rounded-lg transition-colors ${c.is_locked ? "bg-amber-50 text-amber-600 hover:bg-amber-100" : "hover:bg-slate-50 text-slate-400 hover:text-slate-600"}`}>
                        {c.is_locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </button>
                      <button onClick={() => openEditChapter(c)}
                        className="p-2 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteChapterId(c.id)}
                        className="p-2 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {chapters.length === 0 && (
                  <div className="text-center py-16 text-slate-400">
                    <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>لا توجد فصول. ابدأ بإضافة الفصل الأول.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════
            TAB 2: ACCESS REQUESTS
        ══════════════════════════════════════════════════════ */}
        {tab === "requests" && (
          <div className="space-y-4">
            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="إجمالي الطلبات" val={requestStats.total} color={NAVY} />
              <StatCard label="قيد الانتظار" val={requestStats.pending} color="#f59e0b" sub="بحاجة متابعة" />
              <StatCard label="تم التواصل" val={requestStats.contacted} color="#3b82f6" />
              <StatCard label="تمت الموافقة" val={requestStats.approved} color="#10b981" />
            </div>

            {/* Filters */}
            <div className="flex gap-3 flex-wrap items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input value={requestSearch} onChange={e => setRequestSearch(e.target.value)}
                  placeholder="بحث بالاسم أو البريد أو الجهة..." className="pr-9" />
              </div>
              <select value={requestFilter} onChange={e => setRequestFilter(e.target.value)}
                className="border rounded-xl px-3 py-2 text-sm bg-white">
                <option value="all">كل الحالات</option>
                <option value="pending">قيد الانتظار</option>
                <option value="contacted">تم التواصل</option>
                <option value="approved">تمت الموافقة</option>
                <option value="rejected">مرفوض</option>
              </select>
              <button onClick={fetchRequests} className="p-2 rounded-xl border hover:bg-slate-50 text-slate-500">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Table */}
            {requestsLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
            ) : filteredRequests.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <Mail className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد طلبات وصول حتى الآن.</p>
                <p className="text-xs mt-1">عندما يطلب أحد الوصول للتقرير الكامل، سيظهر هنا.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الطالب</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الجهة</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">الحالة</th>
                      <th className="text-right px-4 py-3 font-semibold text-slate-600">التاريخ</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map(r => {
                      const cfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.pending;
                      const StatusIcon = cfg.icon;
                      return (
                        <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
                                style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                                {r.full_name.charAt(0)}
                              </div>
                              <div>
                                <div className="font-medium text-slate-800">{r.full_name}</div>
                                <div className="text-xs text-slate-400">{r.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {r.organization ? (
                              <span className="flex items-center gap-1 text-xs text-slate-500">
                                <Building2 className="w-3.5 h-3.5" /> {r.organization}
                              </span>
                            ) : <span className="text-slate-300 text-xs">—</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-semibold ${cfg.color}`}>
                              <StatusIcon className="w-3 h-3" />
                              {cfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {new Date(r.created_at).toLocaleDateString("ar-SA")}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button onClick={() => openEditRequest(r)}
                                className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors">
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <a href={`mailto:${r.email}`}
                                className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 transition-colors">
                                <Mail className="w-3.5 h-3.5" />
                              </a>
                              <button onClick={() => setDeleteRequestId(r.id)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors">
                                <Trash2 className="w-3.5 h-3.5" />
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
          </div>
        )}

        {/* ══════════════════════════════════════════════════════
            TAB 3: STATS OVERVIEW
        ══════════════════════════════════════════════════════ */}
        {tab === "stats" && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="فصول التقرير" val={chapters.length} sub={`${chapters.filter(c=>!c.is_locked).length} مفتوحة`} color={TEAL} />
              <StatCard label="فصول مقفلة" val={chapters.filter(c=>c.is_locked).length} sub="تتطلب عضوية" color={GOLD} />
              <StatCard label="طلبات الوصول" val={requests.length} sub="الإجمالي" color={NAVY} />
              <StatCard label="تمت الموافقة" val={requests.filter(r=>r.status==="approved").length} sub="وصول ممنوح" color="#10b981" />
            </div>

            {/* Quick actions */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h3 className="font-black text-slate-800 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#19A7CE]" />
                إجراءات سريعة
              </h3>
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  { label: "قفل كل الفصول الحساسة", action: () => setTab("chapters"), icon: Lock, color: GOLD },
                  { label: "متابعة الطلبات المعلقة", action: () => { setRequestFilter("pending"); setTab("requests"); }, icon: Clock, color: "#f59e0b" },
                  { label: "معاينة التقرير للزوار", action: () => window.open("/annual-report","_blank"), icon: Globe, color: TEAL },
                ].map(({ label, action, icon: Icon, color }) => (
                  <button key={label} onClick={action}
                    className="flex items-center gap-3 p-4 rounded-xl border border-slate-100 hover:bg-slate-50 text-right transition-all group">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: color + "18" }}>
                      <Icon className="w-4 h-4" style={{ color }} />
                    </div>
                    <span className="text-sm font-semibold text-slate-700 group-hover:text-slate-900">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Chapters summary */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h3 className="font-black text-slate-800 mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#19A7CE]" />
                ملخص الفصول
              </h3>
              <div className="space-y-2">
                {chapters.map(c => (
                  <div key={c.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                    <span className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px] font-black flex-shrink-0"
                      style={{ background: c.is_locked ? GOLD : TEAL }}>
                      {c.chapter_number}
                    </span>
                    <span className="flex-1 text-sm text-slate-700">{c.title}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${c.is_locked ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                      {c.is_locked ? "مقفل" : "مفتوح"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Chapter Dialog ──────────────────────────────────── */}
        <Dialog open={chapterDialog} onOpenChange={setChapterDialog}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#19A7CE]" />
                {editingChapter ? "تعديل الفصل" : "إضافة فصل جديد"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-1 block text-sm">رقم الفصل</Label>
                  <Input type="number" min={1} value={chapterForm.chapter_number}
                    onChange={e => setChapterForm(p => ({ ...p, chapter_number: parseInt(e.target.value) || 1 }))} />
                </div>
                <div>
                  <Label className="mb-1 block text-sm">الترتيب</Label>
                  <Input type="number" min={0} value={chapterForm.sort_order}
                    onChange={e => setChapterForm(p => ({ ...p, sort_order: parseInt(e.target.value) || 0 }))} />
                </div>
              </div>

              <div>
                <Label className="mb-1 block text-sm">عنوان الفصل *</Label>
                <Input value={chapterForm.title} onChange={e => setChapterForm(p => ({ ...p, title: e.target.value }))} placeholder="عنوان الفصل..." />
              </div>

              <div>
                <Label className="mb-1 block text-sm">وصف مختصر</Label>
                <Textarea value={chapterForm.description} onChange={e => setChapterForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="وصف موجز لمحتوى الفصل..." rows={2} />
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input type="checkbox" checked={chapterForm.is_locked}
                    onChange={e => setChapterForm(p => ({ ...p, is_locked: e.target.checked }))}
                    className="w-4 h-4 rounded accent-amber-500" />
                  <span className="text-sm font-medium text-slate-700 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-500" /> مقفل (يتطلب عضوية)
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input type="checkbox" checked={chapterForm.is_visible}
                    onChange={e => setChapterForm(p => ({ ...p, is_visible: e.target.checked }))}
                    className="w-4 h-4 rounded accent-teal-500" />
                  <span className="text-sm font-medium text-slate-700 flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-teal-500" /> مرئي للزوار
                  </span>
                </label>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setChapterDialog(false)}>إلغاء</Button>
              <Button onClick={saveChapter} disabled={savingChapter} className="text-white gap-2"
                style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                {savingChapter ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {editingChapter ? "حفظ التعديلات" : "إضافة الفصل"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Edit Request Dialog ─────────────────────────────── */}
        <Dialog open={!!editingRequest} onOpenChange={() => setEditingRequest(null)}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-[#19A7CE]" />
                متابعة طلب الوصول
              </DialogTitle>
            </DialogHeader>
            {editingRequest && (
              <div className="space-y-4 py-2">
                <div className="bg-slate-50 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-slate-800">{editingRequest.full_name}</div>
                  <div className="text-xs text-slate-500">{editingRequest.email}</div>
                  {editingRequest.organization && (
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> {editingRequest.organization}
                    </div>
                  )}
                  {editingRequest.message && (
                    <div className="text-xs text-slate-600 mt-2 border-t border-slate-100 pt-2">"{editingRequest.message}"</div>
                  )}
                </div>

                <div>
                  <Label className="mb-1 block text-sm">حالة الطلب</Label>
                  <select value={requestStatus} onChange={e => setRequestStatus(e.target.value)}
                    className="w-full border rounded-xl px-3 py-2 text-sm bg-white">
                    <option value="pending">قيد الانتظار</option>
                    <option value="contacted">تم التواصل</option>
                    <option value="approved">تمت الموافقة</option>
                    <option value="rejected">مرفوض</option>
                  </select>
                </div>

                <div>
                  <Label className="mb-1 block text-sm">ملاحظات داخلية</Label>
                  <Textarea value={requestNotes} onChange={e => setRequestNotes(e.target.value)}
                    placeholder="ملاحظات داخلية فقط..." rows={2} />
                </div>

                <a href={`mailto:${editingRequest.email}?subject=طلب الوصول لتقرير WACML 2026&body=مرحباً ${editingRequest.full_name}،`}
                  className="flex items-center gap-2 text-sm text-[#19A7CE] hover:underline">
                  <Mail className="w-4 h-4" /> مراسلة مباشرة عبر البريد
                </a>
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setEditingRequest(null)}>إلغاء</Button>
              <Button onClick={saveRequest} className="text-white gap-2"
                style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                <CheckCircle className="w-4 h-4" /> حفظ
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Delete Confirms ─────────────────────────────────── */}
        <AlertDialog open={!!deleteChapterId} onOpenChange={() => setDeleteChapterId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف الفصل</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف هذا الفصل؟ لا يمكن التراجع.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={deleteChapter} className="bg-red-500 hover:bg-red-600">حذف</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={!!deleteRequestId} onOpenChange={() => setDeleteRequestId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف الطلب</AlertDialogTitle>
              <AlertDialogDescription>سيتم حذف طلب الوصول نهائياً.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={deleteRequest} className="bg-red-500 hover:bg-red-600">حذف</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </div>
    </AdminLayout>
  );
}
