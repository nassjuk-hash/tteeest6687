import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  CheckCircle, XCircle, Loader2, Shield, Award, HeartPulse,
  Sparkles, Star, Zap, Crown, ChevronDown, ChevronUp, Users,
  BookOpen, Clock, BadgeCheck, Building2,
  ArrowLeft, GraduationCap, FileText, Stethoscope,
} from "lucide-react";
import { usePlatformSettings } from "@/contexts/SettingsContext";

interface PackageFeature {
  text: string;
  included: boolean;
}

interface PublicPackage {
  id: number;
  name: string;
  sessions: number;
  price: number;
  originalPrice: number | null;
  sessionDuration: string;
  validityDays: number;
  description: string | null;
  features: PackageFeature[];
  sortOrder: number;
}

/* ── FAQ data ────────────────────────────────────────────────── */
const FAQ_ITEMS = [
  {
    q: "كيف يتم تفعيل العضوية بعد الدفع؟",
    a: "بعد إتمام الدفع عبر التحويل البنكي ورفع إيصال الدفع، يقوم فريقنا بمراجعة وتفعيل عضويتك خلال 24 ساعة عمل.",
  },
  {
    q: "هل يمكنني الترقية من خطة إلى أخرى؟",
    a: "نعم، يمكنك الترقية في أي وقت. سيتم احتساب الفارق في السعر بشكل تناسبي بناءً على المدة المتبقية من عضويتك الحالية.",
  },
  {
    q: "ما هي ساعات CME المعتمدة التي سأحصل عليها؟",
    a: "عدد الساعات يعتمد على الخطة والدورات التي تكملها. كل دورة معتمدة تمنحك عدداً محدداً من ساعات التعليم الطبي المستمر.",
  },
  {
    q: "هل الشهادات معترف بها دولياً؟",
    a: "نعم، شهاداتنا معتمدة ومعترف بها من قِبل الهيئات الطبية الدولية. يمكن إضافتها مباشرةً إلى ملفك المهني.",
  },
  {
    q: "ماذا يحدث عند انتهاء صلاحية العضوية؟",
    a: "ستحتفظ بحق الوصول للمحتوى الذي أكملته مسبقاً، لكن لن تتمكن من الالتحاق بدورات جديدة. يمكنك التجديد في أي وقت.",
  },
];

/* ── Trust Stats ─────────────────────────────────────────────── */
const TRUST_STATS = [
  { value: "٢٠٠٠+", label: "عضو نشط", icon: Users },
  { value: "٩٨٪", label: "معدل الرضا", icon: Star },
  { value: "٥٠٠+", label: "دورة معتمدة", icon: BookOpen },
  { value: "١٥+", label: "دولة", icon: Building2 },
];

/* ── Benefits ────────────────────────────────────────────────── */
const BENEFITS = [
  {
    icon: GraduationCap,
    title: "ساعات CME معتمدة",
    desc: "احصل على ساعات تعليم طبي مستمر معتمدة دولياً تُضاف لسجلك المهني.",
    color: "#19A7CE",
    bg: "from-[#19A7CE]/10 to-cyan-50",
  },
  {
    icon: BadgeCheck,
    title: "شهادات إلكترونية موثوقة",
    desc: "شهادات رقمية موثقة بتقنية متطورة، مقبولة من الهيئات الطبية الدولية.",
    color: "#F5A623",
    bg: "from-[#F5A623]/10 to-amber-50",
  },
  {
    icon: Shield,
    title: "محتوى قانوني متخصص",
    desc: "مكتبة شاملة في المسؤولية الطبية والجانب القانوني للممارسة الطبية.",
    color: "#0B2447",
    bg: "from-[#0B2447]/10 to-slate-50",
  },
  {
    icon: Stethoscope,
    title: "خبراء متخصصون",
    desc: "تعلّم من نخبة أطباء وقانونيين متخصصين في المسؤولية الطبية بغرب آسيا.",
    color: "#059669",
    bg: "from-emerald-50 to-teal-50",
  },
  {
    icon: FileText,
    title: "مكتبة بحثية متكاملة",
    desc: "وصول كامل لقاعدة بيانات الدراسات والقضايا والأبحاث القانونية الطبية.",
    color: "#7c3aed",
    bg: "from-violet-50 to-purple-50",
  },
  {
    icon: HeartPulse,
    title: "دعم متواصل",
    desc: "فريق متخصص يدعمك طوال فترة عضويتك ويجيب على استفساراتك.",
    color: "#dc2626",
    bg: "from-red-50 to-rose-50",
  },
];

