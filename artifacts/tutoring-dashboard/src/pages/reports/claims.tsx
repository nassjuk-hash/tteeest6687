import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import {
  AlertTriangle, TrendingUp, TrendingDown, FileText, Scale,
  ShieldAlert, Clock, CheckCircle2, Info,
  Activity, BarChart2, Target, ChevronDown, ChevronUp,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, RadarChart, PolarGrid,
  PolarAngleAxis, Radar,
} from "recharts";

/* ── Dummy Data ──────────────────────────────────────────────── */

const claimsByMonth = [
  { month: "يوليو", مطالبات: 14, مغلقة: 9, جديدة: 5 },
  { month: "أغسطس", مطالبات: 18, مغلقة: 12, جديدة: 6 },
  { month: "سبتمبر", مطالبات: 22, مغلقة: 15, جديدة: 7 },
  { month: "أكتوبر", مطالبات: 19, مغلقة: 11, جديدة: 8 },
  { month: "نوفمبر", مطالبات: 27, مغلقة: 17, جديدة: 10 },
  { month: "ديسمبر", مطالبات: 31, مغلقة: 20, جديدة: 11 },
  { month: "يناير", مطالبات: 24, مغلقة: 16, جديدة: 8 },
  { month: "فبراير", مطالبات: 29, مغلقة: 18, جديدة: 11 },
  { month: "مارس", مطالبات: 35, مغلقة: 22, جديدة: 13 },
  { month: "أبريل", مطالبات: 28, مغلقة: 19, جديدة: 9 },
  { month: "مايو", مطالبات: 33, مغلقة: 21, جديدة: 12 },
  { month: "يونيو", مطالبات: 38, مغلقة: 24, جديدة: 14 },
];

const errorTypes = [
  { name: "خطأ تشخيصي", count: 87, percentage: 31, color: "#ef4444", severity: "عالية" },
  { name: "خطأ جراحي", count: 65, percentage: 23, color: "#f97316", severity: "عالية" },
  { name: "خطأ دوائي", count: 54, percentage: 19, color: "#eab308", severity: "متوسطة" },
  { name: "إهمال في المتابعة", count: 38, percentage: 14, color: "#3b82f6", severity: "متوسطة" },
  { name: "خطأ في التوثيق", count: 23, percentage: 8, color: "#8b5cf6", severity: "منخفضة" },
  { name: "أخرى", count: 14, percentage: 5, color: "#6b7280", severity: "منخفضة" },
];

const departmentRisk = [
  { dept: "الجراحة العامة",    مطالبات: 62, مبلغ: 185000, مخاطرة: 89, level: "حرجة" },
  { dept: "أمراض القلب",       مطالبات: 48, مبلغ: 220000, مخاطرة: 82, level: "عالية" },
  { dept: "طب الأطفال",        مطالبات: 41, مبلغ: 140000, مخاطرة: 74, level: "عالية" },
  { dept: "التوليد والنساء",   مطالبات: 39, مبلغ: 195000, مخاطرة: 71, level: "عالية" },
  { dept: "طوارئ",             مطالبات: 35, مبلغ: 95000,  مخاطرة: 65, level: "متوسطة" },
  { dept: "الأشعة التشخيصية",  مطالبات: 28, مبلغ: 75000,  مخاطرة: 52, level: "متوسطة" },
  { dept: "العظام",             مطالبات: 22, مبلغ: 88000,  مخاطرة: 44, level: "منخفضة" },
  { dept: "طب الأسنان",        مطالبات: 12, مبلغ: 32000,  مخاطرة: 28, level: "منخفضة" },
];

const lawsuitPrediction = [
  { month: "يوليو 2025",    احتمالية: 38, upperBound: 45, lowerBound: 31 },
  { month: "أغسطس 2025",   احتمالية: 42, upperBound: 50, lowerBound: 34 },
  { month: "سبتمبر 2025",  احتمالية: 45, upperBound: 54, lowerBound: 36 },
  { month: "أكتوبر 2025",  احتمالية: 41, upperBound: 51, lowerBound: 31 },
  { month: "نوفمبر 2025",  احتمالية: 48, upperBound: 58, lowerBound: 38 },
  { month: "ديسمبر 2025",  احتمالية: 53, upperBound: 65, lowerBound: 41 },
];

