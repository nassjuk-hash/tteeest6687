import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  BookOpen, MessageSquare, Star, Clock, Crown, CreditCard,
  Calendar, ChevronLeft, ArrowUpRight, Loader2,
  Shield, GraduationCap, CheckCircle2,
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

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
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

  return (
    <div className="space-y-6" dir="rtl">

      {/* ── Welcome Banner ── */}
      <div className="relative overflow-hidden bg-gradient-to-l from-[#19A7CE] to-[#0B2447] rounded-2xl p-5 text-white shadow-lg">
        <div className="relative z-10">
          <p className="text-sm text-white/60 font-medium">{greeting}</p>
          <h1 className="text-2xl font-black mt-0.5">{student?.name?.split(" ")[0] ?? "مرحباً"} 👋</h1>
          <p className="text-sm text-white/70 mt-1">مرحباً بك في لوحة تحكم WACML</p>
        </div>
        <div className="absolute -left-6 -top-6 w-32 h-32 bg-white/5 rounded-full" />
        <div className="absolute -right-4 -bottom-8 w-40 h-40 bg-white/5 rounded-full" />
        <Shield className="absolute left-5 bottom-4 w-16 h-16 text-white/8" />
      </div>

      {/* ── Quick Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "المواعيد القادمة", value: upcoming.length, icon: Calendar, color: "text-blue-600", bg: "bg-blue-50", href: "/dashboard/bookings" },
          { label: "الجلسات المكتملة", value: completed.length, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50", href: "/dashboard/bookings" },
          { label: `المدفوعات (${currencySymbol})`, value: totalSpent.toLocaleString(), icon: CreditCard, color: "text-[#0B2447]", bg: "bg-[#0B2447]/5", href: "/dashboard/payments" },
          { label: "الدورات المسجلة", value: courses.length, icon: GraduationCap, color: "text-[#19A7CE]", bg: "bg-[#19A7CE]/10", href: "/dashboard/courses" },
        ].map((s, i) => (
          <Link key={i} href={s.href}>
            <div className={`${s.bg} rounded-2xl p-4 cursor-pointer hover:scale-[1.02] transition-transform`}>
              <s.icon className={`w-5 h-5 ${s.color} mb-2`} />
              <div className={`text-xl font-black ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Membership Card ── */}
        <Link href="/dashboard/membership">
          <div className="lg:col-span-1 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 cursor-pointer hover:shadow-md transition-shadow h-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#F5A623]" />
                <span className="text-sm font-black text-[#0B2447]">عضويتي</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-300" />
            </div>
            {membershipLoading ? (
              <div className="flex items-center justify-center h-20">
                <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
              </div>
            ) : membership ? (
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-gray-400">الخطة الحالية</div>
                  <div className="font-black text-[#0B2447] text-base leading-tight">{membership.packageName}</div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">الجلسات المتبقية</span>
                  <span className="font-black text-[#19A7CE] text-lg">{membership.remainingSessions}</span>
                </div>
                {daysLeft !== null && (
                  <div className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-medium ${
                    daysLeft <= 14 ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"
                  }`}>
                    <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                    {daysLeft <= 0 ? "انتهت صلاحية الاشتراك" : daysLeft <= 14 ? `ينتهي خلال ${daysLeft} يوم` : `متبقٍ ${daysLeft} يوم`}
                  </div>
                )}
                <div className="flex items-center gap-1.5 pt-1">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs text-gray-400">نشط</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <Crown className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-xs text-gray-400 mb-3">لا يوجد اشتراك نشط</p>
                <a href="/packages" onClick={e => e.stopPropagation()} className="text-xs font-bold text-[#19A7CE] underline">
                  اشترك الآن
                </a>
              </div>
            )}
          </div>
        </Link>

        {/* ── Upcoming Sessions ── */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#19A7CE]" />
              <span className="text-sm font-black text-[#0B2447]">المواعيد القادمة</span>
            </div>
            <Link href="/dashboard/bookings" className="flex items-center gap-1 text-xs text-[#19A7CE] font-bold hover:underline">
              عرض الكل <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          {isLoading ? (
            <div className="flex items-center justify-center h-24">
              <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
            </div>
          ) : upcoming.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-24 text-center">
              <Calendar className="w-8 h-8 text-gray-200 mb-2" />
              <p className="text-sm text-gray-400">لا توجد مواعيد قادمة</p>
            </div>
          ) : (
            <div className="space-y-2">
              {upcoming.slice(0, 3).map(b => (
                <div key={b.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-gray-800 truncate">{b.subject} — {b.tutorName}</div>
                    <div className="text-xs text-gray-400">{formatShortDate(b.date as string)} • {formatTime(b.date as string)}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${STATUS_COLORS[b.status as string] ?? "bg-gray-100 text-gray-600"}`}>
                    {STATUS_LABELS[b.status as string] ?? b.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── My Courses Preview ── */}
      {courses.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#19A7CE]" />
              <span className="text-sm font-black text-[#0B2447]">دوراتي</span>
            </div>
            <Link href="/dashboard/courses" className="flex items-center gap-1 text-xs text-[#19A7CE] font-bold hover:underline">
              عرض الكل <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {courses.map((c, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#19A7CE]/10 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-4 h-4 text-[#19A7CE]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-800 truncate">{c.course?.title ?? "—"}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${c.progress}%`,
                          background: c.progress === 100 ? "#22c55e" : "linear-gradient(90deg,#19A7CE,#0B2447)",
                        }}
                      />
                    </div>
                    <span className="text-xs text-gray-400 w-10 text-left">{c.progress}%</span>
                  </div>
                </div>
                {c.status === "completed" && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Quick Links ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "حجوزاتي", icon: Calendar, href: "/dashboard/bookings", color: "text-blue-600", bg: "bg-blue-50" },
          { label: "دوراتي", icon: GraduationCap, href: "/dashboard/courses", color: "text-[#19A7CE]", bg: "bg-[#19A7CE]/10" },
          { label: "مدفوعاتي", icon: CreditCard, href: "/dashboard/payments", color: "text-[#0B2447]", bg: "bg-[#0B2447]/5" },
          { label: "الدعم الفني", icon: MessageSquare, href: "/dashboard/support", color: "text-purple-600", bg: "bg-purple-50" },
        ].map((l, i) => (
          <Link key={i} href={l.href}>
            <div className={`${l.bg} rounded-xl p-3 flex flex-col items-center gap-2 cursor-pointer hover:opacity-80 transition`}>
              <l.icon className={`w-5 h-5 ${l.color}`} />
              <span className="text-xs font-bold text-gray-700">{l.label}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
