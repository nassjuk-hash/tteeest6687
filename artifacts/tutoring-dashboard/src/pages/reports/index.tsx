import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, RadarChart, PolarGrid,
  PolarAngleAxis, Radar,
} from "recharts";
import {
  Users, TrendingUp, TrendingDown, Award, ShieldCheck, BookOpen,
  Stethoscope, Building2, HeartPulse, FileText, BarChart2,
  Activity, Download, ArrowUpRight, ArrowDownRight, Minus,
  GraduationCap, Target, DollarSign, CheckCircle, AlertTriangle,
} from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

/* ─── Brand colors ─── */
const NAVY  = "#0B2447";
const TEAL  = "#19A7CE";
const GOLD  = "#F5A623";
const COLORS = [TEAL, GOLD, "#10b981", "#8b5cf6", "#ef4444", "#f97316", "#3b82f6", "#84cc16"];

/* ─── Dummy data ─── */
const memberGrowth = [
  { month: "يوليو",    أطباء: 210, عيادات: 58,  مستشفيات: 14, شركات: 7  },
  { month: "أغسطس",   أطباء: 225, عيادات: 63,  مستشفيات: 15, شركات: 7  },
  { month: "سبتمبر",  أطباء: 238, عيادات: 70,  مستشفيات: 16, شركات: 8  },
  { month: "أكتوبر",  أطباء: 252, عيادات: 74,  مستشفيات: 17, شركات: 9  },
  { month: "نوفمبر",  أطباء: 267, عيادات: 79,  مستشفيات: 18, شركات: 10 },
  { month: "ديسمبر",  أطباء: 280, عيادات: 83,  مستشفيات: 19, شركات: 11 },
  { month: "يناير",   أطباء: 295, عيادات: 88,  مستشفيات: 20, شركات: 11 },
  { month: "فبراير",  أطباء: 311, عيادات: 94,  مستشفيات: 22, شركات: 12 },
  { month: "مارس",    أطباء: 328, عيادات: 99,  مستشفيات: 23, شركات: 13 },
  { month: "أبريل",   أطباء: 342, عيادات: 104, مستشفيات: 24, شركات: 14 },
  { month: "مايو",    أطباء: 357, عيادات: 109, مستشفيات: 25, شركات: 15 },
  { month: "يونيو",   أطباء: 374, عيادات: 115, مستشفيات: 27, شركات: 16 },
];

const memberTypeData = [
  { name: "أطباء",             value: 374, color: TEAL,     icon: Stethoscope },
  { name: "عيادات",            value: 115, color: GOLD,     icon: Building2   },
  { name: "مستشفيات صغيرة",   value: 18,  color: "#10b981", icon: Building2  },
  { name: "مستشفيات كبيرة",   value: 9,   color: "#8b5cf6", icon: Building2  },
  { name: "شركات تأمين",      value: 16,  color: "#ef4444", icon: ShieldCheck },
];

const packageRevenue = [
  { month: "يناير",  طبيب: 88500,  عيادة: 105600, "مستشفى صغير": 90000, "مستشفى كبير": 72000 },
  { month: "فبراير", طبيب: 93300,  عيادة: 112800, "مستشفى صغير": 95000, "مستشفى كبير": 84000 },
  { month: "مارس",   طبيب: 98400,  عيادة: 118200, "مستشفى صغير": 100000,"مستشفى كبير": 96000 },
  { month: "أبريل",  طبيب: 102600, عيادة: 124800, "مستشفى صغير": 90000, "مستشفى كبير": 96000 },
  { month: "مايو",   طبيب: 107100, عيادة: 130800, "مستشفى صغير": 100000,"مستشفى كبير": 108000},
  { month: "يونيو",  طبيب: 112200, عيادة: 138000, "مستشفى صغير": 108000,"مستشفى كبير": 120000},
];

