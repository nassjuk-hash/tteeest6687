import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  useGetRevenueReport,
  useGetTutorReport,
  useGetStudentReport,
  useGetSubjectReport,
  useGetPerformanceReport,
  useGetDashboardStats,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, RadialBarChart, RadialBar,
} from "recharts";
import {
  TrendingUp, TrendingDown, Users, BookOpen, DollarSign,
  Star, Award, Target, BarChart2, PieChartIcon, Download,
  RefreshCw, GraduationCap, Layers, CheckCircle, XCircle,
  Monitor, MapPin, ArrowUpRight, ArrowDownRight, Minus, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { useSettings } from "@/contexts/SettingsContext";

const COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981",
  "#3b82f6", "#ef4444", "#14b8a6", "#f97316", "#84cc16",
];

function StatCard({
  title, value, sub, icon: Icon, trend, trendVal, color = "primary", loading,
}: {
  title: string; value: string | number; sub?: string;
  icon: React.ElementType; trend?: "up" | "down" | "neutral"; trendVal?: string;
  color?: string; loading?: boolean;
}) {
  const colorMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    green: "bg-emerald-500/10 text-emerald-600",
    amber: "bg-amber-500/10 text-amber-600",
    red: "bg-red-500/10 text-red-600",
    violet: "bg-violet-500/10 text-violet-600",
    blue: "bg-blue-500/10 text-blue-600",
  };
  return (
    <Card className="relative overflow-hidden border border-border/50 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="pt-5 pb-4 px-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[color] ?? colorMap.primary}`}>
            <Icon className="w-5 h-5" />
          </div>
          {trend && trendVal && (
            <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
              trend === "up" ? "bg-emerald-50 text-emerald-600" :
              trend === "down" ? "bg-red-50 text-red-500" :
              "bg-muted text-muted-foreground"
            }`}>
              {trend === "up" ? <ArrowUpRight className="w-3 h-3" /> :
               trend === "down" ? <ArrowDownRight className="w-3 h-3" /> :
               <Minus className="w-3 h-3" />}
              {trendVal}
            </div>
          )}
        </div>
        {loading ? (
          <>
            <Skeleton className="h-8 w-24 mb-1" />
            <Skeleton className="h-3 w-32" />
          </>
        ) : (
          <>
            <div className="text-2xl font-bold tracking-tight mb-0.5">{value}</div>
            {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-base font-bold">{title}</h3>
      {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border shadow-lg rounded-xl px-4 py-3 text-sm">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color }} className="text-xs">
            {p.name}: <span className="font-bold">{typeof p.value === "number" ? p.value.toLocaleString("ar-SA") : p.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const RatingStars = ({ rating }: { rating: number }) => {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`w-3 h-3 ${i <= rounded ? "text-amber-400 fill-amber-400" : "text-muted-foreground/30"}`}
        />
      ))}
      <span className="text-xs text-muted-foreground mr-1">{rating.toFixed(1)}</span>
    </div>
  );
};