const recentClaims = [
  { id: "CLM-2025-0089", patient: "م. محمد الصالح", dept: "الجراحة العامة", type: "خطأ جراحي", status: "قيد الفحص", date: "2025-06-15", amount: 45000, risk: 78 },
  { id: "CLM-2025-0088", patient: "أ. فاطمة العلي",  dept: "أمراض القلب",    type: "خطأ تشخيصي", status: "مفاوضات",   date: "2025-06-12", amount: 92000, risk: 91 },
  { id: "CLM-2025-0087", patient: "م. خالد النصر",   dept: "طب الأطفال",     type: "خطأ دوائي",   status: "مغلقة",     date: "2025-06-08", amount: 28000, risk: 45 },
  { id: "CLM-2025-0086", patient: "أ. نورة الحربي",  dept: "التوليد والنساء", type: "إهمال",       status: "قيد الفحص", date: "2025-06-05", amount: 67000, risk: 83 },
  { id: "CLM-2025-0085", patient: "د. سعد الدوسري",  dept: "طوارئ",           type: "خطأ تشخيصي", status: "مغلقة",     date: "2025-06-01", amount: 15000, risk: 32 },
  { id: "CLM-2025-0084", patient: "م. ريم المطيري",  dept: "الأشعة",          type: "خطأ توثيق",   status: "مفاوضات",   date: "2025-05-28", amount: 8500,  risk: 41 },
];

const radarData = [
  { subject: "الجراحة",   A: 89, fullMark: 100 },
  { subject: "قلب",       A: 82, fullMark: 100 },
  { subject: "أطفال",     A: 74, fullMark: 100 },
  { subject: "نساء",      A: 71, fullMark: 100 },
  { subject: "طوارئ",     A: 65, fullMark: 100 },
  { subject: "أشعة",      A: 52, fullMark: 100 },
];

/* ── Helpers ─────────────────────────────────────────────────── */
const NAVY = "#0B2447";
const TEAL = "#19A7CE";
const GOLD = "#F5A623";

function riskColor(risk: number) {
  if (risk >= 80) return { bg: "bg-red-100", text: "text-red-700", bar: "#ef4444" };
  if (risk >= 60) return { bg: "bg-orange-100", text: "text-orange-700", bar: "#f97316" };
  if (risk >= 40) return { bg: "bg-yellow-100", text: "text-yellow-700", bar: "#eab308" };
  return { bg: "bg-green-100", text: "text-green-700", bar: "#22c55e" };
}

function levelBadge(level: string) {
  const map: Record<string, string> = {
    "حرجة":    "bg-red-100 text-red-700 border border-red-200",
    "عالية":   "bg-orange-100 text-orange-700 border border-orange-200",
    "متوسطة":  "bg-yellow-100 text-yellow-700 border border-yellow-200",
    "منخفضة":  "bg-green-100 text-green-700 border border-green-200",
  };
  return map[level] ?? "bg-slate-100 text-slate-600";
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    "قيد الفحص": "bg-blue-100 text-blue-700",
    "مفاوضات":   "bg-amber-100 text-amber-700",
    "مغلقة":     "bg-green-100 text-green-700",
  };
  return map[status] ?? "bg-slate-100 text-slate-600";
}

/* ── Custom Tooltip ──────────────────────────────────────────── */
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 shadow-xl rounded-xl p-3 text-sm">
      <p className="font-bold text-[#0B2447] mb-2">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

/* ── KPI Card ────────────────────────────────────────────────── */
function KpiCard({ title, value, sub, icon: Icon, color, trend, trendValue }: {
  title: string; value: string; sub: string; icon: any;
  color: string; trend?: "up" | "down" | "neutral"; trendValue?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs text-slate-500 font-medium mb-1">{title}</p>
          <p className="text-3xl font-black" style={{ color }}>{value}</p>
        </div>
        <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: color + "15" }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
      </div>
      <div className="flex items-center justify-between pt-1 border-t border-slate-50">
        <p className="text-xs text-slate-400">{sub}</p>
        {trend && trendValue && (
          <span className={`flex items-center gap-0.5 text-xs font-bold ${trend === "up" ? "text-red-500" : trend === "down" ? "text-green-500" : "text-slate-400"}`}>
            {trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trendValue}
          </span>
        )}
      </div>
    </div>
  );
}

