import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  BookOpen, MessageSquare, Star, Clock, Crown, CreditCard,
  Calendar, ChevronLeft, ArrowUpRight, Loader2,
  Shield, GraduationCap, CheckCircle2, TrendingUp, Sparkles,
} from "lucide-react";
import { useGetStudentBookings } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const DAYS_AR = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];

function safeDate(raw: string | null | undefined) {
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}
function formatShortDate(raw: string | null | undefined) {
  const d = safeDate(raw);
  if (!d) return "—";
  return `${DAYS_AR[d.getDay()]} ${d.getDate()} ${MONTHS_AR[d.getMonth()]}`;
}
function formatTime(raw: string | null | undefined) {
  const d = safeDate(raw);
  if (!d) return "";
  return `${d.getHours().toString().padStart(2,"0")}:${d.getMinutes().toString().padStart(2,"0")}`;
}

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  pending:   { bg: "bg-amber-50",  text: "text-amber-700",  dot: "bg-amber-400" },
  confirmed: { bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-400" },
  completed: { bg: "bg-green-50",  text: "text-green-700",  dot: "bg-green-400" },
  cancelled: { bg: "bg-red-50",    text: "text-red-700",    dot: "bg-red-400" },
};
const STATUS_LABELS: Record<string, string> = {
  pending: "في الانتظار",
  confirmed: "مؤكد",
  completed: "مكتملة",
  cancelled: "ملغاة",
};

interface MembershipBrief {
  packageName: string;
  expiresAt: string | null;
  remainingSessions: number;
  isActive: boolean;
}
interface CourseBrief {
  course: { title: string } | null;
  progress: number;
  status: string;
}