export default function Reports() {
  const [period, setPeriod] = useState<"daily" | "monthly" | "yearly">("monthly");
  const [tutorSort, setTutorSort] = useState<"bookings" | "revenue" | "rating">("revenue");
  const [activeTab, setActiveTab] = useState("overview");
  const { currencySymbol } = useSettings();

  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: revenueData, isLoading: revenueLoading } = useGetRevenueReport({ period });
  const { data: tutorData = [], isLoading: tutorLoading } = useGetTutorReport({ sortBy: tutorSort });
  const { data: studentData = [], isLoading: studentLoading } = useGetStudentReport();
  const { data: subjectData = [], isLoading: subjectLoading } = useGetSubjectReport();
  const { data: perfData, isLoading: perfLoading } = useGetPerformanceReport();

  const sessionBreakdownData = useMemo(() => {
    if (!perfData) return [];
    return [
      { name: "أونلاين", value: perfData.totalOnlineSessions, color: "#6366f1" },
      { name: "حضوري", value: perfData.totalInPersonSessions, color: "#10b981" },
    ];
  }, [perfData]);

  const performanceRadial = useMemo(() => [
    { name: "معدل الإكمال", value: perfData?.completionRate ?? 0, fill: "#10b981" },
    { name: "معدل الإلغاء", value: perfData?.cancellationRate ?? 0, fill: "#ef4444" },
  ], [perfData]);

  const now = format(new Date(), "d MMMM yyyy، h:mm a", { locale: ar });

  return (
    <AdminLayout>
      <div className="space-y-6 pb-8">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-400/25">
                  <Activity className="w-4 h-4 text-indigo-300" />
                </div>
                <span className="text-indigo-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">التقارير والإحصائيات</h1>
              <p className="text-white/45 text-sm mt-1">تحليل شامل لأداء المنصة · آخر تحديث: {now}</p>
            </div>
            <button
              className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 px-4 py-2.5 text-sm font-medium text-white transition-all shrink-0">
              <Download className="w-3.5 h-3.5" />تصدير PDF
            </button>
          </div>
          <div className="relative mt-5 grid grid-cols-4 gap-3">
            {[
              { label: "إجمالي الإيرادات", val: statsLoading ? null : `${(stats?.totalRevenue ?? 0).toLocaleString("ar-SA")} ${currencySymbol}`, icon: DollarSign, accent: "border-emerald-500/40" },
              { label: "الحجوزات النشطة",  val: statsLoading ? null : (stats?.activeBookings ?? 0), icon: BookOpen, accent: "border-indigo-500/40" },
              { label: "المدرسون",          val: statsLoading ? null : (stats?.totalTutors ?? 0), icon: GraduationCap, accent: "border-amber-500/40" },
              { label: "الطلاب",            val: statsLoading ? null : (stats?.totalStudents ?? 0), icon: Users, accent: "border-cyan-500/40" },
            ].map(s => (
              <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                  <s.icon className="w-4 h-4 text-white/70" />
                </div>
                <div>
                  {s.val === null ? <div className="h-5 w-16 bg-white/15 rounded animate-pulse mb-0.5" /> : <p className="text-base font-bold leading-none">{s.val}</p>}
                  <p className="text-white/40 text-[10px] mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Top KPI Strip ── */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="إجمالي الإيرادات"
            value={statsLoading ? "—" : `${(stats?.totalRevenue ?? 0).toLocaleString("ar-SA")} ${currencySymbol}`}
            sub="منذ تأسيس المنصة"
            icon={DollarSign}
            color="green"
            trend={revenueData?.growthRate != null
              ? revenueData.growthRate >= 0 ? "up" : "down"
              : "neutral"}
            trendVal={revenueData?.growthRate != null ? `${Math.abs(revenueData.growthRate)}%` : undefined}
            loading={statsLoading}
          />
          <StatCard
            title="إيرادات هذا الشهر"
            value={statsLoading ? "—" : `${(stats?.monthlyRevenue ?? 0).toLocaleString("ar-SA")} ${currencySymbol}`}
            sub="الشهر الحالي"
            icon={TrendingUp}
            color="primary"
            loading={statsLoading}
          />
          <StatCard
            title="إجمالي الحجوزات"
            value={statsLoading ? "—" : (stats?.totalBookings ?? 0).toLocaleString("ar-SA")}
            sub={`${stats?.activeBookings ?? 0} نشط حالياً`}
            icon={BookOpen}
            color="violet"
            loading={statsLoading}
          />
          <StatCard
            title="المستخدمون النشطون"
            value={statsLoading ? "—" : ((stats?.totalTutors ?? 0) + (stats?.totalStudents ?? 0)).toLocaleString("ar-SA")}
            sub={`${stats?.totalTutors ?? 0} مدرس · ${stats?.totalStudents ?? 0} طالب`}
            icon={Users}
            color="amber"
            loading={statsLoading}
          />
        </div>

        {/* ── Main Tabs ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-card border h-11 rounded-xl px-1 gap-0.5">
            {[
              { value: "overview", label: "نظرة عامة", icon: BarChart2 },
              { value: "revenue", label: "الإيرادات", icon: DollarSign },
              { value: "tutors", label: "المدرسون", icon: GraduationCap },
              { value: "students", label: "الطلاب", icon: Users },
              { value: "subjects", label: "المواد", icon: Layers },
              { value: "performance", label: "الأداء", icon: Target },
            ].map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex items-center gap-1.5 text-xs h-8 px-3 rounded-lg data-[state=active]:shadow-sm"
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ────── OVERVIEW TAB ────── */}
          <TabsContent value="overview" className="mt-5 space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Revenue Chart */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold">الإيرادات عبر الزمن</CardTitle>
                      <CardDescription className="text-xs mt-0.5">مخطط الإيرادات الشهرية</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      {(["daily", "monthly", "yearly"] as const).map(p => (
                        <button
                          key={p}
                          onClick={() => setPeriod(p)}
                          className={`text-[10px] px-2.5 py-1 rounded-lg font-medium transition-colors ${
                            period === p ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
                          }`}
                        >
                          {p === "daily" ? "يومي" : p === "monthly" ? "شهري" : "سنوي"}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="h-[220px] pt-2">
                  {revenueLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData?.data ?? []} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                        <defs>
                          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="label" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="value" name={`الإيرادات (${currencySymbol})`} stroke="#6366f1" strokeWidth={2.5} fill="url(#revGrad)" dot={false} activeDot={{ r: 5 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Sessions breakdown + stats */}
              <div className="space-y-4">
                {/* Session type breakdown */}
                <Card className="border-border/50 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold">نوع الجلسات</CardTitle>
                    <CardDescription className="text-xs">أونلاين مقابل حضوري</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center gap-4 pt-1">
                    {perfLoading ? <Skeleton className="h-28 w-full" /> : (
                      <>
                        <div className="w-28 h-28 shrink-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={sessionBreakdownData} cx="50%" cy="50%" innerRadius={28} outerRadius={50} dataKey="value" stroke="none">
                                {sessionBreakdownData.map((entry, idx) => (
                                  <Cell key={idx} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip content={<CustomTooltip />} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex-1 space-y-2.5">
                          {sessionBreakdownData.map(s => (
                            <div key={s.name}>
                              <div className="flex justify-between items-center mb-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                                  <span className="text-xs font-medium">{s.name}</span>
                                </div>
                                <span className="text-xs font-bold">{s.value.toLocaleString("ar-SA")}</span>
                              </div>
                              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    background: s.color,
                                    width: `${(s.value / ((perfData?.totalOnlineSessions ?? 0) + (perfData?.totalInPersonSessions ?? 1))) * 100}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Performance quick stats */}
                <div className="grid grid-cols-3 gap-3">
                  <Card className="border-border/50 shadow-sm text-center p-3">
                    <div className={`text-xl font-bold ${(perfData?.completionRate ?? 0) >= 70 ? "text-emerald-600" : "text-amber-500"}`}>
                      {perfLoading ? "—" : `${perfData?.completionRate ?? 0}%`}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">معدل الإكمال</div>
                  </Card>
                  <Card className="border-border/50 shadow-sm text-center p-3">
                    <div className={`text-xl font-bold ${(perfData?.cancellationRate ?? 0) <= 10 ? "text-emerald-600" : "text-red-500"}`}>
                      {perfLoading ? "—" : `${perfData?.cancellationRate ?? 0}%`}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">معدل الإلغاء</div>
                  </Card>
                  <Card className="border-border/50 shadow-sm text-center p-3">
                    <div className="text-xl font-bold text-amber-500 flex items-center justify-center gap-0.5">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      {perfLoading ? "—" : (perfData?.averageRating ?? 0).toFixed(1)}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">متوسط التقييم</div>
                  </Card>
                </div>
              </div>
            </div>

            {/* Top tutors quick view */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">أفضل المدرسين أداءً</CardTitle>
                <CardDescription className="text-xs">مرتبون حسب الإيرادات</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                {tutorLoading ? (
                  <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
                ) : (
                  <div className="space-y-2">
                    {tutorData.slice(0, 5).map((t, idx) => (
                      <div key={t.id} className="flex items-center gap-3 py-2 border-b border-border/30 last:border-0">
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          idx === 0 ? "bg-amber-100 text-amber-700" :
                          idx === 1 ? "bg-slate-100 text-slate-600" :
                          idx === 2 ? "bg-orange-100 text-orange-600" :
                          "bg-muted text-muted-foreground"
                        }`}>
                          {idx + 1}
                        </div>
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                          {t.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold truncate">{t.name}</div>
                          <div className="text-[10px] text-muted-foreground">{t.subject}</div>
                        </div>
                        <div className="text-left shrink-0">
                          <div className="text-sm font-bold">{t.revenue.toLocaleString("ar-SA")} {currencySymbol}</div>
                          <div className="text-[10px] text-muted-foreground text-left">{t.totalBookings} حجز</div>
                        </div>
                        <RatingStars rating={t.rating} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ────── REVENUE TAB ────── */}
          <TabsContent value="revenue" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="إجمالي الإيرادات" value={`${(revenueData?.totalRevenue ?? 0).toLocaleString("ar-SA")} ${currencySymbol}`} sub="منذ التأسيس" icon={DollarSign} color="green" loading={revenueLoading} />
              <StatCard title="إيرادات هذا الشهر" value={`${(stats?.monthlyRevenue ?? 0).toLocaleString("ar-SA")} ${currencySymbol}`} sub="الشهر الحالي" icon={TrendingUp} color="primary" loading={statsLoading} />
              <StatCard
                title="نسبة النمو"
                value={`${revenueData?.growthRate ?? 0}%`}
                sub="مقارنة بالفترة السابقة"
                icon={revenueData?.growthRate != null && revenueData.growthRate >= 0 ? TrendingUp : TrendingDown}
                color={revenueData?.growthRate != null && revenueData.growthRate >= 0 ? "green" : "red"}
                trend={revenueData?.growthRate != null ? (revenueData.growthRate >= 0 ? "up" : "down") : "neutral"}
                trendVal={revenueData?.growthRate != null ? `${Math.abs(revenueData.growthRate)}%` : "0%"}
                loading={revenueLoading}
              />
              <StatCard title="متوسط الحجز" value={stats?.totalBookings ? `${Math.round((revenueData?.totalRevenue ?? 0) / stats.totalBookings)} ${currencySymbol}` : `0 ${currencySymbol}`} sub="متوسط قيمة كل حجز" icon={BarChart2} color="violet" loading={revenueLoading || statsLoading} />
            </div>

            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold">مخطط الإيرادات</CardTitle>
                    <CardDescription className="text-xs">مبيعات المنصة عبر الزمن</CardDescription>
                  </div>
                  <div className="flex gap-1">
                    {(["daily", "monthly", "yearly"] as const).map(p => (
                      <button
                        key={p}
                        onClick={() => setPeriod(p)}
                        className={`text-[10px] px-2.5 py-1 rounded-lg font-medium transition-colors ${
                          period === p ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
                        }`}
                      >
                        {p === "daily" ? "يومي" : p === "monthly" ? "شهري" : "سنوي"}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="h-[300px] pt-2">
                {revenueLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueData?.data ?? []} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revGrad2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${v} ${currencySymbol}`} width={70} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="value" name={`الإيرادات (${currencySymbol})`} stroke="#6366f1" strokeWidth={2.5} fill="url(#revGrad2)" dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {revenueData?.data && revenueData.data.length > 0 && (
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold">تفاصيل الإيرادات</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border/50">
                          <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الفترة</th>
                          <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الإيرادات</th>
                          <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">التغيير</th>
                        </tr>
                      </thead>
                      <tbody>
                        {revenueData.data.map((row, i) => {
                          const prev = i > 0 ? revenueData.data[i - 1].value : null;
                          const change = prev !== null && prev > 0 ? ((row.value - prev) / prev) * 100 : null;
                          return (
                            <tr key={i} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                              <td className="py-2.5 px-3 font-medium">{row.label}</td>
                              <td className="py-2.5 px-3 font-bold">{row.value.toLocaleString("ar-SA")} {currencySymbol}</td>
                              <td className="py-2.5 px-3">
                                {change !== null ? (
                                  <span className={`flex items-center gap-0.5 text-xs font-semibold ${
                                    change >= 0 ? "text-emerald-600" : "text-red-500"
                                  }`}>
                                    {change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                    {Math.abs(change).toFixed(1)}%
                                  </span>
                                ) : <span className="text-muted-foreground text-xs">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ────── TUTORS TAB ────── */}
          <TabsContent value="tutors" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard title="إجمالي المدرسين" value={stats?.totalTutors ?? "—"} sub={`${stats?.pendingTutors ?? 0} بانتظار الموافقة`} icon={GraduationCap} color="primary" loading={statsLoading} />
              <StatCard title="أعلى إيرادات فردية" value={tutorData.length ? `${Math.max(...tutorData.map(t => t.revenue)).toLocaleString("ar-SA")} ${currencySymbol}` : "—"} sub="أفضل مدرس" icon={Award} color="amber" loading={tutorLoading} />
              <StatCard title="متوسط التقييم" value={tutorData.length ? `${(tutorData.reduce((s, t) => s + t.rating, 0) / tutorData.length).toFixed(2)} ⭐` : "—"} sub="عبر جميع المدرسين" icon={Star} color="violet" loading={tutorLoading} />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold">أداء المدرسين</CardTitle>
                      <CardDescription className="text-xs">مقارنة إيرادات أفضل 8 مدرسين</CardDescription>
                    </div>
                    <div className="flex gap-1">
                      {[
                        { v: "revenue", l: "إيرادات" },
                        { v: "bookings", l: "حجوزات" },
                        { v: "rating", l: "تقييم" },
                      ].map(s => (
                        <button
                          key={s.v}
                          onClick={() => setTutorSort(s.v as typeof tutorSort)}
                          className={`text-[10px] px-2 py-1 rounded-lg font-medium transition-colors ${
                            tutorSort === s.v ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
                          }`}
                        >
                          {s.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="h-[280px] pt-2">
                  {tutorLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={tutorData.slice(0, 8)} margin={{ top: 5, right: 10, left: -10, bottom: 40 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} angle={-30} textAnchor="end" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                          dataKey={tutorSort === "rating" ? "rating" : tutorSort === "bookings" ? "totalBookings" : "revenue"}
                          name={tutorSort === "revenue" ? `الإيرادات (${currencySymbol})` : tutorSort === "bookings" ? "الحجوزات" : "التقييم"}
                          radius={[6, 6, 0, 0]}
                        >
                          {tutorData.slice(0, 8).map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Rating Distribution */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">توزيع تقييمات المدرسين</CardTitle>
                  <CardDescription className="text-xs">مقارنة تقييمات أفضل 8 مدرسين</CardDescription>
                </CardHeader>
                <CardContent className="h-[280px] pt-2">
                  {tutorLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="90%" data={tutorData.slice(0, 5).map((t, i) => ({ ...t, fill: COLORS[i] }))}>
                        <RadialBar dataKey="rating" background={{ fill: "hsl(var(--muted))" }} cornerRadius={4} label={{ position: "insideStart", fill: "#fff", fontSize: 10 }} />
                        <Legend iconSize={8} formatter={(val, entry: any) => <span className="text-xs">{entry?.payload?.name}</span>} />
                        <Tooltip content={<CustomTooltip />} />
                      </RadialBarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Tutors Table */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">قائمة المدرسين التفصيلية</CardTitle>
                <CardDescription className="text-xs">{tutorData.length} مدرس</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 overflow-x-auto">
                {tutorLoading ? (
                  <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground w-8">#</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">المدرس</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">المادة</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الحجوزات</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الإيرادات</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">التقييم</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الإكمال</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tutorData.map((t, i) => (
                        <tr key={t.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                          <td className="py-2.5 px-3 text-muted-foreground text-xs">{i + 1}</td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                                {t.name.charAt(0)}
                              </div>
                              <span className="font-medium text-xs">{t.name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3"><Badge variant="secondary" className="text-[10px] font-medium">{t.subject}</Badge></td>
                          <td className="py-2.5 px-3 font-semibold text-xs">{t.totalBookings}</td>
                          <td className="py-2.5 px-3 font-bold text-xs text-emerald-600">{t.revenue.toLocaleString("ar-SA")} {currencySymbol}</td>
                          <td className="py-2.5 px-3"><RatingStars rating={t.rating} /></td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden min-w-[40px]">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${t.completionRate}%` }} />
                              </div>
                              <span className="text-[10px] text-muted-foreground">{Math.round(t.completionRate)}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ────── STUDENTS TAB ────── */}
          <TabsContent value="students" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard title="إجمالي الطلاب" value={stats?.totalStudents ?? "—"} sub="مسجلون في المنصة" icon={Users} color="primary" loading={statsLoading} />
              <StatCard title="أعلى إنفاق فردي" value={studentData.length ? `${Math.max(...studentData.map(s => s.totalSpent)).toLocaleString("ar-SA")} ${currencySymbol}` : "—"} sub="أكثر طالب إنفاقاً" icon={DollarSign} color="green" loading={studentLoading} />
              <StatCard title="متوسط الإنفاق" value={studentData.length ? `${Math.round(studentData.reduce((s, x) => s + x.totalSpent, 0) / studentData.length).toLocaleString("ar-SA")} ${currencySymbol}` : "—"} sub="لكل طالب" icon={BarChart2} color="violet" loading={studentLoading} />
            </div>

            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">أكثر الطلاب إنفاقاً</CardTitle>
                <CardDescription className="text-xs">أفضل 10 طلاب</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px] pt-2">
                {studentLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={studentData.slice(0, 10)} layout="vertical" margin={{ top: 5, right: 20, left: 80, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${v} ${currencySymbol}`} />
                      <YAxis dataKey="name" type="category" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} width={75} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="totalSpent" name={`الإنفاق (${currencySymbol})`} radius={[0, 6, 6, 0]}>
                        {studentData.slice(0, 10).map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">قائمة الطلاب التفصيلية</CardTitle>
                <CardDescription className="text-xs">{studentData.length} طالب مرتب حسب الإنفاق</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 overflow-x-auto">
                {studentLoading ? (
                  <div className="space-y-2">{[1,2,3,4].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">#</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الطالب</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الحجوزات</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">إجمالي الإنفاق</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">متوسط/شهر</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentData.map((s, i) => (
                        <tr key={s.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                          <td className="py-2.5 px-3 text-muted-foreground text-xs">{i + 1}</td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                                {s.name.charAt(0)}
                              </div>
                              <span className="font-medium text-xs">{s.name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-xs">{s.totalBookings}</td>
                          <td className="py-2.5 px-3 font-bold text-xs text-emerald-600">{s.totalSpent.toLocaleString("ar-SA")} {currencySymbol}</td>
                          <td className="py-2.5 px-3 text-xs text-muted-foreground">{s.averageSessionsPerMonth} جلسة/شهر</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ────── SUBJECTS TAB ────── */}
          <TabsContent value="subjects" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard title="إجمالي المواد" value={subjectData.length} sub="مادة دراسية" icon={Layers} color="primary" loading={subjectLoading} />
              <StatCard title="أكثر مادة طلباً" value={subjectData[0]?.subject ?? "—"} sub={subjectData[0] ? `${subjectData[0].totalBookings} حجز` : "لا بيانات"} icon={Award} color="amber" loading={subjectLoading} />
              <StatCard title="متوسط الطلب" value={subjectData.length ? `${Math.round(subjectData.reduce((s, x) => s + x.totalBookings, 0) / subjectData.length)}` : "—"} sub="حجز لكل مادة" icon={BarChart2} color="violet" loading={subjectLoading} />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">توزيع الحجوزات حسب المادة</CardTitle>
                </CardHeader>
                <CardContent className="h-[280px] pt-2">
                  {subjectLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={subjectData} cx="50%" cy="45%" outerRadius={90} dataKey="totalBookings" nameKey="subject" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 1 }} fontSize={10} stroke="none">
                          {subjectData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">إيرادات المواد</CardTitle>
                  <CardDescription className="text-xs">مقارنة إيرادات كل مادة</CardDescription>
                </CardHeader>
                <CardContent className="h-[280px] pt-2">
                  {subjectLoading ? <Skeleton className="h-full w-full rounded-xl" /> : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={subjectData} layout="vertical" margin={{ top: 5, right: 20, left: 60, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                        <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis dataKey="subject" type="category" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} width={55} />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="totalRevenue" name={`الإيرادات (${currencySymbol})`} radius={[0, 6, 6, 0]}>
                          {subjectData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Subject cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subjectLoading
                ? [1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)
                : subjectData.map((s, i) => (
                  <Card key={s.subject} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="font-bold text-sm">{s.subject}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{s.totalTutors} مدرس</div>
                        </div>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${COLORS[i % COLORS.length]}20`, color: COLORS[i % COLORS.length] }}>
                          <BookOpen className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">الطلب</span>
                          <span className="font-semibold">{s.demandPercentage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${s.demandPercentage}%`, background: COLORS[i % COLORS.length] }} />
                        </div>
                        <div className="flex justify-between text-xs pt-0.5">
                          <span className="text-muted-foreground">{s.totalBookings} حجز</span>
                          <span className="font-bold text-emerald-600">{s.totalRevenue.toLocaleString("ar-SA")} {currencySymbol}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </TabsContent>

          {/* ────── PERFORMANCE TAB ────── */}
          <TabsContent value="performance" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="معدل الإكمال" value={`${perfData?.completionRate ?? 0}%`} sub="الجلسات المكتملة" icon={CheckCircle} color="green" loading={perfLoading} trend={((perfData?.completionRate ?? 0) >= 70) ? "up" : "down"} trendVal={`${perfData?.completionRate ?? 0}%`} />
              <StatCard title="معدل الإلغاء" value={`${perfData?.cancellationRate ?? 0}%`} sub="الجلسات الملغاة" icon={XCircle} color="red" loading={perfLoading} trend={((perfData?.cancellationRate ?? 0) <= 10) ? "up" : "down"} trendVal={`${perfData?.cancellationRate ?? 0}%`} />
              <StatCard title="متوسط سعر الجلسة" value={`${(perfData?.averageSessionPrice ?? 0).toFixed(0)} ${currencySymbol}`} sub="متوسط تكلفة كل حجز" icon={DollarSign} color="primary" loading={perfLoading} />
              <StatCard title="متوسط التقييم" value={`${(perfData?.averageRating ?? 0).toFixed(1)} / 5`} sub="تقييم المنصة العام" icon={Star} color="amber" loading={perfLoading} />
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {/* Big completion circle */}
              <Card className="border-border/50 shadow-sm text-center">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">معدل إكمال الجلسات</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3 pb-5">
                  {perfLoading ? <Skeleton className="w-32 h-32 rounded-full" /> : (
                    <>
                      <div className="relative w-32 h-32">
                        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
                          <circle
                            cx="50" cy="50" r="40" fill="none"
                            stroke="#10b981" strokeWidth="10"
                            strokeDasharray={`${2 * Math.PI * 40 * (perfData?.completionRate ?? 0) / 100} ${2 * Math.PI * 40}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-2xl font-bold text-emerald-600">{perfData?.completionRate ?? 0}%</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">من إجمالي الحجوزات</p>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Big cancellation circle */}
              <Card className="border-border/50 shadow-sm text-center">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">معدل الإلغاء</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3 pb-5">
                  {perfLoading ? <Skeleton className="w-32 h-32 rounded-full" /> : (
                    <>
                      <div className="relative w-32 h-32">
                        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
                          <circle
                            cx="50" cy="50" r="40" fill="none"
                            stroke="#ef4444" strokeWidth="10"
                            strokeDasharray={`${2 * Math.PI * 40 * (perfData?.cancellationRate ?? 0) / 100} ${2 * Math.PI * 40}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-2xl font-bold text-red-500">{perfData?.cancellationRate ?? 0}%</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">من إجمالي الحجوزات</p>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Online vs in-person donut */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">نوع الجلسات</CardTitle>
                </CardHeader>
                <CardContent>
                  {perfLoading ? <Skeleton className="h-40 w-full rounded-xl" /> : (
                    <>
                      <div className="h-36">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={sessionBreakdownData} cx="50%" cy="50%" innerRadius={38} outerRadius={60} dataKey="value" stroke="none">
                              {sessionBreakdownData.map((entry, idx) => (
                                <Cell key={idx} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2 mt-2">
                        {sessionBreakdownData.map(s => (
                          <div key={s.name} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                              <span className="text-xs">{s.name}</span>
                            </div>
                            <span className="text-xs font-bold">{s.value}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Performance summary table */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">ملخص مؤشرات الأداء</CardTitle>
                <CardDescription className="text-xs">نظرة شاملة على أداء المنصة</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { label: "معدل إكمال الجلسات", value: `${perfData?.completionRate ?? 0}%`, icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50" },
                    { label: "معدل الإلغاء", value: `${perfData?.cancellationRate ?? 0}%`, icon: XCircle, color: "text-red-500", bg: "bg-red-50" },
                    { label: "متوسط سعر الجلسة", value: `${(perfData?.averageSessionPrice ?? 0).toFixed(0)} ${currencySymbol}`, icon: DollarSign, color: "text-primary", bg: "bg-primary/10" },
                    { label: "متوسط التقييم العام", value: `${(perfData?.averageRating ?? 0).toFixed(1)} ⭐`, icon: Star, color: "text-amber-500", bg: "bg-amber-50" },
                    { label: "الجلسات الأونلاين", value: (perfData?.totalOnlineSessions ?? 0).toString(), icon: Monitor, color: "text-violet-600", bg: "bg-violet-50" },
                    { label: "الجلسات الحضورية", value: (perfData?.totalInPersonSessions ?? 0).toString(), icon: MapPin, color: "text-blue-600", bg: "bg-blue-50" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl border border-border/30">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.bg} ${item.color} shrink-0`}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-muted-foreground">{item.label}</div>
                        <div className={`text-base font-bold ${item.color}`}>{perfLoading ? "..." : item.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
