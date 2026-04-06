import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard, Calendar, DollarSign, Users, Star,
  Clock, TrendingUp, CheckCircle, AlertCircle, BookOpen,
  Sparkles, ArrowRight
} from "lucide-react";
import { Link } from "wouter";
import { tutorFetch } from "@/lib/tutorApi";
import { useTutorAuth } from "@/contexts/TutorAuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";

interface TutorStats {
  totalBookings: number;
  completedSessions: number;
  pendingRequests: number;
  upcomingSessions: number;
  totalStudents: number;
  grossEarnings: number;
  netEarnings: number;
  rating: number;
  commissionRate: number;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "صباح الخير";
  if (h < 18) return "مساء الخير";
  return "مساء النور";
}

export default function TutorDashboard() {
  const { tutor } = useTutorAuth();
  const { currencySymbol } = usePlatformSettings();

  const { data: stats, isLoading } = useQuery<TutorStats>({
    queryKey: ["tutor-stats"],
    queryFn: () => tutorFetch("/tutor/portal/stats"),
  });

  const { data: pendingBookings = [] } = useQuery<any[]>({
    queryKey: ["tutor-bookings", "pending"],
    queryFn: () => tutorFetch("/tutor/portal/bookings?status=pending"),
  });

  const { data: confirmedBookings = [] } = useQuery<any[]>({
    queryKey: ["tutor-bookings", "confirmed"],
    queryFn: () => tutorFetch("/tutor/portal/bookings?status=confirmed"),
  });

  return (
    <div className="space-y-6 pb-6">

      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-2xl">
        {/* Orbs */}
        <div className="tutor-orb-float pointer-events-none absolute -top-14 -left-14 w-60 h-60 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="tutor-orb-float-slow pointer-events-none absolute -bottom-10 right-8 w-48 h-48 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="tutor-orb-float pointer-events-none absolute top-4 left-1/3 w-28 h-28 rounded-full bg-cyan-400/10 blur-2xl tutor-delay-300" />
        {/* Grid */}
        <div className="tutor-grid-pulse pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.4) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Top row */}
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="tutor-fade-up flex items-center gap-2 mb-3">
              <div className="tutor-shimmer-badge flex items-center gap-1.5 rounded-full border border-indigo-400/30 px-3 py-1">
                <Sparkles className="w-3 h-3 text-indigo-300" />
                <span className="text-indigo-200 text-[11px] font-medium">بوابة المدرسين</span>
              </div>
            </div>
            <h1 className="tutor-fade-up tutor-delay-100 text-2xl font-black">
              {getGreeting()}، {tutor?.name?.split(" ")[0]} 👋
            </h1>
            <p className="tutor-fade-up tutor-delay-200 text-white/45 text-sm mt-1">
              {tutor?.subject} · تقييم {tutor?.rating?.toFixed(1)} ⭐
            </p>
          </div>

          {/* Rating badge */}
          <div className="tutor-fade-in tutor-delay-300 shrink-0">
            <div className="flex flex-col items-center bg-white/8 border border-white/12 rounded-2xl px-4 py-3 text-center">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400 mb-1" />
              <span className="text-2xl font-black text-white">{tutor?.rating?.toFixed(1) ?? "—"}</span>
              <span className="text-white/40 text-[10px]">التقييم</span>
            </div>
          </div>
        </div>

        {/* KPI strip */}
        <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "صافي الأرباح",    val: isLoading ? null : `${stats?.netEarnings?.toFixed(0)} ${currencySymbol}`, icon: DollarSign, accent: "border-emerald-500/40", iconColor: "text-emerald-300", delay: "tutor-delay-300" },
            { label: "إجمالي الحجوزات", val: isLoading ? null : String(stats?.totalBookings ?? 0),                     icon: BookOpen,   accent: "border-indigo-500/40",  iconColor: "text-indigo-300",  delay: "tutor-delay-400" },
            { label: "الطلاب",           val: isLoading ? null : String(stats?.totalStudents ?? 0),                     icon: Users,      accent: "border-violet-500/40",  iconColor: "text-violet-300",  delay: "tutor-delay-500" },
            { label: "طلبات معلقة",     val: isLoading ? null : String(stats?.pendingRequests ?? 0),                    icon: AlertCircle,accent: "border-amber-500/40",   iconColor: "text-amber-300",   delay: "tutor-delay-600" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className={`tutor-fade-up rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3 ${s.accent} ${s.delay}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-white/45 text-[11px]">{s.label}</p>
                  <Icon className={`w-3.5 h-3.5 ${s.iconColor}`} />
                </div>
                {s.val === null ? (
                  <div className="h-6 w-12 bg-white/15 rounded animate-pulse" />
                ) : (
                  <p className="tutor-count-pop text-xl font-black text-white tabular-nums">{s.val}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Cards Row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "جلسات مكتملة",  val: stats?.completedSessions ?? 0, icon: CheckCircle, color: "bg-emerald-500/15 border-emerald-500/25 text-emerald-400" },
          { label: "جلسات قادمة",   val: stats?.upcomingSessions ?? 0,  icon: Calendar,    color: "bg-cyan-500/15 border-cyan-500/25 text-cyan-400" },
          { label: "إجمالي الإيرادات",val: `${stats?.grossEarnings?.toFixed(0) ?? 0}`, icon: TrendingUp, color: "bg-blue-500/15 border-blue-500/25 text-blue-400", suffix: ` ${currencySymbol}` },
          { label: "نسبة العمولة",  val: `${stats?.commissionRate ?? 20}%`, icon: LayoutDashboard, color: "bg-slate-700/50 border-slate-600/40 text-slate-400" },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`border rounded-2xl p-4 ${c.color}`}>
              <Icon className="w-5 h-5 mb-2" />
              {isLoading ? (
                <div className="h-6 w-14 bg-white/10 rounded animate-pulse mb-1" />
              ) : (
                <div className="text-xl font-black text-white tabular-nums">
                  {c.val}{(c as any).suffix ?? ""}
                </div>
              )}
              <div className="text-xs opacity-70 mt-0.5">{c.label}</div>
            </div>
          );
        })}
      </div>

      {/* ── Pending + Upcoming ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Pending Requests */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <h2 className="text-white font-bold text-sm">طلبات تنتظر موافقتك</h2>
              {pendingBookings.length > 0 && (
                <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {pendingBookings.length}
                </span>
              )}
            </div>
            {pendingBookings.length > 0 && (
              <Link href="/tutor/bookings">
                <span className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer">
                  عرض الكل <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            )}
          </div>
          {pendingBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <CheckCircle className="w-8 h-8 text-emerald-400/40" />
              <p className="text-slate-500 text-sm">لا توجد طلبات معلقة</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/30">
              {pendingBookings.slice(0, 4).map(b => (
                <div key={b.id} className="flex items-center gap-3 p-4 hover:bg-slate-700/20 transition-colors">
                  <div className="w-9 h-9 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {b.studentName?.charAt(0) ?? "؟"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-semibold truncate">{b.studentName}</div>
                    <div className="text-slate-400 text-xs">{b.subject} · {b.duration} دقيقة</div>
                  </div>
                  <div className="text-emerald-400 text-sm font-bold tabular-nums">{b.price} {currencySymbol}</div>
                </div>
              ))}
              {pendingBookings.length > 4 && (
                <div className="px-4 py-2.5 text-center">
                  <Link href="/tutor/bookings">
                    <span className="text-slate-500 text-xs hover:text-slate-300 transition-colors cursor-pointer">
                      +{pendingBookings.length - 4} طلبات أخرى
                    </span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Upcoming Sessions */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <h2 className="text-white font-bold text-sm">الجلسات القادمة</h2>
            </div>
            {confirmedBookings.length > 0 && (
              <Link href="/tutor/bookings">
                <span className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer">
                  عرض الكل <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            )}
          </div>
          {confirmedBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2">
              <Calendar className="w-8 h-8 text-cyan-400/40" />
              <p className="text-slate-500 text-sm">لا توجد جلسات قادمة</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/30">
              {confirmedBookings.slice(0, 4).map(b => (
                <div key={b.id} className="flex items-center gap-3 p-4 hover:bg-slate-700/20 transition-colors">
                  <div className="w-9 h-9 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {b.studentName?.charAt(0) ?? "؟"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-semibold truncate">{b.studentName}</div>
                    <div className="text-slate-400 text-xs">
                      {b.date ? new Date(b.date).toLocaleDateString("ar-SA", { weekday: "short", month: "short", day: "numeric" }) : "—"}
                    </div>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-lg font-semibold border ${
                    (b.type === "online" || b.sessionType === "online")
                      ? "bg-blue-500/15 border-blue-500/30 text-blue-400"
                      : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  }`}>
                    {(b.type === "online" || b.sessionType === "online") ? "أونلاين" : "حضوري"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