export default function DashboardHome() {
  const { student, token } = useAuth();
  const { currencySymbol } = usePlatformSettings();
  const { data, isLoading } = useGetStudentBookings();
  const bookings = data ?? [];

  const [membership, setMembership] = useState<MembershipBrief | null>(null);
  const [courses, setCourses] = useState<CourseBrief[]>([]);
  const [membershipLoading, setMembershipLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      fetch("/api/auth/student/my-packages", { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch("/api/auth/student/my-courses", { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
    ]).then(([pkgs, crs]) => {
      const active = Array.isArray(pkgs) ? pkgs.find((p: any) => p.isActive) : null;
      if (active) {
        setMembership({
          packageName: active.packageName,
          expiresAt: active.expiresAt,
          remainingSessions: active.remainingSessions,
          isActive: active.isActive,
        });
      }
      setCourses(Array.isArray(crs) ? crs.slice(0, 3) : []);
      setMembershipLoading(false);
    }).catch(() => setMembershipLoading(false));
  }, [token]);

  const now = Date.now();
  const upcoming = bookings.filter(b => {
    const d = safeDate(b.date as string);
    return d && d.getTime() > now && (b.status === "confirmed" || b.status === "pending");
  }).sort((a, b) => new Date(a.date as string).getTime() - new Date(b.date as string).getTime());

  const completed = bookings.filter(b => b.status === "completed");
  const totalSpent = completed.reduce((sum, b) => sum + (b.price ?? 0), 0);

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? "صباح الخير" : greetingHour < 18 ? "مساء الخير" : "مساء النور";

  const daysLeft = membership?.expiresAt
    ? Math.ceil((new Date(membership.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const statCards = [
    {
      label: "المواعيد القادمة",
      value: upcoming.length,
      icon: Calendar,
      gradient: "linear-gradient(135deg, #0B2447, #19A7CE)",
      href: "/dashboard/bookings",
      shadow: "shadow-blue-200",
    },
    {
      label: "الجلسات المكتملة",
      value: completed.length,
      icon: CheckCircle2,
      gradient: "linear-gradient(135deg, #059669, #10b981)",
      href: "/dashboard/bookings",
      shadow: "shadow-green-200",
    },
    {
      label: `المدفوعات (${currencySymbol})`,
      value: totalSpent.toLocaleString(),
      icon: CreditCard,
      gradient: "linear-gradient(135deg, #7c3aed, #a78bfa)",
      href: "/dashboard/payments",
      shadow: "shadow-purple-200",
    },
    {
      label: "الدورات المسجلة",
      value: courses.length,
      icon: GraduationCap,
      gradient: "linear-gradient(135deg, #d97706, #f59e0b)",
      href: "/dashboard/courses",
      shadow: "shadow-amber-200",
    },
  ];

  return (
    <div className="space-y-6" dir="rtl">

      {/* ── Premium Welcome Banner ── */}
      <div className="relative overflow-hidden rounded-2xl shadow-2xl shadow-[#0B2447]/30" style={{ background: "linear-gradient(135deg, #0B2447 0%, #0d3057 50%, #19A7CE 100%)" }}>
        {/* Geometric decorations */}
        <div className="absolute -left-10 -top-10 w-48 h-48 rounded-full opacity-10" style={{ background: "radial-gradient(circle, white, transparent)" }} />
        <div className="absolute -right-8 -bottom-12 w-56 h-56 rounded-full opacity-8" style={{ background: "radial-gradient(circle, #19A7CE, transparent)" }} />
        <div className="absolute top-0 left-0 w-full h-full opacity-5"
          style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 20px, rgba(255,255,255,0.05) 20px, rgba(255,255,255,0.05) 21px)" }} />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-[#19A7CE]" />
              <span className="text-white/50 text-xs font-bold uppercase tracking-widest">{greeting}</span>
            </div>
            <h1 className="text-3xl font-black text-white mb-1">
              {student?.name?.split(" ")[0] ?? "مرحباً"} 👋
            </h1>
            <p className="text-white/60 text-sm">مرحباً بك في لوحة تحكم WACML — رحلتك التعليمية تبدأ هنا</p>
          </div>
          <div className="hidden sm:flex items-center justify-center w-20 h-20 rounded-2xl flex-shrink-0" style={{ background: "rgba(255,255,255,0.08)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.12)" }}>
            <Shield className="w-10 h-10 text-white/60" />
          </div>
        </div>
      </div>

      {/* ── Quick Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((s, i) => (
          <Link key={i} href={s.href}>
            <div className={`rounded-2xl p-4 cursor-pointer hover:scale-[1.03] transition-transform shadow-lg ${s.shadow} overflow-hidden relative`} style={{ background: s.gradient }}>
              <div className="absolute -right-3 -bottom-3 w-16 h-16 rounded-full opacity-20 bg-white" />
              <s.icon className="w-5 h-5 text-white mb-3 opacity-90" />
              <div className="text-2xl font-black text-white mb-0.5">{s.value}</div>
              <div className="text-xs text-white/70 font-medium">{s.label}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Premium Membership Card ── */}
        <Link href="/dashboard/membership">
          <div className="lg:col-span-1 rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-shadow cursor-pointer h-full" style={{ background: "white", border: "1px solid #f1f5f9" }}>
            {/* Top gradient bar */}
            <div className="h-1.5 w-full" style={{ background: "linear-gradient(90deg, #0B2447, #19A7CE)" }} />
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm" style={{ background: "linear-gradient(135deg, #F5A623, #e8960e)" }}>
                    <Crown className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-black text-[#0B2447]">عضويتي</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-gray-300" />
              </div>
              {membershipLoading ? (
                <div className="flex items-center justify-center h-24">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
                </div>
              ) : membership ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl" style={{ background: "linear-gradient(135deg, rgba(11,36,71,0.04), rgba(25,167,206,0.04))", border: "1px solid rgba(25,167,206,0.12)" }}>
                    <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">الخطة الحالية</div>
                    <div className="font-black text-[#0B2447] text-base">{membership.packageName}</div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#19A7CE]/5">
                    <span className="text-xs text-gray-500">الجلسات المتبقية</span>
                    <span className="font-black text-[#19A7CE] text-2xl">{membership.remainingSessions}</span>
                  </div>
                  {daysLeft !== null && (
                    <div className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-medium ${
                      daysLeft <= 14 ? "bg-amber-50 text-amber-700 border border-amber-100" : "bg-green-50 text-green-700 border border-green-100"
                    }`}>
                      <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                      {daysLeft <= 0 ? "انتهت صلاحية الاشتراك" : daysLeft <= 14 ? `ينتهي خلال ${daysLeft} يوم` : `متبقٍ ${daysLeft} يوم`}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-xs text-gray-400 font-medium">عضوية نشطة</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-6">
                  <div className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #f1f5f9, #e2e8f0)" }}>
                    <Crown className="w-7 h-7 text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-400 mb-3 font-medium">لا يوجد اشتراك نشط</p>
                  <a href="/packages" onClick={e => e.stopPropagation()} className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg text-white" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                    <Star className="w-3 h-3" />
                    اشترك الآن
                  </a>
                </div>
              )}
            </div>
          </div>
        </Link>

        {/* ── Upcoming Sessions Timeline ── */}
        <div className="lg:col-span-2 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow" style={{ background: "white", border: "1px solid #f1f5f9" }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(25,167,206,0.10)" }}>
                <Calendar className="w-4 h-4 text-[#19A7CE]" />
              </div>
              <span className="text-sm font-black text-[#0B2447]">المواعيد القادمة</span>
            </div>
            <Link href="/dashboard/bookings" className="flex items-center gap-1 text-xs text-[#19A7CE] font-bold hover:underline">
              عرض الكل <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          {isLoading ? (
            <div className="flex items-center justify-center h-28">
              <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
            </div>
          ) : upcoming.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-28 text-center">
              <div className="w-12 h-12 rounded-xl mb-3 flex items-center justify-center" style={{ background: "#f8fafc" }}>
                <Calendar className="w-6 h-6 text-gray-200" />
              </div>
              <p className="text-sm text-gray-400 font-medium">لا توجد مواعيد قادمة</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.slice(0, 3).map((b, idx) => {
                const sc = STATUS_COLORS[b.status as string] ?? { bg: "bg-gray-50", text: "text-gray-600", dot: "bg-gray-400" };
                return (
                  <div key={b.id} className="flex items-center gap-3 p-3.5 rounded-xl hover:bg-gray-50 transition-colors group" style={{ border: "1px solid #f1f5f9" }}>
                    {/* Timeline dot */}
                    <div className="relative flex-shrink-0 flex flex-col items-center">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                        <span className="text-white font-black text-xs">{idx + 1}</span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-gray-800 truncate">{b.subject} — {b.tutorName}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-400">{formatShortDate(b.date as string)} • {formatTime(b.date as string)}</span>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${sc.bg} ${sc.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                      {STATUS_LABELS[b.status as string] ?? b.status}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── My Courses Preview ── */}
      {courses.length > 0 && (
        <div className="rounded-2xl p-5 shadow-sm" style={{ background: "white", border: "1px solid #f1f5f9" }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(25,167,206,0.10)" }}>
                <GraduationCap className="w-4 h-4 text-[#19A7CE]" />
              </div>
              <span className="text-sm font-black text-[#0B2447]">دوراتي</span>
            </div>
            <Link href="/dashboard/courses" className="flex items-center gap-1 text-xs text-[#19A7CE] font-bold hover:underline">
              عرض الكل <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-4">
            {courses.map((c, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm" style={{ background: "linear-gradient(135deg, rgba(25,167,206,0.15), rgba(11,36,71,0.10))" }}>
                  <BookOpen className="w-4 h-4 text-[#19A7CE]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold text-gray-800 truncate">{c.course?.title ?? "—"}</span>
                    <span className="text-xs font-black text-[#0B2447] ml-3 flex-shrink-0">{c.progress}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${c.progress}%`,
                        background: c.progress === 100
                          ? "linear-gradient(90deg, #059669, #10b981)"
                          : "linear-gradient(90deg, #19A7CE, #0B2447)",
                      }}
                    />
                  </div>
                </div>
                {c.status === "completed" && (
                  <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Quick Links ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "حجوزاتي",   icon: Calendar,      href: "/dashboard/bookings",  gradient: "linear-gradient(135deg, #dbeafe, #eff6ff)", iconColor: "#3b82f6", border: "#dbeafe" },
          { label: "دوراتي",    icon: GraduationCap, href: "/dashboard/courses",   gradient: "linear-gradient(135deg, rgba(25,167,206,0.10), rgba(25,167,206,0.05))", iconColor: "#19A7CE", border: "rgba(25,167,206,0.15)" },
          { label: "مدفوعاتي",  icon: CreditCard,    href: "/dashboard/payments",  gradient: "linear-gradient(135deg, rgba(124,58,237,0.08), rgba(139,92,246,0.05))", iconColor: "#7c3aed", border: "rgba(124,58,237,0.12)" },
          { label: "الدعم",     icon: MessageSquare, href: "/dashboard/support",   gradient: "linear-gradient(135deg, rgba(236,72,153,0.08), rgba(244,114,182,0.05))", iconColor: "#ec4899", border: "rgba(236,72,153,0.12)" },
        ].map((l, i) => (
          <Link key={i} href={l.href}>
            <div
              className="rounded-xl p-4 flex flex-col items-center gap-2.5 cursor-pointer hover:scale-[1.03] transition-transform"
              style={{ background: l.gradient, border: `1px solid ${l.border}` }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white shadow-sm">
                <l.icon className="w-5 h-5" style={{ color: l.iconColor }} />
              </div>
              <span className="text-xs font-bold text-gray-700">{l.label}</span>
              <TrendingUp className="w-3 h-3 text-gray-300" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
