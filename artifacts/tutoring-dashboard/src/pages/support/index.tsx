import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  Ticket,
  Search,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Eye,
  ChevronDown,
  MessageSquare,
  Phone,
  Mail,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

const API_BASE = "/api";
const ADMIN_KEY = "admin123";

const HEADERS = {
  "Content-Type": "application/json",
  "x-admin-key": ADMIN_KEY,
};

interface Ticket {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  subject: string;
  description: string;
  chatHistory: string | null;
  status: string;
  priority: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any; bg: string }> = {
  open: { label: "مفتوحة", color: "text-blue-700", bg: "bg-blue-50 border-blue-200", icon: Clock },
  in_progress: { label: "قيد المعالجة", color: "text-amber-700", bg: "bg-amber-50 border-amber-200", icon: RefreshCw },
  resolved: { label: "محلولة", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: CheckCircle },
  closed: { label: "مغلقة", color: "text-gray-600", bg: "bg-gray-50 border-gray-200", icon: XCircle },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  low: { label: "منخفضة", color: "text-gray-500" },
  normal: { label: "عادية", color: "text-blue-600" },
  high: { label: "عالية", color: "text-orange-600" },
  urgent: { label: "عاجلة", color: "text-red-600" },
};

export default function SupportPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["support-tickets"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/support/tickets`, { headers: HEADERS });
      return r.json() as Promise<{ tickets: Ticket[] }>;
    },
    refetchInterval: 30000,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: any }) => {
      const r = await fetch(`${API_BASE}/support/tickets/${id}`, {
        method: "PATCH",
        headers: HEADERS,
        body: JSON.stringify(updates),
      });
      return r.json();
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["support-tickets"] });
      if (selectedTicket && data.ticket) {
        setSelectedTicket(data.ticket);
      }
    },
  });

  const tickets = data?.tickets ?? [];
  const filtered = tickets.filter(t => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (search && !t.name.includes(search) && !t.subject.includes(search) && !t.description.includes(search)) return false;
    return true;
  });

  const stats = {
    all: tickets.length,
    open: tickets.filter(t => t.status === "open").length,
    in_progress: tickets.filter(t => t.status === "in_progress").length,
    resolved: tickets.filter(t => t.status === "resolved" || t.status === "closed").length,
  };

  const formatDate = (s: string) => new Date(s).toLocaleDateString("ar-KW", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
  });

  return (
    <AdminLayout>
      <div className="space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Ticket className="w-7 h-7 text-rose-500" />
              تذاكر الدعم
            </h1>
            <p className="text-gray-500 text-sm mt-1">إدارة طلبات الدعم والمشاكل المُرسلة من الشات الذكي</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "الكل", value: stats.all, color: "bg-gray-100 text-gray-800", key: "all" },
            { label: "مفتوحة", value: stats.open, color: "bg-blue-100 text-blue-800", key: "open" },
            { label: "قيد المعالجة", value: stats.in_progress, color: "bg-amber-100 text-amber-800", key: "in_progress" },
            { label: "محلولة", value: stats.resolved, color: "bg-green-100 text-green-800", key: "resolved" },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => setStatusFilter(s.key)}
              className={cn(
                "rounded-xl p-4 text-center border-2 transition-all",
                statusFilter === s.key ? "border-rose-400 bg-rose-50" : "border-transparent bg-white hover:bg-gray-50"
              )}
            >
              <div className={cn("text-2xl font-bold", s.color.split(" ")[1])}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الموضوع..."
              className="w-full border border-gray-200 rounded-xl pr-10 pl-4 py-2.5 text-sm outline-none focus:border-rose-400"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">
              <RefreshCw className="w-6 h-6 animate-spin ml-2" />
              جارٍ التحميل...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Ticket className="w-10 h-10 mb-3 opacity-30" />
              <p>لا توجد تذاكر</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filtered.map(ticket => {
                const sc = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;
                const pc = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.normal;
                const StatusIcon = sc.icon;
                return (
                  <div
                    key={ticket.id}
                    className="flex items-start gap-4 p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => { setSelectedTicket(ticket); setAdminNotes(ticket.adminNotes || ""); setShowHistory(false); }}
                  >
                    <div className={cn("flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shrink-0", sc.bg, sc.color)}>
                      <StatusIcon className="w-3 h-3" />
                      {sc.label}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-semibold text-gray-900 text-sm">{ticket.name}</span>
                        <span className={cn("text-xs font-medium", pc.color)}>• {pc.label}</span>
                        <span className="text-xs text-gray-400 mr-auto">{formatDate(ticket.createdAt)}</span>
                      </div>
                      <p className="text-sm text-gray-700 font-medium">{ticket.subject}</p>
                      <p className="text-xs text-gray-400 truncate mt-0.5">{ticket.description}</p>
                    </div>
                    <Eye className="w-4 h-4 text-gray-300 shrink-0 mt-1" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {selectedTicket && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setSelectedTicket(null)}>
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            dir="rtl"
            onClick={e => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-rose-500" />
                <span className="font-bold text-gray-900">تذكرة #{selectedTicket.id}</span>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="text-gray-400 hover:text-gray-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(["open", "in_progress", "resolved", "closed"] as const).map(s => {
                  const sc = STATUS_CONFIG[s];
                  return (
                    <button
                      key={s}
                      onClick={() => updateMutation.mutate({ id: selectedTicket.id, updates: { status: s } })}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                        selectedTicket.status === s ? `${sc.bg} ${sc.color} border-current` : "bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100"
                      )}
                    >
                      {sc.label}
                    </button>
                  );
                })}
                <select
                  value={selectedTicket.priority}
                  onChange={e => updateMutation.mutate({ id: selectedTicket.id, updates: { priority: e.target.value } })}
                  className="mr-auto border border-gray-200 rounded-lg px-2 py-1.5 text-xs outline-none"
                >
                  {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900">{selectedTicket.name}</span>
                </div>
                {selectedTicket.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="w-3.5 h-3.5" />
                    {selectedTicket.phone}
                  </div>
                )}
                {selectedTicket.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mail className="w-3.5 h-3.5" />
                    {selectedTicket.email}
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(selectedTicket.createdAt)}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-gray-800 text-sm mb-1">الموضوع</h4>
                <p className="text-gray-700 font-medium">{selectedTicket.subject}</p>
              </div>

              <div>
                <h4 className="font-bold text-gray-800 text-sm mb-1">وصف المشكلة</h4>
                <p className="text-gray-600 text-sm leading-relaxed">{selectedTicket.description}</p>
              </div>

              {selectedTicket.chatHistory && (
                <div>
                  <button
                    onClick={() => setShowHistory(h => !h)}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium"
                  >
                    <MessageSquare className="w-4 h-4" />
                    سجل المحادثة مع الذكاء الاصطناعي
                    <ChevronDown className={cn("w-4 h-4 transition-transform", showHistory && "rotate-180")} />
                  </button>
                  {showHistory && (
                    <pre className="mt-2 bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-gray-600 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                      {selectedTicket.chatHistory}
                    </pre>
                  )}
                </div>
              )}

              <div>
                <h4 className="font-bold text-gray-800 text-sm mb-2">ملاحظات الإدارة</h4>
                <textarea
                  value={adminNotes}
                  onChange={e => setAdminNotes(e.target.value)}
                  placeholder="أضف ملاحظاتك هنا..."
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-rose-400 resize-none"
                  rows={3}
                />
                <button
                  onClick={() => updateMutation.mutate({ id: selectedTicket.id, updates: { adminNotes } })}
                  disabled={updateMutation.isPending}
                  className="mt-2 bg-gradient-to-l from-rose-500 to-red-600 text-white text-sm font-bold px-4 py-2 rounded-xl hover:opacity-90 disabled:opacity-50"
                >
                  {updateMutation.isPending ? "جارٍ الحفظ..." : "حفظ الملاحظات"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
