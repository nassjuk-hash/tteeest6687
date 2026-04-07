import { useState, useEffect, useRef } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  Calendar, Phone, Mail, GraduationCap, Video, MapPin,
  Clock, CheckCircle, XCircle, AlertCircle, RefreshCcw,
  Search, Trash2, StickyNote, UserCheck, MessageSquare,
  Star, Navigation, Link2, Copy, Check, ExternalLink, Send, X,
  BookOpen, Users, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const API = "/api";

type Status = "pending" | "contacted" | "confirmed" | "assigned" | "cancelled";

interface TrialBooking {
  id: number; name: string; phone: string; email?: string;
  student_id?: number | null; grade: string; booking_type: "online" | "in-person";
  subject?: string; location?: string; tutor_id?: number; tutor_name?: string;
  tutor_status?: string; tutor_rejection_note?: string; meeting_link?: string;
  status: Status; notes?: string; unread_chat_count?: number;
  created_at: string; updated_at: string;
}

interface Tutor { id: number; name: string; subject: string; rating: number; }

const STATUS_CONFIG: Record<Status, { label: string; dot: string; badge: string; icon: React.ReactNode }> = {
  pending:   { label: "قيد الانتظار", dot: "bg-amber-400",   badge: "border-amber-200 bg-amber-50 text-amber-700",   icon: <Clock className="w-3 h-3" /> },
  contacted: { label: "تم التواصل",   dot: "bg-blue-400",    badge: "border-blue-200 bg-blue-50 text-blue-700",       icon: <Phone className="w-3 h-3" /> },
  confirmed: { label: "مؤكد",         dot: "bg-emerald-500", badge: "border-emerald-200 bg-emerald-50 text-emerald-700",   icon: <CheckCircle className="w-3 h-3" /> },
  assigned:  { label: "تم التعيين",   dot: "bg-violet-500",  badge: "border-violet-200 bg-violet-50 text-violet-700",      icon: <CheckCircle className="w-3 h-3" /> },
  cancelled: { label: "ملغي",         dot: "bg-red-400",     badge: "border-red-200 bg-red-50 text-red-600",               icon: <XCircle className="w-3 h-3" /> },
};

const GRADE_LABELS: Record<string, string> = {
  KG1:"KG1",KG2:"KG2",G1:"ص١",G2:"ص٢",G3:"ص٣",G4:"ص٤",G5:"ص٥",G6:"ص٦",
  G7:"ص٧",G8:"ص٨",G9:"ص٩",G10:"ص١٠",G11:"ص١١",G12:"ص١٢",
};

const AVATAR_COLORS = [
  "from-teal-500 to-emerald-600","from-violet-500 to-purple-600","from-blue-500 to-indigo-600",
  "from-amber-500 to-orange-600","from-rose-500 to-pink-600","from-cyan-500 to-sky-600",
];
function avatarColor(name: string) { return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]; }

