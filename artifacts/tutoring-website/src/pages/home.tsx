import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import {
  Search, Users, Star, ChevronLeft, ChevronRight, CheckCircle,
  Shield, Clock, Award, HeartPulse, BookOpen, Quote, ArrowLeft,
  GraduationCap, CalendarCheck, UserPlus, Microscope, Brain,
  Stethoscope, Activity, BarChart3, FileText, Globe, Zap,
  Building2, ChevronDown, TrendingUp
} from "lucide-react";
import { useGetPublicStats, useGetTopTutors } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TutorCard } from "@/components/TutorCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StarRating } from "@/components/StarRating";

/* ── Medical Specialties ───────────────────────────────────────────────── */
const SPECIALTIES = [
  { name: "الجراحة العامة", icon: "🏥", color: "from-blue-600 to-blue-700" },
  { name: "الطب الداخلي", icon: "🩺", color: "from-cyan-600 to-cyan-700" },
  { name: "طب الطوارئ", icon: "🚑", color: "from-red-600 to-red-700" },
  { name: "طب الأطفال", icon: "👶", color: "from-green-600 to-green-700" },
  { name: "طب النساء والتوليد", icon: "🌸", color: "from-pink-600 to-pink-700" },
  { name: "الأمراض النفسية", icon: "🧠", color: "from-purple-600 to-purple-700" },
  { name: "أمراض القلب", icon: "❤️", color: "from-rose-600 to-rose-700" },
  { name: "إدارة المستشفيات", icon: "🏢", color: "from-indigo-600 to-indigo-700" },
];

/* ── Services ───────────────────────────────────────────────────────────── */
const SERVICES = [
  {
    icon: GraduationCap,
    title: "دورات التعليم الطبي المستمر (CME)",
    desc: "برامج CME معتمدة دولياً تمنح ساعات تعليمية معتمدة للمهنيين الطبيين لتجديد تراخيصهم وتطوير مهاراتهم.",
    color: "from-blue-600 to-cyan-600",
    badge: "CME معتمد",
  },
  {
    icon: Shield,
    title: "ورش إدارة المخاطر الطبية",
    desc: "ورش عمل تفاعلية متخصصة في تحديد وتقييم وإدارة المخاطر الطبية لحماية المؤسسات الصحية والممارسين.",
    color: "from-[#0B2447] to-blue-800",
    badge: "تفاعلي",
  },
  {
    icon: Activity,
    title: "ندوات المسؤولية الطبية",
    desc: "ندوات متخصصة حول المسؤولية المهنية، التأمين الطبي، وأفضل الممارسات القانونية في القطاع الصحي.",
    color: "from-teal-600 to-cyan-700",
    badge: "قانوني طبي",
  },
  {
    icon: Globe,
    title: "الوحدات التعليمية الإلكترونية",
    desc: "محتوى تعليمي رقمي متعدد اللغات (عربي، إنجليزي، تركي) يمكن الوصول إليه في أي وقت ومن أي مكان.",
    color: "from-indigo-600 to-purple-700",
    badge: "متعدد اللغات",
  },
  {
    icon: Brain,
    title: "تقييم المخاطر بالذكاء الاصطناعي",
    desc: "نظام ذكاء اصطناعي متقدم لتحليل وتقييم المخاطر الطبية وتقديم توصيات دقيقة لتحسين جودة الرعاية.",
    color: "from-violet-600 to-purple-700",
    badge: "AI متقدم",
  },
  {
    icon: FileText,
    title: "مكتبة الأبحاث والدراسات",
    desc: "مستودع شامل للأبحاث العلمية والتقارير المتعلقة بالمسؤولية الطبية والأخطاء الطبية وإدارة المطالبات.",
    color: "from-orange-500 to-amber-600",
    badge: "أبحاث علمية",
  },
];

