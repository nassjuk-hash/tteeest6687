import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  FileText, BarChart3, TrendingUp, Shield, Scale, AlertTriangle,
  CheckCircle, Download, ChevronDown, ChevronUp, Building2,
  Users, ArrowLeft, Stethoscope, Activity, Target, Globe,
  BookOpen, Lock, Loader2, X, Mail,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from "recharts";

/* ── Dummy Data ──────────────────────────────────────────────── */
const claimsTrend = [
  { year: "2021", مطالبات: 180 },
  { year: "2022", مطالبات: 215 },
  { year: "2023", مطالبات: 268 },
  { year: "2024", مطالبات: 312 },
  { year: "2025", مطالبات: 281 },
];

const errorTypes = [
  { name: "خطأ تشخيصي", value: 31, color: "#ef4444" },
  { name: "خطأ جراحي", value: 23, color: "#f97316" },
  { name: "خطأ دوائي", value: 19, color: "#eab308" },
  { name: "إهمال متابعة", value: 14, color: "#3b82f6" },
  { name: "أخرى", value: 13, color: "#6b7280" },
];

const deptRisk = [
  { dept: "الجراحة", risk: 89 },
  { dept: "القلب", risk: 82 },
  { dept: "الأطفال", risk: 74 },
  { dept: "النساء", risk: 71 },
  { dept: "الطوارئ", risk: 65 },
];

const prediction2026 = [
  { q: "Q1", احتمالية: 44 },
  { q: "Q2", احتمالية: 48 },
  { q: "Q3", احتمالية: 52 },
  { q: "Q4", احتمالية: 57 },
];

const NAVY = "#0B2447";
const TEAL = "#19A7CE";
const GOLD = "#F5A623";

