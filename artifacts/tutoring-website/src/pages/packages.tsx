import { useState } from "react";
import { useLocation } from "wouter";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  CheckCircle, XCircle, Shield, Award, HeartPulse,
  Sparkles, Star, Crown, ChevronDown, ChevronUp, Users,
  BookOpen, Clock, BadgeCheck, Building2,
  ArrowLeft, GraduationCap, FileText, Stethoscope,
  BarChart3, TrendingUp, Scale, Activity, Phone,
  Zap, Building,
} from "lucide-react";

/* ── Types ──────────────────────────────────────────────────── */
interface PlanFeature { text: string; included: boolean }
interface Plan {
  id: string;
  name: string;
  subtitle: string;
  price: number | "custom";
  pricePeriod: string;
  priceNote?: string;
  description: string;
  icon: any;
  badge?: string;
  features: PlanFeature[];
  cta: string;
  ctaLink?: string;
  popular?: boolean;
  accent: string;
}

/* ── Segment Plans ──────────────────────────────────────────── */
const INDIVIDUAL_PLANS: Plan[] = [
  {
    id: "doctor",
    name: "الطبيب الفردي",
    subtitle: "مثالي للأطباء والممارسين الصحيين",
    price: 300,
    pricePeriod: "سنوياً / دولار",
    description: "وصول شامل للدورات التدريبية وساعات CME والشهادات المعتمدة.",
    icon: Stethoscope,
    features: [
      { text: "وصول كامل لجميع الدورات المعتمدة", included: true },
      { text: "شهادات CME إلكترونية معتمدة دولياً", included: true },
      { text: "اشتراك سنوي مع تجديد تلقائي", included: true },
      { text: "مكتبة الأبحاث والقضايا القانونية", included: true },
      { text: "ندوات مباشرة شهرية", included: true },
      { text: "Dashboard تحليلي", included: false },
      { text: "تقرير مخاطر مؤسسي", included: false },
    ],
    cta: "ابدأ الآن",
    ctaLink: "/packages/17/checkout",
    accent: "#19A7CE",
  },
  {
    id: "clinic",
    name: "العيادة",
    subtitle: "للعيادات والمراكز الطبية الصغيرة",
    price: 600,
    pricePeriod: "سنوياً / دولار",
    description: "تغطية كاملة لفريق عيادتك مع ميزات التقارير الأساسية.",
    icon: Building,
    badge: "الأوفر",
    popular: true,
    features: [
      { text: "جميع مزايا الطبيب الفردي", included: true },
      { text: "حتى 5 حسابات للعيادة", included: true },
      { text: "شهادات CME لجميع الأعضاء", included: true },
      { text: "تقرير مخاطر ربع سنوي للعيادة", included: true },
      { text: "ندوات مباشرة شهرية أولوية التسجيل", included: true },
      { text: "Dashboard تحليلي أساسي", included: true },
      { text: "تقرير مخاطر مؤسسي سنوي", included: false },
    ],
    cta: "اشترك الآن",
    ctaLink: "/packages/18/checkout",
    accent: "#0B2447",
  },
];