/* ── Target Audiences ───────────────────────────────────────────────────── */
const AUDIENCES = [
  {
    icon: Stethoscope,
    title: "المهنيون الطبيون",
    desc: "أطباء، ممرضون، صيادلة يسعون للحصول على ساعات CME معتمدة وتطوير مهاراتهم المهنية",
    color: "#0B2447",
  },
  {
    icon: Building2,
    title: "المستشفيات والمؤسسات",
    desc: "مؤسسات صحية تبحث عن أدوات متقدمة لإدارة المخاطر وتحسين جودة الرعاية الصحية",
    color: "#19A7CE",
  },
  {
    icon: Shield,
    title: "شركات التأمين",
    desc: "شركات التأمين الطبي لتقييم المطالبات وتحليل المخاطر وتطوير وثائق التأمين",
    color: "#F5A623",
  },
];

/* ── Fallback Testimonials ──────────────────────────────────────────────── */
const FALLBACK_TESTIMONIALS = [
  {
    id: -1,
    reviewerName: "د. أحمد المنصور",
    reviewerTitle: "جراح عام – مستشفى الأمل",
    rating: 5,
    content: "منصة WACML أعادت تشكيل فهمي لإدارة المخاطر الطبية. البرامج معتمدة ومنظمة بشكل احترافي يليق بمعايير الجودة الدولية.",
    mediaUrl: "",
  },
  {
    id: -2,
    reviewerName: "د. سارة الكندي",
    reviewerTitle: "طبيبة داخلية – مجمع الصحة",
    rating: 5,
    content: "حصلت على 30 ساعة CME معتمدة خلال شهر واحد. المحتوى باللغة العربية ممتاز ويناسب واقعنا المحلي في منطقة الخليج.",
    mediaUrl: "",
  },
  {
    id: -3,
    reviewerName: "م. خالد العتيبي",
    reviewerTitle: "مدير إدارة المخاطر – شركة تكافل",
    rating: 5,
    content: "نظام الذكاء الاصطناعي لتقييم المطالبات وفر علينا وقتاً وجهداً كبيراً. التحليلات دقيقة وتساعد في اتخاذ قرارات سليمة.",
    mediaUrl: "",
  },
  {
    id: -4,
    reviewerName: "د. نورة السبيعي",
    reviewerTitle: "رئيسة قسم التمريض",
    rating: 5,
    content: "ورش العمل التفاعلية استثنائية. فريق العمل متخصص ومحترف، والمحتوى يعكس أحدث المعايير الدولية للمسؤولية الطبية.",
    mediaUrl: "",
  },
];

/* ── Avatar colors ──────────────────────────────────────────────────────── */
const AVATAR_COLORS = [
  "linear-gradient(135deg,#0B2447,#19A7CE)",
  "linear-gradient(135deg,#1e40af,#0891b2)",
  "linear-gradient(135deg,#0f766e,#0891b2)",
  "linear-gradient(135deg,#6d28d9,#2563eb)",
  "linear-gradient(135deg,#b45309,#d97706)",
];