/* ── Accordion ───────────────────────────────────────────────── */
function AccordionItem({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-xl border transition-all ${open ? "border-[#19A7CE]/40" : "border-slate-100 hover:border-slate-200"} bg-white`}>
      <button className="w-full flex items-center justify-between gap-4 px-5 py-4 text-right" onClick={() => setOpen(v => !v)}>
        <span className="font-bold text-[#0B2447] text-sm">{title}</span>
        {open ? <ChevronUp className="w-4 h-4 text-[#19A7CE]" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>
      {open && <div className="px-5 pb-5 text-sm text-slate-500 leading-relaxed border-t border-slate-50 pt-4">{children}</div>}
    </div>
  );
}

/* ── Custom Tooltip ──────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-100 shadow-xl rounded-xl p-3 text-xs">
      <p className="font-bold text-[#0B2447] mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value}{p.name === "احتمالية" ? "%" : ""}</strong></p>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════════════ */
const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") + "/api";

export default function AnnualReportPage() {
  const [accessRequested, setAccessRequested] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ full_name: "", email: "", organization: "", message: "" });

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <Navbar />

      {/* ══ HERO ═══════════════════════════════════════════════ */}
      <div className="relative overflow-hidden" style={{ background: `linear-gradient(155deg, #040c1e, ${NAVY}, #0d2f5e)` }}>
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="absolute top-0 left-1/3 w-80 h-80 rounded-full opacity-10" style={{ background: `radial-gradient(circle,${TEAL},transparent)` }} />
        <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full opacity-10" style={{ background: `radial-gradient(circle,${GOLD},transparent)` }} />

        <div className="relative max-w-5xl mx-auto px-4 py-24 text-center">
          {/* Report badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold mb-8"
            style={{ background: "rgba(245,166,35,0.15)", color: "#fde68a", border: "1px solid rgba(245,166,35,0.3)" }}>
            <FileText className="w-3.5 h-3.5" />
            التقرير السنوي الرسمي · WACML 2026
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-4 leading-tight">
            تقرير مخاطر
            <span className="block" style={{ backgroundImage: `linear-gradient(90deg,${TEAL},#67e8f9)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              المسؤولية الطبية
            </span>
            <span className="text-3xl sm:text-4xl">في غرب آسيا 2026</span>
          </h1>

          <p className="text-white/55 text-base max-w-2xl mx-auto leading-relaxed mb-10">
            تحليل شامل ومعمّق لاتجاهات المطالبات الطبية في المنطقة، أنواع الأخطاء الأعلى تكراراً،
            الأقسام الأكثر عرضة للمخاطر، وتوقعات 2026 — مبني على بيانات حقيقية تجريبية.
          </p>

          {/* Key metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto mb-12">
            {[
              { val: "٢٨١", label: "مطالبة موثقة", sub: "2025" },
              { val: "٣٠٪", label: "تقليل المخاطر", sub: "بعد تدريب WACML" },
              { val: "٨", label: "أقسام طبية", sub: "تحت المراقبة" },
              { val: "٦", label: "أشهر توقعات", sub: "نموذج AI" },
            ].map(({ val, label, sub }) => (
              <div key={label} className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <div className="text-3xl font-black text-white mb-1">{val}</div>
                <div className="text-white/70 text-xs font-semibold">{label}</div>
                <div className="text-white/35 text-[10px] mt-0.5">{sub}</div>
              </div>
            ))}
          </div>

          {/* CTA + lock */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {accessRequested ? (
              <div className="flex items-center gap-2 px-8 py-4 rounded-2xl font-black bg-emerald-500/90 text-white shadow-xl text-base">
                <CheckCircle className="w-5 h-5" />
                تم إرسال طلبك بنجاح ✓
              </div>
            ) : (
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-8 py-4 rounded-2xl font-black text-[#0B2447] bg-white hover:bg-white/90 transition-all shadow-xl text-base"
              >
                <Download className="w-5 h-5" />
                طلب الوصول للتقرير الكامل
              </button>
            )}
            <a href="/packages"
              className="flex items-center gap-2 px-6 py-4 rounded-2xl font-bold text-white/70 hover:text-white transition-all border border-white/20 text-sm">
              <Shield className="w-4 h-4" />
              تضمّنه في خطتك
            </a>
          </div>
          {accessRequested && (
            <p className="mt-4 text-white/50 text-xs">سيتواصل معك فريق WACML خلال ٢٤ ساعة عمل.</p>
          )}
        </div>
      </div>

      {/* ══ REPORT PREVIEW ════════════════════════════════════= */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">

        {/* Section header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 text-[#19A7CE] text-sm font-bold mb-2">
            <BarChart3 className="w-4 h-4" /> معاينة المحتوى
          </div>
          <h2 className="text-2xl font-black text-[#0B2447] mb-2">ما يتضمنه التقرير</h2>
          <p className="text-slate-500 text-sm max-w-xl mx-auto">البيانات التالية مثال توضيحي — النسخة الكاملة متاحة لأعضاء WACML وشركات التأمين الشريكة.</p>
        </div>

        {/* Chapter 1: Claims trend */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black" style={{ background: NAVY }}>1</div>
            <div>
              <h3 className="font-black text-[#0B2447]">اتجاهات المطالبات (2021–2025)</h3>
              <p className="text-slate-400 text-xs">تطور عدد المطالبات الموثقة سنوياً في المنطقة</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={claimsTrend} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="claimsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={NAVY} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={NAVY} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="مطالبات" stroke={NAVY} fill="url(#claimsGrad)" strokeWidth={2.5} dot={{ r: 4, fill: NAVY }} />
            </AreaChart>
          </ResponsiveContainer>
          <p className="text-slate-400 text-xs mt-4 text-center">
            ارتفاع تراكمي 56٪ على مدى 4 سنوات · انخفاض 2025 يعكس تأثير برامج التدريب الوقائي
          </p>
        </div>

        {/* Chapter 2: Error types */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black" style={{ background: TEAL }}>2</div>
              <div>
                <h3 className="font-black text-[#0B2447]">أنواع الأخطاء الطبية</h3>
                <p className="text-slate-400 text-xs">توزيع المطالبات حسب نوع الخطأ</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={errorTypes} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                  {errorTypes.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: any) => [`${v}%`, ""]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-3">
              {errorTypes.map(e => (
                <div key={e.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: e.color }} />
                  <span className="text-slate-600 flex-1">{e.name}</span>
                  <span className="font-bold text-slate-700">{e.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chapter 3: Department risk */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black" style={{ background: "#ef4444" }}>3</div>
              <div>
                <h3 className="font-black text-[#0B2447]">الأقسام الأعلى مخاطرة</h3>
                <p className="text-slate-400 text-xs">مؤشر المخاطر لكل قسم طبي (0–100)</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={deptRisk} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis dataKey="dept" type="category" tick={{ fontSize: 11, fill: "#64748b" }} width={65} />
                <Tooltip formatter={(v: any) => [`${v}/100`, "مؤشر المخاطر"]} />
                <Bar dataKey="risk" radius={[0, 4, 4, 0]}>
                  {deptRisk.map((d, i) => (
                    <Cell key={i} fill={d.risk >= 80 ? "#ef4444" : d.risk >= 70 ? "#f97316" : "#eab308"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chapter 4: 2026 predictions — LOCKED for non-members */}
        <div className="relative bg-white rounded-3xl border border-slate-100 shadow-sm p-8 overflow-hidden">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-black" style={{ background: GOLD }}>4</div>
            <div>
              <h3 className="font-black text-[#0B2447]">توقعات الدعاوى القضائية 2026</h3>
              <p className="text-slate-400 text-xs">نموذج تنبؤي — احتمالية الدعوى ربع سنوياً</p>
            </div>
          </div>

          {/* Blurred chart behind lock */}
          <div className="relative">
            <div className="filter blur-sm pointer-events-none select-none">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={prediction2026} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="q" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <YAxis domain={[30, 70]} tickFormatter={v => `${v}%`} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <Line type="monotone" dataKey="احتمالية" stroke={GOLD} strokeWidth={2.5} dot={{ r: 5, fill: GOLD }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Lock overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white/95 rounded-2xl border border-amber-200 px-8 py-6 text-center shadow-lg max-w-sm">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: `${GOLD}18` }}>
                  <Lock className="w-6 h-6 text-amber-600" />
                </div>
                <p className="font-black text-[#0B2447] mb-1">هذا المحتوى حصري للأعضاء</p>
                <p className="text-slate-500 text-xs mb-4 leading-relaxed">
                  توقعات 2026 متاحة لشركات التأمين وأعضاء الباقة المؤسسية.
                </p>
                <a href="/packages"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white text-sm transition-all hover:opacity-90"
                  style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                  اشترك للوصول الكامل
                  <ArrowLeft className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Report chapters list */}
        <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-3xl border border-slate-100 p-8">
          <h3 className="font-black text-[#0B2447] mb-6 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#19A7CE]" />
            فصول التقرير الكامل
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { ch: "١", title: "اتجاهات المطالبات 2021–2025", open: true },
              { ch: "٢", title: "توزيع أنواع الأخطاء الطبية", open: true },
              { ch: "٣", title: "خريطة مخاطر الأقسام الطبية", open: true },
              { ch: "٤", title: "توقعات الدعاوى Q1–Q4 2026", open: false },
              { ch: "٥", title: "التكاليف المالية للمطالبات", open: false },
              { ch: "٦", title: "بيانات التسعير والاكتتاب", open: false },
              { ch: "٧", title: "مقارنة إقليمية: الكويت، السعودية، الإمارات", open: false },
              { ch: "٨", title: "توصيات WACML للمؤسسات الصحية", open: false },
            ].map(({ ch, title, open }) => (
              <div key={ch} className={`flex items-center gap-3 p-3.5 rounded-xl border ${open ? "bg-white border-slate-200" : "bg-slate-100/50 border-slate-100"}`}>
                <span className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0"
                  style={{ background: open ? TEAL : "#94a3b8", color: "white" }}>
                  {ch}
                </span>
                <span className={`text-sm font-medium flex-1 ${open ? "text-slate-700" : "text-slate-400"}`}>{title}</span>
                {open
                  ? <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  : <Lock className="w-4 h-4 text-slate-300 flex-shrink-0" />
                }
              </div>
            ))}
          </div>
        </div>

        {/* Key findings */}
        <div>
          <h3 className="font-black text-[#0B2447] mb-5 flex items-center gap-2">
            <Target className="w-5 h-5 text-[#19A7CE]" />
            أبرز نتائج التقرير
          </h3>
          <div className="space-y-3">
            <AccordionItem title="الخطأ التشخيصي: أكثر الأخطاء شيوعاً بنسبة 31٪">
              يمثّل الخطأ التشخيصي ثلث المطالبات الطبية في المنطقة. أكثر الحالات تتعلق بالتأخر في تشخيص السرطان والسكتة الدماغية. يُوصي التقرير بتطبيق بروتوكولات تشخيص مزدوج في الحالات الحرجة.
            </AccordionItem>
            <AccordionItem title="الجراحة العامة: مؤشر مخاطر 89/100">
              تحتل الجراحة العامة المرتبة الأولى في مؤشر المخاطر بسبب تعقيد الإجراءات وارتفاع معدلات المضاعفات. برامج التدريب المبني على المحاكاة أظهرت خفضاً بنسبة 28٪ في مطالبات الجراحة.
            </AccordionItem>
            <AccordionItem title="تأثير برامج WACML: خفض ٣٠٪ قابل للقياس">
              المؤسسات المشاركة في برامج التدريب WACML لعام 2025 سجّلت انخفاضاً متوسطه 30٪ في عدد المطالبات مقارنةً بالسنة السابقة، مع تحسّن ملحوظ في جودة التوثيق الطبي.
            </AccordionItem>
            <AccordionItem title="توقعات 2026: ارتفاع متوقع بنسبة 15٪">
              يتوقع النموذج التنبؤي ارتفاعاً في المطالبات بنسبة 15٪ خلال 2026، مدفوعاً بالتوسع في الخدمات الصحية وزيادة الوعي القانوني. التفاصيل الكاملة متاحة للأعضاء.
            </AccordionItem>
          </div>
        </div>

        {/* Audience CTA */}
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: Stethoscope, title: "للأطباء والعيادات", desc: "احمِ ممارستك بالمعرفة والتدريب المناسب", cta: "باقة الطبيب $300", link: "/packages", accent: TEAL },
            { icon: Building2, title: "للمستشفيات", desc: "Dashboard تحليلي شامل + تقرير سنوي", cta: "باقة المستشفى $1,000+", link: "/packages", accent: NAVY },
            { icon: Scale, title: "لشركات التأمين", desc: "بيانات تسعير دقيقة وتوقعات الخسائر", cta: "تواصل معنا", link: "/contact", accent: GOLD },
          ].map(({ icon: Icon, title, desc, cta, link, accent }) => (
            <a key={title} href={link}
              className="rounded-2xl p-6 border hover:-translate-y-0.5 transition-all group text-right block"
              style={{ borderColor: accent + "30", background: accent + "08" }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: accent + "18" }}>
                <Icon className="w-5 h-5" style={{ color: accent }} />
              </div>
              <h4 className="font-black text-[#0B2447] mb-1.5 text-sm">{title}</h4>
              <p className="text-slate-500 text-xs leading-relaxed mb-4">{desc}</p>
              <span className="flex items-center gap-1 text-xs font-bold" style={{ color: accent }}>
                {cta} <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              </span>
            </a>
          ))}
        </div>

        {/* Partners */}
        <div className="text-center py-10 border-t border-slate-100">
          <p className="text-slate-400 text-xs mb-6 font-medium">يُقدَّم التقرير بدعم من</p>
          <div className="flex items-center justify-center gap-10 flex-wrap">
            {["هيئة الصحة الكويتية", "الجمعية الطبية العربية", "اتحاد التأمين الطبي الخليجي"].map(p => (
              <span key={p} className="text-slate-400 text-sm font-semibold">{p}</span>
            ))}
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-slate-300 text-xs">
            <Globe className="w-3.5 h-3.5" />
            <span>WACML · West Asia Center for Medical Liability · 2026 جميع الحقوق محفوظة</span>
          </div>
        </div>
      </div>

      <Footer />

      {/* ── Access Request Modal ─────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl"
          style={{ background: "rgba(4,12,30,0.7)", backdropFilter: "blur(6px)" }}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h2 className="font-black text-[#0B2447] text-lg">طلب الوصول للتقرير الكامل</h2>
                <p className="text-slate-400 text-xs mt-0.5">سنتواصل معك خلال ٢٤ ساعة عمل</p>
              </div>
              <button onClick={() => { setShowForm(false); setFormError(""); }}
                className="p-2 rounded-xl hover:bg-slate-50 text-slate-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">الاسم الكامل *</label>
                <input value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
                  placeholder="د. محمد الأحمد"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-300 focus:outline-none focus:border-[#19A7CE] focus:ring-2 focus:ring-[#19A7CE]/10 transition-all" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">البريد الإلكتروني *</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="doctor@hospital.com"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-300 focus:outline-none focus:border-[#19A7CE] focus:ring-2 focus:ring-[#19A7CE]/10 transition-all" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">الجهة أو المستشفى</label>
                <input value={form.organization} onChange={e => setForm(p => ({ ...p, organization: e.target.value }))}
                  placeholder="مستشفى الأمل التخصصي"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-300 focus:outline-none focus:border-[#19A7CE] focus:ring-2 focus:ring-[#19A7CE]/10 transition-all" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">سبب الطلب (اختياري)</label>
                <textarea value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))}
                  placeholder="أرغب في الاطلاع على بيانات..."
                  rows={2}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-300 focus:outline-none focus:border-[#19A7CE] focus:ring-2 focus:ring-[#19A7CE]/10 transition-all resize-none" />
              </div>

              {formError && (
                <p className="text-red-500 text-xs bg-red-50 rounded-lg px-3 py-2">{formError}</p>
              )}

              <button
                onClick={async () => {
                  if (!form.full_name.trim() || !form.email.trim()) {
                    setFormError("الاسم والبريد الإلكتروني مطلوبان.");
                    return;
                  }
                  setFormLoading(true);
                  setFormError("");
                  try {
                    const r = await fetch(`/api/public/annual-report/request`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(form),
                    });
                    const d = await r.json();
                    if (!r.ok) throw new Error(d.error ?? "خطأ");
                    setAccessRequested(true);
                    setShowForm(false);
                  } catch (err: any) {
                    setFormError(err.message || "حدث خطأ، حاول مرة أخرى.");
                  } finally {
                    setFormLoading(false);
                  }
                }}
                disabled={formLoading}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-black text-white transition-all disabled:opacity-60"
                style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                {formLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mail className="w-5 h-5" />}
                {formLoading ? "جارٍ الإرسال..." : "إرسال الطلب"}
              </button>

              <p className="text-center text-slate-300 text-[11px]">
                لن نشارك بياناتك مع أي طرف ثالث
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
