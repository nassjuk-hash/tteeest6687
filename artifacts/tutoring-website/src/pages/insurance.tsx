import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  ShieldCheck, Brain, Scale, DollarSign, FileText,
  AlertTriangle, CheckCircle2, XCircle, Clock, ArrowLeft,
  Stethoscope, Building2, Users, TrendingDown, Zap,
  Search, ChevronRight, BarChart3, Lock, Globe, Star,
  ChevronDown, ChevronUp, Activity, HelpCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/* ── Brand ── */
const NAVY = "#0B2447";
const TEAL = "#19A7CE";
const GOLD = "#F5A623";

/* ── Claim steps demo ── */
const CLAIM_STEPS = [
  {
    id: 1,
    label: "تقديم المطالبة",
    icon: FileText,
    color: TEAL,
    desc: "تستلم شركة التأمين المطالبة مرفقاً بها ملف الحادثة الطبية الكامل.",
  },
  {
    id: 2,
    label: "ربط الخطأ الطبي",
    icon: Stethoscope,
    color: GOLD,
    desc: "يُربط الخطأ الطبي المُبلَّغ عنه بقاعدة بيانات الحوادث والبروتوكولات الطبية.",
  },
  {
    id: 3,
    label: "التحليل بالذكاء الاصطناعي",
    icon: Brain,
    color: "#8b5cf6",
    desc: "يحلل النظام الحادثة ويُقيّمها وفق 3 محاور: الفعلية، المسؤولية، التعويض.",
  },
  {
    id: 4,
    label: "قرار موثّق",
    icon: CheckCircle2,
    color: "#10b981",
    desc: "يُصدر تقرير شامل موثّق قانونياً يُسرّع اتخاذ قرار التسوية أو الرفض.",
  },
];

/* ── AI Pillars ── */
const AI_PILLARS = [
  {
    icon: Search,
    color: TEAL,
    bg: `${TEAL}15`,
    title: "هل الخطأ فعلي؟",
    subtitle: "التحقق من وجود الخطأ",
    points: [
      "مقارنة الإجراء بالبروتوكول المعياري للتخصص",
      "تحليل توقيت الحادثة وظروف العمل",
      "استخراج الأدلة من الملف الطبي الإلكتروني",
      "نتيجة: نعم / لا / يستدعي فحصاً إضافياً",
    ],
    verdict: { label: "دقة التحليل", value: "94%", color: TEAL },
  },
  {
    icon: Scale,
    color: GOLD,
    bg: `${GOLD}15`,
    title: "من المسؤول؟",
    subtitle: "تحديد المسؤولية القانونية",
    points: [
      "تحديد دور كل طرف: طبيب · مستشفى · تمريض · إدارة",
      "تحليل سلسلة القرارات الطبية المتخذة",
      "الإسناد القانوني وفق نظام الصحة المعمول به",
      "توزيع نسبة المسؤولية بين الأطراف",
    ],
    verdict: { label: "نسبة التحديد الدقيق", value: "91%", color: GOLD },
  },
  {
    icon: DollarSign,
    color: "#8b5cf6",
    bg: "#8b5cf615",
    title: "تقدير التعويض",
    subtitle: "حساب قيمة التسوية",
    points: [
      "حساب الأضرار المادية: نفقات علاجية، عجز، دخل فائت",
      "الأضرار المعنوية والنفسية للمتضرر وعائلته",
      "مقارنة بقواعد بيانات أحكام المحاكم المماثلة",
      "نطاق تعويض مقترح: أدنى — متوسط — أقصى",
    ],
    verdict: { label: "توفير في تكلفة التسوية", value: "38%", color: "#8b5cf6" },
  },
];

/* ── Benefits ── */
const BENEFITS = [
  { icon: Clock,       title: "تسريع البت في المطالبات",    desc: "خفض زمن معالجة المطالبة من 45 يوماً إلى 8 أيام في المتوسط.",   color: TEAL   },
  { icon: TrendingDown,title: "خفض تكاليف التسوية",         desc: "نظام تحديد التعويض الدقيق يُقلل الدفعات الزائدة بنسبة 38%.",  color: "#10b981" },
  { icon: Lock,        title: "حماية قانونية موثّقة",       desc: "كل قرار مرفق بتقرير قانوني موثّق يُعزّز موقف الشركة.",        color: GOLD   },
  { icon: BarChart3,   title: "تحليلات المخاطر الاستباقية", desc: "لوحة تحكم تكشف أنماط الأخطاء الطبية المتكررة مبكراً.",       color: "#8b5cf6" },
  { icon: Globe,       title: "تغطية جميع التخصصات",       desc: "قاعدة بيانات تشمل 40+ تخصصاً طبياً وسيناريوهات موثّقة.",    color: "#ef4444" },
  { icon: Zap,         title: "تكامل فوري مع الأنظمة",     desc: "API جاهز للتكامل مع منظومتك التأمينية والنظام الصحي الوطني.", color: "#f97316" },
];

