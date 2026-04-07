import { useEffect, useState, useRef } from "react";
import { useLocation, Link } from "wouter";
import {
  LayoutDashboard, Calendar, DollarSign, Users, Star,
  User, LogOut, Clock, ChevronLeft, Menu, X,
  CheckCircle2, ClipboardList, MessageSquare, Clock3, XCircle, Gift
} from "lucide-react";
import { useTutorAuth } from "@/contexts/TutorAuthContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { tutorFetch } from "@/lib/tutorApi";

const NAV_ITEMS = [
  { href: "/tutor/dashboard", icon: LayoutDashboard, label: "الرئيسية" },
  { href: "/tutor/bookings", icon: Calendar, label: "حجوزاتي" },
  { href: "/tutor/trial-sessions", icon: Gift, label: "الحصص المجانية" },
  { href: "/tutor/conversations", icon: MessageSquare, label: "دردشاتي" },
  { href: "/tutor/earnings", icon: DollarSign, label: "أرباحي" },
  { href: "/tutor/students", icon: Users, label: "طلابي" },
  { href: "/tutor/reviews", icon: Star, label: "تقييماتي" },
  { href: "/tutor/availability", icon: Clock, label: "جدولي" },
  { href: "/tutor/profile", icon: User, label: "ملفي الشخصي" },
];

type TutorInfo = { name: string; email: string; subject: string; rating: number; status: string };