/* ── FAQ Item ─────────────────────────────────────────────────── */
function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`rounded-2xl border transition-all duration-300 overflow-hidden ${open ? "border-[#19A7CE]/40 shadow-md shadow-[#19A7CE]/10" : "border-slate-100 hover:border-slate-200"}`}
      style={{ background: open ? "linear-gradient(135deg,rgba(25,167,206,0.04),white)" : "white" }}
    >
      <button
        className="w-full flex items-center justify-between gap-4 px-6 py-5 text-right"
        onClick={() => setOpen(v => !v)}
      >
        <span className="font-bold text-[#0B2447] text-sm sm:text-base">{q}</span>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${open ? "bg-[#19A7CE] rotate-0" : "bg-slate-100"}`}>
          {open
            ? <ChevronUp className="w-4 h-4 text-white" />
            : <ChevronDown className="w-4 h-4 text-slate-500" />}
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

/* ── Package Card ─────────────────────────────────────────────── */
function PackageCard({ pkg, rank }: { pkg: PublicPackage; rank: number }) {
  const { currencySymbol } = usePlatformSettings();
  const [, setLocation] = useLocation();
  const isPopular = rank === 1;
  const isFeatured = rank === 2;

  const discount = pkg.originalPrice && pkg.originalPrice > pkg.price
    ? Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)
    : null;

  return (
    <div className={`relative flex flex-col rounded-3xl overflow-hidden transition-all duration-300 hover:-translate-y-1 ${
      isPopular
        ? "shadow-2xl shadow-[#0B2447]/20 ring-2 ring-[#19A7CE]"
        : "shadow-lg hover:shadow-xl border border-slate-100"
    }`}>
      {/* Popular badge */}
      {isPopular && (
        <div className="absolute top-0 inset-x-0 text-center py-2 text-xs font-black tracking-widest text-white"
          style={{ background: "linear-gradient(90deg,#0B2447,#19A7CE)" }}>
          <Sparkles className="w-3 h-3 inline ml-1" />الأكثر شيوعاً
        </div>
      )}

      {/* Header */}
      <div className={`pt-${isPopular ? "10" : "8"} pb-6 px-8 text-center relative overflow-hidden`}
        style={{
          background: isPopular
            ? "linear-gradient(155deg,#060e24,#0B2447,#0d3057)"
            : isFeatured
            ? "linear-gradient(155deg,#0d3057,#1a4070)"
            : "linear-gradient(155deg,#1a263e,#0d2040)",
        }}>
        {/* Decorative circles */}
        <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-white/5" />
        <div className="absolute -bottom-4 -left-6 w-16 h-16 rounded-full bg-white/5" />

        {/* Icon */}
        <div className={`w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center ${
          isPopular ? "bg-[#19A7CE]/20 border border-[#19A7CE]/30" : "bg-white/10 border border-white/10"
        }`}>
          {isPopular ? <Crown className="w-7 h-7 text-[#19A7CE]" /> :
           isFeatured ? <Zap className="w-7 h-7 text-[#F5A623]" /> :
           <Shield className="w-7 h-7 text-white/60" />}
        </div>

        <h3 className="text-xl font-black text-white mb-2">{pkg.name}</h3>
        {pkg.description && <p className="text-white/50 text-xs mb-4 leading-relaxed">{pkg.description}</p>}

        {/* Price */}
        <div className="flex items-end justify-center gap-1 mb-1">
          {pkg.originalPrice && (
            <span className="text-white/30 text-sm line-through mb-2 ml-1">
              {pkg.originalPrice.toLocaleString("ar-SA")}
            </span>
          )}
          <span className="text-5xl font-black text-white">{pkg.price.toLocaleString("ar-SA")}</span>
          <span className="text-white/50 text-sm mb-2">{currencySymbol}</span>
        </div>

        {discount && (
          <span className="inline-block text-[10px] font-black bg-[#F5A623] text-white px-3 py-1 rounded-full mb-2">
            وفّر {discount}٪
          </span>
        )}

        <div className="text-white/40 text-xs">
          {pkg.validityDays > 0 ? `صالحة ${pkg.validityDays} يوم` : "عضوية دائمة"}
        </div>
      </div>

      {/* Sessions strip */}
      <div
        className="flex items-center justify-center gap-6 py-3 px-6 text-xs font-bold border-b"
        style={{
          background: isPopular ? "rgba(25,167,206,0.08)" : "rgba(11,36,71,0.04)",
          borderColor: isPopular ? "rgba(25,167,206,0.15)" : "rgba(11,36,71,0.08)",
          color: isPopular ? "#0B2447" : "#475569",
        }}
      >
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" style={{ color: isPopular ? "#19A7CE" : "#94a3b8" }} />
          {pkg.sessions === 0 ? "غير محدود" :
           pkg.sessions === 1 ? "جلسة واحدة" :
           pkg.sessions === 2 ? "جلستان" : `${pkg.sessions} جلسات`}
        </span>
        {pkg.sessionDuration && (
          <span className="flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5" style={{ color: isPopular ? "#19A7CE" : "#94a3b8" }} />
            {pkg.sessionDuration} دقيقة/جلسة
          </span>
        )}
      </div>

      {/* Features */}
      <div className="flex-1 px-8 py-6 space-y-3 bg-white">
        {pkg.features.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-4">جميع المزايا الأساسية مشمولة</p>
        ) : (
          pkg.features.map((f, i) => (
            <div key={i} className="flex items-center gap-3">
              {f.included ? (
                <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: isPopular ? "rgba(25,167,206,0.1)" : "rgba(5,150,105,0.1)" }}>
                  <CheckCircle className="w-3.5 h-3.5" style={{ color: isPopular ? "#19A7CE" : "#059669" }} />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 bg-slate-100">
                  <XCircle className="w-3.5 h-3.5 text-slate-300" />
                </div>
              )}
              <span className={`text-sm ${f.included ? "text-slate-700 font-medium" : "text-slate-350 line-through"}`}>{f.text}</span>
            </div>
          ))
        )}
      </div>

      {/* CTA */}
      <div className="px-8 pb-8 bg-white">
        <button
          onClick={() => setLocation(`/packages/${pkg.id}/checkout`)}
          className="w-full py-4 rounded-2xl text-base font-black transition-all active:scale-[.98] flex items-center justify-center gap-2 shadow-lg"
          style={{
            background: isPopular
              ? "linear-gradient(135deg,#0B2447,#19A7CE)"
              : isFeatured
              ? "linear-gradient(135deg,#0d3057,#1a5080)"
              : "#0B2447",
            color: "white",
            boxShadow: isPopular ? "0 8px 24px rgba(25,167,206,0.35)" : "0 4px 12px rgba(11,36,71,0.2)",
          }}
        >
          {isPopular ? <Crown className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
          اشترك الآن
          <ArrowLeft className="w-4 h-4" />
        </button>
        <p className="text-center text-slate-400 text-[10px] mt-3">
          ضمان استرجاع الأموال خلال 7 أيام
        </p>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════════════ */
export default function PackagesPage() {
  const [packages, setPackages] = useState<PublicPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public/packages")
      .then(r => r.json())
      .then((data: PublicPackage[]) => {
        setPackages(Array.isArray(data) ? data.sort((a, b) => a.sortOrder - b.sortOrder) : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F0F4FA]" dir="rtl">
      <Navbar />

      {/* ══ HERO ═══════════════════════════════════════════════ */}
      <div className="relative overflow-hidden" style={{ background: "linear-gradient(155deg,#040c1e 0%,#0B2447 55%,#0d2f5e 100%)" }}>
        {/* Grid dot pattern */}
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />

        {/* Glow blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10" style={{ background: "radial-gradient(circle,#19A7CE,transparent)" }} />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full opacity-10" style={{ background: "radial-gradient(circle,#F5A623,transparent)" }} />

        <div className="relative max-w-5xl mx-auto px-4 py-24 sm:py-32 text-center">
          {/* Pill badge */}
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold mb-8"
            style={{ background: "rgba(25,167,206,0.12)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.25)" }}>
            <Crown className="w-4 h-4 text-[#F5A623]" />
            خطط العضوية المهنية
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
            استثمر في
            <span className="block" style={{ backgroundImage: "linear-gradient(90deg,#19A7CE,#67e8f9)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              مسيرتك الطبية
            </span>
          </h1>

          <p className="text-white/55 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            خطط عضوية مرنة مصممة للأطباء والمستشفيات وشركات التأمين — وصول لبرامج CME المعتمدة، المكتبة القانونية الطبية، وورش العمل التفاعلية.
          </p>

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            {["معتمد دولياً", "آمن 100%", "دعم 24/7", "ضمان 7 أيام"].map((t, i) => (
              <span key={i} className="flex items-center gap-1.5 text-white/50 text-xs">
                <CheckCircle className="w-3.5 h-3.5 text-[#19A7CE]" /> {t}
              </span>
            ))}
          </div>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/10">
          <div className="max-w-4xl mx-auto px-4 py-6 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {TRUST_STATS.map(({ value, label, icon: Icon }, i) => (
              <div key={i} className="text-center">
                <div className="flex justify-center mb-1">
                  <Icon className="w-4 h-4 text-[#19A7CE]" />
                </div>
                <div className="text-2xl font-black text-white">{value}</div>
                <div className="text-white/40 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ══ PACKAGES ═══════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <Loader2 className="w-10 h-10 animate-spin text-[#19A7CE]" />
            <p className="text-slate-400 text-sm">جاري تحميل الخطط...</p>
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-10 h-10 text-slate-300" />
            </div>
            <p className="text-slate-400 text-lg">لا توجد خطط عضوية متاحة حالياً</p>
          </div>
        ) : (
          <>
            <div className="text-center mb-14">
              <h2 className="text-3xl sm:text-4xl font-black text-[#0B2447] mb-3">اختر الخطة المناسبة لك</h2>
              <p className="text-slate-500 text-base max-w-xl mx-auto">جميع الخطط تشمل وصولاً فورياً للمحتوى بمجرد التفعيل. لا توجد رسوم خفية.</p>
            </div>

            <div className={`grid gap-8 ${
              packages.length === 1 ? "grid-cols-1 max-w-sm mx-auto" :
              packages.length === 2 ? "grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto" :
              packages.length === 3 ? "grid-cols-1 sm:grid-cols-3 items-start" :
              "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-start"
            }`}>
              {packages.map((pkg, i) => (
                <div key={pkg.id} className={packages.length === 3 && i === 1 ? "sm:-mt-6" : ""}>
                  <PackageCard pkg={pkg} rank={i} />
                </div>
              ))}
            </div>
          </>
        )}

        {/* ══ BENEFITS ═══════════════════════════════════════════ */}
        <div className="mt-28">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 text-[#19A7CE] text-sm font-bold mb-3">
              <Sparkles className="w-4 h-4" /> مزايا العضوية
            </div>
            <h2 className="text-3xl font-black text-[#0B2447]">كل ما تحتاجه في مكان واحد</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {BENEFITS.map(({ icon: Icon, title, desc, color, bg }, i) => (
              <div key={i} className={`bg-gradient-to-br ${bg} rounded-2xl p-6 border`} style={{ borderColor: color + "18" }}>
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4" style={{ background: color + "18" }}>
                  <Icon className="w-6 h-6" style={{ color }} />
                </div>
                <h4 className="font-black text-[#0B2447] mb-2">{title}</h4>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ══ FAQ ════════════════════════════════════════════════ */}
        <div className="mt-28 max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 text-[#19A7CE] text-sm font-bold mb-3">
              <Shield className="w-4 h-4" /> الأسئلة الشائعة
            </div>
            <h2 className="text-3xl font-black text-[#0B2447]">هل لديك أسئلة؟</h2>
          </div>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, i) => (
              <FaqItem key={i} q={item.q} a={item.a} />
            ))}
          </div>
        </div>

        {/* ══ CTA BAND ═══════════════════════════════════════════ */}
        <div className="mt-24 rounded-3xl overflow-hidden relative"
          style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
          <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
          <div className="relative px-8 py-14 sm:py-20 text-center">
            <Award className="w-12 h-12 text-white/40 mx-auto mb-4" />
            <h3 className="text-3xl font-black text-white mb-3">ابدأ تجربتك المجانية اليوم</h3>
            <p className="text-white/60 text-base max-w-lg mx-auto mb-8">
              انضم لأكثر من ٢٠٠٠ طبيب ومتخصص طبي يثقون في منصة WACML لتطوير مسيرتهم المهنية.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {packages.length > 0 && (
                <a
                  href={`#`}
                  onClick={(e) => { e.preventDefault(); document.querySelector("section")?.scrollIntoView({ behavior: "smooth" }); }}
                  className="flex items-center gap-2 px-8 py-4 rounded-2xl font-black text-white border-2 border-white/30 hover:bg-white/10 transition-all"
                >
                  <Star className="w-5 h-5" />
                  اختر خطتك
                </a>
              )}
              <a href="/contact" className="flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white/60 hover:text-white transition-all">
                تواصل مع فريق المبيعات
                <ArrowLeft className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
