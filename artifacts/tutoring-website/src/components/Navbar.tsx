import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import {
  Menu, X, User, LogOut,
  BookOpen, MessageSquare, Star, ChevronDown,
  Stethoscope, Mail, Lock, Eye, EyeOff,
  LayoutDashboard, Calendar, DollarSign, HeartPulse,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTutorAuth } from "@/contexts/TutorAuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const NAV_LINKS = [
  { label: "الرئيسية", href: "/" },
  { label: "الخبراء الطبيون", href: "/tutors" },
  { label: "التخصصات الطبية", href: "/subjects" },
  { label: "الكورسات", href: "/courses" },
  { label: "العضويات", href: "/packages" },
  { label: "شركات التأمين", href: "/insurance" },
  { label: "البرامج والخدمات", href: "/trial-booking" },
  { label: "تواصل بنا", href: "/contact" },
];

/* ── Expert Portal Dropdown ──────────────────────────────────────────────── */
function ExpertPortalDropdown() {
  const [, setLocation] = useLocation();
  const { tutor, isAuthenticated, login, logout } = useTutorAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/tutor/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "بيانات الدخول غير صحيحة");
      }
      const data = await res.json();
      login(data.tutor, data.token);
      setOpen(false);
      setEmail(""); setPassword("");
      setLocation("/tutor/dashboard");
    } catch (err: any) {
      toast({ title: "خطأ في تسجيل الدخول", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  /* ── Logged-in state ── */
  if (isAuthenticated && tutor) {
    return (
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-2xl border border-cyan-200 bg-cyan-50 hover:border-cyan-400 hover:bg-cyan-100 transition-all shadow-sm group">
            <Avatar className="w-7 h-7">
              <AvatarImage src={tutor.avatarUrl ?? ""} />
              <AvatarFallback className="text-xs bg-gradient-to-br from-[#0B2447] to-[#19A7CE] text-white font-bold">
                {tutor.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-semibold text-cyan-700 group-hover:text-cyan-900 transition-colors max-w-[100px] truncate">
              {tutor.name.split(" ")[0]}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-cyan-400 group-hover:text-cyan-600 transition-colors" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 rounded-2xl mt-2 shadow-xl border-slate-100 p-1.5" dir="rtl">
          <div className="px-3 py-2 mb-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-700 font-semibold">خبير طبي</span>
            </div>
            <p className="text-sm font-bold text-slate-900">{tutor.name}</p>
            <p className="text-xs text-slate-500 mt-0.5">{tutor.email}</p>
          </div>
          <DropdownMenuSeparator className="my-1" />
          <DropdownMenuItem onClick={() => { setLocation("/tutor/dashboard"); setOpen(false); }} className="rounded-xl gap-2">
            <LayoutDashboard className="w-4 h-4 text-cyan-500" />
            لوحة التحكم
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => { setLocation("/tutor/bookings"); setOpen(false); }} className="rounded-xl gap-2">
            <Calendar className="w-4 h-4 text-cyan-500" />
            الجلسات
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => { setLocation("/tutor/earnings"); setOpen(false); }} className="rounded-xl gap-2">
            <DollarSign className="w-4 h-4 text-cyan-500" />
            الأرباح
          </DropdownMenuItem>
          <DropdownMenuSeparator className="my-1" />
          <DropdownMenuItem onClick={() => { logout(); setOpen(false); }} className="rounded-xl text-red-500 focus:text-red-600 focus:bg-red-50 gap-2">
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  /* ── Guest state ── */
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-all duration-200 text-slate-600 hover:text-slate-900 hover:bg-white/60">
          <Stethoscope className="w-3.5 h-3.5 text-[#19A7CE]" />
          انضم كخبير
          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-80 rounded-2xl mt-2 shadow-2xl border-slate-100 p-0 overflow-hidden"
        dir="rtl"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 text-white" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-sm">انضم لمنصة WACML</p>
              <p className="text-[11px] text-white/70">شارك خبرتك الطبية وطوّر مهنتك</p>
            </div>
          </div>
        </div>

        {/* Become expert CTA */}
        <div className="p-4 pb-3">
          <Link href="/become-tutor">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full py-3 rounded-xl text-white text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 hover:opacity-90 active:scale-[.98]"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
            >
              <Stethoscope className="w-4 h-4" />
              سجّل كخبير طبي جديد
            </button>
          </Link>

          <div className="flex items-center gap-2 text-xs text-slate-400 my-3">
            <div className="flex-1 h-px bg-slate-100" />
            خبير مسجّل؟ سجّل دخولك
            <div className="flex-1 h-px bg-slate-100" />
          </div>

          {/* Login form */}
          <form onSubmit={handleLogin} className="space-y-2.5">
            <div className="relative">
              <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                placeholder="البريد الإلكتروني"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100 transition-all"
                required
              />
            </div>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type={showPw ? "text" : "password"}
                placeholder="كلمة المرور"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pr-9 pl-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100 transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPw(v => !v)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full py-2.5 rounded-xl border-2 border-cyan-200 text-cyan-700 text-sm font-bold hover:bg-cyan-50 hover:border-cyan-400 active:scale-[.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-cyan-400/40 border-t-cyan-600 rounded-full animate-spin" />
              ) : null}
              {loading ? "جاري الدخول..." : "دخول الخبير"}
            </button>
          </form>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── Expert Mobile Login Form ─────────────────────────────────────────────── */
function ExpertMobileLoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [, setLocation] = useLocation();
  const { login } = useTutorAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/tutor/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "بيانات الدخول غير صحيحة");
      }
      const data = await res.json();
      login(data.tutor, data.token);
      onSuccess();
      setLocation("/tutor/dashboard");
    } catch (err: any) {
      toast({ title: "خطأ في تسجيل الدخول", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="space-y-3">
      <div className="relative">
        <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="email"
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full pr-9 pl-3 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100 transition-all"
          required
        />
      </div>
      <div className="relative">
        <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type={showPw ? "text" : "password"}
          placeholder="كلمة المرور"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="w-full pr-9 pl-10 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm placeholder:text-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100 transition-all"
          required
        />
        <button
          type="button"
          onClick={() => setShowPw(v => !v)}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
        >
          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <button
        type="submit"
        disabled={loading || !email || !password}
        className="w-full py-3.5 rounded-xl border-2 border-cyan-300 text-cyan-700 font-bold text-sm hover:bg-cyan-50 hover:border-cyan-500 active:scale-[.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? <span className="w-4 h-4 border-2 border-cyan-400/40 border-t-cyan-600 rounded-full animate-spin" /> : null}
        {loading ? "جاري الدخول..." : "دخول الخبير"}
      </button>
    </form>
  );
}

/* ── Main Navbar ─────────────────────────────────────────────────────────── */
export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [tutorSheetOpen, setTutorSheetOpen] = useState(false);
  const [location, setLocation] = useLocation();
  const { student, isAuthenticated, logout } = useAuth();
  const { tutor, isAuthenticated: isTutorAuth, logout: tutorLogout } = useTutorAuth();

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.setItem("theme", "light");
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href.replace("/#", "/"));

  return (
    <>
      {/* ── Top announcement bar ── */}
      <div className="text-white text-center py-2 px-4 text-xs sm:text-sm font-medium relative z-50" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
        <span className="flex items-center justify-center gap-2">
          <HeartPulse className="w-3.5 h-3.5" />
          سجّل الآن واحصل على وصول مجاني لمحتوى تعليمي طبي متخصص!
          <Link href="/register">
            <span className="underline underline-offset-2 font-bold cursor-pointer hover:text-white/80 transition-colors mr-1">
              ابدأ الآن
            </span>
          </Link>
        </span>
      </div>

      {/* ── Main Navbar ── */}
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled
            ? "bg-white/95 backdrop-blur-2xl shadow-[0_1px_24px_rgba(0,0,0,0.08)] border-b border-slate-100"
            : "bg-white/90 backdrop-blur-xl border-b border-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[84px] gap-4">

            {/* ── Logo ── */}
            <Link href="/">
              <div className="flex items-center cursor-pointer group shrink-0" data-testid="nav-logo">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                    <HeartPulse className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="text-lg font-black tracking-tight" style={{ color: "#0B2447" }}>WACML</span>
                    <span className="text-[10px] font-medium text-slate-500">West Asia Medical Liability</span>
                  </div>
                </div>
              </div>
            </Link>

            {/* ── Desktop Nav Links ── */}
            <nav className="hidden lg:flex items-center gap-1 bg-slate-50/80 border border-slate-100 rounded-2xl px-2 py-1.5">
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href}>
                  <span
                    className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer transition-all duration-200 ${
                      isActive(link.href)
                        ? "bg-white shadow-sm shadow-black/5 border border-slate-100 font-semibold"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                    }`}
                    style={isActive(link.href) ? { color: "#0B2447" } : {}}
                  >
                    {link.label}
                  </span>
                </Link>
              ))}
              <div className="w-px h-5 bg-slate-200 mx-1" />
              <ExpertPortalDropdown />
            </nav>

            {/* ── Desktop Actions ── */}
            <div className="hidden md:flex items-center gap-2">
              {/* Member login / profile */}
              {isAuthenticated && student ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl border border-slate-200 bg-white hover:border-cyan-300 hover:bg-cyan-50/50 transition-all shadow-sm group"
                      data-testid="nav-user-menu"
                    >
                      <Avatar className="w-7 h-7">
                        <AvatarImage src={student.avatarUrl ?? ""} />
                        <AvatarFallback className="text-xs text-white font-bold" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                          {student.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-semibold text-slate-700 group-hover:text-[#0B2447] transition-colors">
                        {student.name.split(" ")[0]}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#19A7CE] transition-colors" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 rounded-2xl mt-2 shadow-xl border-slate-100 p-1.5" dir="rtl">
                    <div className="px-3 py-2 mb-1">
                      <p className="text-sm font-bold text-slate-900">{student.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{student.email}</p>
                    </div>
                    <DropdownMenuSeparator className="my-1" />
                    <DropdownMenuItem onClick={() => setLocation("/dashboard/bookings")} className="rounded-xl" data-testid="nav-bookings">
                      <BookOpen className="w-4 h-4 ml-2" style={{ color: "#19A7CE" }} />
                      جلساتي المسجّلة
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/dashboard/chat")} className="rounded-xl" data-testid="nav-chat">
                      <MessageSquare className="w-4 h-4 ml-2" style={{ color: "#19A7CE" }} />
                      الرسائل
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/dashboard/reviews")} className="rounded-xl" data-testid="nav-reviews">
                      <Star className="w-4 h-4 ml-2 text-amber-500" />
                      التقييمات
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/dashboard/profile")} className="rounded-xl" data-testid="nav-profile">
                      <User className="w-4 h-4 ml-2 text-slate-500" />
                      ملفي الشخصي
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1" />
                    <DropdownMenuItem onClick={logout} className="rounded-xl text-red-500 focus:text-red-600 focus:bg-red-50" data-testid="nav-logout">
                      <LogOut className="w-4 h-4 ml-2" />
                      تسجيل الخروج
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="flex items-center gap-2">
                  <Link href="/login">
                    <button
                      className="flex items-center gap-1.5 px-5 py-2 text-sm font-bold text-white rounded-xl shadow-md transition-all hover:opacity-90 active:scale-[.97]"
                      style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                      data-testid="nav-login"
                    >
                      <User className="w-4 h-4" />
                      تسجيل الدخول
                    </button>
                  </Link>
                </div>
              )}
            </div>

            {/* ── Mobile Toggle ── */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              data-testid="nav-mobile-toggle"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* ── Mobile Menu ── */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
            isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="border-t border-slate-100 bg-white px-4 py-4 space-y-1">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href}>
                <span
                  className={`flex items-center px-4 py-3 rounded-xl text-sm font-medium cursor-pointer transition-colors ${
                    isActive(link.href)
                      ? "bg-cyan-50 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                  style={isActive(link.href) ? { color: "#0B2447" } : {}}
                  onClick={() => setIsOpen(false)}
                >
                  {link.label}
                </span>
              </Link>
            ))}

            {/* Expert Portal – mobile */}
            <div className="pt-3 border-t border-slate-100 mt-2">
              {isTutorAuth && tutor ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-4 py-3 bg-cyan-50 rounded-xl border border-cyan-100">
                    <Avatar className="w-9 h-9">
                      <AvatarImage src={tutor.avatarUrl ?? ""} />
                      <AvatarFallback className="text-white font-bold text-sm" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                        {tutor.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{tutor.name}</p>
                      <p className="text-xs font-medium" style={{ color: "#19A7CE" }}>خبير طبي مسجّل</p>
                    </div>
                  </div>
                  <Link href="/tutor/dashboard">
                    <button
                      onClick={() => setIsOpen(false)}
                      className="w-full py-3 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90 active:scale-[.98]"
                      style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                    >
                      لوحة التحكم
                    </button>
                  </Link>
                  <button
                    onClick={() => { tutorLogout(); setIsOpen(false); }}
                    className="w-full py-3 rounded-xl bg-red-50 text-red-600 text-sm font-semibold border border-red-100 hover:bg-red-100 transition-all"
                  >
                    تسجيل الخروج
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-500 px-1">بوابة الخبراء الطبيون</p>
                  <Link href="/become-tutor">
                    <button
                      onClick={() => setIsOpen(false)}
                      className="w-full py-3 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90 active:scale-[.98] flex items-center justify-center gap-2"
                      style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                    >
                      <Stethoscope className="w-4 h-4" />
                      انضم كخبير طبي
                    </button>
                  </Link>
                  <ExpertMobileLoginForm onSuccess={() => setIsOpen(false)} />
                </div>
              )}
            </div>

            {/* Member auth */}
            <div className="pt-3 border-t border-slate-100 mt-2">
              {isAuthenticated && student ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl">
                    <Avatar className="w-9 h-9">
                      <AvatarImage src={student.avatarUrl ?? ""} />
                      <AvatarFallback className="text-white font-bold text-sm" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                        {student.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{student.name}</p>
                      <p className="text-xs text-slate-500">عضو</p>
                    </div>
                  </div>
                  <Link href="/dashboard/bookings">
                    <button onClick={() => setIsOpen(false)} className="w-full py-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-all">
                      الجلسات المسجّلة
                    </button>
                  </Link>
                  <button onClick={() => { logout(); setIsOpen(false); }} className="w-full py-3 rounded-xl bg-red-50 text-red-600 text-sm font-semibold border border-red-100 hover:bg-red-100 transition-all">
                    تسجيل الخروج
                  </button>
                </div>
              ) : (
                <Link href="/login">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="w-full py-3.5 rounded-xl text-white text-sm font-bold transition-all hover:opacity-90 active:scale-[.98] flex items-center justify-center gap-2"
                    style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                    data-testid="nav-login-mobile"
                  >
                    <User className="w-4 h-4" />
                    تسجيل الدخول كعضو
                  </button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