const cmeMonthly = [
  { month: "يوليو",   مكتملة: 42,  قيد_التقدم: 18, مسجلون: 67  },
  { month: "أغسطس",  مكتملة: 55,  قيد_التقدم: 24, مسجلون: 81  },
  { month: "سبتمبر", مكتملة: 63,  قيد_التقدم: 29, مسجلون: 94  },
  { month: "أكتوبر", مكتملة: 71,  قيد_التقدم: 32, مسجلون: 108 },
  { month: "نوفمبر", مكتملة: 84,  قيد_التقدم: 38, مسجلون: 127 },
  { month: "ديسمبر", مكتملة: 96,  قيد_التقدم: 41, مسجلون: 142 },
  { month: "يناير",  مكتملة: 108, قيد_التقدم: 47, مسجلون: 159 },
  { month: "فبراير", مكتملة: 122, قيد_التقدم: 53, مسجلون: 178 },
  { month: "مارس",   مكتملة: 137, قيد_التقدم: 58, مسجلون: 198 },
  { month: "أبريل",  مكتملة: 149, قيد_التقدم: 64, مسجلون: 214 },
  { month: "مايو",   مكتملة: 163, قيد_التقدم: 71, مسجلون: 234 },
  { month: "يونيو",  مكتملة: 178, قيد_التقدم: 77, مسجلون: 256 },
];

const topCourses = [
  { name: "المسؤولية الطبية وأخلاقيات المهنة",   enrolled: 312, completed: 267, rating: 4.8 },
  { name: "إدارة مخاطر التقاضي الطبي",           enrolled: 284, completed: 239, rating: 4.7 },
  { name: "توثيق الملفات الطبية والإثبات القانوني", enrolled: 261, completed: 218, rating: 4.6 },
  { name: "أساسيات التأمين الطبي",               enrolled: 238, completed: 194, rating: 4.5 },
  { name: "الأخطاء الجراحية والدعاوى القضائية",  enrolled: 196, completed: 157, rating: 4.7 },
  { name: "حوكمة المستشفيات وسلامة المريض",       enrolled: 172, completed: 138, rating: 4.5 },
];

const revenueMonthly = [
  { month: "يوليو",   إيرادات: 285000 },
  { month: "أغسطس",  إيرادات: 312000 },
  { month: "سبتمبر", إيرادات: 334000 },
  { month: "أكتوبر", إيرادات: 298000 },
  { month: "نوفمبر", إيرادات: 356000 },
  { month: "ديسمبر", إيرادات: 389000 },
  { month: "يناير",  إيرادات: 365000 },
  { month: "فبراير", إيرادات: 401000 },
  { month: "مارس",   إيرادات: 432000 },
  { month: "أبريل",  إيرادات: 418000 },
  { month: "مايو",   إيرادات: 457000 },
  { month: "يونيو",  إيرادات: 495000 },
];

const renewalRate = [
  { name: "طبيب",           rate: 87, color: TEAL  },
  { name: "عيادة",          rate: 91, color: GOLD  },
  { name: "مستشفى صغير",  rate: 94, color: "#10b981" },
  { name: "مستشفى كبير",  rate: 96, color: "#8b5cf6" },
];

