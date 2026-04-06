import { Link } from "wouter";
import { BookOpen, MessageSquare, Star, Search, Clock, TrendingUp, Calendar, ChevronLeft, ArrowUpRight } from "lucide-react";
import { useGetStudentBookings } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";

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

export default function DashboardHome() {
  const { student } = useAuth();
  const { currencySymbol } = usePlatformSettings();
  const { data, isLoading } = useGetStudentBookings();
  const bookings = data ?? [];

  const now = Date.now();
  const upcoming = bookings.filter(b => {
    const d = safeDate(b.date as string);
    return d && d.getTime() > now && (b.status === "confirmed" || b.status === "pending");
  }).sort((a, b) => new Date(a.date as string).getTime() - new Date(b.date as string).getTime());

  const completed = bookings.filter(b => b.status === "completed");
  const totalSpent = completed.reduce((sum, b) => sum + (b.price ?? 0), 0);
  const pending = bookings.filter(b => b.status === "pending");

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? "صباح الخير" : greetingHour < 18 ? "مساء الخير" : "مساء النور";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-gray-900">
            {greeting}، {student?.name?.split(" ")[0] ?? "أهلاً"} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">مرحباً بك في لوحة تحكمك</p>
        </div>
        <Link href="/tutors">
          <Button className="bg-primary text-white gap-2 rounded-xl shadow-sm shadow-primary/25 w-full sm:w-auto">
            <Search className="w-4 h-4" />
            ابحث عن مدرس جديد
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            label: "إجمالي الحجوزات",
            value: bookings.length,
            icon: BookOpen,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "جلسات مكتملة",
            value: completed.length,
            icon: TrendingUp,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
          },
          {
            label: "مواعيد قادمة",
            value: upcoming.length,
            icon: Calendar,
            color: "text-violet-600",
            bg: "bg-violet-50",
          },
          {
            label: "إجمالي المدفوع",
            value: `${totalSpent} ${currencySymbol}`,
            icon: Star,
            color: "text-amber-600",
            bg: "bg-amber-50",
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className={`w-9 h-9 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className={`w-4.5 h-4.5 ${color} w-5 h-5`} />
            </div>
            <div className="text-xl font-black text-gray-900 leading-none">{value}</div>
            <div className="text-xs text-gray-400 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Upcoming sessions */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-gray-900 text-sm">الجلسات القادمة</h2>
          </div>
          <Link href="/dashboard/bookings">
            <button className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
              كل الحجوزات
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </Link>
        </div>

        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1,2].map(i => <div key={i} className="h-16 bg-gray-100 animate-pulse rounded-xl" />)}
          </div>
        ) : upcoming.length === 0 ? (
          <div className="py-10 text-center">
            <Calendar className="w-10 h-10 mx-auto mb-2 text-gray-200" />
            <p className="text-sm text-gray-400">لا توجد جلسات قادمة</p>
            <Link href="/tutors">
              <button className="mt-3 text-xs text-primary font-medium hover:underline">احجز جلسة الآن</button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {upcoming.slice(0, 4).map(b => (
              <div key={b.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {(b.tutorName ?? "م").charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-gray-900 truncate">{b.tutorName ?? "مدرس"}</div>
                  <div className="text-xs text-gray-400 truncate">{b.subject ?? ""}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-semibold text-gray-700">{formatShortDate(b.date as string)}</div>
                  <div className="text-xs text-primary font-bold">{formatTime(b.date as string)}</div>
                </div>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${STATUS_COLORS[b.status] ?? "bg-gray-100 text-gray-600"}`}>
                  {STATUS_LABELS[b.status] ?? b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-bold text-gray-900 text-sm mb-3">روابط سريعة</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: "/tutors", icon: Search, label: "ابحث عن مدرس", color: "text-blue-600", bg: "bg-blue-50 hover:bg-blue-100" },
            { href: "/dashboard/bookings", icon: BookOpen, label: "حجوزاتي", color: "text-violet-600", bg: "bg-violet-50 hover:bg-violet-100" },
            { href: "/dashboard/chat", icon: MessageSquare, label: "رسائلي", color: "text-emerald-600", bg: "bg-emerald-50 hover:bg-emerald-100" },
            { href: "/dashboard/profile", icon: Star, label: "ملفي الشخصي", color: "text-amber-600", bg: "bg-amber-50 hover:bg-amber-100" },
          ].map(({ href, icon: Icon, label, color, bg }) => (
            <Link key={href} href={href}>
              <div className={`${bg} rounded-2xl p-4 flex flex-col items-center gap-2 cursor-pointer transition-colors group`}>
                <Icon className={`w-6 h-6 ${color}`} />
                <span className="text-xs font-semibold text-gray-700">{label}</span>
                <ArrowUpRight className={`w-3 h-3 ${color} opacity-0 group-hover:opacity-100 transition-opacity`} />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Pending confirmations */}
      {pending.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex-1">
            <div className="font-bold text-sm text-amber-800">
              لديك {pending.length} {pending.length === 1 ? "حجز" : "حجوزات"} في انتظار التأكيد
            </div>
            <p className="text-xs text-amber-600 mt-0.5">سيقوم المدرس بتأكيد موعدك قريباً</p>
          </div>
          <Link href="/dashboard/bookings">
            <button className="text-xs text-amber-700 font-semibold hover:underline flex-shrink-0">عرض</button>
          </Link>
        </div>
      )}
    </div>
  );
}
