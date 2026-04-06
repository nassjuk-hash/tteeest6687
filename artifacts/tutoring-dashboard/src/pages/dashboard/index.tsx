import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useGetDashboardStats,
  useGetBookingsChart,
  useGetRevenueChart,
  useGetTopTutors,
  useListBookings,
} from "@workspace/api-client-react";
import { useSettings } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import {
  Users,
  GraduationCap,
  CalendarCheck,
  DollarSign,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowUpRight,
  Sparkles,
  BookOpen,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQueryClient } from "@tanstack/react-query";
import TestimonialsSection from "@/components/TestimonialsSection";

/* ── Animated counter hook ─────────────────────────────────────────────────── */
function useCountUp(target: number | undefined, duration = 900): number | undefined {
  const [display, setDisplay] = useState<number | undefined>(undefined);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (target == null) { setDisplay(undefined); return; }
    const start = performance.now();
    const from = 0;
    const step = (now: number) => {
      const pct = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - pct, 3); // ease-out-cubic
      setDisplay(Math.round(from + (target - from) * ease));
      if (pct < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [target, duration]);

  return display;
}

function getArabicDate() {
  const now = new Date();
  const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  const gregorian = new Intl.DateTimeFormat("ar-SA", {
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  }).format(now);
  return { hijri, gregorian };
}

function getStatusBadge(status: string) {
  const map: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
    confirmed: {
      label: "مؤكد",
      className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
    pending: {
      label: "قيد الانتظار",
      className: "bg-amber-50 text-amber-700 border border-amber-200",
      icon: <AlertCircle className="h-3 w-3" />,
    },
    cancelled: {
      label: "ملغي",
      className: "bg-red-50 text-red-600 border border-red-200",
      icon: <XCircle className="h-3 w-3" />,
    },
    completed: {
      label: "مكتمل",
      className: "bg-blue-50 text-blue-700 border border-blue-200",
      icon: <CheckCircle2 className="h-3 w-3" />,
    },
  };
  const item = map[status] ?? { label: status, className: "bg-gray-50 text-gray-600 border border-gray-200", icon: null };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold", item.className)}>
      {item.icon}
      {item.label}
    </span>
  );
}

const rankMeta = [
  { gradient: "from-amber-400 to-orange-400", ring: "ring-amber-300", medal: "🥇" },
  { gradient: "from-slate-400 to-slate-500", ring: "ring-slate-300", medal: "🥈" },
  { gradient: "from-orange-400 to-amber-500", ring: "ring-orange-300", medal: "🥉" },
];