const HOSPITAL_PLANS: Plan[] = [
  {
    id: "hospital-small",
    name: "مستشفى صغيرة",
    subtitle: "أقل من 100 سرير",
    price: 1000,
    pricePeriod: "سنوياً / دولار",
    description: "حل متكامل للمستشفيات الصغيرة يشمل التدريب والتحليلات.",
    icon: Building2,
    features: [
      { text: "حسابات غير محدودة للكوادر الطبية", included: true },
      { text: "Dashboard تحليل مطالبات متقدم", included: true },
      { text: "تقرير مخاطر سنوي تفصيلي", included: true },
      { text: "تدريب الموظفين — 4 ورش سنوياً", included: true },
      { text: "شهادات CME لجميع الكوادر", included: true },
      { text: "تحليل بيانات المطالبات الداخلية", included: true },
      { text: "تسعير مخصص حسب الأسرة", included: false },
    ],
    cta: "تواصل معنا",
    ctaLink: "/packages/19/checkout",
    accent: "#19A7CE",
  },
  {
    id: "hospital-large",
    name: "مستشفى كبيرة",
    subtitle: "أكثر من 100 سرير",
    price: 2000,
    pricePeriod: "سنوياً / دولار",
    priceNote: "يزيد حسب عدد الأسرّة",
    description: "نظام مؤسسي كامل مع تقارير المخاطر وتحليلات المطالبات.",
    icon: Building2,
    badge: "الأشمل",
    popular: true,
    features: [
      { text: "كل مزايا المستشفى الصغيرة", included: true },
      { text: "تسعير مرن حسب عدد الأسرّة", included: true },
      { text: "Dashboard متكامل لإدارة المطالبات", included: true },
      { text: "تقرير مخاطر شهري + سنوي", included: true },
      { text: "تدريب الموظفين — ورش غير محدودة", included: true },
      { text: "مدير حساب مخصص", included: true },
      { text: "تكامل مع أنظمة المستشفى (HIS)", included: true },
    ],
    cta: "احجز استشارة",
    ctaLink: "/packages/20/checkout",
    accent: "#0B2447",
  },
];

const INSURANCE_PLANS: Plan[] = [
  {
    id: "insurance",
    name: "شركات التأمين",
    subtitle: "حل متخصص لشركات التأمين الطبي",
    price: "custom",
    pricePeriod: "تسعير مخصص",
    description: "أدوات تحليلية متقدمة لتقييم المطالبات، توقع الخسائر، وتحديد تسعير الوثائق بدقة.",
    icon: Scale,
    features: [
      { text: "تحليل مطالبات الأخطاء الطبية", included: true },
      { text: "نموذج توقع الخسائر المحتملة", included: true },
      { text: "تقارير مخاطر قابلة للتخصيص", included: true },
      { text: "بيانات تسعير للوثائق", included: true },
      { text: "Dashboard تفاعلي لإدارة المطالبات", included: true },
      { text: "تقرير سنوي: مخاطر المسؤولية الطبية في غرب آسيا", included: true },
      { text: "API للتكامل مع الأنظمة الداخلية", included: true },
    ],
    cta: "تواصل مع فريقنا",
    ctaLink: "/contact",
    accent: "#F5A623",
  },
];

/* ── FAQ ─────────────────────────────────────────────────────── */
const FAQ_ITEMS = [
  { q: "كيف يتم تفعيل العضوية بعد الدفع؟", a: "بعد إتمام الدفع عبر التحويل البنكي ورفع إيصال الدفع، يقوم فريقنا بمراجعة وتفعيل عضويتك خلال 24 ساعة عمل." },
  { q: "هل يمكنني الترقية من خطة إلى أخرى؟", a: "نعم، يمكنك الترقية في أي وقت. سيتم احتساب الفارق في السعر بشكل تناسبي بناءً على المدة المتبقية من عضويتك الحالية." },
  { q: "ما هي ساعات CME المعتمدة؟", a: "عدد الساعات يعتمد على الدورات التي تكملها. كل دورة معتمدة تمنحك عدداً محدداً من ساعات التعليم الطبي المستمر وفق معايير دولية." },
  { q: "هل الشهادات معترف بها دولياً؟", a: "نعم، شهاداتنا معتمدة ومعترف بها من الهيئات الطبية الدولية ويمكن إضافتها مباشرةً للملف المهني." },
  { q: "ماذا يشمل تقرير المخاطر السنوي؟", a: "يشمل التقرير تحليل المطالبات الطبية في المنطقة، إحصاءات الأخطاء الطبية، الأقسام الأعلى خطورة، وتوقعات الاتجاهات للسنة القادمة." },
];

