import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { BookOpen, MessageSquare, Star, User, LogOut, Home, X, Menu, GraduationCap, LifeBuoy, Crown, CreditCard } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { student, isAuthenticated, isLoading, logout, token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  /* ── Unread messages badge ── */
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
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">جاري التحميل...</p>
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

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden md:flex fixed top-0 right-0 h-full w-64 bg-white border-l border-gray-100 shadow-sm z-40 flex-col">
        {/* Logo + profile */}
        <div className="p-5 border-b border-gray-100">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="WACML" className="h-8 w-auto mb-5" />
          {student && (
            <div className="flex items-center gap-3">
              <Avatar className="w-11 h-11 ring-2 ring-primary/20">
                {avatarSrc && <AvatarImage src={avatarSrc} />}
                <AvatarFallback className="bg-primary text-white font-bold text-base">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="font-bold text-sm text-gray-900 truncate">{student.name}</div>
                <div className="text-xs text-gray-400 truncate">{student.email}</div>
              </div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ href, icon: Icon, label, badge }) => (
            <Link key={href} href={href}>
              <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                isActive(href) ? "bg-primary text-white shadow-sm" : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
              }`} data-testid={`nav-${href.split("/").pop() || "home"}`}>
                <div className="relative flex-shrink-0">
                  <Icon className="w-4 h-4" />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </div>
                {label}
                {badge > 0 && (
                  <span className={`mr-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isActive(href) ? "bg-white/20 text-white" : "bg-red-500 text-white"}`}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="p-3 border-t border-gray-100 space-y-0.5">
          <Link href="/">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-50 cursor-pointer transition-colors">
              <X className="w-4 h-4" />
              العودة للموقع
            </div>
          </Link>
          <button onClick={logout} className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 w-full transition-colors" data-testid="dashboard-logout">
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* ── Mobile Header ── */}
      <header className="md:hidden fixed top-0 right-0 left-0 h-14 bg-white border-b border-gray-100 z-40 flex items-center justify-between px-4">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="WACML" className="h-7 w-auto" />
        <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-gray-100">
          <Menu className="w-5 h-5 text-gray-600" />
        </button>
      </header>

      {/* ── Mobile Drawer ── */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex" dir="rtl">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 bg-white h-full shadow-xl flex flex-col mr-auto">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <img src={`${import.meta.env.BASE_URL}logo.png`} alt="WACML" className="h-7" />
              <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            {student && (
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
                <Avatar className="w-10 h-10">
                  {avatarSrc && <AvatarImage src={avatarSrc} />}
                  <AvatarFallback className="bg-primary text-white font-bold">{initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{student.name}</div>
                  <div className="text-xs text-gray-400 truncate">{student.email}</div>
                </div>
              </div>
            )}
            <nav className="flex-1 py-4 px-3 space-y-0.5">
              {NAV_ITEMS.map(({ href, icon: Icon, label, badge }) => (
                <Link key={href} href={href}>
                  <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive(href) ? "bg-primary text-white" : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                  }`}>
                    <div className="relative flex-shrink-0">
                      <Icon className="w-4 h-4" />
                      {badge > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </div>
                    {label}
                    {badge > 0 && (
                      <span className={`mr-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isActive(href) ? "bg-white/20 text-white" : "bg-red-500 text-white"}`}>
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </nav>
            <div className="p-3 border-t border-gray-100">
              <button onClick={logout} className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 w-full transition-colors">
                <LogOut className="w-4 h-4" />
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile Bottom Navigation ── */}
      <nav className="md:hidden fixed bottom-0 right-0 left-0 bg-white border-t border-gray-100 z-40 flex">
        {NAV_ITEMS.slice(0, 5).map(({ href, icon: Icon, label, badge }) => (
          <Link key={href} href={href} className="flex-1">
            <div className={`flex flex-col items-center justify-center py-2 gap-0.5 transition-colors ${
              isActive(href) ? "text-primary" : "text-gray-400"
            }`}>
              <div className="relative">
                <Icon className="w-5 h-5" />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-0.5">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </div>
          </Link>
        ))}
      </nav>

      {/* ── Main content ── */}
      <div className="md:mr-64 pt-14 md:pt-0 pb-16 md:pb-0 min-h-screen">
        <main className="p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
