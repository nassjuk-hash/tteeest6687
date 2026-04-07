import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { BookOpen, MessageSquare, Star, User, LogOut, Home, X, Menu, GraduationCap, LifeBuoy, Crown, CreditCard, ChevronLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { student, isAuthenticated, isLoading, logout, token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [totalUnread, setTotalUnread] = useState(0);

  const fetchUnread = async () => {
    if (!token) return;
    try {
      const r = await fetch("/api/auth/student/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) return;
      const convs: Array<{ unreadCount?: number }> = await r.json();
      setTotalUnread(convs.reduce((sum, c) => sum + (c.unreadCount ?? 0), 0));
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchUnread();
    const t = setInterval(fetchUnread, 10_000);
    return () => clearInterval(t);
  }, [token]);

  const NAV_ITEMS = [
    { href: "/dashboard", icon: Home, label: "الرئيسية", badge: 0 },
    { href: "/dashboard/membership", icon: Crown, label: "عضويتي", badge: 0 },
    { href: "/dashboard/courses", icon: GraduationCap, label: "دوراتي", badge: 0 },
    { href: "/dashboard/payments", icon: CreditCard, label: "المدفوعات", badge: 0 },
    { href: "/dashboard/bookings", icon: BookOpen, label: "المواعيد", badge: 0 },
    { href: "/dashboard/chat", icon: MessageSquare, label: "الرسائل", badge: totalUnread },
    { href: "/dashboard/reviews", icon: Star, label: "تقييماتي", badge: 0 },
    { href: "/dashboard/support", icon: LifeBuoy, label: "الدعم", badge: 0 },
    { href: "/dashboard/profile", icon: User, label: "ملفي", badge: 0 },
  ];

  useEffect(() => {
    if (!isLoading && !isAuthenticated) setLocation("/login");
  }, [isAuthenticated, isLoading]);

  useEffect(() => { setSidebarOpen(false); }, [location]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl" style={{ background: "linear-gradient(135deg, #0B2447 0%, #19A7CE 100%)" }}>
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-3 border-white/30 border-t-white rounded-full animate-spin mx-auto" style={{ borderWidth: 3 }} />
          <p className="text-white/70 text-sm font-medium">جاري التحميل...</p>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) return null;

  const isActive = (href: string) =>
    href === "/dashboard" ? location === "/dashboard" || location === "/dashboard/"
      : location === href || location.startsWith(href + "/");

  const avatarSrc = (student as any)?.avatarUrl ?? undefined;
  const initials = student?.name?.charAt(0) ?? "ط";

  const SidebarContent = ({ onClose }: { onClose?: () => void }) => (
    <div className="flex flex-col h-full" style={{ background: "linear-gradient(180deg, #0B2447 0%, #0d2d56 40%, #122d5e 70%, #19A7CE 100%)" }}>
      {/* Logo + close */}
      <div className="px-5 pt-6 pb-4 flex items-center justify-between">
        <div className="bg-white rounded-xl p-1.5 inline-flex">
          <img src={`${import.meta.env.BASE_URL}wacml-logo.jpg`} alt="WACML" className="h-9 w-auto object-contain" />
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Profile card */}
      {student && (
        <div className="mx-4 mb-5 p-4 rounded-2xl" style={{ background: "rgba(255,255,255,0.08)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.12)" }}>
          <div className="flex items-center gap-3">
            <Avatar className="w-11 h-11 ring-2 ring-white/20">
              {avatarSrc && <AvatarImage src={avatarSrc} />}
              <AvatarFallback className="font-bold text-base" style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)", color: "white" }}>
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm text-white truncate">{student.name}</div>
              <div className="text-xs text-white/50 truncate">{student.email}</div>
            </div>
          </div>
        </div>
      )}

      {/* Nav items */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto pb-4">
        <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest px-3 mb-2">القائمة الرئيسية</p>
        {NAV_ITEMS.map(({ href, icon: Icon, label, badge }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href}>
              <div
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer relative group"
                style={active ? {
                  background: "linear-gradient(90deg, rgba(25,167,206,0.25), rgba(25,167,206,0.10))",
                  borderRight: "3px solid #19A7CE",
                  color: "white",
                } : {
                  color: "rgba(255,255,255,0.55)",
                  borderRight: "3px solid transparent",
                }}
                onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.07)"; (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.85)"; } }}
                onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = ""; (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.55)"; } }}
                data-testid={`nav-${href.split("/").pop() || "home"}`}
              >
                <div className="relative flex-shrink-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${active ? "bg-[#19A7CE]/30" : "bg-white/5"}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  {badge > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5 shadow-lg">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </div>
                <span className="flex-1">{label}</span>
                {active && <div className="w-1.5 h-1.5 rounded-full bg-[#19A7CE] animate-pulse flex-shrink-0" />}
                {badge > 0 && !active && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/80 text-white flex-shrink-0">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="px-3 pb-5 pt-3 space-y-1 border-t border-white/10 mt-2">
        <Link href="/">
          <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all"
            style={{ color: "rgba(255,255,255,0.45)" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.8)"; (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.07)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(255,255,255,0.45)"; (e.currentTarget as HTMLElement).style.background = ""; }}
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
              <ChevronLeft className="w-4 h-4" />
            </div>
            العودة للموقع
          </div>
        </Link>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full transition-all"
          style={{ color: "rgba(239,68,68,0.7)" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "rgba(239,68,68,1)"; (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.10)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(239,68,68,0.7)"; (e.currentTarget as HTMLElement).style.background = ""; }}
          data-testid="dashboard-logout"
        >
          <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
            <LogOut className="w-4 h-4" />
          </div>
          تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed top-0 right-0 h-full w-64 z-40 flex-col shadow-2xl">
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden fixed top-0 right-0 left-0 h-14 z-40 flex items-center justify-between px-4 shadow-lg" style={{ background: "linear-gradient(90deg, #0B2447, #19A7CE)" }}>
        <div className="bg-white rounded-lg px-2 py-1 inline-flex">
          <img src={`${import.meta.env.BASE_URL}wacml-logo.jpg`} alt="WACML" className="h-7 w-auto object-contain" />
        </div>
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex" dir="rtl">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-72 h-full shadow-2xl mr-auto flex flex-col overflow-hidden">
            <SidebarContent onClose={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 right-0 left-0 z-40 flex border-t shadow-2xl" style={{ background: "white", borderColor: "#e5e7eb" }}>
        {NAV_ITEMS.slice(0, 5).map(({ href, icon: Icon, label, badge }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href} className="flex-1">
              <div className={`flex flex-col items-center justify-center py-2 gap-0.5 transition-all ${active ? "text-[#0B2447]" : "text-gray-400"}`}>
                <div className={`relative transition-all ${active ? "scale-110" : ""}`}>
                  {active && (
                    <div className="absolute inset-0 rounded-lg" style={{ background: "rgba(11,36,71,0.10)", margin: -4, borderRadius: 8 }} />
                  )}
                  <Icon className={`w-5 h-5 relative z-10 ${active ? "text-[#19A7CE]" : ""}`} />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-medium leading-none ${active ? "font-bold text-[#0B2447]" : ""}`}>{label}</span>
                {active && <div className="w-1 h-1 rounded-full bg-[#19A7CE]" />}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Main content */}
      <div className="md:mr-64 pt-14 md:pt-0 pb-16 md:pb-0 min-h-screen">
        <main className="p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