/* ── Testimonials Slider ────────────────────────────────────────────────── */
function TestimonialsSlider() {
  const [items, setItems] = useState(FALLBACK_TESTIMONIALS as any[]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetch("/api/testimonials?visible=true&type=text")
      .then(r => r.json())
      .then(d => { if (d.testimonials?.length) setItems(d.testimonials); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const total = items.length;
  const prev = useCallback(() => setIdx(i => (i - 1 + total) % total), [total]);
  const next = useCallback(() => setIdx(i => (i + 1) % total), [total]);

  useEffect(() => {
    timerRef.current = setInterval(next, 5000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [next]);

  const pauseTimer = () => { if (timerRef.current) clearInterval(timerRef.current); };
  const resumeTimer = () => { timerRef.current = setInterval(next, 5000); };

  const visible = [
    items[(idx - 1 + total) % total],
    items[idx],
    items[(idx + 1) % total],
  ];

  return (
    <section id="testimonials" className="py-24 relative overflow-hidden" style={{ background: "linear-gradient(160deg, #060e24 0%, #0B2447 50%, #060e24 100%)" }}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] rounded-full opacity-[0.06]" style={{ background: "radial-gradient(circle,#19A7CE,transparent 70%)" }} />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full opacity-[0.05]" style={{ background: "radial-gradient(circle,#F5A623,transparent 70%)" }} />
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "radial-gradient(circle,white 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center mb-16">
          <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold mb-5"
            style={{ background: "rgba(25,167,206,0.12)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.25)" }}>
            <Star className="w-3.5 h-3.5 fill-current" />
            آراء حقيقية
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
            ماذا يقول{" "}
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg,#19A7CE,#F5A623)" }}>
              أعضاؤنا؟
            </span>
          </h2>
          <p className="text-slate-400 text-lg max-w-md mx-auto">
            آراء حقيقية من أطباء ومهنيين طبيين يثقون في منصة WACML
          </p>
        </div>

        {/* Cards */}
        <div
          className="flex items-stretch justify-center gap-5 mb-10"
          onMouseEnter={pauseTimer}
          onMouseLeave={resumeTimer}
        >
          {visible.map((item, i) => {
            const isCurrent = i === 1;
            const initial = item?.reviewerName?.charAt(0) ?? "؟";
            const avatarBg = AVATAR_COLORS[Math.abs(item?.id ?? 0) % AVATAR_COLORS.length];
            return (
              <div
                key={`${item?.id}-${i}`}
                className={`transition-all duration-500 flex-1 max-w-sm ${
                  isCurrent
                    ? "opacity-100 scale-100 z-10"
                    : "opacity-45 scale-95 hidden md:flex"
                }`}
              >
                <div
                  className="rounded-3xl p-6 flex flex-col h-full"
                  style={{
                    background: isCurrent
                      ? "linear-gradient(135deg, rgba(25,167,206,0.12), rgba(11,36,71,0.8))"
                      : "rgba(255,255,255,0.04)",
                    border: isCurrent ? "1px solid rgba(25,167,206,0.3)" : "1px solid rgba(255,255,255,0.07)",
                  }}
                >
                  <Quote className="w-8 h-8 mb-4 opacity-40" style={{ color: "#19A7CE" }} />
                  <div className="flex mb-3">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star key={s} className={`w-4 h-4 ${s < (item?.rating ?? 0) ? "fill-amber-400 text-amber-400" : "text-white/20"}`} />
                    ))}
                  </div>
                  <p className="text-white/80 text-sm leading-relaxed flex-1 mb-5">
                    "{item?.content}"
                  </p>
                  <div className="flex items-center gap-3 mt-auto">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0" style={{ background: avatarBg }}>
                      {initial}
                    </div>
                    <div>
                      <p className="text-white font-bold text-sm">{item?.reviewerName}</p>
                      <p className="text-white/45 text-xs">{item?.reviewerTitle}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <button onClick={prev} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            {items.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)}
                className={`rounded-full transition-all duration-300 ${i === idx ? "w-6 h-2" : "w-2 h-2"}`}
                style={{ background: i === idx ? "#19A7CE" : "rgba(255,255,255,0.25)" }}
              />
            ))}
          </div>
          <button onClick={next} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── Counter animation ──────────────────────────────────────────────────── */
function AnimatedCount({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        const start = Date.now();
        const duration = 1600;
        const tick = () => {
          const elapsed = Date.now() - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.round(eased * target));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);

  return <span ref={ref}>{count.toLocaleString("ar")}{suffix}</span>;
}

/* ── Main Home Page ─────────────────────────────────────────────────────── */
export default function HomePage() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: stats } = useGetPublicStats();
  const { data: topTutors } = useGetTopTutors({ limit: 6 });
  const [activeSpecialty, setActiveSpecialty] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/tutors?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      setLocation("/tutors");
    }
  };

  const tutors = (topTutors as any)?.tutors ?? (topTutors as any)?.data ?? [];

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <Navbar />

      {/* ═══════════════════════════════════════════════════════════════════
          HERO
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden min-h-[90vh] flex items-center" style={{ background: "linear-gradient(155deg, #060e24 0%, #0B2447 45%, #0e2a5a 70%, #0a1e3d 100%)" }}>
        {/* Background decorations */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 right-0 w-[700px] h-[700px] rounded-full opacity-[0.08]"
            style={{ background: "radial-gradient(circle, #19A7CE 0%, transparent 60%)", transform: "translate(20%, -20%)" }} />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full opacity-[0.06]"
            style={{ background: "radial-gradient(circle, #F5A623 0%, transparent 70%)", transform: "translate(-30%, 30%)" }} />
          <div className="absolute top-1/2 left-1/2 w-[300px] h-[300px] rounded-full opacity-[0.04]"
            style={{ background: "radial-gradient(circle, #ffffff 0%, transparent 70%)", transform: "translate(-50%, -50%)" }} />
          {/* Grid */}
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
          {/* Medical cross pattern */}
          <div className="absolute top-20 right-20 w-4 h-12 bg-white/5 rounded-full" />
          <div className="absolute top-26 right-16 w-12 h-4 bg-white/5 rounded-full" />
          <div className="absolute bottom-32 left-32 w-4 h-12 bg-white/5 rounded-full" />
          <div className="absolute bottom-36 left-28 w-12 h-4 bg-white/5 rounded-full" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left content */}
            <div>
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-8"
                style={{ background: "rgba(25,167,206,0.15)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.3)" }}>
                <HeartPulse className="w-4 h-4" />
                المنصة الإقليمية الأولى للمسؤولية الطبية
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.15] mb-6">
                ارتقِ بممارستك
                <br />
                <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #19A7CE, #67e8f9)" }}>
                  الطبية المهنية
                </span>
                <br />
                مع{" "}
                <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #F5A623, #f97316)" }}>
                  WACML
                </span>
              </h1>

              <p className="text-white/65 text-lg md:text-xl leading-relaxed mb-6 max-w-xl">
                منصة رقمية دولية متكاملة لإدارة وتطوير وتحليل ودعم مجالات المسؤولية الطبية والمهنية في القطاع الصحي بدول غرب آسيا.
              </p>

              {/* Impact tagline */}
              <div className="rounded-xl p-4 mb-8 max-w-xl text-right"
                style={{ background: "rgba(245,166,35,0.1)", border: "1px solid rgba(245,166,35,0.25)" }}>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: "rgba(245,166,35,0.2)" }}>
                    <TrendingUp className="w-4 h-4 text-[#F5A623]" />
                  </div>
                  <p className="text-white/90 text-sm leading-relaxed">
                    <span className="font-black text-[#F5A623] text-base">WACML تقلل مخاطر الأخطاء الطبية بنسبة ٣٠٪</span>
                    {" "}قابلة للقياس من خلال تحليل بيانات المطالبات والتدريب المبني على المخاطر الفعلية.
                  </p>
                </div>
              </div>

              {/* Search */}
              <form onSubmit={handleSearch} className="flex gap-3 mb-10 max-w-lg">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-white transition-all hover:opacity-90 active:scale-[.98] whitespace-nowrap"
                  style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)" }}
                >
                  <Search className="w-4 h-4" />
                  بحث
                </button>
                <div className="relative flex-1">
                  <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن تخصص أو برنامج..."
                    className="w-full h-full pr-10 pl-4 rounded-xl text-white placeholder-white/35 outline-none text-sm"
                    style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}
                  />
                </div>
              </form>

              {/* CTA Buttons */}
              <div className="flex flex-wrap gap-3 mb-12">
                <button
                  onClick={() => setLocation("/packages")}
                  className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-white text-base transition-all hover:opacity-90 active:scale-[.98] shadow-xl"
                  style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)", boxShadow: "0 8px 32px rgba(25,167,206,0.35)" }}
                >
                  <HeartPulse className="w-5 h-5" />
                  ابدأ عضويتك
                </button>
                <button
                  onClick={() => setLocation("/tutors")}
                  className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-base transition-all"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.85)" }}
                >
                  <Users className="w-5 h-5" />
                  تعرف على خبراءنا
                </button>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-4">
                {[
                  { icon: CheckCircle, label: "CME معتمد دولياً" },
                  { icon: Shield, label: "خبراء طبيون معتمدون" },
                  { icon: Globe, label: "متاح بـ 3 لغات" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2">
                    <Icon className="w-4 h-4 flex-shrink-0" style={{ color: "#19A7CE" }} />
                    <span className="text-white/60 text-sm">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right – Stats cards */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-2 gap-4">
                {[
                  {
                    icon: Users,
                    value: stats?.totalStudents ?? 500,
                    label: "عضو نشط",
                    sub: "من أطباء ومهنيين طبيين",
                    color: "#19A7CE",
                    suffix: "+",
                  },
                  {
                    icon: Award,
                    value: 1200,
                    label: "ساعة CME معتمدة",
                    sub: "موزعة على أعضائنا",
                    color: "#F5A623",
                    suffix: "+",
                  },
                  {
                    icon: BookOpen,
                    value: 50,
                    label: "برنامج تدريبي",
                    sub: "ورش وندوات ودورات",
                    color: "#0B2447",
                    suffix: "+",
                  },
                  {
                    icon: Star,
                    value: stats?.totalTutors ?? 30,
                    label: "خبير طبي",
                    sub: "معتمدون ومتخصصون",
                    color: "#059669",
                    suffix: "+",
                  },
                ].map(({ icon: Icon, value, label, sub, color, suffix }) => (
                  <div
                    key={label}
                    className="rounded-2xl p-5 backdrop-blur-sm"
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.10)" }}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: `${color}22` }}>
                      <Icon className="w-5 h-5" style={{ color }} />
                    </div>
                    <div className="text-3xl font-black text-white mb-1">
                      <AnimatedCount target={value} suffix={suffix} />
                    </div>
                    <div className="text-white/80 text-sm font-semibold">{label}</div>
                    <div className="text-white/40 text-xs mt-0.5">{sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Wave bottom */}
        <div className="absolute bottom-0 left-0 right-0 overflow-hidden leading-none">
          <svg viewBox="0 0 1200 60" className="w-full" preserveAspectRatio="none" style={{ height: "50px" }}>
            <path d="M0,30 C300,60 900,0 1200,30 L1200,60 L0,60 Z" fill="white" />
          </svg>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SERVICES
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-5"
              style={{ background: "rgba(11,36,71,0.08)", color: "#0B2447", border: "1px solid rgba(11,36,71,0.12)" }}>
              <Zap className="w-4 h-4" />
              خدماتنا المتكاملة
            </span>
            <h2 className="text-3xl md:text-4xl font-black mb-4" style={{ color: "#0B2447" }}>
              منظومة متكاملة لتطوير{" "}
              <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #19A7CE, #0B2447)" }}>
                القطاع الصحي
              </span>
            </h2>
            <p className="text-slate-500 text-lg max-w-2xl mx-auto">
              نقدم حلولاً شاملة تجمع بين التعليم الطبي المستمر، وإدارة المخاطر، والتحليل الذكي لبيانات المطالبات الطبية
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.title}
                  className="group relative rounded-2xl p-6 border border-slate-100 hover:border-transparent transition-all duration-300 hover:shadow-xl cursor-pointer"
                  style={{ background: "white" }}
                >
                  {/* Hover gradient overlay */}
                  <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: "linear-gradient(135deg, rgba(11,36,71,0.03), rgba(25,167,206,0.05))" }} />

                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${service.color}`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: "rgba(25,167,206,0.1)", color: "#0B2447" }}>
                        {service.badge}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg mb-2" style={{ color: "#0B2447" }}>{service.title}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">{service.desc}</p>

                    <div className="flex items-center gap-1 mt-4 font-semibold text-sm group-hover:gap-2 transition-all" style={{ color: "#19A7CE" }}>
                      <span>اكتشف المزيد</span>
                      <ArrowLeft className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          TARGET AUDIENCES
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-20" style={{ background: "linear-gradient(135deg, #f0f7ff, #e8f4fd)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-black mb-3" style={{ color: "#0B2447" }}>
              من نخدم؟
            </h2>
            <p className="text-slate-500 text-lg">منصة WACML مصممة لخدمة كافة أطراف القطاع الصحي</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {AUDIENCES.map((aud) => {
              const Icon = aud.icon;
              return (
                <div key={aud.title} className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-lg transition-all border border-white">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
                    style={{ background: `${aud.color}15` }}>
                    <Icon className="w-7 h-7" style={{ color: aud.color }} />
                  </div>
                  <h3 className="text-xl font-bold mb-3" style={{ color: "#0B2447" }}>{aud.title}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">{aud.desc}</p>
                  <button
                    onClick={() => setLocation("/packages")}
                    className="mt-5 flex items-center gap-1 text-sm font-semibold transition-colors hover:gap-2"
                    style={{ color: "#19A7CE" }}
                  >
                    انضم الآن <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          MEDICAL SPECIALTIES
      ═══════════════════════════════════════════════════════════════════ */}
      <section id="specialties" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-3"
                style={{ background: "rgba(25,167,206,0.08)", color: "#0B2447", border: "1px solid rgba(25,167,206,0.15)" }}>
                <Microscope className="w-3.5 h-3.5" />
                التخصصات المتاحة
              </span>
              <h2 className="text-3xl md:text-4xl font-black" style={{ color: "#0B2447" }}>
                التخصصات الطبية
              </h2>
              <p className="text-slate-500 mt-2">اختر تخصصك وابدأ رحلتك مع خبراء معتمدين</p>
            </div>
            <button
              onClick={() => setLocation("/subjects")}
              className="hidden sm:flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm border-2 transition-all hover:opacity-80"
              style={{ borderColor: "#0B2447", color: "#0B2447" }}
            >
              عرض الكل
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {SPECIALTIES.map((sp) => (
              <button
                key={sp.name}
                onClick={() => { setActiveSpecialty(sp.name); setLocation("/subjects"); }}
                className={`group flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all duration-200 text-center hover:shadow-md ${
                  activeSpecialty === sp.name ? "border-transparent" : "border-slate-100 hover:border-transparent"
                }`}
                style={activeSpecialty === sp.name ? { background: "#0B2447", borderColor: "transparent" } : {}}
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${sp.color} flex items-center justify-center text-xl transition-transform group-hover:scale-110`}>
                  {sp.icon}
                </div>
                <span className={`font-semibold text-sm leading-snug transition-colors ${activeSpecialty === sp.name ? "text-white" : "text-slate-700 group-hover:text-slate-900"}`}>
                  {sp.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          HOW IT WORKS
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-24" style={{ background: "linear-gradient(135deg, #0B2447 0%, #0e2f5c 100%)" }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
              كيف تعمل{" "}
              <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #19A7CE, #67e8f9)" }}>
                المنصة؟
              </span>
            </h2>
            <p className="text-white/60 text-lg">ثلاث خطوات بسيطة للوصول إلى محتوى طبي احترافي معتمد</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                icon: UserPlus,
                title: "سجّل وانضم",
                desc: "أنشئ حسابك كمهني طبي وحدد تخصصك ومجال اهتمامك للحصول على تجربة مخصصة.",
                color: "#19A7CE",
              },
              {
                step: "02",
                icon: CalendarCheck,
                title: "اختر برنامجك",
                desc: "تصفح البرامج المعتمدة من CME وورش عمل وندوات، واختر ما يناسب جدولك المهني.",
                color: "#F5A623",
              },
              {
                step: "03",
                icon: Award,
                title: "احصل على شهادتك",
                desc: "أتمّ البرنامج واحصل على شهادة معتمدة وساعات CME تُضاف تلقائياً لملفك المهني.",
                color: "#10b981",
              },
            ].map(({ step, icon: Icon, title, desc, color }) => (
              <div key={step} className="text-center">
                <div className="relative inline-flex items-center justify-center mb-6">
                  <div className="w-20 h-20 rounded-2xl flex items-center justify-center"
                    style={{ background: `${color}20`, border: `2px solid ${color}40` }}>
                    <Icon className="w-9 h-9" style={{ color }} />
                  </div>
                  <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white"
                    style={{ background: color }}>
                    {step}
                  </div>
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <button
              onClick={() => setLocation("/register")}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white text-base transition-all hover:opacity-90 active:scale-[.98] shadow-xl"
              style={{ background: "linear-gradient(135deg, #19A7CE, #0e2a5a)", boxShadow: "0 8px 32px rgba(25,167,206,0.3)" }}
            >
              <HeartPulse className="w-5 h-5" />
              ابدأ الآن مجاناً
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          FEATURED EXPERTS
      ═══════════════════════════════════════════════════════════════════ */}
      {tutors.length > 0 && (
        <section id="experts" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-12">
              <div>
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-3"
                  style={{ background: "rgba(11,36,71,0.06)", color: "#0B2447", border: "1px solid rgba(11,36,71,0.1)" }}>
                  <Stethoscope className="w-3.5 h-3.5" />
                  نخبة الخبراء
                </span>
                <h2 className="text-3xl md:text-4xl font-black" style={{ color: "#0B2447" }}>
                  الخبراء الطبيون
                  <span className="text-transparent bg-clip-text mr-2" style={{ backgroundImage: "linear-gradient(135deg, #19A7CE, #0B2447)" }}>
                    المميزون
                  </span>
                </h2>
                <p className="text-slate-500 mt-2">كوكبة من أبرز الخبراء والمختصين في مجال المسؤولية الطبية</p>
              </div>
              <button
                onClick={() => setLocation("/tutors")}
                className="hidden sm:flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm border-2 transition-all hover:opacity-80"
                style={{ borderColor: "#0B2447", color: "#0B2447" }}
              >
                جميع الخبراء
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {tutors.slice(0, 6).map((tutor: any) => (
                <TutorCard key={tutor.id} tutor={tutor} />
              ))}
            </div>

            <div className="text-center mt-10">
              <button
                onClick={() => setLocation("/tutors")}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm border-2 transition-all hover:opacity-80"
                style={{ borderColor: "#19A7CE", color: "#0B2447" }}
              >
                استعراض جميع الخبراء الطبيين
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          STATS BANNER
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-16" style={{ background: "linear-gradient(135deg, #f0f7ff, #e8f4fd)" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: stats?.totalStudents ?? 500, suffix: "+", label: "عضو من المهنيين الطبيين", icon: Users, color: "#0B2447" },
              { value: 1200, suffix: "+", label: "ساعة CME معتمدة", icon: Award, color: "#19A7CE" },
              { value: stats?.totalTutors ?? 30, suffix: "+", label: "خبير طبي معتمد", icon: Stethoscope, color: "#F5A623" },
              { value: 15, suffix: "", label: "دولة عربية وآسيوية", icon: Globe, color: "#059669" },
            ].map(({ value, suffix, label, icon: Icon, color }) => (
              <div key={label} className="text-center bg-white rounded-2xl p-6 shadow-sm">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: `${color}15` }}>
                  <Icon className="w-6 h-6" style={{ color }} />
                </div>
                <div className="text-3xl font-black mb-1" style={{ color: "#0B2447" }}>
                  <AnimatedCount target={value} suffix={suffix} />
                </div>
                <p className="text-slate-500 text-sm">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          TESTIMONIALS
      ═══════════════════════════════════════════════════════════════════ */}
      <TestimonialsSlider />

      {/* ═══════════════════════════════════════════════════════════════════
          MEMBERSHIP CTA
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="rounded-3xl p-12 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
            {/* Decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10"
              style={{ background: "radial-gradient(circle, white, transparent)", transform: "translate(30%, -30%)" }} />
            <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full opacity-10"
              style={{ background: "radial-gradient(circle, #F5A623, transparent)", transform: "translate(-30%, 30%)" }} />

            <div className="relative">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/15 mb-6">
                <HeartPulse className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
                انضم لمجتمع WACML اليوم
              </h2>
              <p className="text-white/75 text-lg mb-8 max-w-xl mx-auto">
                انضم لأكثر من 500 مهني طبي يستفيدون من برامجنا المعتمدة لتطوير مسيرتهم المهنية
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => setLocation("/packages")}
                  className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold text-[#0B2447] bg-white transition-all hover:bg-white/90 active:scale-[.98] shadow-xl"
                >
                  <Award className="w-5 h-5" />
                  استعراض خطط العضوية
                </button>
                <button
                  onClick={() => setLocation("/register")}
                  className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold text-white transition-all border-2 border-white/30 hover:bg-white/10 active:scale-[.98]"
                >
                  <UserPlus className="w-5 h-5" />
                  تسجيل مجاني
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