export default function Dashboard() {
  const queryClient = useQueryClient();
  const { formatCurrency, settings } = useSettings();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: bookingsChart, isLoading: bookingsChartLoading } = useGetBookingsChart({ days: 7 });
  const { data: revenueChart, isLoading: revenueChartLoading } = useGetRevenueChart({ months: 6 });
  const { data: topTutors, isLoading: topTutorsLoading } = useGetTopTutors();
  const { data: recentBookingsData, isLoading: recentBookingsLoading } = useListBookings({ limit: 5, page: 1 });

  const { hijri, gregorian } = getArabicDate();
  const maxBookings = topTutors ? Math.max(...topTutors.map((t) => t.totalBookings), 1) : 1;

  /* animated counters for the mini KPI strip */
  const animTutors   = useCountUp(stats?.totalTutors,   800);
  const animStudents = useCountUp(stats?.totalStudents,  950);
  const animBookings = useCountUp(stats?.activeBookings, 700);

  const statCards = [
    {
      title: "الخبراء الطبيون",
      value: stats?.totalTutors,
      icon: GraduationCap,
      change: 12,
      color: "violet",
      iconClass: "text-violet-600",
      bgClass: "bg-violet-50",
      gradientFrom: "from-violet-500",
      gradientTo: "to-purple-600",
      ringClass: "ring-violet-200",
    },
    {
      title: "إجمالي الأعضاء",
      value: stats?.totalStudents,
      icon: Users,
      change: 8,
      color: "sky",
      iconClass: "text-sky-600",
      bgClass: "bg-sky-50",
      gradientFrom: "from-sky-500",
      gradientTo: "to-cyan-500",
      ringClass: "ring-sky-200",
    },
    {
      title: "المواعيد النشطة",
      value: stats?.activeBookings,
      icon: CalendarCheck,
      change: 5,
      color: "emerald",
      iconClass: "text-emerald-600",
      bgClass: "bg-emerald-50",
      gradientFrom: "from-emerald-500",
      gradientTo: "to-teal-500",
      ringClass: "ring-emerald-200",
    },
    {
      title: "إيرادات الشهر",
      value: stats?.monthlyRevenue != null ? formatCurrency(stats.monthlyRevenue) : undefined,
      icon: DollarSign,
      change: 15,
      color: "amber",
      iconClass: "text-amber-600",
      bgClass: "bg-amber-50",
      gradientFrom: "from-amber-500",
      gradientTo: "to-orange-500",
      ringClass: "ring-amber-200",
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-4">

        {/* ── Hero Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-2xl">
          {/* Decorative orbs — animated float */}
          <div className="anim-orb-float pointer-events-none absolute -top-16 -left-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="anim-orb-float-slow pointer-events-none absolute -bottom-12 right-10 w-52 h-52 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="anim-orb-float pointer-events-none absolute top-6 left-1/2 w-32 h-32 rounded-full bg-cyan-400/10 blur-2xl anim-delay-300" />

          {/* Grid — subtle breathing pulse */}
          <div className="anim-grid-pulse pointer-events-none absolute inset-0"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          {/* Top row */}
          <div className="relative flex items-center justify-between gap-4">
            <div className="space-y-1">

              {/* Date badge — fade up first */}
              <div className="anim-fade-up flex items-center gap-2 mb-3">
                <div className="shimmer-badge flex items-center gap-1.5 rounded-full border border-indigo-400/25 px-3 py-1">
                  <Sparkles className="w-3 h-3 text-indigo-300" />
                  <span className="text-indigo-200 text-[11px] font-medium">{gregorian}</span>
                </div>
              </div>

              {/* Title — fade up with slight delay */}
              <h1 className="anim-fade-up anim-delay-100 text-2xl font-bold tracking-tight text-white">
                مرحباً في {settings.platformName} 👋
              </h1>

              {/* Hijri sub — fade up later */}
              <p className="anim-fade-up anim-delay-200 text-white/45 text-sm">{hijri} هـ</p>
            </div>

            {/* Refresh button — fade in */}
            <div className="anim-fade-in anim-delay-300 flex items-center gap-3 shrink-0">
              <button
                onClick={() => queryClient.invalidateQueries()}
                className="flex items-center gap-2 rounded-xl bg-white/8 hover:bg-white/15 active:scale-95 transition-all duration-200 px-4 py-2 text-sm font-medium border border-white/12 text-white/80 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                تحديث
              </button>
            </div>
          </div>

          {/* Mini KPI strip — staggered entrance + animated counters */}
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "الخبراء الطبيون",  animVal: animTutors,   loading: statsLoading, accent: "border-indigo-500/40",  delay: "anim-delay-300" },
              { label: "الأعضاء",        animVal: animStudents, loading: statsLoading, accent: "border-cyan-500/40",    delay: "anim-delay-400" },
              { label: "مواعيد نشطة",   animVal: animBookings, loading: statsLoading, accent: "border-violet-500/40",  delay: "anim-delay-500" },
            ].map((s) => (
              <div key={s.label}
                className={cn("anim-fade-up rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3 text-center", s.accent, s.delay)}>
                {s.loading ? (
                  <div className="h-6 w-10 bg-white/15 rounded mx-auto animate-pulse mb-1" />
                ) : (
                  <p className="anim-count-pop text-2xl font-bold text-white tabular-nums">
                    {s.animVal ?? "—"}
                  </p>
                )}
                <p className="text-white/50 text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => (
            <StatCard key={card.title} {...card} loading={statsLoading} />
          ))}
        </div>

        {/* ── Charts Row ── */}
        <div className="grid gap-5 lg:grid-cols-5">
          {/* Bookings chart - wider */}
          <div className="lg:col-span-3 rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
            <div className="px-5 pt-5 pb-3 flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold">مواعيد الأسبوع</h3>
                <p className="text-xs text-muted-foreground mt-0.5">إجمالي المواعيد الطبية اليومية</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2.5 py-1 text-[11px] font-semibold">
                <TrendingUp className="w-3 h-3" />
                آخر 7 أيام
              </span>
            </div>
            <div className="px-2 pb-4">
              {bookingsChartLoading ? (
                <Skeleton className="h-[220px] w-full rounded-xl mx-3" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={bookingsChart} margin={{ top: 5, right: 12, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="bkGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))", fontSize: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}
                      labelStyle={{ fontWeight: 700 }}
                    />
                    <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#bkGrad)" dot={{ r: 3.5, fill: "hsl(var(--primary))", strokeWidth: 0 }} activeDot={{ r: 5.5, strokeWidth: 0 }} name="المواعيد" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Revenue chart */}
          <div className="lg:col-span-2 rounded-2xl bg-card border border-border/60 shadow-sm overflow-hidden">
            <div className="px-5 pt-5 pb-3 flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold">الإيرادات الشهرية</h3>
                <p className="text-xs text-muted-foreground mt-0.5">آخر 6 أشهر</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-amber-50 text-amber-600 px-2.5 py-1 text-[11px] font-semibold border border-amber-200">
                <DollarSign className="w-3 h-3" />
                إيرادات
              </span>
            </div>
            <div className="px-2 pb-4">
              {revenueChartLoading ? (
                <Skeleton className="h-[220px] w-full rounded-xl mx-3" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={revenueChart} margin={{ top: 5, right: 12, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rvGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#fb923c" stopOpacity={0.8} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{ borderRadius: "12px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--background))", fontSize: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}
                      formatter={(value: number) => [formatCurrency(value), "الإيرادات"]}
                    />
                    <Bar dataKey="value" fill="url(#rvGrad)" radius={[6, 6, 0, 0]} name="الإيرادات" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* ── Bottom Row ── */}
        <div className="grid gap-5 lg:grid-cols-5">
          {/* Top Tutors */}
          <div className="lg:col-span-3 rounded-2xl bg-card border border-border/60 shadow-sm">
            <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-border/40">
              <div>
                <h3 className="text-sm font-semibold">أفضل الخبراء الطبيين</h3>
                <p className="text-xs text-muted-foreground mt-0.5">بناءً على إجمالي المواعيد</p>
              </div>
              <span className="text-[11px] text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                أفضل {topTutors?.length ?? "—"}
              </span>
            </div>
            <div className="p-5 space-y-3">
              {topTutorsLoading ? (
                [...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-2/5" />
                      <Skeleton className="h-2.5 w-full rounded-full" />
                    </div>
                    <Skeleton className="h-4 w-8" />
                  </div>
                ))
              ) : (
                topTutors?.map((tutor, index) => {
                  const meta = rankMeta[index] ?? { gradient: "from-gray-400 to-gray-500", ring: "ring-gray-300", medal: "" };
                  const progress = Math.round((tutor.totalBookings / maxBookings) * 100);
                  return (
                    <div key={tutor.id} className="flex items-center gap-3 group">
                      <div className="relative shrink-0">
                        <Avatar className={cn("h-10 w-10 ring-2", meta.ring)}>
                          <AvatarImage src={tutor.avatarUrl || ""} alt={tutor.name} />
                          <AvatarFallback className={cn("text-xs font-bold text-white bg-gradient-to-br", meta.gradient)}>
                            {tutor.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        {index < 3 && (
                          <span className="absolute -bottom-1 -right-1 text-[10px] leading-none">{meta.medal}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold truncate">{tutor.name}</p>
                          <span className="text-xs text-muted-foreground shrink-0">{tutor.totalBookings} موعد</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700", meta.gradient)}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-muted-foreground w-7 shrink-0">{progress}%</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-left">
                        <span className="text-xs font-medium text-amber-600">{tutor.rating} ⭐</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="lg:col-span-2 rounded-2xl bg-card border border-border/60 shadow-sm flex flex-col">
            <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-border/40">
              <div>
                <h3 className="text-sm font-semibold">آخر المواعيد</h3>
                <p className="text-xs text-muted-foreground mt-0.5">أحدث المواعيد الطبية المسجلة</p>
              </div>
              <BookOpen className="w-4 h-4 text-muted-foreground/50" />
            </div>
            <div className="p-4 flex-1 space-y-2">
              {recentBookingsLoading ? (
                [...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <Skeleton className="h-9 w-9 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/5" />
                      <Skeleton className="h-2.5 w-2/5" />
                    </div>
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                ))
              ) : recentBookingsData?.bookings?.length ? (
                recentBookingsData.bookings.slice(0, 5).map((booking) => (
                  <div key={booking.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/50 transition-colors group">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 group-hover:bg-primary/15 transition-colors">
                      <ArrowUpRight className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold leading-none truncate">{booking.studentName}</p>
                      <p className="text-[11px] text-muted-foreground mt-1 truncate">
                        {booking.tutorName} · {booking.subject}
                      </p>
                    </div>
                    {getStatusBadge(booking.status)}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-10 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center mb-3">
                    <BookOpen className="w-5 h-5 text-muted-foreground/40" />
                  </div>
                  <p className="text-sm text-muted-foreground">لا توجد مواعيد حديثة</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Testimonials management section */}
        <TestimonialsSection />


      </div>
    </AdminLayout>
  );
}

interface StatCardProps {
  title: string;
  value?: string | number;
  icon: React.ElementType;
  change: number;
  iconClass: string;
  bgClass: string;
  gradientFrom: string;
  gradientTo: string;
  ringClass: string;
  loading: boolean;
}

function StatCard({ title, value, icon: Icon, change, iconClass, bgClass, gradientFrom, gradientTo, ringClass, loading }: StatCardProps) {
  const isPositive = change >= 0;
  return (
    <div className="rounded-2xl bg-card border border-border/60 shadow-sm p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl ring-4", bgClass, ringClass)}>
          <Icon className={cn("h-5 w-5", iconClass)} />
        </div>
        <div className={cn(
          "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
          isPositive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
        )}>
          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {isPositive ? "+" : ""}{change}%
        </div>
      </div>
      <div>
        {loading ? (
          <Skeleton className="h-8 w-24 mb-1.5" />
        ) : (
          <p className="text-3xl font-bold tracking-tight">{value ?? "—"}</p>
        )}
        <p className="text-sm text-muted-foreground mt-1">{title}</p>
      </div>
      {/* Gradient accent bar */}
      <div className={cn("h-1 w-full rounded-full bg-gradient-to-r opacity-60", gradientFrom, gradientTo)} />
    </div>
  );
}