function TutorPendingPage({ tutor, token, onLogout, onApproved }: { tutor: TutorInfo; token: string | null; onLogout: () => void; onApproved: () => void }) {
  const [messages, setMessages] = useState<{ id: number; senderRole: string; message: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [appStatus, setAppStatus] = useState<string>("pending");
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/tutor-application/status?email=${encodeURIComponent(tutor.email)}`);
      if (res.ok) {
        const data = await res.json();
        setAppStatus(data.status);
        setMessages(data.messages || []);
        if (data.status === "active" && token) {
          // Refresh tutor data from API before redirecting to dashboard
          const meRes = await fetch("/api/tutor/me", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (meRes.ok) {
            const meData = await meRes.json();
            localStorage.setItem("tutor_data", JSON.stringify(meData));
          }
          onApproved();
        }
      }
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 8000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="min-h-screen bg-gradient-to-bl from-slate-950 via-slate-900 to-blue-950 flex flex-col items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-lg">
        {/* Header card */}
        {appStatus === "rejected" ? (
          <div className="bg-red-950/30 backdrop-blur border border-red-500/20 rounded-3xl p-8 mb-4 text-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
              <XCircle className="w-10 h-10 text-red-400" />
            </div>
            <h1 className="text-2xl font-black text-white mb-2">تم رفض طلبك</h1>
            <p className="text-slate-400 mb-4 leading-relaxed">
              مرحباً <span className="text-white font-semibold">{tutor.name}</span>، للأسف لم يتم قبول طلبك في هذه المرحلة. يمكنك مراجعة الرسائل أدناه لمعرفة السبب.
            </p>
            <div className="flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/20 rounded-2xl px-4 py-2.5">
              <XCircle className="w-4 h-4 text-red-400" />
              <span className="text-red-300 text-sm font-medium">لم يتم قبول الطلب</span>
            </div>
          </div>
        ) : (
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl p-8 mb-4 text-center">
            <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
              <Clock3 className="w-10 h-10 text-amber-400" />
            </div>
            <h1 className="text-2xl font-black text-white mb-2">طلبك قيد المراجعة</h1>
            <p className="text-slate-400 mb-4 leading-relaxed">
              مرحباً <span className="text-white font-semibold">{tutor.name}</span>، تم استلام طلبك للانضمام كمدرس. سيتم مراجعته خلال 24-48 ساعة وإشعارك بالنتيجة.
            </p>
            <div className="flex items-center justify-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-2xl px-4 py-2.5">
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
              <span className="text-amber-300 text-sm font-medium">بانتظار مراجعة الإدارة</span>
            </div>
          </div>
        )}

        {/* Steps - only for pending */}
        {appStatus !== "rejected" && (
          <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl p-6 mb-4">
            <h2 className="text-white font-bold mb-4 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-primary" />
              مراحل قبول الطلب
            </h2>
            <div className="space-y-3">
              {[
                { done: true, label: "تم استلام طلبك" },
                { done: false, active: true, label: "مراجعة الملف من قِبل الإدارة" },
                { done: false, label: "إشعارك بالقبول وتفعيل الحساب" },
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 ${
                    step.done ? "bg-emerald-500 text-white" : step.active ? "bg-primary text-white animate-pulse" : "bg-white/10 text-slate-400"
                  }`}>
                    {step.done ? <CheckCircle2 className="w-4 h-4" /> : <span>{i + 1}</span>}
                  </div>
                  <span className={`text-sm ${step.done ? "text-emerald-400" : step.active ? "text-white font-semibold" : "text-slate-400"}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat with admin */}
        <div className="bg-white/5 backdrop-blur border border-white/10 rounded-3xl overflow-hidden mb-4">
          <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/10">
            <MessageSquare className="w-4 h-4 text-primary" />
            <h2 className="text-white font-semibold text-sm">رسائل الإدارة</h2>
          </div>
          <div className="p-4 min-h-[140px] max-h-56 overflow-y-auto space-y-2">
            {loading ? (
              <div className="flex items-center justify-center h-20">
                <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-6">لا توجد رسائل حتى الآن</p>
            ) : (
              messages.map(m => (
                <div key={m.id} className={`flex ${m.senderRole !== "admin" && m.senderRole !== "system" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-xs rounded-2xl px-4 py-2.5 text-sm ${
                    m.senderRole === "admin" ? "bg-primary text-white" :
                    m.senderRole === "system" ? "bg-emerald-900/40 border border-emerald-700/40 text-emerald-300 w-full text-center" :
                    "bg-white/10 text-white"
                  }`}>
                    {m.senderRole === "system" && <p className="text-xs font-bold mb-1">📨 تحديث النظام</p>}
                    <p>{m.message}</p>
                    <p className="text-xs mt-1 opacity-50">
                      {new Date(m.createdAt).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 text-slate-400 hover:text-red-400 transition-colors text-sm py-3"
        >
          <LogOut className="w-4 h-4" />
          تسجيل الخروج
        </button>
      </div>
    </div>
  );
}

export default function TutorDashboardLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { tutor, token, isAuthenticated, isLoading, logout } = useTutorAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    const fetch = () => {
      tutorFetch<{ id: number; unreadCount: number }[]>("/tutor/portal/conversations")
        .then(convs => setTotalUnread(convs.reduce((s, c) => s + (c.unreadCount || 0), 0)))
        .catch(() => {});
    };
    fetch();
    const id = setInterval(fetch, 10000);
    return () => clearInterval(id);
  }, [isAuthenticated, token]);

  const isConversationsRoute = location === "/tutor/conversations" || location.startsWith("/tutor/conversations/");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/tutor/login");
    }
  }, [isAuthenticated, isLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950" dir="rtl">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 text-sm">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (tutor && (tutor.status === "pending" || tutor.status === "rejected")) {
    return (
      <TutorPendingPage
        tutor={tutor}
        token={token}
        onLogout={() => { logout(); setLocation("/tutor/login"); }}
        onApproved={() => window.location.reload()}
      />
    );
  }

  const isActive = (href: string) => location === href || location.startsWith(href + "/");

  return (
    <div className="min-h-screen bg-slate-950 flex" dir="rtl">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Sidebar ── */}
      <aside className={`fixed top-0 right-0 h-full w-64 bg-slate-900 border-l border-slate-800 z-40 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}>
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="bg-white rounded-xl p-1.5 inline-flex">
                <img src={`${import.meta.env.BASE_URL}wacml-logo.jpg`} alt="WACML" className="h-9 w-auto object-contain" />
              </div>
            </div>
            <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          {tutor && (
            <div className="flex items-center gap-3 bg-slate-800/50 rounded-2xl p-3">
              <Avatar className="w-10 h-10 shrink-0">
                <AvatarFallback className="bg-gradient-to-br from-primary to-indigo-500 text-white font-bold text-sm">
                  {tutor.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="text-white font-semibold text-sm truncate">{tutor.name}</div>
                <div className="text-slate-400 text-xs truncate">{tutor.subject}</div>
                <div className="flex items-center gap-1 mt-0.5">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span className="text-amber-400 text-xs font-bold">{tutor.rating.toFixed(1)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
            const active = isActive(href);
            const isChat = href === "/tutor/conversations";
            const badge = isChat && totalUnread > 0 ? totalUnread : 0;
            return (
              <Link key={href} href={href}>
                <div
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all ${
                    active
                      ? "bg-primary text-white shadow-lg shadow-primary/30"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                  onClick={() => setSidebarOpen(false)}
                  data-testid={`tutor-nav-${href.split("/").pop()}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                  {badge > 0 && !active && (
                    <span className="mr-auto bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                      {badge}
                    </span>
                  )}
                  {active && <ChevronLeft className="w-3.5 h-3.5 mr-auto" />}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-1">
          <Link href="/">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-all" onClick={() => setSidebarOpen(false)}>
              <ChevronLeft className="w-4 h-4 rotate-180" />
              العودة للموقع
            </div>
          </Link>
          <button
            onClick={() => { logout(); setLocation("/tutor/login"); }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 w-full transition-all"
            data-testid="tutor-logout-btn"
          >
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 lg:mr-64 min-h-screen flex flex-col">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-20 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-white">
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center">
            <div className="bg-white rounded-lg px-2 py-1 inline-flex">
              <img src={`${import.meta.env.BASE_URL}wacml-logo.jpg`} alt="WACML" className="h-7 w-auto object-contain" />
            </div>
          </div>
        </header>

        <main className={`flex-1 ${isConversationsRoute ? "" : "p-6 lg:p-8"}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