export default function TrialBookingsPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [bookings, setBookings] = useState<TrialBooking[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");

  const [editItem, setEditItem] = useState<TrialBooking | null>(null);
  const [editStatus, setEditStatus] = useState<Status>("pending");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [assignItem, setAssignItem] = useState<TrialBooking | null>(null);
  const [tutorSearch, setTutorSearch] = useState("");
  const [assigningSaving, setAssigningSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [generatingLink, setGeneratingLink] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  interface ChatMsg { id: number; sender: "admin"|"student"; message: string; created_at: string; }
  const [chatBooking, setChatBooking] = useState<TrialBooking | null>(null);
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([]);
  const [chatText, setChatText] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const url = filterStatus !== "all" ? `${API}/dashboard/trial-bookings?status=${filterStatus}` : `${API}/dashboard/trial-bookings`;
      const res = await fetch(url);
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch { toast({ title: "خطأ", description: "فشل تحميل الحجوزات", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  const fetchTutors = async () => {
    try { const res = await fetch(`${API}/dashboard/trial-bookings-tutors`); const data = await res.json(); setTutors(Array.isArray(data) ? data : []); } catch {}
  };

  useEffect(() => { fetchBookings(); }, [filterStatus]);
  useEffect(() => { fetchTutors(); }, []);
  useEffect(() => { const t = setInterval(() => fetchBookings(), 10_000); return () => clearInterval(t); }, [filterStatus]);

  const openEdit = (b: TrialBooking) => { setEditItem(b); setEditStatus(b.status); setEditNotes(b.notes ?? ""); };
  const saveEdit = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/dashboard/trial-bookings/${editItem.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: editStatus, notes: editNotes }) });
      if (!res.ok) throw new Error();
      toast({ title: "تم الحفظ", description: "تم تحديث الحجز بنجاح" });
      setEditItem(null); fetchBookings();
    } catch { toast({ title: "خطأ", description: "فشل الحفظ", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const assignTutor = async (tutor: Tutor) => {
    if (!assignItem) return;
    setAssigningSaving(true);
    try {
      const res = await fetch(`${API}/dashboard/trial-bookings/${assignItem.id}/assign-tutor`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tutorId: tutor.id, tutorName: tutor.name }) });
      if (!res.ok) throw new Error();
      toast({ title: "✓ تم تعيين المدرس", description: `تم تعيين ${tutor.name} للحصة التجريبية` });
      setAssignItem(null); fetchBookings();
    } catch { toast({ title: "خطأ", description: "فشل تعيين المدرس", variant: "destructive" }); }
    finally { setAssigningSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try { await fetch(`${API}/dashboard/trial-bookings/${deleteId}`, { method: "DELETE" }); toast({ title: "تم الحذف" }); setDeleteId(null); fetchBookings(); }
    catch { toast({ title: "خطأ", description: "فشل الحذف", variant: "destructive" }); }
  };

  const chatWithTutor = async (b: TrialBooking) => {
    if (!b.tutor_id || !b.tutor_name) return;
    try {
      const res = await fetch(`${API}/messages/conversations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId: 0, tutorId: b.tutor_id, studentName: "الإدارة", tutorName: b.tutor_name }) });
      if (res.ok) toast({ title: "✓ تم فتح المحادثة", description: `يمكنك التحدث مع ${b.tutor_name} في الرسائل` });
    } catch {} finally { setLocation("/messages"); }
  };

  const generateMeetingLink = async (b: TrialBooking) => {
    setGeneratingLink(b.id);
    const room = `thiqa-trial-${b.id}-${Math.random().toString(36).slice(2, 7)}`;
    const link = `https://meet.jit.si/${room}`;
    try {
      await fetch(`${API}/dashboard/trial-bookings/${b.id}/meeting-link`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ meetingLink: link }) });
      toast({ title: "✓ تم إنشاء رابط الاجتماع", description: link });
      fetchBookings();
    } catch { toast({ title: "خطأ", description: "فشل إنشاء الرابط", variant: "destructive" }); }
    finally { setGeneratingLink(null); }
  };

  const copyLink = (b: TrialBooking) => {
    if (!b.meeting_link) return;
    navigator.clipboard.writeText(b.meeting_link);
    setCopiedId(b.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const loadChat = async (id: number) => {
    try { const r = await fetch(`${API}/dashboard/trial-bookings/${id}/chat`); if (r.ok) setChatMsgs(await r.json()); } catch {}
  };

  useEffect(() => {
    if (!chatBooking) return;
    loadChat(chatBooking.id);
    const t = setInterval(() => loadChat(chatBooking.id), 4000);
    return () => clearInterval(t);
  }, [chatBooking]);

  useEffect(() => { chatBottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMsgs]);

  const openChat = (b: TrialBooking) => {
    setChatBooking(b); setChatMsgs([]); setChatText("");
    setBookings(prev => prev.map(x => x.id === b.id ? { ...x, unread_chat_count: 0 } : x));
  };

  const sendChatMsg = async () => {
    const msg = chatText.trim();
    if (!msg || !chatBooking || chatSending) return;
    setChatSending(true); setChatText("");
    try {
      await fetch(`${API}/dashboard/trial-bookings/${chatBooking.id}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: msg }) });
      await loadChat(chatBooking.id);
    } catch {} finally { setChatSending(false); }
  };

  const filtered = bookings.filter(b => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return b.name.toLowerCase().includes(q) || b.phone.includes(q) || (b.email ?? "").toLowerCase().includes(q)
      || (b.subject ?? "").toLowerCase().includes(q) || (b.tutor_name ?? "").toLowerCase().includes(q);
  });

  const filteredTutors = tutors.filter(t => !tutorSearch.trim() || t.name.toLowerCase().includes(tutorSearch.toLowerCase()) || t.subject.toLowerCase().includes(tutorSearch.toLowerCase()));

  const stats = {
    all: bookings.length,
    pending:   bookings.filter(b => b.status === "pending").length,
    contacted: bookings.filter(b => b.status === "contacted").length,
    confirmed: bookings.filter(b => b.status === "confirmed").length,
    assigned:  bookings.filter(b => b.status === "assigned").length,
    cancelled: bookings.filter(b => b.status === "cancelled").length,
  };

  const TABS = [
    { key: "all",       label: "الكل",         count: stats.all },
    { key: "pending",   label: "قيد الانتظار", count: stats.pending },
    { key: "contacted", label: "تم التواصل",   count: stats.contacted },
    { key: "confirmed", label: "مؤكد",         count: stats.confirmed },
    { key: "assigned",  label: "تم التعيين",   count: stats.assigned },
    { key: "cancelled", label: "ملغي",         count: stats.cancelled },
  ];

  return (
    <AdminLayout>
    <div className="space-y-5 pb-6" dir="rtl">

      {/* ── Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-teal-950 to-slate-900 p-6 text-white shadow-2xl">
        <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-teal-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 border border-teal-400/25">
                <Zap className="w-4 h-4 text-teal-300" />
              </div>
              <span className="text-teal-300 text-sm font-medium">لوحة الإدارة</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">الجلسات الاستشارية</h1>
            <p className="text-white/45 text-sm mt-1">إدارة طلبات الحصص التجريبية وتعيين المدرسين المناسبين</p>
          </div>
          <button onClick={fetchBookings}
            className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 px-4 py-2.5 text-sm font-medium text-white transition-all shrink-0">
            <RefreshCcw className="w-3.5 h-3.5" />تحديث
          </button>
        </div>
        <div className="relative mt-5 grid grid-cols-4 gap-3">
          {[
            { label: "إجمالي الطلبات",  val: stats.all,       icon: BookOpen,   accent: "border-teal-500/40" },
            { label: "قيد الانتظار",    val: stats.pending,   icon: Clock,      accent: "border-amber-500/40" },
            { label: "مؤكد",            val: stats.confirmed, icon: CheckCircle, accent: "border-emerald-500/40" },
            { label: "تم التواصل",      val: stats.contacted, icon: Phone,      accent: "border-blue-500/40" },
          ].map(s => (
            <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                <s.icon className="w-4 h-4 text-white/70" />
              </div>
              <div>
                <p className="text-xl font-bold leading-none">{s.val}</p>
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
          <Input placeholder="بحث بالاسم أو الجوال أو المدرس..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 rounded-xl h-9" />
        </div>
        <div className="flex items-center gap-1 bg-muted/60 rounded-xl p-1">
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setFilterStatus(tab.key)}
              className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200",
                filterStatus === tab.key ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {tab.label}
              <span className={cn("text-[10px] font-bold rounded-full px-1.5 py-0.5",
                filterStatus === tab.key ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground")}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Cards ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-8 h-8 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border/60 bg-muted/20">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <AlertCircle className="w-7 h-7 text-muted-foreground/40" />
          </div>
          <p className="font-semibold text-muted-foreground">لا توجد حجوزات</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map(b => {
            const sc = STATUS_CONFIG[b.status] ?? STATUS_CONFIG["pending"];
            const isTutorAccepted = b.tutor_status === "accepted";
            const isTutorRejected = b.tutor_status === "rejected";
            const isTutorPending  = !b.tutor_status || b.tutor_status === "pending";
            return (
              <div key={b.id} className="group rounded-2xl bg-card border border-border/60 shadow-sm hover:shadow-md hover:border-border transition-all duration-200 overflow-hidden flex flex-col">

                {/* ── Card Top ── */}
                <div className="p-5 flex items-start gap-4">
                  {/* Avatar */}
                  <div className={cn("w-11 h-11 rounded-xl bg-gradient-to-br shrink-0 flex items-center justify-center text-white font-bold text-base shadow-sm", avatarColor(b.name))}>
                    {b.name.charAt(0)}
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="font-bold text-sm leading-tight">{b.name}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5" dir="ltr">{b.phone}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Status pill */}
                        <span className={cn("inline-flex items-center gap-1 text-[11px] font-semibold border rounded-full px-2.5 py-0.5", sc.badge)}>
                          <span className={cn("w-1.5 h-1.5 rounded-full", sc.dot)} />{sc.label}
                        </span>
                        {/* Type pill */}
                        {b.booking_type === "online"
                          ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-2.5 py-0.5"><Video className="w-3 h-3"/>أونلاين</span>
                          : <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2.5 py-0.5"><MapPin className="w-3 h-3"/>حضوري</span>}
                      </div>
                    </div>

                    {/* Contact row */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {b.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{b.email}</span>}
                      <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />{GRADE_LABELS[b.grade] ?? b.grade}</span>
                      {b.subject && <span className="flex items-center gap-1"><StickyNote className="w-3 h-3" />{b.subject}</span>}
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(b.created_at).toLocaleDateString("ar-SA", { month:"short", day:"numeric" })}</span>
                    </div>
                  </div>
                </div>

                {/* ── Tutor Assignment ── */}
                <div className="px-5 pb-3">
                  {b.tutor_name ? (
                    <div className="rounded-xl border overflow-hidden">
                      <div className={cn("flex items-center gap-3 px-3 py-2.5",
                        isTutorAccepted ? "bg-emerald-50 border-b border-emerald-100" : isTutorRejected ? "bg-red-50 border-b border-red-100" : "bg-indigo-50 border-b border-indigo-100")}>
                        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0",
                          isTutorAccepted ? "bg-emerald-500" : isTutorRejected ? "bg-red-400" : "bg-indigo-400")}>
                          {b.tutor_name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className={cn("text-xs font-bold",
                            isTutorAccepted ? "text-emerald-800" : isTutorRejected ? "text-red-700" : "text-indigo-800")}>
                            {b.tutor_name}
                          </span>
                        </div>
                        {isTutorAccepted && <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700"><CheckCircle className="w-3.5 h-3.5"/>وافق</span>}
                        {isTutorRejected && <span className="flex items-center gap-1 text-[11px] font-bold text-red-600"><XCircle className="w-3.5 h-3.5"/>رفض</span>}
                        {isTutorPending && <span className="flex items-center gap-1 text-[11px] font-bold text-indigo-600"><Clock className="w-3.5 h-3.5"/>بانتظار الرد</span>}
                      </div>
                      {isTutorRejected && b.tutor_rejection_note && (
                        <div className="px-3 py-2 bg-red-50 text-xs text-red-700">
                          <span className="font-bold">سبب الرفض: </span>{b.tutor_rejection_note}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/60 bg-muted/20 px-3 py-2">
                      <Users className="w-3.5 h-3.5 text-muted-foreground/40" />
                      <span className="text-xs text-muted-foreground/60">لم يُعيَّن مدرس بعد</span>
                    </div>
                  )}
                </div>

                {/* ── Meeting / Location ── */}
                {b.booking_type === "in-person" && b.location && (
                  <div className="px-5 pb-3">
                    <a href={`https://maps.google.com/?q=${encodeURIComponent(b.location)}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 hover:bg-emerald-100 transition-colors">
                      <Navigation className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="text-xs font-semibold text-emerald-700 flex-1 truncate">{b.location}</span>
                      <ExternalLink className="w-3 h-3 text-emerald-500 shrink-0" />
                    </a>
                  </div>
                )}

                {b.booking_type === "online" && (
                  <div className="px-5 pb-3">
                    {b.meeting_link ? (
                      <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-2">
                        <Link2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <a href={b.meeting_link} target="_blank" rel="noopener noreferrer"
                          className="text-xs font-semibold text-blue-700 flex-1 truncate hover:underline">
                          {b.meeting_link.replace("https://", "")}
                        </a>
                        <button onClick={() => copyLink(b)} className="p-1 rounded-lg hover:bg-blue-200 transition">
                          {copiedId === b.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-blue-400" />}
                        </button>
                        <a href={b.meeting_link} target="_blank" rel="noopener noreferrer" className="p-1 rounded-lg hover:bg-blue-200 transition">
                          <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                        </a>
                      </div>
                    ) : (
                      <button
                        disabled={generatingLink === b.id}
                        onClick={() => generateMeetingLink(b)}
                        className="w-full flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-2 transition-colors disabled:opacity-60">
                        <Link2 className="w-3.5 h-3.5" />
                        {generatingLink === b.id ? "جاري الإنشاء..." : "إنشاء رابط اجتماع"}
                      </button>
                    )}
                  </div>
                )}

                {/* ── Notes ── */}
                {b.notes && (
                  <div className="px-5 pb-3">
                    <div className="rounded-xl bg-muted/40 border border-border/40 px-3 py-2.5">
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        <span className="font-semibold text-foreground/70">ملاحظات: </span>{b.notes}
                      </p>
                    </div>
                  </div>
                )}

                {/* ── Action Bar ── */}
                <div className="mt-auto border-t border-border/40 px-4 py-3 flex items-center gap-2 bg-muted/10">
                  {/* Assign tutor */}
                  <button onClick={() => { setAssignItem(b); setTutorSearch(""); }}
                    className="flex items-center gap-1.5 rounded-xl bg-primary/10 hover:bg-primary/16 text-primary border border-primary/15 px-3 py-1.5 text-[11px] font-semibold transition-all">
                    <UserCheck className="w-3.5 h-3.5" />
                    {b.tutor_name ? "تغيير" : "تعيين مدرس"}
                  </button>

                  {/* Chat with student */}
                  <button onClick={() => openChat(b)}
                    className="relative flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 text-[11px] font-semibold transition-all">
                    <MessageSquare className="w-3.5 h-3.5" />
                    دردشة
                    {(b.unread_chat_count ?? 0) > 0 && (
                      <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1 shadow-sm">
                        {b.unread_chat_count}
                      </span>
                    )}
                  </button>

                  {/* Chat with tutor */}
                  {b.tutor_id && (
                    <button onClick={() => chatWithTutor(b)}
                      className="flex items-center gap-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1.5 text-[11px] font-semibold transition-all">
                      <MessageSquare className="w-3.5 h-3.5" />
                      راسل المدرس
                    </button>
                  )}

                  {/* Edit status */}
                  <button onClick={() => openEdit(b)}
                    className="flex items-center gap-1.5 rounded-xl bg-muted hover:bg-muted/80 text-muted-foreground border border-border/60 px-3 py-1.5 text-[11px] font-semibold transition-all">
                    تعديل الحالة
                  </button>

                  {/* Delete */}
                  <button onClick={() => setDeleteId(b.id)}
                    className="mr-auto flex items-center justify-center w-7 h-7 rounded-xl text-muted-foreground/50 hover:text-red-500 hover:bg-red-50 transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>

    {/* ── Dialogs ── */}

    {/* Assign Tutor */}
    <Dialog open={!!assignItem} onOpenChange={() => setAssignItem(null)}>
      <DialogContent className="max-w-lg rounded-2xl" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">تعيين مدرس للحصة التجريبية</DialogTitle>
          {assignItem && (
            <p className="text-sm text-muted-foreground mt-1">
              الطالب: <span className="font-semibold text-foreground">{assignItem.name}</span>
              {" · "}{GRADE_LABELS[assignItem.grade] ?? assignItem.grade}
              {assignItem.subject && ` · ${assignItem.subject}`}
            </p>
          )}
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="بحث باسم المدرس أو المادة..." value={tutorSearch} onChange={e => setTutorSearch(e.target.value)} className="pr-9 rounded-xl" />
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 rounded-xl border border-border/60 bg-muted/20 p-2">
            {filteredTutors.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-8">لا يوجد مدرسون مطابقون</p>
            ) : filteredTutors.map(t => (
              <button key={t.id} onClick={() => assignTutor(t)} disabled={assigningSaving}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-primary/6 border border-transparent hover:border-primary/15 transition-all text-right disabled:opacity-50 bg-card">
                <div className={cn("w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center text-white font-bold shrink-0", avatarColor(t.name))}>
                  {t.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.subject}</p>
                </div>
                <div className="flex items-center gap-1 text-amber-500 shrink-0">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span className="text-xs font-bold">{Number(t.rating).toFixed(1)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-xl" onClick={() => setAssignItem(null)}>إلغاء</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Edit Status */}
    <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
      <DialogContent className="max-w-md rounded-2xl" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">تعديل حجز — {editItem?.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">الحالة</Label>
            <Select value={editStatus} onValueChange={v => setEditStatus(v as Status)}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">قيد الانتظار</SelectItem>
                <SelectItem value="contacted">تم التواصل</SelectItem>
                <SelectItem value="confirmed">مؤكد</SelectItem>
                <SelectItem value="cancelled">ملغي</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">ملاحظات داخلية</Label>
            <Textarea rows={3} value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="أضف ملاحظات..." className="rounded-xl" />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => setEditItem(null)}>إلغاء</Button>
          <Button className="rounded-xl" onClick={saveEdit} disabled={saving}>{saving ? "جاري الحفظ..." : "حفظ"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Delete Confirm */}
    <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
      <DialogContent className="max-w-sm rounded-2xl" dir="rtl">
        <DialogHeader><DialogTitle>تأكيد الحذف</DialogTitle></DialogHeader>
        <p className="text-muted-foreground text-sm py-2">هل أنت متأكد من حذف هذا الحجز؟ لا يمكن التراجع.</p>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-xl" onClick={() => setDeleteId(null)}>إلغاء</Button>
          <Button variant="destructive" className="rounded-xl" onClick={confirmDelete}>حذف</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Student Chat */}
    <Dialog open={!!chatBooking} onOpenChange={o => !o && setChatBooking(null)}>
      <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl" dir="rtl">
        <DialogTitle className="sr-only">دردشة مع {chatBooking?.name}</DialogTitle>
        <div className="relative overflow-hidden bg-gradient-to-l from-teal-800 to-emerald-700 px-5 py-4 flex items-center justify-between">
          <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "18px 18px" }} />
          <div className="relative flex items-center gap-3">
            <div className={cn("w-9 h-9 rounded-xl bg-gradient-to-br shrink-0 flex items-center justify-center text-white font-bold", chatBooking ? avatarColor(chatBooking.name) : "from-teal-500 to-emerald-600")}>
              {chatBooking?.name.charAt(0)}
            </div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">{chatBooking?.name}</p>
              <p className="text-emerald-100 text-[11px]">{chatBooking?.phone} · {chatBooking && (GRADE_LABELS[chatBooking.grade] ?? chatBooking.grade)}</p>
            </div>
          </div>
          <button onClick={() => setChatBooking(null)}
            className="relative w-7 h-7 flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 transition">
            <X className="w-3.5 h-3.5 text-white" />
          </button>
        </div>

        <div className="h-80 overflow-y-auto px-4 py-4 space-y-2 bg-gradient-to-b from-muted/30 to-background">
          {chatMsgs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
              <MessageSquare className="w-8 h-8 opacity-25" />
              <p className="text-xs">لا توجد رسائل بعد</p>
            </div>
          ) : chatMsgs.map(m => (
            <div key={m.id} className={cn("flex", m.sender === "admin" ? "justify-start" : "justify-end")}>
              <div className={cn("max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm",
                m.sender === "admin"
                  ? "bg-gradient-to-br from-teal-600 to-emerald-600 text-white rounded-br-sm"
                  : "bg-card border border-border/60 text-foreground rounded-bl-sm")}>
                {m.message}
                <p className={cn("text-[10px] mt-1 opacity-60 text-left", m.sender === "admin" ? "text-emerald-100" : "text-muted-foreground")}>
                  {new Date(m.created_at).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
          <div ref={chatBottomRef} />
        </div>

        <div className="p-3 border-t border-border/40 bg-card flex items-end gap-2">
          <Textarea
            rows={1}
            value={chatText}
            onChange={e => setChatText(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMsg(); } }}
            placeholder="اكتب رسالة..."
            className="flex-1 resize-none rounded-xl text-sm min-h-[38px] max-h-[100px]"
          />
          <button
            onClick={sendChatMsg}
            disabled={!chatText.trim() || chatSending}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white hover:opacity-90 transition disabled:opacity-40 shrink-0 shadow-sm">
            <Send className="w-4 h-4 rotate-180" />
          </button>
        </div>
      </DialogContent>
    </Dialog>

    </AdminLayout>
  );
}