/* ── Components ─────────────────────────────────────────────── */
function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-2xl border transition-all duration-300 overflow-hidden ${open ? "border-[#19A7CE]/40 shadow-md" : "border-slate-100 hover:border-slate-200"}`}
      style={{ background: open ? "linear-gradient(135deg,rgba(25,167,206,0.04),white)" : "white" }}>
      <button className="w-full flex items-center justify-between gap-4 px-6 py-5 text-right" onClick={() => setOpen(v => !v)}>
        <span className="font-bold text-[#0B2447] text-sm sm:text-base">{q}</span>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${open ? "bg-[#19A7CE]" : "bg-slate-100"}`}>
          {open ? <ChevronUp className="w-4 h-4 text-white" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </div>
      </button>
      {open && (
        <div className="px-6 pb-5">
          <div className="h-px bg-[#19A7CE]/20 mb-4" />
          <p className="text-slate-500 text-sm leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  const [, setLocation] = useLocation();
  const Icon = plan.icon;

  return (
    <div className={`relative flex flex-col rounded-3xl overflow-hidden transition-all duration-300 hover:-translate-y-1 bg-white ${
      plan.popular ? "shadow-2xl ring-2" : "shadow-lg border border-slate-100 hover:shadow-xl"
    }`} style={plan.popular ? { ringColor: plan.accent } as any : {}}>

      {plan.badge && (
        <div className="absolute top-0 inset-x-0 text-center py-2 text-xs font-black tracking-widest text-white"
          style={{ background: `linear-gradient(90deg,${plan.accent},${plan.accent}cc)` }}>
          <Sparkles className="w-3 h-3 inline ml-1" />{plan.badge}
        </div>
      )}

      {/* Header */}
      <div className={`${plan.badge ? "pt-10" : "pt-8"} pb-6 px-7 text-center relative overflow-hidden`}
        style={{ background: `linear-gradient(155deg, #040c1e, #0B2447, #0d3057)` }}>
        <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-white/5" />
        <div className="absolute -bottom-4 -left-6 w-16 h-16 rounded-full bg-white/5" />
        <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center border"
          style={{ background: `${plan.accent}22`, borderColor: `${plan.accent}44` }}>
          <Icon className="w-7 h-7" style={{ color: plan.accent }} />
        </div>
        <h3 className="text-xl font-black text-white mb-1">{plan.name}</h3>
        <p className="text-white/40 text-xs mb-5">{plan.subtitle}</p>

        {plan.price === "custom" ? (
          <div className="mb-2">
            <span className="text-3xl font-black text-white">تسعير مخصص</span>
            <p className="text-white/40 text-xs mt-1">بناءً على حجم المؤسسة</p>
          </div>
        ) : (
          <div className="mb-1">
            <div className="flex items-end justify-center gap-1">
              <span className="text-4xl font-black text-white">${plan.price.toLocaleString()}</span>
            </div>
            <p className="text-white/40 text-xs mt-1">{plan.pricePeriod}</p>
            {plan.priceNote && <p className="text-[10px] mt-1" style={{ color: plan.accent }}>{plan.priceNote}</p>}
          </div>
        )}
      </div>

      {/* Features */}
      <div className="flex-1 px-7 py-6 space-y-3">
        <p className="text-slate-500 text-xs mb-4 leading-relaxed">{plan.description}</p>
        {plan.features.map((f, i) => (
          <div key={i} className="flex items-center gap-3">
            {f.included ? (
              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: `${plan.accent}18` }}>
                <CheckCircle className="w-3.5 h-3.5" style={{ color: plan.accent }} />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 bg-slate-100">
                <XCircle className="w-3.5 h-3.5 text-slate-300" />
              </div>
            )}
            <span className={`text-sm ${f.included ? "text-slate-700 font-medium" : "text-slate-350 line-through"}`}>{f.text}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="px-7 pb-7">
        <button
          onClick={() => plan.ctaLink ? setLocation(plan.ctaLink) : setLocation("/packages")}
          className="w-full py-3.5 rounded-2xl text-sm font-black transition-all active:scale-[.98] flex items-center justify-center gap-2 shadow-lg text-white"
          style={{ background: `linear-gradient(135deg, ${plan.accent}, ${plan.accent}cc)` }}
        >
          {plan.cta}
          <ArrowLeft className="w-4 h-4" />
        </button>
        {plan.price !== "custom" && (
          <p className="text-center text-slate-400 text-[10px] mt-2.5">ضمان استرجاع الأموال خلال 7 أيام</p>
        )}
      </div>
    </div>
  );
}

function SegmentSection({
  title, subtitle, icon: Icon, plans, accent, bg
}: {
  title: string; subtitle: string; icon: any;
  plans: Plan[]; accent: string; bg: string;
}) {
  return (
    <div className={`rounded-3xl ${bg} p-8 sm:p-10 border`} style={{ borderColor: accent + "20" }}>
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: accent + "18" }}>
          <Icon className="w-5 h-5" style={{ color: accent }} />
        </div>
        <div>
          <h3 className="text-lg font-black" style={{ color: "#0B2447" }}>{title}</h3>
          <p className="text-slate-500 text-xs">{subtitle}</p>
        </div>
      </div>
      <div className="h-px mb-8 mt-4" style={{ background: accent + "25" }} />
      <div className={`grid gap-6 ${plans.length === 1 ? "grid-cols-1 max-w-sm" : "grid-cols-1 sm:grid-cols-2"}`}>
        {plans.map(plan => <PlanCard key={plan.id} plan={plan} />)}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════════════ */
export default function PackagesPage() {
  return (
    <div className="min-h-screen bg-[#F0F4FA]" dir="rtl">
      <Navbar />

      {/* ══ HERO ═══════════════════════════════════════════════ */}
      <div className="relative overflow-hidden" style={{ background: "linear-gradient(155deg,#040c1e 0%,#0B2447 55%,#0d2f5e 100%)" }}>
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10" style={{ background: "radial-gradient(circle,#19A7CE,transparent)" }} />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full opacity-10" style={{ background: "radial-gradient(circle,#F5A623,transparent)" }} />

        <div className="relative max-w-5xl mx-auto px-4 py-24 sm:py-32 text-center">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold mb-8"
            style={{ background: "rgba(25,167,206,0.12)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.25)" }}>
            <Crown className="w-4 h-4 text-[#F5A623]" />
            خطط العضوية المهنية
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
            حلول مصممة لكل
            <span className="block" style={{ backgroundImage: "linear-gradient(90deg,#19A7CE,#67e8f9)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              قطاع صحي
            </span>
          </h1>

          {/* 30% tagline impact box */}
          <div className="max-w-2xl mx-auto mb-10 rounded-2xl p-5 text-right"
            style={{ background: "rgba(245,166,35,0.1)", border: "1px solid rgba(245,166,35,0.25)" }}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(245,166,35,0.2)" }}>
                <TrendingUp className="w-5 h-5 text-[#F5A623]" />
              </div>
              <div>
                <p className="text-white font-black text-base leading-snug mb-1">
                  WACML تقلل مخاطر الأخطاء الطبية بنسبة <span className="text-[#F5A623] text-xl">٣٠٪</span> قابلة للقياس
                </p>
                <p className="text-white/55 text-sm leading-relaxed">
                  من خلال تحليل بيانات المطالبات والتدريب المبني على المخاطر الفعلية.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {["معتمد دولياً", "آمن ١٠٠٪", "دعم ٢٤/٧", "ضمان ٧ أيام"].map((t, i) => (
              <span key={i} className="flex items-center gap-1.5 text-white/50 text-xs">
                <CheckCircle className="w-3.5 h-3.5 text-[#19A7CE]" /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/10">
          <div className="max-w-4xl mx-auto px-4 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
            {[
              { val: "٢٠٠٠+", label: "عضو نشط", icon: Users },
              { val: "٣٠٪", label: "تقليل مخاطر", icon: TrendingUp },
              { val: "٥٠٠+", label: "دورة معتمدة", icon: BookOpen },
              { val: "١٥+", label: "دولة مشاركة", icon: Building2 },
            ].map(({ val, label, icon: Icon }) => (
              <div key={label}>
                <Icon className="w-4 h-4 text-[#19A7CE] mx-auto mb-1" />
                <div className="text-2xl font-black text-white">{val}</div>
                <div className="text-white/40 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ PRICING SEGMENTS ════════════════════════════════════ */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-10">

        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 text-[#19A7CE] text-sm font-bold mb-3">
            <Sparkles className="w-4 h-4" /> خطط مصممة لاحتياجاتك
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#0B2447] mb-3">اختر القطاع المناسب لك</h2>
          <p className="text-slate-500 text-base max-w-xl mx-auto">جميع الخطط تشمل الوصول الفوري بعد التفعيل. الأسعار بالدولار الأمريكي سنوياً.</p>
        </div>

        {/* Individual */}
        <SegmentSection
          title="الأطباء والعيادات"
          subtitle="للممارسين الفرديين وعيادات الرعاية الأولية"
          icon={Stethoscope}
          plans={INDIVIDUAL_PLANS}
          accent="#19A7CE"
          bg="bg-gradient-to-br from-cyan-50/60 to-blue-50/40"
        />

        {/* Hospital */}
        <SegmentSection
          title="المستشفيات والمراكز الطبية"
          subtitle="حلول مؤسسية شاملة للمنشآت الصحية"
          icon={Building2}
          plans={HOSPITAL_PLANS}
          accent="#0B2447"
          bg="bg-gradient-to-br from-slate-50/80 to-blue-50/30"
        />

        {/* Insurance */}
        <div className="rounded-3xl bg-gradient-to-br from-amber-50/60 to-orange-50/40 p-8 sm:p-10 border border-amber-200/30">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "#F5A62318" }}>
              <Scale className="w-5 h-5 text-[#F5A623]" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#0B2447]">شركات التأمين</h3>
              <p className="text-slate-500 text-xs">حلول تحليلية متخصصة لقطاع التأمين الطبي</p>
            </div>
          </div>
          <div className="h-px mb-8 mt-4 bg-amber-200/40" />

          {/* Insurance features grid */}
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="space-y-4 mb-8">
                {[
                  { icon: BarChart3, title: "تحليل المطالبات", desc: "تحليل شامل لمطالبات الأخطاء الطبية حسب القسم والنوع والمنطقة." },
                  { icon: TrendingUp, title: "توقع الخسائر", desc: "نموذج تنبؤي لتوقع حجم الخسائر المستقبلية وأثرها على المحفظة." },
                  { icon: FileText, title: "تقارير المخاطر", desc: "تقارير دورية مخصصة تدعم قرارات الاكتتاب وإدارة الملفات." },
                  { icon: Activity, title: "بيانات التسعير", desc: "بيانات تسعير دقيقة مبنية على مؤشرات المخاطر الفعلية بالمنطقة." },
                ].map((f) => (
                  <div key={f.title} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-amber-100">
                      <f.icon className="w-4 h-4 text-amber-700" />
                    </div>
                    <div>
                      <p className="font-bold text-[#0B2447] text-sm">{f.title}</p>
                      <p className="text-slate-500 text-xs leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <a href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-white text-sm shadow-lg transition-all hover:opacity-90"
                style={{ background: "linear-gradient(135deg,#F5A623,#f97316)" }}>
                <Phone className="w-4 h-4" />
                تواصل مع فريق الشراكات
                <ArrowLeft className="w-4 h-4" />
              </a>
            </div>

            {/* Report teaser */}
            <div className="bg-white rounded-2xl border border-amber-200/50 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-[#F5A623]" />
                <span className="font-black text-[#0B2447] text-sm">تقرير سنوي حصري</span>
              </div>
              <h4 className="text-[#0B2447] font-black text-base leading-snug mb-2">
                تقرير مخاطر المسؤولية الطبية<br />في غرب آسيا 2026
              </h4>
              <p className="text-slate-500 text-xs leading-relaxed mb-5">
                تحليل شامل لاتجاهات المطالبات الطبية، أنواع الأخطاء، الأقسام الأعلى خطورة، وتوقعات السوق للأطراف ذات الصلة.
              </p>
              <div className="space-y-2 mb-5">
                {["إحصاءات المطالبات 2025", "خريطة مخاطر الأقسام", "توقعات Q1–Q4 2026", "توصيات للتسعير"].map(t => (
                  <div key={t} className="flex items-center gap-2 text-xs">
                    <CheckCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                    <span className="text-slate-600">{t}</span>
                  </div>
                ))}
              </div>
              <a href="/annual-report"
                className="flex items-center gap-2 text-xs font-bold text-amber-700 hover:text-amber-800 transition-colors">
                <span>معاينة التقرير</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* ══ COMPARISON ══════════════════════════════════════════ */}
        <div className="mt-6 overflow-x-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-black text-[#0B2447]">مقارنة الخطط دفعة واحدة</h2>
          </div>
          <table className="w-full text-sm bg-white rounded-2xl shadow-sm overflow-hidden">
            <thead>
              <tr style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                <th className="text-right py-4 px-5 text-white/60 font-medium">الميزة</th>
                <th className="text-center py-4 px-4 text-white font-bold">طبيب<br /><span className="text-white/60 font-normal text-xs">$300</span></th>
                <th className="text-center py-4 px-4 text-white font-bold">عيادة<br /><span className="text-white/60 font-normal text-xs">$600</span></th>
                <th className="text-center py-4 px-4 text-white font-bold">مستشفى صغيرة<br /><span className="text-white/60 font-normal text-xs">$1,000</span></th>
                <th className="text-center py-4 px-4 text-white font-bold">مستشفى كبيرة<br /><span className="text-white/60 font-normal text-xs">$2,000+</span></th>
                <th className="text-center py-4 px-4 text-white font-bold">تأمين<br /><span className="text-white/60 font-normal text-xs">مخصص</span></th>
              </tr>
            </thead>
            <tbody>
              {[
                ["دورات CME معتمدة", true, true, true, true, true],
                ["شهادات إلكترونية", true, true, true, true, false],
                ["عدد الحسابات", "1", "5", "∞", "∞", "∞"],
                ["تقرير مخاطر", false, "ربع سنوي", "سنوي", "شهري", "مخصص"],
                ["Dashboard تحليلي", false, "أساسي", "متقدم", "متكامل", "متكامل"],
                ["تدريب الموظفين", false, false, "4 ورش", "غير محدود", "مخصص"],
                ["توقع الخسائر", false, false, false, false, true],
                ["بيانات التسعير", false, false, false, false, true],
              ].map((row, ri) => (
                <tr key={ri} className={`border-b border-slate-50 ${ri % 2 === 0 ? "" : "bg-slate-50/50"}`}>
                  <td className="py-3.5 px-5 font-medium text-slate-700">{row[0]}</td>
                  {row.slice(1).map((cell, ci) => (
                    <td key={ci} className="py-3.5 px-4 text-center">
                      {typeof cell === "boolean" ? (
                        cell
                          ? <CheckCircle className="w-4 h-4 text-emerald-500 mx-auto" />
                          : <XCircle className="w-4 h-4 text-slate-200 mx-auto" />
                      ) : (
                        <span className="text-slate-600 text-xs font-medium">{cell}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ══ FAQ ════════════════════════════════════════════════ */}
        <div className="mt-20 max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 text-[#19A7CE] text-sm font-bold mb-3">
              <Shield className="w-4 h-4" /> الأسئلة الشائعة
            </div>
            <h2 className="text-3xl font-black text-[#0B2447]">هل لديك أسئلة؟</h2>
          </div>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, i) => <FaqItem key={i} q={item.q} a={item.a} />)}
          </div>
        </div>

        {/* ══ CTA BAND ═══════════════════════════════════════════ */}
        <div className="mt-20 rounded-3xl overflow-hidden relative"
          style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
          <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
          <div className="relative px-8 py-14 sm:py-20 text-center">
            <Award className="w-12 h-12 text-white/30 mx-auto mb-4" />
            <h3 className="text-3xl font-black text-white mb-3">لا تزال غير متأكد؟</h3>
            <p className="text-white/60 text-base max-w-lg mx-auto mb-8">
              تواصل مع فريقنا لمعرفة أي خطة تناسب احتياجاتك بالضبط. نقدم استشارة مجانية لكل عميل.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/contact"
                className="flex items-center gap-2 px-8 py-4 rounded-2xl font-black text-[#0B2447] bg-white hover:bg-white/90 transition-all shadow-xl">
                <Phone className="w-5 h-5" />
                استشارة مجانية
              </a>
              <a href="/annual-report"
                className="flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white/70 hover:text-white transition-all border border-white/20">
                <FileText className="w-5 h-5" />
                تقرير المخاطر 2026
              </a>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