/* ── Stats ── */
const STATS = [
  { val: "2,800+", label: "مطالبة حُلّلت حتى الآن",    icon: FileText,    color: TEAL   },
  { val: "94%",    label: "دقة تحديد الخطأ الطبي",      icon: Brain,       color: GOLD   },
  { val: "8 أيام", label: "متوسط زمن معالجة المطالبة", icon: Clock,       color: "#10b981" },
  { val: "38%",    label: "توفير في مبالغ التعويض",     icon: TrendingDown,color: "#8b5cf6" },
];

/* ── FAQ ── */
const FAQS = [
  {
    q: "كيف يتعامل النظام مع الحالات المعقدة متعددة الأطراف؟",
    a: "يُفكك النظام الحادثة إلى سلسلة قرارات منفصلة، ويُسند المسؤولية إلى كل طرف بنسبة مئوية مستقلة مدعومة بالأدلة الموثّقة.",
  },
  {
    q: "هل التقارير معترف بها قانونياً أمام المحاكم؟",
    a: "نعم، التقارير مُعدّة وفق معايير الإثبات القضائي، ويمكن تقديمها كمستند مساند أمام المحاكم والجهات التحكيمية.",
  },
  {
    q: "ما مصادر البيانات المستخدمة في تقدير التعويض؟",
    a: "نستخدم قاعدة بيانات تضم آلاف الأحكام القضائية الإقليمية، المعايير الدولية للتعويضات الطبية، ومؤشرات الدخل والتضخم.",
  },
  {
    q: "هل يمكن تكامل النظام مع منظومتنا الحالية؟",
    a: "نعم، توفر WACML واجهة API موثّقة وجاهزة للتكامل مع أي نظام تأمين أو سجل صحي إلكتروني.",
  },
];