/* ─── Helpers ─── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border shadow-lg rounded-xl px-4 py-3 text-sm" dir="rtl">
      <p className="font-semibold text-foreground mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="text-xs">
          {p.name}: <span className="font-bold">{typeof p.value === "number" ? p.value.toLocaleString("ar-SA") : p.value}</span>
        </p>
      ))}
    </div>
  );
};

function StatCard({
  title, value, sub, icon: Icon, trend, trendVal, color = "teal",
}: {
  title: string; value: string | number; sub?: string;
  icon: React.ElementType; trend?: "up" | "down" | "neutral"; trendVal?: string;
  color?: "teal" | "gold" | "navy" | "green" | "red" | "violet";
}) {
  const colorMap: Record<string, string> = {
    teal:   "bg-[#19A7CE]/10 text-[#19A7CE]",
    gold:   "bg-[#F5A623]/10 text-[#F5A623]",
    navy:   "bg-[#0B2447]/10 text-[#0B2447]",
    green:  "bg-emerald-500/10 text-emerald-600",
    red:    "bg-red-500/10 text-red-600",
    violet: "bg-violet-500/10 text-violet-600",
  };
  return (
    <Card className="relative overflow-hidden border border-border/50 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="pt-5 pb-4 px-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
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
        <div className="text-2xl font-bold tracking-tight mb-0.5">{value}</div>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}

/* ─── Main Component ─── */
export default function Reports() {
  const [activeTab, setActiveTab] = useState("overview");
  const now = format(new Date(), "d MMMM yyyy، h:mm a", { locale: ar });

  const totalMembers = memberTypeData.reduce((s, m) => s + m.value, 0);
  const totalRevenue = revenueMonthly.reduce((s, r) => s + r.إيرادات, 0);
  const totalCme     = cmeMonthly.at(-1)?.مكتملة ?? 0;

  return (
    <AdminLayout>
      <div className="space-y-6 pb-8" dir="rtl">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl p-6 text-white shadow-2xl"
          style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d3060 60%, #0a1f3d 100%)` }}>
          <div className="pointer-events-none absolute -top-16 -right-10 w-64 h-64 rounded-full blur-3xl"
            style={{ background: `${TEAL}22` }} />
          <div className="pointer-events-none absolute -bottom-12 left-8 w-48 h-48 rounded-full blur-3xl"
            style={{ background: `${GOLD}18` }} />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />

          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border"
                  style={{ background: `${TEAL}25`, borderColor: `${TEAL}40` }}>
                  <BarChart2 className="w-4 h-4" style={{ color: TEAL }} />
                </div>
                <span className="text-sm font-medium" style={{ color: TEAL }}>WACML · لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">التقارير والإحصائيات</h1>
              <p className="text-white/45 text-sm mt-1">تحليل شامل لأداء منصة المسؤولية الطبية · آخر تحديث: {now}</p>
            </div>
            <button className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium text-white transition-all shrink-0"
              style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.15)" }}>
              <Download className="w-3.5 h-3.5" />تصدير التقرير
            </button>
          </div>

          {/* KPI Strip */}
          <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "إجمالي الأعضاء",      val: totalMembers.toLocaleString("ar-SA"),         icon: Users,          accent: TEAL  },
              { label: "الاشتراكات النشطة",   val: (totalMembers - 12).toLocaleString("ar-SA"), icon: CheckCircle,    accent: GOLD  },
              { label: "دورات CME مكتملة",    val: totalCme.toLocaleString("ar-SA"),             icon: GraduationCap,  accent: "#10b981" },
              { label: "الإيرادات السنوية",   val: `${(totalRevenue/1000).toFixed(0)}k ر.س`,    icon: DollarSign,     accent: "#8b5cf6" },
            ].map(s => (
              <div key={s.label} className="rounded-xl px-4 py-3 flex items-center gap-3"
                style={{ background: "rgba(255,255,255,0.06)", border: `1px solid ${s.accent}55` }}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg shrink-0"
                  style={{ background: `${s.accent}22` }}>
                  <s.icon className="w-4 h-4" style={{ color: s.accent }} />
                </div>
                <div>
                  <p className="text-base font-bold leading-none">{s.val}</p>
                  <p className="text-white/40 text-[10px] mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Tabs ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-card border h-11 rounded-xl px-1 gap-0.5 flex-wrap h-auto">
            {[
              { value: "overview",       label: "نظرة عامة",    icon: BarChart2     },
              { value: "members",        label: "الأعضاء",      icon: Users         },
              { value: "subscriptions",  label: "الاشتراكات",   icon: ShieldCheck   },
              { value: "academy",        label: "الأكاديمية",   icon: GraduationCap },
              { value: "financial",      label: "المالي",       icon: DollarSign    },
            ].map(tab => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex items-center gap-1.5 text-xs h-8 px-3 rounded-lg data-[state=active]:shadow-sm"
              >
                <tab.icon className="w-3.5 h-3.5" />{tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ══════════════ OVERVIEW ══════════════ */}
          <TabsContent value="overview" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="إجمالي الأعضاء"     value={totalMembers} sub="أطباء · عيادات · مستشفيات · تأمين" icon={Users}         color="teal"   trend="up" trendVal="+8.4%" />
              <StatCard title="اشتراكات نشطة"      value={totalMembers - 12}  sub="12 تحت المراجعة"                icon={ShieldCheck}   color="gold"   trend="up" trendVal="+6.1%" />
              <StatCard title="دورات CME مكتملة"   value={totalCme}     sub="هذا الشهر"                          icon={GraduationCap} color="green"  trend="up" trendVal="+9.2%" />
              <StatCard title="إيرادات هذا الشهر"  value="495,000 ر.س"  sub="يونيو 2025"                         icon={TrendingUp}    color="violet" trend="up" trendVal="+8.3%" />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {/* Member growth */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">نمو الأعضاء الشهري</CardTitle>
                  <CardDescription className="text-xs">توزيع الأعضاء حسب النوع</CardDescription>
                </CardHeader>
                <CardContent className="h-[240px] pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={memberGrowth.slice(-6)} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gTeal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={TEAL} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={TEAL} stopOpacity={0}   />
                        </linearGradient>
                        <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor={GOLD} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={GOLD} stopOpacity={0}   />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                      <Area type="monotone" dataKey="أطباء"       stroke={TEAL}     strokeWidth={2.5} fill="url(#gTeal)" dot={false} />
                      <Area type="monotone" dataKey="عيادات"      stroke={GOLD}     strokeWidth={2}   fill="url(#gGold)" dot={false} />
                      <Area type="monotone" dataKey="مستشفيات"   stroke="#10b981"  strokeWidth={2}   fill="none" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Member type pie */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">توزيع الأعضاء حسب الفئة</CardTitle>
                  <CardDescription className="text-xs">إجمالي {totalMembers.toLocaleString("ar-SA")} عضو</CardDescription>
                </CardHeader>
                <CardContent className="pt-1">
                  <div className="flex items-center gap-4">
                    <div className="w-40 h-40 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={memberTypeData} cx="50%" cy="50%" innerRadius={36} outerRadius={60} dataKey="value" stroke="none">
                            {memberTypeData.map((e, i) => <Cell key={i} fill={e.color} />)}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 space-y-2.5">
                      {memberTypeData.map(m => (
                        <div key={m.name}>
                          <div className="flex justify-between items-center mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ background: m.color }} />
                              <span className="text-xs font-medium">{m.name}</span>
                            </div>
                            <span className="text-xs font-bold">{m.value.toLocaleString("ar-SA")}</span>
                          </div>
                          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ background: m.color, width: `${(m.value / totalMembers) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* CME & revenue quick */}
            <div className="grid gap-5 lg:grid-cols-3">
              <Card className="border-border/50 shadow-sm text-center p-4">
                <div className="text-3xl font-bold" style={{ color: TEAL }}>87%</div>
                <div className="text-xs text-muted-foreground mt-1">معدل تجديد الاشتراكات</div>
              </Card>
              <Card className="border-border/50 shadow-sm text-center p-4">
                <div className="text-3xl font-bold text-emerald-600">178</div>
                <div className="text-xs text-muted-foreground mt-1">شهادات CME أُصدرت هذا الشهر</div>
              </Card>
              <Card className="border-border/50 shadow-sm text-center p-4">
                <div className="text-3xl font-bold" style={{ color: GOLD }}>4.7</div>
                <div className="text-xs text-muted-foreground mt-1">متوسط تقييم الدورات ⭐</div>
              </Card>
            </div>
          </TabsContent>

          {/* ══════════════ MEMBERS ══════════════ */}
          <TabsContent value="members" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {memberTypeData.map(m => (
                <Card key={m.name} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="pt-5 pb-4 px-4">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                      style={{ background: `${m.color}18`, color: m.color }}>
                      <m.icon className="w-4.5 h-4.5" />
                    </div>
                    <div className="text-xl font-bold">{m.value.toLocaleString("ar-SA")}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{m.name}</div>
                    <div className="text-[10px] mt-1.5 font-medium" style={{ color: m.color }}>
                      {((m.value / totalMembers) * 100).toFixed(1)}% من الإجمالي
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">تطور عدد الأعضاء عبر الزمن</CardTitle>
                <CardDescription className="text-xs">يوليو 2024 — يونيو 2025</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={memberGrowth} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="أطباء"      fill={TEAL}     radius={[3,3,0,0]} />
                    <Bar dataKey="عيادات"     fill={GOLD}     radius={[3,3,0,0]} />
                    <Bar dataKey="مستشفيات"  fill="#10b981"  radius={[3,3,0,0]} />
                    <Bar dataKey="شركات"     fill="#8b5cf6"  radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Specialty breakdown */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">توزيع الأطباء حسب التخصص</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {[
                    { name: "الجراحة العامة",       count: 68,  pct: 18 },
                    { name: "أمراض القلب والأوعية", count: 52,  pct: 14 },
                    { name: "طب الأطفال",           count: 47,  pct: 13 },
                    { name: "التوليد والنساء",      count: 44,  pct: 12 },
                    { name: "طب الطوارئ",           count: 39,  pct: 10 },
                    { name: "الأشعة التشخيصية",     count: 35,  pct: 9  },
                    { name: "تخصصات أخرى",          count: 89,  pct: 24 },
                  ].map(sp => (
                    <div key={sp.name} className="flex items-center gap-3">
                      <div className="w-28 text-xs text-muted-foreground shrink-0 text-right">{sp.name}</div>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${sp.pct}%`, background: TEAL }} />
                      </div>
                      <div className="w-14 text-left text-xs font-semibold shrink-0">{sp.count} عضو</div>
                      <Badge variant="outline" className="text-[10px] shrink-0">{sp.pct}%</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════════ SUBSCRIPTIONS ══════════════ */}
          <TabsContent value="subscriptions" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="اشتراكات نشطة"     value={(totalMembers - 12).toLocaleString("ar-SA")} sub="من إجمالي الأعضاء"    icon={ShieldCheck}   color="teal"   trend="up" trendVal="+6.1%" />
              <StatCard title="تحت المراجعة"       value="12"                                           sub="تنتظر اعتماد الإيصال" icon={AlertTriangle}  color="gold"   />
              <StatCard title="معدل التجديد"       value="89.4%"                                        sub="متوسط جميع الباقات"   icon={TrendingUp}    color="green"  trend="up" trendVal="+2.1%" />
              <StatCard title="متوسط قيمة الاشتراك" value="1,840 ر.س"                                  sub="لكل عضو / سنة"       icon={DollarSign}    color="violet" />
            </div>

            {/* Package distribution */}
            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">توزيع الاشتراكات حسب الباقة</CardTitle>
                </CardHeader>
                <CardContent className="pt-1">
                  <div className="flex items-center gap-4">
                    <div className="w-44 h-44 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: "طبيب",            value: 374 },
                              { name: "عيادة",           value: 115 },
                              { name: "مستشفى صغير",   value: 18  },
                              { name: "مستشفى كبير",   value: 9   },
                            ]}
                            cx="50%" cy="50%" outerRadius={68} dataKey="value" stroke="none"
                          >
                            {COLORS.map((c, i) => <Cell key={i} fill={c} />)}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 space-y-3">
                      {[
                        { name: "باقة طبيب",           count: 374, price: "300",  color: TEAL   },
                        { name: "باقة عيادة",          count: 115, price: "1,200", color: GOLD   },
                        { name: "باقة مستشفى صغير",  count: 18,  price: "5,000", color: "#10b981"},
                        { name: "باقة مستشفى كبير",  count: 9,   price: "12,000",color: "#8b5cf6"},
                      ].map(p => (
                        <div key={p.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: p.color }} />
                            <span className="text-xs font-medium">{p.name}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] text-muted-foreground">{p.price} ر.س/سنة</span>
                            <Badge variant="secondary" className="text-[10px]">{p.count}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Renewal rates */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold">معدلات تجديد الاشتراك</CardTitle>
                  <CardDescription className="text-xs">حسب الباقة — آخر 12 شهراً</CardDescription>
                </CardHeader>
                <CardContent className="pt-2 space-y-4">
                  {renewalRate.map(r => (
                    <div key={r.name}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-medium">{r.name}</span>
                        <span className="text-sm font-bold" style={{ color: r.color }}>{r.rate}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${r.rate}%`, background: r.color }} />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Revenue per package */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">إيرادات الاشتراكات حسب الباقة</CardTitle>
                <CardDescription className="text-xs">يناير — يونيو 2025 (ر.س)</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={packageRevenue} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="طبيب"             fill={TEAL}     radius={[3,3,0,0]} />
                    <Bar dataKey="عيادة"            fill={GOLD}     radius={[3,3,0,0]} />
                    <Bar dataKey="مستشفى صغير"    fill="#10b981"  radius={[3,3,0,0]} />
                    <Bar dataKey="مستشفى كبير"    fill="#8b5cf6"  radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════════ ACADEMY / CME ══════════════ */}
          <TabsContent value="academy" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="دورات مكتملة"       value={totalCme}    sub="هذا الشهر"                    icon={CheckCircle}   color="green"  trend="up"  trendVal="+9.2%"  />
              <StatCard title="قيد التقدم"          value="77"          sub="مسجلون حالياً"                icon={Activity}      color="teal"   />
              <StatCard title="شهادات أُصدرت"       value="1,248"       sub="منذ إطلاق الأكاديمية"        icon={Award}         color="gold"   trend="up"  trendVal="+14.3%" />
              <StatCard title="متوسط إتمام الدورة" value="73%"         sub="معدل الإكمال"                icon={Target}        color="violet" />
            </div>

            {/* CME chart */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">نشاط الأكاديمية الشهري</CardTitle>
                <CardDescription className="text-xs">يوليو 2024 — يونيو 2025</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cmeMonthly} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="مسجلون"       stroke={TEAL}    strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                    <Line type="monotone" dataKey="مكتملة"      stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                    <Line type="monotone" dataKey="قيد_التقدم" stroke={GOLD}    strokeWidth={2}   dot={false} activeDot={{ r: 4 }} strokeDasharray="5 5" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Top courses */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">أكثر الدورات إقبالاً</CardTitle>
                <CardDescription className="text-xs">مرتبة حسب عدد المسجلين</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {topCourses.map((c, idx) => (
                    <div key={c.name} className="flex items-center gap-3 py-2.5 border-b border-border/30 last:border-0">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        idx === 0 ? "bg-amber-100 text-amber-700" :
                        idx === 1 ? "bg-slate-100 text-slate-600" :
                        idx === 2 ? "bg-orange-100 text-orange-600" : "bg-muted text-muted-foreground"
                      }`}>{idx + 1}</div>
                      <BookOpen className="w-4 h-4 shrink-0" style={{ color: TEAL }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate">{c.name}</div>
                        <div className="text-[10px] text-muted-foreground">{c.enrolled} مسجّل · {c.completed} أكملوا</div>
                      </div>
                      <div className="text-left shrink-0">
                        <div className="text-sm font-bold" style={{ color: GOLD }}>⭐ {c.rating}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {Math.round((c.completed / c.enrolled) * 100)}% إكمال
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════════ FINANCIAL ══════════════ */}
          <TabsContent value="financial" className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard title="إيرادات السنة"      value={`${(totalRevenue/1000).toFixed(0)}k ر.س`}  sub="يوليو 2024 – يونيو 2025" icon={DollarSign}  color="teal"   trend="up" trendVal="+22%" />
              <StatCard title="إيرادات هذا الشهر"  value="495,000 ر.س"                                sub="يونيو 2025"               icon={TrendingUp}  color="gold"   trend="up" trendVal="+8.3%" />
              <StatCard title="أعلى شهر"            value="495,000 ر.س"                                sub="يونيو 2025"               icon={Award}       color="green"  />
              <StatCard title="متوسط شهري"          value={`${Math.round(totalRevenue / 12 / 1000)}k ر.س`} sub="خلال 12 شهراً"       icon={BarChart2}   color="violet" />
            </div>

            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold">الإيرادات الشهرية</CardTitle>
                <CardDescription className="text-xs">يوليو 2024 — يونيو 2025 (ر.س)</CardDescription>
              </CardHeader>
              <CardContent className="h-[280px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueMonthly} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={TEAL} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={TEAL} stopOpacity={0}   />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} width={50} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="إيرادات" name="الإيرادات (ر.س)" stroke={TEAL} strokeWidth={2.5} fill="url(#gRev)" dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Revenue table */}
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold">تفاصيل الإيرادات الشهرية</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الشهر</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الإيرادات</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">التغيير</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenueMonthly.map((row, i) => {
                        const prev = i > 0 ? revenueMonthly[i - 1].إيرادات : null;
                        const change = prev ? ((row.إيرادات - prev) / prev) * 100 : null;
                        return (
                          <tr key={i} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                            <td className="py-2.5 px-3 font-medium">{row.month}</td>
                            <td className="py-2.5 px-3 font-bold">{row.إيرادات.toLocaleString("ar-SA")} ر.س</td>
                            <td className="py-2.5 px-3">
                              {change !== null ? (
                                <span className={`flex items-center gap-0.5 text-xs font-semibold w-fit ${change >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                                  {change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                  {Math.abs(change).toFixed(1)}%
                                </span>
                              ) : <span className="text-muted-foreground text-xs">—</span>}
                            </td>
                            <td className="py-2.5 px-3">
                              <Badge variant={change !== null && change >= 0 ? "default" : "destructive"} className="text-[10px]">
                                {change !== null && change >= 0 ? "نمو" : "انخفاض"}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
    </AdminLayout>
  );
}
