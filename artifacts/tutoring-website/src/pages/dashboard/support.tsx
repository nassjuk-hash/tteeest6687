import { useState } from "react";
import { LifeBuoy, Plus, Clock, CheckCircle2, AlertCircle, Loader2, ChevronDown, ChevronUp, Send } from "lucide-react";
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

const STATUS_MAP: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  open: {
    label: "مفتوحة",
    color: "bg-blue-100 text-blue-700 border border-blue-200",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  in_progress: {
    label: "قيد المعالجة",
    color: "bg-amber-100 text-amber-700 border border-amber-200",
    icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
  },
  resolved: {
    label: "تم الحل",
    color: "bg-green-100 text-green-700 border border-green-200",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  closed: {
    label: "مغلقة",
    color: "bg-gray-100 text-gray-600 border border-gray-200",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
};

const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  low:    { label: "منخفضة", color: "text-gray-500" },
  normal: { label: "عادية",  color: "text-blue-500" },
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">تذاكر الدعم</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {openCount > 0 ? `لديك ${openCount} تذكرة مفتوحة` : "تواصل مع فريق الدعم عند الحاجة"}
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2 bg-primary text-white" data-testid="new-ticket-btn">
          <Plus className="w-4 h-4" />
          تذكرة جديدة
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "إجمالي التذاكر", value: tickets.length, color: "text-gray-700" },
          { label: "مفتوحة / قيد المعالجة", value: openCount, color: "text-amber-600" },
          { label: "تم حلها", value: tickets.filter(t => t.status === "resolved" || t.status === "closed").length, color: "text-green-600" },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tickets List */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <LifeBuoy className="w-14 h-14 text-primary/20 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-800 mb-1">لا توجد تذاكر بعد</h3>
          <p className="text-gray-500 text-sm mb-5">عند وجود أي استفسار أو مشكلة، أرسل تذكرة وسيرد عليك فريق الدعم</p>
          <Button onClick={() => setOpen(true)} className="gap-2 bg-primary text-white">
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
              <div key={ticket.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <button
                  className="w-full text-right px-5 py-4 flex items-start gap-3 hover:bg-gray-50/60 transition-colors"
                  onClick={() => setExpandedId(expanded ? null : ticket.id)}
                  data-testid={`ticket-${ticket.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${s.color}`}>
                        {s.icon}
                        {s.label}
                      </span>
                      <span className={`text-xs font-medium ${p.color}`}>● أولوية {p.label}</span>
                      <span className="text-xs text-gray-400 mr-auto">#{ticket.id}</span>
                    </div>
                    <div className="font-semibold text-gray-900 text-sm truncate">{ticket.subject}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{formatDate(ticket.createdAt)}</div>
                  </div>
                  {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />}
                </button>

                {expanded && (
                  <div className="border-t border-gray-100 px-5 py-4 space-y-3 bg-gray-50/40">
                    <div>
                      <div className="text-xs font-semibold text-gray-500 mb-1">تفاصيل المشكلة</div>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
                    </div>
                    {ticket.adminNotes && (
                      <div className="bg-green-50 border border-green-100 rounded-lg p-3">
                        <div className="text-xs font-semibold text-green-700 mb-1 flex items-center gap-1">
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

      {/* Info Banner */}
      <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex gap-3 items-start">
        <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
        <div>
          <div className="text-sm font-semibold text-primary">وقت الاستجابة</div>
          <div className="text-xs text-gray-600 mt-0.5">يرد فريق الدعم عادةً خلال 2–4 ساعات خلال أوقات العمل (8 ص – 10 م بتوقيت الكويت)</div>
        </div>
      </div>

      {/* New Ticket Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-right">
              <LifeBuoy className="w-5 h-5 text-primary" />
              تذكرة دعم جديدة
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">موضوع المشكلة</label>
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                data-testid="ticket-subject-select"
              >
                {SUBJECT_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              {subject === "أخرى" && (
                <Input
                  className="mt-2 text-right"
                  placeholder="اكتب موضوع مشكلتك..."
                  value={customSubject}
                  onChange={e => setCustomSubject(e.target.value)}
                  data-testid="ticket-custom-subject"
                />
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">وصف المشكلة</label>
              <Textarea
                placeholder="اشرح مشكلتك بالتفصيل حتى يتمكن فريق الدعم من مساعدتك بسرعة..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={5}
                className="text-right resize-none"
                data-testid="ticket-description"
              />
              <div className="text-xs text-gray-400 mt-1 text-left">{description.length} / 10 حرف كحد أدنى</div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={createMutation.isPending}>
              إلغاء
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending}
              className="bg-primary text-white gap-2"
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
