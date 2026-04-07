import { AdminLayout } from "@/components/layout/AdminLayout";
import { MaintenanceScreen } from "@/components/MaintenanceScreen";
import { useState, useEffect, useCallback, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  CheckCircle, XCircle, Eye, Clock, Search, RefreshCw,
  User, Phone, Mail, FileText, MessageSquare, Send,
  ChevronRight, AlertCircle, Award, MessageCircle,
  ClipboardList, CheckCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

type Application = {
  id: number;
  name: string;
  phone: string;
  email: string;
  cvUrl: string | null;
  description: string;
  subject: string | null;
  teachingGrades: string | null;
  status: "pending" | "reviewing" | "approved" | "rejected";
  adminNotes: string | null;
  createdAt: string;
};

type AppMessage = {
  id: number;
  applicationId: number;
  senderRole: string;
  message: string;
  createdAt: string;
};

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending:   { label: "بانتظار المراجعة", color: "bg-amber-100 text-amber-700 border-amber-200" },
  reviewing: { label: "قيد المراجعة",     color: "bg-blue-100 text-blue-700 border-blue-200" },
  approved:  { label: "مقبول",            color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  rejected:  { label: "مرفوض",           color: "bg-red-100 text-red-700 border-red-200" },
};

export default function Applications() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [messages, setMessages] = useState<AppMessage[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [msgLoading, setMsgLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const chatRef = useRef<HTMLDivElement>(null);

  const fetchApps = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/tutor-applications");
      const data = await res.json();
      setApps(data.applications || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchApps(); }, [fetchApps]);

  const fetchDetail = useCallback(async (app: Application) => {
    setSelected(app);
    try {
      const res = await fetch(`/api/dashboard/tutor-applications/${app.id}`);
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      setMessages([]);
    }
  }, []);

  const handleApprove = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await fetch(`/api/dashboard/tutor-applications/${selected.id}/approve`, { method: "POST" });
      await fetchApps();
      setSelected(prev => prev ? { ...prev, status: "approved" } : null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await fetch(`/api/dashboard/tutor-applications/${selected.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: rejectReason }),
      });
      await fetchApps();
      setSelected(prev => prev ? { ...prev, status: "rejected", adminNotes: rejectReason } : null);
      setShowReject(false);
      setRejectReason("");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!selected || !newMsg.trim()) return;
    setMsgLoading(true);
    try {
      await fetch(`/api/dashboard/tutor-applications/${selected.id}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: newMsg.trim() }),
      });
      setNewMsg("");
      const res = await fetch(`/api/dashboard/tutor-applications/${selected.id}`);
      const data = await res.json();
      setMessages(data.messages || []);
    } finally {
      setMsgLoading(false);
    }
  };

  const filtered = apps.filter(a => {
    const matchStatus = filterStatus === "all" || a.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q || a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const counts = {
    all: apps.length,
    pending: apps.filter(a => a.status === "pending").length,
    approved: apps.filter(a => a.status === "approved").length,
    rejected: apps.filter(a => a.status === "rejected").length,
  };

  return (
    <AdminLayout>
      <MaintenanceScreen title="طلبات التقديم تحت الصيانة" description="هذا القسم غير متاح حالياً. نعمل على تحديثه وسيعود قريباً." />
    </AdminLayout>
  );

  // eslint-disable-next-line no-unreachable
  return (
    <AdminLayout>
      <div className="min-h-screen" dir="rtl">
        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-orange-950 to-slate-900 p-6 text-white shadow-2xl mb-6">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-orange-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20 border border-orange-400/25">
                  <ClipboardList className="w-4 h-4 text-orange-300" />
                </div>
                <span className="text-orange-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">طلبات التقديم للمدرسين</h1>
              <p className="text-white/45 text-sm mt-1">مراجعة وقبول أو رفض طلبات الانضمام كمدرس</p>
            </div>
            <button onClick={fetchApps}
              className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 px-4 py-2 text-sm font-medium text-white transition-all shrink-0">
              <RefreshCw className="w-3.5 h-3.5" />تحديث
            </button>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "إجمالي الطلبات", val: counts.all, icon: ClipboardList, accent: "border-orange-500/40" },
              { label: "بانتظار المراجعة", val: counts.pending, icon: Clock, accent: "border-amber-500/40" },
              { label: "المقبولة", val: counts.approved, icon: CheckCheck, accent: "border-emerald-500/40" },
            ].map(s => (
              <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0"><s.icon className="w-4 h-4 text-white/70" /></div>
                <div>
                  <p className="text-lg font-bold leading-none">{s.val}</p>
                  <p className="text-white/45 text-[11px] mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          {/* ── Applications List ── */}
          <div className={`${selected ? "hidden lg:flex" : "flex"} flex-col flex-1 min-w-0`}>
            {/* Filter tabs */}
            <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
              {(["all", "pending", "approved", "rejected"] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    filterStatus === s
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-primary/40"
                  }`}
                >
                  {s === "all" ? "الكل" : STATUS_MAP[s].label}
                  <span className={`mr-1.5 text-xs px-1.5 py-0.5 rounded-full ${filterStatus === s ? "bg-white/20" : "bg-slate-100"}`}>
                    {counts[s]}
                  </span>
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="ابحث بالاسم أو الإيميل..."
                className="pr-9 rounded-xl"
              />
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3,4].map(i => (
                  <div key={i} className="h-28 bg-slate-100 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <AlertCircle className="w-12 h-12 mb-3 opacity-40" />
                <p className="font-semibold">لا توجد طلبات</p>
                <p className="text-sm">لم يتم استلام أي طلبات حتى الآن</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map(app => (
                  <div
                    key={app.id}
                    onClick={() => fetchDetail(app)}
                    className={`bg-white rounded-2xl border p-4 cursor-pointer hover:shadow-md transition-all ${
                      selected?.id === app.id ? "border-primary ring-1 ring-primary/20" : "border-slate-100"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/20 to-indigo-200 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                        {app.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-slate-900 truncate">{app.name}</h3>
                          <span className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full border ${STATUS_MAP[app.status].color}`}>
                            {STATUS_MAP[app.status].label}
                          </span>
                        </div>
                        <p className="text-slate-500 text-sm">{app.email}</p>
                        {app.subject && (
                          <span className="inline-block mt-1 bg-blue-50 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-md border border-blue-100">
                            {app.subject}
                          </span>
                        )}
                        <p className="text-slate-600 text-xs mt-1 line-clamp-2">{app.description}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(app.createdAt).toLocaleDateString("ar-SA")}
                          </span>
                          {app.cvUrl && (
                            <span className="flex items-center gap-1 text-primary">
                              <FileText className="w-3 h-3" />
                              CV مرفق
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0 mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Detail Panel ── */}
          {selected && (
            <div className="flex-1 lg:max-w-lg xl:max-w-xl bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col overflow-hidden">
              {/* Detail header */}
              <div className="p-5 border-b border-slate-100">
                <div className="flex items-center gap-2 mb-3">
                  <button
                    onClick={() => setSelected(null)}
                    className="lg:hidden text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <h2 className="font-bold text-slate-900 text-lg flex-1">{selected.name}</h2>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${STATUS_MAP[selected.status].color}`}>
                    {STATUS_MAP[selected.status].label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-2 text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span className="truncate">{selected.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="truncate">{selected.email}</span>
                  </div>
                </div>

                {selected.cvUrl && (
                  <a
                    href={selected.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 flex items-center gap-2 text-primary text-sm font-medium hover:underline"
                  >
                    <FileText className="w-4 h-4" />
                    تحميل السيرة الذاتية
                  </a>
                )}

                {(selected.subject || selected.teachingGrades) && (
                  <div className="mt-3 bg-blue-50 border border-blue-100 rounded-xl p-3 space-y-2">
                    {selected.subject && (
                      <div>
                        <p className="text-xs font-semibold text-blue-600 mb-1">المادة:</p>
                        <span className="inline-flex items-center bg-blue-100 text-blue-800 text-sm font-semibold px-3 py-1 rounded-lg">
                          {selected.subject}
                        </span>
                      </div>
                    )}
                    {selected.teachingGrades && (
                      <div>
                        <p className="text-xs font-semibold text-blue-600 mb-1.5">الصفوف التي يدرّسها:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {selected.teachingGrades.split("،").map((g, i) => (
                            <span key={i} className="bg-white border border-blue-200 text-blue-700 text-xs px-2 py-0.5 rounded-lg font-medium">
                              {g.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-3 bg-slate-50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-slate-500 mb-1">النبذة والخبرات:</p>
                  <p className="text-slate-700 text-sm leading-relaxed">{selected.description}</p>
                </div>

                {selected.adminNotes && (
                  <div className="mt-2 bg-red-50 border border-red-100 rounded-xl p-3">
                    <p className="text-xs font-semibold text-red-600 mb-1">ملاحظات الرفض:</p>
                    <p className="text-slate-700 text-sm">{selected.adminNotes}</p>
                  </div>
                )}

                {/* Action buttons */}
                {selected.status === "pending" && (
                  <div className="mt-4 space-y-2">
                    {!showReject ? (
                      <div className="flex gap-2">
                        <Button
                          onClick={handleApprove}
                          disabled={actionLoading}
                          className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                        >
                          <CheckCircle className="w-4 h-4" />
                          قبول الطلب
                        </Button>
                        <Button
                          onClick={() => setShowReject(true)}
                          variant="outline"
                          className="flex-1 gap-2 border-red-200 text-red-600 hover:bg-red-50 rounded-xl"
                        >
                          <XCircle className="w-4 h-4" />
                          رفض
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Textarea
                          value={rejectReason}
                          onChange={e => setRejectReason(e.target.value)}
                          placeholder="سبب الرفض (اختياري)..."
                          className="rounded-xl text-sm resize-none"
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button
                            onClick={handleReject}
                            disabled={actionLoading}
                            className="flex-1 bg-red-600 hover:bg-red-700 rounded-xl gap-2"
                          >
                            <XCircle className="w-4 h-4" />
                            تأكيد الرفض
                          </Button>
                          <Button variant="outline" onClick={() => { setShowReject(false); setRejectReason(""); }} className="flex-1 rounded-xl">
                            إلغاء
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selected.status === "approved" && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                      <Award className="w-4 h-4 text-emerald-600" />
                      <p className="text-emerald-700 text-sm font-semibold flex-1">تم قبول الطلب وتفعيل حساب المدرس</p>
                    </div>
                    <Button
                      onClick={() => chatRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                      variant="outline"
                      className="w-full gap-2 border-primary/30 text-primary hover:bg-primary/5 rounded-xl"
                    >
                      <MessageCircle className="w-4 h-4" />
                      دردشة مع المدرس
                    </Button>
                  </div>
                )}
              </div>

              {/* Messages / Requirements */}
              <div ref={chatRef} className="flex flex-col flex-1 min-h-0">
                <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-slate-700 text-sm">دردشة مع المتقدم</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0 max-h-64">
                  {messages.length === 0 ? (
                    <div className="text-center text-slate-400 text-sm py-8">
                      لا توجد رسائل بعد
                    </div>
                  ) : (
                    messages.map(m => (
                      <div key={m.id} className={`flex ${m.senderRole === "admin" ? "justify-start" : "justify-end"}`}>
                        <div className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm ${
                          m.senderRole === "admin"
                            ? "bg-primary text-white rounded-tr-sm"
                            : m.senderRole === "system"
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200 w-full rounded-xl text-center"
                            : "bg-slate-100 text-slate-800 rounded-tl-sm"
                        }`}>
                          {m.senderRole === "system" && <p className="text-xs font-bold mb-1">📨 رسالة النظام</p>}
                          <p>{m.message}</p>
                          <p className={`text-xs mt-1 ${m.senderRole === "admin" ? "text-white/60" : "text-slate-400"}`}>
                            {new Date(m.createdAt).toLocaleString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 border-t border-slate-100 flex gap-2">
                  <Input
                    value={newMsg}
                    onChange={e => setNewMsg(e.target.value)}
                    placeholder="اكتب متطلبات إضافية أو رسالة..."
                    className="flex-1 rounded-xl text-sm h-10"
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                  />
                  <Button
                    size="sm"
                    onClick={handleSendMessage}
                    disabled={msgLoading || !newMsg.trim()}
                    className="h-10 w-10 p-0 rounded-xl"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