/* ── Interactive Claim Demo ── */
function ClaimDemo() {
  const [active, setActive] = useState<number | null>(null);
  const [result, setResult] = useState<null | { error: boolean; responsible: string; amount: string }>(null);

  const scenarios = [
    {
      label: "خطأ تشخيصي — التهاب الزائدة",
      tag: "جراحة عامة",
      error: true,
      responsible: "الطبيب المعالج (70%) · قسم الطوارئ (30%)",
      amount: "45,000 – 75,000 ر.س",
    },
    {
      label: "تأخر في الاستجابة — حالة طارئة",
      tag: "طب طوارئ",
      error: true,
      responsible: "إدارة المستشفى (60%) · طاقم التمريض (40%)",
      amount: "30,000 – 60,000 ر.س",
    },
    {
      label: "وفاة خلال عملية اختيارية",
      tag: "تخدير",
      error: false,
      responsible: "لا توجد إهمال — مضاعفات طبيعية",
      amount: "غير مستحقة",
    },
  ];

  return (
    <div className="rounded-2xl border border-border/50 bg-card shadow-md overflow-hidden">
      <div className="px-6 py-4 border-b border-border/40 flex items-center gap-3"
        style={{ background: `${NAVY}08` }}>
        <div className="w-3 h-3 rounded-full bg-red-400" />
        <div className="w-3 h-3 rounded-full bg-yellow-400" />
        <div className="w-3 h-3 rounded-full bg-green-400" />
        <span className="text-xs text-muted-foreground mr-2">محاكاة نظام إدارة المطالبات — WACML AI</span>
      </div>

      <div className="p-6">
        <p className="text-sm font-semibold mb-3 text-muted-foreground">اختر سيناريو لتحليله:</p>
        <div className="space-y-2 mb-5">
          {scenarios.map((s, i) => (
            <button
              key={i}
              onClick={() => { setActive(i); setResult(null); }}
              className={`w-full text-right px-4 py-3 rounded-xl border text-sm transition-all ${
                active === i
                  ? "border-[#19A7CE] bg-[#19A7CE]/10 text-[#0B2447] font-semibold"
                  : "border-border/40 hover:border-[#19A7CE]/40 hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <span>{s.label}</span>
                <Badge variant="outline" className="text-[10px]">{s.tag}</Badge>
              </div>
            </button>
          ))}
        </div>

        {active !== null && !result && (
          <button
            onClick={() => setResult(scenarios[active])}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background: `linear-gradient(135deg, ${NAVY}, ${TEAL})` }}
          >
            <Brain className="inline w-4 h-4 ml-2" />
            تحليل المطالبة بالذكاء الاصطناعي
          </button>
        )}

        {result && (
          <div className="rounded-xl border overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-400"
            style={{ borderColor: result.error ? `${TEAL}50` : "#10b98150" }}>
            <div className="px-4 py-3 flex items-center gap-2"
              style={{ background: result.error ? `${TEAL}12` : "#10b98112" }}>
              {result.error
                ? <AlertTriangle className="w-4 h-4 text-amber-500" />
                : <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              <span className="font-bold text-sm">
                {result.error ? "⚠️ تم رصد خطأ طبي" : "✅ لا يوجد إهمال طبي"}
              </span>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex gap-2">
                <Scale className="w-4 h-4 mt-0.5 shrink-0" style={{ color: GOLD }} />
                <div>
                  <p className="text-[10px] text-muted-foreground">المسؤولية</p>
                  <p className="text-sm font-semibold">{result.responsible}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <DollarSign className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#8b5cf6" }} />
                <div>
                  <p className="text-[10px] text-muted-foreground">نطاق التعويض المقترح</p>
                  <p className="text-sm font-semibold">{result.amount}</p>
                </div>
              </div>
              <button
                onClick={() => { setActive(null); setResult(null); }}
                className="text-xs text-muted-foreground underline mt-1"
              >
                إعادة التحليل
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── FAQ Item ── */
function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-right hover:bg-muted/30 transition-colors"
      >
        <span className="font-semibold text-sm">{q}</span>
        {open ? <ChevronUp className="w-4 h-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && (
        <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border/30">
          <div className="pt-3">{a}</div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════ */
export default function InsurancePage() {
  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden pt-24 pb-20 text-white"
        style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d3060 55%, #091a36 100%)` }}>
        <div className="pointer-events-none absolute -top-24 -right-16 w-96 h-96 rounded-full blur-3xl"
          style={{ background: `${TEAL}20` }} />
        <div className="pointer-events-none absolute -bottom-16 left-8 w-72 h-72 rounded-full blur-3xl"
          style={{ background: `${GOLD}14` }} />
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "32px 32px" }} />

        <div className="relative max-w-6xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 text-center lg:text-right">
              <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-6 border"
                style={{ background: `${TEAL}20`, borderColor: `${TEAL}40`, color: TEAL }}>
                <Zap className="w-3.5 h-3.5" />
                مدعوم بالذكاء الاصطناعي · WACML AI
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight mb-5">
                نظام إدارة المطالبات
                <span className="block mt-1" style={{ color: GOLD }}>الطبية الذكية</span>
              </h1>
              <p className="text-white/60 text-base leading-relaxed mb-8 max-w-lg mx-auto lg:mx-0">
                منصة WACML تربط شركات التأمين الطبي بنظام تحليل المطالبات المدعوم بالذكاء الاصطناعي — لتحديد الخطأ، المسؤولية، وقيمة التعويض في وقت قياسي.
              </p>
              <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
                <button className="flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition-all"
                  style={{ background: `linear-gradient(135deg, ${TEAL}, #0d8fb0)` }}>
                  ابدأ تجربة مجانية
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button className="flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold border border-white/20 hover:bg-white/10 transition-all">
                  شاهد العرض التوضيحي
                </button>
              </div>
            </div>

            {/* Stats strip */}
            <div className="lg:w-72 w-full grid grid-cols-2 gap-3">
              {STATS.map(s => (
                <div key={s.label} className="rounded-2xl p-4 border"
                  style={{ background: "rgba(255,255,255,0.05)", borderColor: `${s.color}35` }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2"
                    style={{ background: `${s.color}22` }}>
                    <s.icon className="w-4 h-4" style={{ color: s.color }} />
                  </div>
                  <div className="text-2xl font-extrabold" style={{ color: s.color }}>{s.val}</div>
                  <div className="text-white/45 text-[10px] mt-0.5 leading-tight">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 text-xs" style={{ color: TEAL, borderColor: `${TEAL}50` }}>
              آلية العمل
            </Badge>
            <h2 className="text-2xl font-extrabold">رحلة المطالبة من الاستلام إلى القرار</h2>
            <p className="text-muted-foreground text-sm mt-2 max-w-xl mx-auto">4 خطوات موثّقة تضمن الشفافية والدقة في كل مرحلة</p>
          </div>

          <div className="relative">
            {/* connector line */}
            <div className="hidden lg:block absolute top-14 right-[calc(12.5%-8px)] left-[calc(12.5%-8px)] h-0.5 bg-border/60 z-0" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
              {CLAIM_STEPS.map((step, idx) => (
                <div key={step.id} className="flex flex-col items-center text-center">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-lg relative"
                    style={{ background: `${step.color}18`, border: `2px solid ${step.color}40` }}>
                    <step.icon className="w-6 h-6" style={{ color: step.color }} />
                    <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                      style={{ background: step.color }}>{step.id}</span>
                  </div>
                  <h3 className="font-bold text-sm mb-2">{step.label}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  {idx < CLAIM_STEPS.length - 1 && (
                    <ChevronRight className="lg:hidden w-5 h-5 mt-4 text-muted-foreground rotate-90" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── AI Analysis Pillars ── */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 text-xs" style={{ color: GOLD, borderColor: `${GOLD}50` }}>
              تحليل AI ثلاثي المحاور
            </Badge>
            <h2 className="text-2xl font-extrabold">ثلاثة أسئلة — إجابة واحدة شاملة</h2>
            <p className="text-muted-foreground text-sm mt-2 max-w-xl mx-auto">
              يُقيّم النظام كل مطالبة عبر 3 محاور مترابطة ليصدر قراراً متكاملاً
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {AI_PILLARS.map((p, i) => (
              <div key={i} className="rounded-2xl border border-border/50 overflow-hidden hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: p.bg }}>
                    <p.icon className="w-6 h-6" style={{ color: p.color }} />
                  </div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">{p.subtitle}</p>
                  <h3 className="text-xl font-extrabold mb-4" style={{ color: p.color }}>{p.title}</h3>
                  <ul className="space-y-2.5 mb-6">
                    {p.points.map((pt, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: p.color }} />
                        <span className="text-muted-foreground">{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="px-6 py-4 border-t border-border/30 flex items-center justify-between"
                  style={{ background: `${p.color}08` }}>
                  <span className="text-xs text-muted-foreground">{p.verdict.label}</span>
                  <span className="text-lg font-extrabold" style={{ color: p.verdict.color }}>{p.verdict.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Interactive Demo + Benefits ── */}
      <section className="py-20 bg-muted/20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid gap-12 lg:grid-cols-2 items-start">

            {/* Demo */}
            <div>
              <Badge variant="outline" className="mb-4 text-xs" style={{ color: TEAL, borderColor: `${TEAL}50` }}>
                محاكاة تفاعلية
              </Badge>
              <h2 className="text-2xl font-extrabold mb-3">جرّب النظام الآن</h2>
              <p className="text-muted-foreground text-sm mb-6">
                اختر سيناريو طبي حقيقي وشاهد كيف يُحلله النظام ويُقدّر التعويض المناسب في ثوانٍ.
              </p>
              <ClaimDemo />
            </div>

            {/* Benefits */}
            <div>
              <Badge variant="outline" className="mb-4 text-xs" style={{ color: GOLD, borderColor: `${GOLD}50` }}>
                لماذا WACML؟
              </Badge>
              <h2 className="text-2xl font-extrabold mb-6">مزايا لشركات التأمين</h2>
              <div className="space-y-4">
                {BENEFITS.map((b, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-xl border border-border/40 hover:border-border/80 hover:shadow-sm transition-all">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: `${b.color}15` }}>
                      <b.icon className="w-5 h-5" style={{ color: b.color }} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm mb-0.5">{b.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Claim Lifecycle visual ── */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-extrabold">ربط الخطأ الطبي بملف المطالبة</h2>
            <p className="text-muted-foreground text-sm mt-2 max-w-xl mx-auto">
              كل خطأ طبي مُدوَّن يُربط تلقائياً بملف مطالبة متكامل يسهّل التحقيق والقرار
            </p>
          </div>

          <div className="relative rounded-2xl border border-border/50 overflow-hidden shadow-sm">
            {/* Header */}
            <div className="px-6 py-4 flex items-center justify-between border-b border-border/40"
              style={{ background: `${NAVY}08` }}>
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5" style={{ color: TEAL }} />
                <span className="font-bold text-sm">ملف المطالبة #CLM-2025-0847</span>
              </div>
              <Badge className="text-[10px]" style={{ background: `${GOLD}20`, color: GOLD, border: `1px solid ${GOLD}40` }}>
                قيد التحليل
              </Badge>
            </div>

            <div className="p-6 grid gap-4 sm:grid-cols-3">
              {/* Error block */}
              <div className="col-span-1 rounded-xl border border-red-200 bg-red-50/50 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <span className="text-xs font-bold text-red-700">الخطأ الطبي</span>
                </div>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div><span className="font-semibold text-foreground">النوع:</span> خطأ تشخيصي</div>
                  <div><span className="font-semibold text-foreground">التخصص:</span> الجراحة العامة</div>
                  <div><span className="font-semibold text-foreground">التاريخ:</span> 14 مارس 2025</div>
                  <div><span className="font-semibold text-foreground">المرفق:</span> تقرير طبي · أشعة × 3</div>
                </div>
              </div>

              {/* Analysis block */}
              <div className="col-span-1 rounded-xl border border-border/50 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Brain className="w-4 h-4" style={{ color: TEAL }} />
                  <span className="text-xs font-bold">نتائج التحليل</span>
                </div>
                <div className="space-y-2">
                  {[
                    { label: "الخطأ فعلي؟",    val: "نعم",              ok: true  },
                    { label: "المسؤول الأول", val: "الطبيب المعالج",  ok: null  },
                    { label: "نسبة المسؤولية", val: "75%",             ok: null  },
                    { label: "قابل للتعويض",  val: "نعم",              ok: true  },
                  ].map(r => (
                    <div key={r.label} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{r.label}</span>
                      <span className={`font-bold ${r.ok === true ? "text-emerald-600" : r.ok === false ? "text-red-500" : ""}`}>{r.val}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compensation block */}
              <div className="col-span-1 rounded-xl border p-4"
                style={{ borderColor: `${GOLD}40`, background: `${GOLD}08` }}>
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-4 h-4" style={{ color: GOLD }} />
                  <span className="text-xs font-bold">تقدير التعويض</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">أدنى حد</span>
                    <span className="font-bold">38,000 ر.س</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">متوسط مقترح</span>
                    <span className="font-extrabold text-base" style={{ color: GOLD }}>57,500 ر.س</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">أقصى حد</span>
                    <span className="font-bold">82,000 ر.س</span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-border/30 text-[10px] text-muted-foreground">
                    مبني على 127 حكماً قضائياً مماثلاً
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trusted by ── */}
      <section className="py-16 bg-muted/30">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <p className="text-sm text-muted-foreground mb-8">موثوق من قِبل شركات التأمين الطبي في المنطقة</p>
          <div className="flex flex-wrap justify-center gap-6 items-center opacity-60">
            {["شركة الطب الوطني للتأمين","مجموعة الخليج الطبي","التأمين الصحي المتحد","شركة ثمانية للتأمين","الشرق للتأمين الطبي"].map(n => (
              <div key={n} className="px-5 py-2.5 rounded-xl border border-border/50 bg-card text-xs font-semibold">
                {n}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-extrabold mb-2">أسئلة شائعة</h2>
            <p className="text-muted-foreground text-sm">إجابات على الاستفسارات الأكثر شيوعاً من شركاء التأمين</p>
          </div>
          <div className="space-y-3">
            {FAQS.map((f, i) => <FaqItem key={i} q={f.q} a={f.a} />)}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 text-white"
        style={{ background: `linear-gradient(135deg, ${NAVY}, #0d3060)` }}>
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{ background: `${TEAL}25`, border: `1px solid ${TEAL}40` }}>
            <ShieldCheck className="w-8 h-8" style={{ color: TEAL }} />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">
            ابدأ بتحسين منظومة مطالباتك اليوم
          </h2>
          <p className="text-white/55 text-sm mb-8 max-w-xl mx-auto">
            انضم إلى شركات التأمين الرائدة في المنطقة وخفّض تكاليف معالجة المطالبات بنسبة تصل إلى 38%
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button className="flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-bold"
              style={{ background: `linear-gradient(135deg, ${TEAL}, #0d8fb0)` }}>
              احجز عرضاً تجريبياً
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button className="flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-semibold border border-white/20 hover:bg-white/10 transition-all">
              تواصل مع فريق المبيعات
            </button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