/* ── Main Page ───────────────────────────────────────────────── */
export default function ClaimsAnalytics() {
  const [showAll, setShowAll] = useState(false);
  const displayedClaims = showAll ? recentClaims : recentClaims.slice(0, 4);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: NAVY }}>
                <Scale className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-2xl font-black" style={{ color: NAVY }}>تحليلات المطالبات الطبية</h1>
            </div>
            <p className="text-sm text-slate-500">لوحة تجريبية — بيانات افتراضية للتوضيح | آخر تحديث: يونيو 2025</p>
          </div>
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span className="text-xs text-amber-700 font-medium">البيانات تجريبية للعرض فقط</span>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="إجمالي المطالبات" value="281" sub="خلال 12 شهراً" icon={FileText} color={NAVY} trend="up" trendValue="+12%" />
          <KpiCard title="قيد الفحص" value="47" sub="تحتاج مراجعة عاجلة" icon={Clock} color="#f97316" trend="up" trendValue="+8%" />
          <KpiCard title="مغلقة بتسوية" value="198" sub="معدل الإغلاق 70%" icon={CheckCircle2} color="#22c55e" trend="down" trendValue="-3%" />
          <KpiCard title="متوسط التسوية" value="KD 42,500" sub="لكل مطالبة مغلقة" icon={Scale} color={TEAL} trend="up" trendValue="+5%" />
        </div>

        {/* Charts Row 1 */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Claims trend */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4" style={{ color: TEAL }} />
              <h2 className="font-bold text-sm" style={{ color: NAVY }}>اتجاه المطالبات الشهري</h2>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={claimsByMonth} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={NAVY} stopOpacity={0.15} />
                    <stop offset="95%" stopColor={NAVY} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="closedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={TEAL} stopOpacity={0.15} />
                    <stop offset="95%" stopColor={TEAL} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Area type="monotone" dataKey="مطالبات" stroke={NAVY} fill="url(#totalGrad)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="مغلقة" stroke={TEAL} fill="url(#closedGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Error types pie */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h2 className="font-bold text-sm" style={{ color: NAVY }}>توزيع أنواع الأخطاء</h2>
            </div>
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={errorTypes} cx="50%" cy="50%" innerRadius={35} outerRadius={60}
                  dataKey="count" paddingAngle={2}>
                  {errorTypes.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: any, name: any) => [`${v} مطالبة`, name]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {errorTypes.slice(0, 4).map((e) => (
                <div key={e.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: e.color }} />
                  <span className="text-slate-600 flex-1 truncate">{e.name}</span>
                  <span className="font-bold text-slate-700">{e.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Department Risk */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500" />
              <h2 className="font-bold text-sm" style={{ color: NAVY }}>القسم الطبي الأكثر خطورة — مؤشر المخاطر</h2>
            </div>
            <span className="text-xs text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">المؤشر من 0–100</span>
          </div>
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Bar chart */}
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={departmentRisk} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis dataKey="dept" type="category" tick={{ fontSize: 10, fill: "#64748b" }} width={100} />
                <Tooltip formatter={(v: any) => [`${v} / 100`, "مؤشر المخاطر"]} />
                <Bar dataKey="مخاطرة" radius={[0, 4, 4, 0]}>
                  {departmentRisk.map((d, i) => (
                    <Cell key={i} fill={riskColor(d.مخاطرة).bar} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-right py-2 px-2 text-slate-400 font-medium">القسم</th>
                    <th className="text-center py-2 px-2 text-slate-400 font-medium">مطالبات</th>
                    <th className="text-center py-2 px-2 text-slate-400 font-medium">متوسط التسوية</th>
                    <th className="text-center py-2 px-2 text-slate-400 font-medium">مستوى الخطر</th>
                  </tr>
                </thead>
                <tbody>
                  {departmentRisk.map((d) => (
                    <tr key={d.dept} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="py-2 px-2 font-medium text-slate-700">{d.dept}</td>
                      <td className="py-2 px-2 text-center text-slate-600">{d.مطالبات}</td>
                      <td className="py-2 px-2 text-center text-slate-600">{d.مبلغ.toLocaleString("ar-KW")} KD</td>
                      <td className="py-2 px-2 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${levelBadge(d.level)}`}>
                          {d.level}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Lawsuit Prediction + Radar */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Lawsuit prediction */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-start justify-between mb-1">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4" style={{ color: GOLD }} />
                <h2 className="font-bold text-sm" style={{ color: NAVY }}>توقع احتمالية الدعوى القضائية</h2>
              </div>
              <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-lg font-medium">
                نموذج تنبؤي · 6 أشهر قادمة
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">بناءً على اتجاهات التاريخية وعدد المطالبات المفتوحة</p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={lawsuitPrediction} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#94a3b8" }} />
                <YAxis domain={[20, 70]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <Tooltip formatter={(v: any, n: any) => [`${v}%`, n === "احتمالية" ? "احتمالية مركزية" : n]} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="upperBound" stroke="#fca5a5" strokeDasharray="4 4" strokeWidth={1.5} dot={false} name="الحد الأعلى" />
                <Line type="monotone" dataKey="احتمالية" stroke={GOLD} strokeWidth={2.5} dot={{ r: 4, fill: GOLD }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="lowerBound" stroke="#86efac" strokeDasharray="4 4" strokeWidth={1.5} dot={false} name="الحد الأدنى" />
              </LineChart>
            </ResponsiveContainer>

            {/* insight cards */}
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="bg-red-50 rounded-xl p-3 text-center border border-red-100">
                <p className="text-2xl font-black text-red-600">53%</p>
                <p className="text-xs text-red-500 mt-0.5">ديسمبر 2025</p>
                <p className="text-xs text-red-400">ذروة متوقعة</p>
              </div>
              <div className="bg-amber-50 rounded-xl p-3 text-center border border-amber-100">
                <p className="text-2xl font-black text-amber-600">44%</p>
                <p className="text-xs text-amber-500 mt-0.5">المتوسط المتوقع</p>
                <p className="text-xs text-amber-400">خلال 6 أشهر</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3 text-center border border-blue-100">
                <p className="text-2xl font-black text-blue-600">+15%</p>
                <p className="text-xs text-blue-500 mt-0.5">ارتفاع متوقع</p>
                <p className="text-xs text-blue-400">مقارنة بالسابق</p>
              </div>
            </div>
          </div>

          {/* Radar chart */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart2 className="w-4 h-4" style={{ color: TEAL }} />
              <h2 className="font-bold text-sm" style={{ color: NAVY }}>خريطة المخاطر الأقسام</h2>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData} cx="50%" cy="50%">
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "#64748b" }} />
                <Radar name="مؤشر الخطر" dataKey="A" stroke={NAVY} fill={NAVY} fillOpacity={0.25} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
            <div className="mt-3 space-y-1.5">
              {departmentRisk.slice(0, 3).map((d) => {
                const c = riskColor(d.مخاطرة);
                return (
                  <div key={d.dept} className="flex items-center gap-2 text-xs">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0`} style={{ background: c.bar }} />
                    <span className="text-slate-600 flex-1 truncate">{d.dept}</span>
                    <span className={`font-bold ${c.text}`}>{d.مخاطرة}/100</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Error type details */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-sm" style={{ color: NAVY }}>تفاصيل أنواع الأخطاء الطبية</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {errorTypes.map((e) => (
              <div key={e.name} className="border border-slate-100 rounded-xl p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ background: e.color }} />
                    <span className="font-bold text-sm text-slate-700">{e.name}</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    e.severity === "عالية" ? "bg-red-100 text-red-700" :
                    e.severity === "متوسطة" ? "bg-yellow-100 text-yellow-700" :
                    "bg-green-100 text-green-700"}`}>
                    {e.severity}
                  </span>
                </div>
                <div className="flex items-end gap-3 mb-2">
                  <span className="text-2xl font-black" style={{ color: e.color }}>{e.count}</span>
                  <span className="text-slate-400 text-xs mb-1">مطالبة ({e.percentage}%)</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div className="h-1.5 rounded-full" style={{ width: `${e.percentage * 3}%`, background: e.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Claims */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" style={{ color: NAVY }} />
              <h2 className="font-bold text-sm" style={{ color: NAVY }}>أحدث المطالبات المسجلة</h2>
            </div>
            <button
              onClick={() => setShowAll(!showAll)}
              className="flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              {showAll ? (<><ChevronUp className="w-3 h-3" />عرض أقل</>) : (<><ChevronDown className="w-3 h-3" />عرض الكل</>)}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-right">
                  <th className="py-2 px-3 text-slate-400 font-medium">رقم المطالبة</th>
                  <th className="py-2 px-3 text-slate-400 font-medium">المريض</th>
                  <th className="py-2 px-3 text-slate-400 font-medium">القسم</th>
                  <th className="py-2 px-3 text-slate-400 font-medium">نوع الخطأ</th>
                  <th className="py-2 px-3 text-slate-400 font-medium text-center">الحالة</th>
                  <th className="py-2 px-3 text-slate-400 font-medium text-center">التاريخ</th>
                  <th className="py-2 px-3 text-slate-400 font-medium text-center">المبلغ المطلوب</th>
                  <th className="py-2 px-3 text-slate-400 font-medium text-center">مخاطر الدعوى</th>
                </tr>
              </thead>
              <tbody>
                {displayedClaims.map((c) => {
                  const rc = riskColor(c.risk);
                  return (
                    <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-mono text-slate-500">{c.id}</td>
                      <td className="py-3 px-3 font-medium text-slate-700">{c.patient}</td>
                      <td className="py-3 px-3 text-slate-600">{c.dept}</td>
                      <td className="py-3 px-3 text-slate-600">{c.type}</td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-medium ${statusBadge(c.status)}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center text-slate-500" dir="ltr">{c.date}</td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700">{c.amount.toLocaleString("ar-KW")} KD</td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${c.risk}%`, background: rc.bar }} />
                          </div>
                          <span className={`font-bold ${rc.text}`}>{c.risk}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer note */}
        <div className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
          <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-slate-500">
            <strong className="text-slate-600">ملاحظة:</strong> جميع البيانات الواردة في هذه اللوحة افتراضية وتوضيحية فقط.
            عند الربط بقاعدة بيانات حقيقية، ستُحدَّث جميع الأرقام والمؤشرات تلقائياً.
            نموذج التنبؤ بالدعاوى يستند إلى خوارزمية إحصائية تجريبية.
          </p>
        </div>

      </div>
    </AdminLayout>
  );
}
