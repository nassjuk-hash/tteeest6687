import { useState } from "react";
import { LifeBuoy, Plus, Clock, CheckCircle2, AlertCircle, Loader2, ChevronDown, ChevronUp, Send, MessageCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type Ticket = {
  id: number;
  subject: string;
  description: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "low" | "normal" | "high" | "urgent";
  adminNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
};

const STATUS_MAP: Record<string, { label: string; bg: string; text: string; border: string; dot: string; icon: React.ReactNode }> = {
  open: {
    label: "مفتوحة",
    bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-100", dot: "bg-blue-400",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  in_progress: {
    label: "قيد المعالجة",
    bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-100", dot: "bg-amber-400",
    icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
  },
  resolved: {
    label: "تم الحل",
    bg: "bg-green-50", text: "text-green-700", border: "border-green-100", dot: "bg-green-400",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  closed: {
    label: "مغلقة",
    bg: "bg-gray-50", text: "text-gray-600", border: "border-gray-100", dot: "bg-gray-400",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
};

const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  low:    { label: "منخفضة", color: "text-gray-400" },
  normal: { label: "عادية",  color: "text-blue-400" },
  high:   { label: "عالية",  color: "text-orange-500" },
  urgent: { label: "عاجلة",  color: "text-red-500" },
};

const SUBJECT_OPTIONS = [
  "مشكلة في الحجز",
  "مشكلة في الدفع",
  "مشكلة مع المدرس",
  "استفسار عن الباقات",
  "طلب استرداد",
  "مشكلة تقنية",
  "أخرى",
];

function formatDate(raw: string) {
  const d = new Date(raw);
  return d.toLocaleDateString("ar-KW", { year: "numeric", month: "long", day: "numeric" });
}

export default function SupportPage() {
  const { token } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [customSubject, setCustomSubject] = useState("");
  const [description, setDescription] = useState("");

  const { data, isLoading } = useQuery<{ tickets: Ticket[] }>({
    queryKey: ["student-support-tickets"],
    queryFn: async () => {
      const r = await fetch("/api/auth/student/support-tickets", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error("فشل جلب التذاكر");
      return r.json();
    },
    enabled: !!token,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: { subject: string; description: string }) => {
      const r = await fetch("/api/auth/student/support-tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error(e.error ?? "فشل إنشاء التذكرة");
      }
      return r.json();
    },
    onSuccess: () => {
      toast({ title: "تم إرسال التذكرة", description: "سيتواصل معك فريق الدعم قريباً." });
      queryClient.invalidateQueries({ queryKey: ["student-support-tickets"] });
      setOpen(false);
      setDescription("");
      setSubject(SUBJECT_OPTIONS[0]);
      setCustomSubject("");
    },
    onError: (e: Error) => {
      toast({ title: "خطأ", description: e.message, variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    const finalSubject = subject === "أخرى" ? customSubject.trim() : subject;
    if (!finalSubject) {
      toast({ title: "الموضوع مطلوب", variant: "destructive" });
      return;
    }
    if (description.trim().length < 10) {
      toast({ title: "يرجى كتابة وصف أكثر تفصيلاً (10 أحرف على الأقل)", variant: "destructive" });
      return;
    }
    createMutation.mutate({ subject: finalSubject, description: description.trim() });
  };

  const tickets = data?.tickets ?? [];
  const openCount = tickets.filter(t => t.status === "open" || t.status === "in_progress").length;

  return (
    <div className="max-w-3xl mx-auto space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg shadow-[#0B2447]/15" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
            <LifeBuoy className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#0B2447]">تذاكر الدعم</h1>
            <p className="text-sm text-gray-400">
              {openCount > 0 ? `لديك ${openCount} تذكرة مفتوحة` : "تواصل مع فريق الدعم عند الحاجة"}
            </p>
          </div>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="gap-2 text-white shadow-md rounded-xl"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
          data-testid="new-ticket-btn"
        >
          <Plus className="w-4 h-4" />
          تذكرة جديدة
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "إجمالي التذاكر", value: tickets.length, gradient: "linear-gradient(135deg, #0B2447, #19A7CE)", textClass: "text-white", subClass: "text-white/70", isGradient: true },
          { label: "مفتوحة / قيد المعالجة", value: openCount, gradient: "white", textClass: "text-amber-600", subClass: "text-gray-400", isGradient: false },
          { label: "تم حلها", value: tickets.filter(t => t.status === "resolved" || t.status === "closed").length, gradient: "white", textClass: "text-green-600", subClass: "text-gray-400", isGradient: false },
        ].map(s => (
          <div
            key={s.label}
            className="rounded-2xl p-4 text-center shadow-sm"
            style={s.isGradient
              ? { background: s.gradient, border: "none" }
              : { background: "white", border: "1px solid #f1f5f9" }}
          >
            <div className={`text-2xl font-black ${s.textClass}`}>{s.value}</div>
            <div className={`text-[11px] mt-0.5 ${s.subClass}`}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Response time info */}
      <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: "rgba(25,167,206,0.05)", border: "1px solid rgba(25,167,206,0.12)" }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(25,167,206,0.12)" }}>
          <AlertCircle className="w-4 h-4 text-[#19A7CE]" />
        </div>
        <div>
          <div className="text-sm font-bold text-[#0B2447]">وقت الاستجابة</div>
          <div className="text-xs text-gray-500 mt-0.5">يرد فريق الدعم عادةً خلال 2–4 ساعات خلال أوقات العمل (8 ص – 10 م بتوقيت الكويت)</div>
        </div>
      </div>

      {/* Tickets List */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl p-14 text-center shadow-sm" style={{ background: "white", border: "1px solid #f1f5f9" }}>
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(25,167,206,0.08), rgba(11,36,71,0.05))" }}>
            <LifeBuoy className="w-8 h-8 text-[#19A7CE]/30" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-1">لا توجد تذاكر بعد</h3>
          <p className="text-gray-400 text-sm mb-5">عند وجود أي استفسار أو مشكلة، أرسل تذكرة وسيرد عليك فريق الدعم</p>
          <Button
            onClick={() => setOpen(true)}
            className="gap-2 text-white shadow-md rounded-xl"
            style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
          >
            <Plus className="w-4 h-4" />
            أرسل تذكرتك الأولى
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map(ticket => {
            const s = STATUS_MAP[ticket.status] ?? STATUS_MAP.open;
            const p = PRIORITY_MAP[ticket.priority] ?? PRIORITY_MAP.normal;
            const expanded = expandedId === ticket.id;
            return (
              <div key={ticket.id} className="rounded-2xl overflow-hidden shadow-sm" style={{ background: "white", border: "1px solid #f1f5f9" }}>
                <button
                  className="w-full text-right px-5 py-4 flex items-start gap-3 hover:bg-gray-50/50 transition-colors"
                  onClick={() => setExpandedId(expanded ? null : ticket.id)}
                  data-testid={`ticket-${ticket.id}`}
                >
                  {/* Status dot */}
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${s.bg} ${s.text} border ${s.border}`}>
                    {s.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${s.bg} ${s.text} border ${s.border}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                        {s.label}
                      </span>
                      <span className={`text-xs font-medium ${p.color}`}>● {p.label}</span>
                      <span className="text-xs text-gray-300 mr-auto">#{ticket.id}</span>
                    </div>
                    <div className="font-bold text-gray-800 text-sm truncate">{ticket.subject}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{formatDate(ticket.createdAt)}</div>
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-1" style={{ background: "#f8fafc" }}>
                    {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                  </div>
                </button>

                {expanded && (
                  <div style={{ borderTop: "1px solid #f8fafc", background: "#fafafa" }} className="px-5 py-4 space-y-3">
                    <div>
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">تفاصيل المشكلة</div>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
                    </div>
                    {ticket.adminNotes && (
                      <div className="rounded-xl p-3.5" style={{ background: "#f0fdf4", border: "1px solid #bbf7d0" }}>
                        <div className="text-xs font-bold text-green-700 mb-1.5 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          رد فريق الدعم
                        </div>
                        <p className="text-sm text-green-800 leading-relaxed whitespace-pre-wrap">{ticket.adminNotes}</p>
                      </div>
                    )}
                    {ticket.resolvedAt && (
                      <div className="text-xs text-gray-400">تم الحل بتاريخ: {formatDate(ticket.resolvedAt)}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* New Ticket Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-right">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                <MessageCircle className="w-4 h-4 text-white" />
              </div>
              تذكرة دعم جديدة
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div>
              <label className="text-sm font-semibold text-gray-600 block mb-1.5">موضوع المشكلة</label>
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/20 focus:border-[#19A7CE] transition"
                data-testid="ticket-subject-select"
              >
                {SUBJECT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              {subject === "أخرى" && (
                <Input
                  className="mt-2 text-right rounded-xl border-gray-200"
                  placeholder="اكتب موضوع مشكلتك..."
                  value={customSubject}
                  onChange={e => setCustomSubject(e.target.value)}
                  data-testid="ticket-custom-subject"
                />
              )}
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-600 block mb-1.5">وصف المشكلة</label>
              <Textarea
                placeholder="اشرح مشكلتك بالتفصيل حتى يتمكن فريق الدعم من مساعدتك بسرعة..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={5}
                className="text-right resize-none rounded-xl border-gray-200"
                data-testid="ticket-description"
              />
              <div className="text-xs text-gray-400 mt-1 text-left">{description.length} / 10 حرف كحد أدنى</div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={createMutation.isPending} className="rounded-xl">
              إلغاء
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending}
              className="text-white gap-2 rounded-xl shadow-md"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
              data-testid="submit-ticket-btn"
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              إرسال التذكرة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
