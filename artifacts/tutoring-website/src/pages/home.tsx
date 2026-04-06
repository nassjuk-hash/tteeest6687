import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { Search, Users, GraduationCap, BookOpen, Star, ChevronLeft, ChevronRight, CheckCircle, Home, Monitor, Lightbulb, MapPin, ChevronDown, Shield, Clock, Award, HeartHandshake, Zap, BookMarked, Check, Rocket, UserPlus, CalendarCheck, ArrowLeft, PlayCircle, Quote } from "lucide-react";
import { useGetPublicStats, useGetTopTutors } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TutorCard } from "@/components/TutorCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StarRating } from "@/components/StarRating";

const SUBJECTS = [
  { name: "الرياضيات", icon: "📐", color: "from-blue-500 to-blue-600" },
  { name: "الفيزياء", icon: "⚡", color: "from-purple-500 to-purple-600" },
  { name: "الكيمياء", icon: "🧪", color: "from-green-500 to-green-600" },
  { name: "اللغة العربية", icon: "📖", color: "from-amber-500 to-amber-600" },
  { name: "اللغة الإنجليزية", icon: "🌍", color: "from-cyan-500 to-cyan-600" },
  { name: "الأحياء", icon: "🧬", color: "from-emerald-500 to-emerald-600" },
  { name: "التاريخ", icon: "🏛️", color: "from-rose-500 to-rose-600" },
  { name: "الحاسوب", icon: "💻", color: "from-indigo-500 to-indigo-600" },
];

/* ── Fallback testimonials shown before API loads ─────────────────────── */
const FALLBACK_TESTIMONIALS = [
  { id: -1, reviewerName: "أحمد محمد", reviewerTitle: "طالب ثانوي — الرياضيات", rating: 5, content: "المدرس ممتاز جداً، شرحه واضح ومنظم. تحسن أدائي بشكل ملحوظ في الرياضيات خلال شهر واحد فقط.", mediaUrl: "" },
  { id: -2, reviewerName: "فاطمة علي", reviewerTitle: "طالبة — اللغة الإنجليزية", rating: 5, content: "منصة رائعة وسهلة الاستخدام. وجدت مدرسة ممتازة للغة الإنجليزية وتحسنت لهجتي كثيراً.", mediaUrl: "" },
  { id: -3, reviewerName: "عمر خالد", reviewerTitle: "طالب — الفيزياء", rating: 5, content: "كنت أخشى الفيزياء، لكن مع المدرس المناسب أصبحت مادتي المفضلة. شكراً منصتنا!", mediaUrl: "" },
  { id: -4, reviewerName: "نورا العنزي", reviewerTitle: "ولية أمر", rating: 5, content: "خدمة ممتازة والمدرسون محترفون جداً. ابنتي تحسّنت كثيراً في الكيمياء خلال شهرين.", mediaUrl: "" },
];

/* ── Avatar colors per initial ─────────────────────────────────────────── */
const AVATAR_COLORS = [
  "linear-gradient(135deg,#dc2626,#9f1239)",
  "linear-gradient(135deg,#2563eb,#1e40af)",
  "linear-gradient(135deg,#059669,#065f46)",
  "linear-gradient(135deg,#d97706,#92400e)",
  "linear-gradient(135deg,#7c3aed,#4c1d95)",
];

/* ── TestimonialsSlider Component ──────────────────────────────────────── */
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

  /* Auto-advance */
  useEffect(() => {
    timerRef.current = setInterval(next, 5000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [next]);

  const pauseTimer = () => { if (timerRef.current) clearInterval(timerRef.current); };
  const resumeTimer = () => { timerRef.current = setInterval(next, 5000); };

  /* Show 3 cards (center, left, right) — responsive */
  const visible = [
    items[(idx - 1 + total) % total],
    items[idx],
    items[(idx + 1) % total],
  ];

  return (
    <section id="testimonials" className="py-24 relative overflow-hidden" style={{ background: "linear-gradient(160deg,#0f172a 0%,#1e1b4b 50%,#0f172a 100%)" }}>
      {/* BG decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] rounded-full opacity-[0.08]" style={{ background: "radial-gradient(circle,#dc2626,transparent 70%)" }} />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full opacity-[0.06]" style={{ background: "radial-gradient(circle,#7c3aed,transparent 70%)" }} />
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "radial-gradient(circle,white 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold mb-5"
            style={{ background: "rgba(220,38,38,0.12)", color: "#fca5a5", border: "1px solid rgba(220,38,38,0.25)" }}>
            <Star className="w-3.5 h-3.5 fill-current" />
            آراء حقيقية
          </span>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
            ماذا يقول{" "}
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg,#fbbf24,#dc2626)" }}>
              طلابنا؟
            </span>
          </h2>
          <p className="text-slate-400 text-lg max-w-md mx-auto">
            آراء حقيقية من أهالي وطلاب يثقون في منصة مستر جاهز
          </p>
        </div>

        {/* Slider */}
        <div
          className="relative"
          onMouseEnter={pauseTimer}
          onMouseLeave={resumeTimer}
        >
          {/* Cards row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            {visible.map((t, vi) => {
              const isCenter = vi === 1;
              const avatarColor = AVATAR_COLORS[Math.abs(t.id) % AVATAR_COLORS.length];
              return (
                <div
                  key={`${t.id}-${vi}`}
                  onClick={() => vi === 0 ? prev() : vi === 2 ? next() : undefined}
                  className={`relative rounded-3xl p-7 flex flex-col transition-all duration-500 ${
                    isCenter
                      ? "scale-100 shadow-2xl z-10 cursor-default"
                      : "scale-95 opacity-60 cursor-pointer hover:opacity-80"
                  } ${vi !== 1 ? "hidden md:flex" : "flex"}`}
                  style={{
                    background: isCenter
                      ? "linear-gradient(135deg,rgba(255,255,255,0.12),rgba(255,255,255,0.06))"
                      : "rgba(255,255,255,0.04)",
                    border: isCenter
                      ? "1px solid rgba(255,255,255,0.2)"
                      : "1px solid rgba(255,255,255,0.08)",
                    backdropFilter: "blur(12px)",
                  }}
                  data-testid={isCenter ? "testimonial-center" : undefined}
                >
                  {/* Quote mark */}
                  <div className="absolute top-5 left-6 text-6xl font-serif leading-none select-none"
                    style={{ color: isCenter ? "rgba(251,191,36,0.3)" : "rgba(255,255,255,0.1)" }}>
                    "
                  </div>

                  {/* Stars */}
                  <div className="flex gap-1 mb-4 relative z-10">
                    {Array.from({ length: 5 }).map((_, si) => (
                      <Star key={si} className={`w-4 h-4 ${si < t.rating ? "fill-amber-400 text-amber-400" : "fill-white/10 text-white/20"}`} />
                    ))}
                  </div>

                  {/* Content */}
                  <p className={`leading-relaxed flex-1 mb-6 relative z-10 line-clamp-4 ${isCenter ? "text-white/90 text-base" : "text-white/60 text-sm"}`}>
                    {t.content}
                  </p>

                  {/* Author */}
                  <div className="flex items-center gap-3 relative z-10">
                    {/* Avatar */}
                    {t.mediaUrl && t.mediaUrl.startsWith("http") ? (
                      <img
                        src={t.mediaUrl}
                        alt={t.reviewerName}
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-white/20 shrink-0"
                        onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
                      />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-black text-lg shrink-0 ring-2 ring-white/20"
                        style={{ background: avatarColor }}
                      >
                        {t.reviewerName.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className={`font-bold ${isCenter ? "text-white text-sm" : "text-white/70 text-xs"}`}>{t.reviewerName}</p>
                      {t.reviewerTitle && (
                        <p className={`${isCenter ? "text-slate-400 text-xs" : "text-white/40 text-[11px]"}`}>{t.reviewerTitle}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-center gap-5 mt-10">
            <button
              onClick={prev}
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:scale-110"
              style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
            >
              <ChevronRight className="w-5 h-5 text-white/70" />
            </button>

            {/* Dots */}
            <div className="flex gap-2">
              {items.map((_, di) => (
                <button
                  key={di}
                  onClick={() => setIdx(di)}
                  className="transition-all duration-300"
                  style={{
                    width: di === idx ? "28px" : "8px",
                    height: "8px",
                    borderRadius: "4px",
                    background: di === idx ? "#dc2626" : "rgba(255,255,255,0.25)",
                  }}
                />
              ))}
            </div>

            <button
              onClick={next}
              className="w-11 h-11 rounded-full flex items-center justify-center transition-all hover:scale-110"
              style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
            >
              <ChevronLeft className="w-5 h-5 text-white/70" />
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-6 mt-16 max-w-lg mx-auto">
          {[
            { val: "+500", label: "رأي إيجابي" },
            { val: "4.9", label: "متوسط التقييم" },
            { val: "98%", label: "رضا الأهالي" },
          ].map(({ val, label }) => (
            <div key={label} className="text-center">
              <div className="text-2xl font-black text-white mb-1">{val}</div>
              <div className="text-slate-400 text-xs">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CounterAnimation({ target, duration = 2000 }: { target: number; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const startTime = Date.now();
        const tick = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.round(eased * target));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.5 });

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, duration]);

  return <span ref={ref}>{count.toLocaleString("ar-SA")}</span>;
}

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMockupLevel, setActiveMockupLevel] = useState("ثانوي");
  const [, setLocation] = useLocation();
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  const { data: stats } = useGetPublicStats();
  const { data: topTutors } = useGetTopTutors();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/tutors?search=${encodeURIComponent(searchQuery)}`);
    } else {
      setLocation("/tutors");
    }
  };

  return (
    <div className="min-h-screen" dir="rtl">
      <Navbar />

      {/* ══════════════════════════════════════════════════════
           HERO — CLEAN LIGHT EDITION (modarby style)
      ══════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-[#f8f9ff]" style={{ minHeight: "calc(100vh - 68px)" }}>
        {/* Subtle bg shapes */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full opacity-[0.07]"
            style={{ background: "radial-gradient(circle, #dc2626 0%, transparent 70%)" }} />
          <div className="absolute -bottom-32 right-1/4 w-[500px] h-[500px] rounded-full opacity-[0.05]"
            style={{ background: "radial-gradient(circle, #f59e0b 0%, transparent 70%)" }} />
          <div className="absolute inset-0 opacity-[0.018]"
            style={{ backgroundImage: "radial-gradient(circle, #64748b 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-14 lg:py-24" style={{ minHeight: "inherit", display: "flex", alignItems: "center" }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-10 items-center w-full">

            {/* ── LEFT: Platform UI Mockup ── */}
            <div className="order-2 lg:order-2 relative flex justify-center">
              <div className="relative w-full max-w-[460px]">

                {/* Badge: تخصص count */}
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20 bg-white rounded-full px-6 py-2.5 shadow-lg border border-slate-100 flex items-center gap-2 whitespace-nowrap">
                  <span className="text-primary font-black text-2xl leading-none">+150</span>
                  <span className="text-slate-600 font-bold text-sm">تخصص</span>
                </div>

                {/* Main mockup card */}
                <div
                  className="rounded-3xl overflow-hidden bg-white"
                  style={{ boxShadow: "0 32px 80px rgba(15,23,42,0.14), 0 4px 12px rgba(15,23,42,0.06)" }}
                >
                  {/* Card inner: categories sidebar + subjects */}
                  <div className="flex" style={{ minHeight: "360px" }}>

                    {/* Sidebar: education levels */}
                    <div className="w-[72px] bg-slate-50 border-l border-slate-100 flex flex-col items-center pt-6 pb-4 gap-0.5 shrink-0">
                      {[
                        { label: "جامعي", icon: "🎓" },
                        { label: "ثانوي", icon: "📚" },
                        { label: "إعدادي", icon: "✏️" },
                        { label: "ابتدائي", icon: "🏫" },
                      ].map((level) => {
                        const isActive = activeMockupLevel === level.label;
                        return (
                          <div
                            key={level.label}
                            onClick={() => setActiveMockupLevel(level.label)}
                            className={`relative flex flex-col items-center gap-1 px-1 py-3 rounded-xl w-14 cursor-pointer select-none transition-colors ${isActive ? "bg-red-50" : "hover:bg-slate-100"}`}
                          >
                            {isActive && (
                              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-8 rounded-l-full bg-primary" />
                            )}
                            <span className="text-xl">{level.icon}</span>
                            <span className={`text-[10px] font-bold leading-tight text-center transition-colors ${isActive ? "text-primary" : "text-slate-400"}`}>{level.label}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Subject list */}
                    <div className="flex-1 p-4 space-y-1.5">
                      {({
                        "جامعي": [
                          { name: "إدارة الأعمال", count: 8, icon: "💼", color: "#3b82f6", bg: "#eff6ff" },
                          { name: "الهندسة", count: 14, icon: "⚙️", color: "#10b981", bg: "#ecfdf5" },
                          { name: "الطب والصيدلة", count: 9, icon: "🏥", color: "#f59e0b", bg: "#fffbeb" },
                          { name: "علوم الحاسب", count: 11, icon: "💻", color: "#8b5cf6", bg: "#f5f3ff" },
                        ],
                        "ثانوي": [
                          { name: "الرياضيات", count: 11, icon: "📐", color: "#3b82f6", bg: "#eff6ff" },
                          { name: "العلوم", count: 20, icon: "🔬", color: "#10b981", bg: "#ecfdf5" },
                          { name: "الإنجليزي", count: 12, icon: "🌍", color: "#f59e0b", bg: "#fffbeb" },
                          { name: "عربي", count: 11, icon: "📖", color: "#8b5cf6", bg: "#f5f3ff" },
                        ],
                        "إعدادي": [
                          { name: "الرياضيات", count: 9, icon: "📐", color: "#3b82f6", bg: "#eff6ff" },
                          { name: "العلوم", count: 15, icon: "🔬", color: "#10b981", bg: "#ecfdf5" },
                          { name: "اللغة العربية", count: 10, icon: "📖", color: "#8b5cf6", bg: "#f5f3ff" },
                          { name: "التاريخ", count: 7, icon: "🏛️", color: "#f59e0b", bg: "#fffbeb" },
                        ],
                        "ابتدائي": [
                          { name: "القراءة والكتابة", count: 6, icon: "✏️", color: "#3b82f6", bg: "#eff6ff" },
                          { name: "الرياضيات", count: 8, icon: "🔢", color: "#10b981", bg: "#ecfdf5" },
                          { name: "التربية الإسلامية", count: 5, icon: "📿", color: "#f59e0b", bg: "#fffbeb" },
                          { name: "الإنجليزي", count: 7, icon: "🌍", color: "#8b5cf6", bg: "#f5f3ff" },
                        ],
                      } as Record<string, { name: string; count: number; icon: string; color: string; bg: string }[]>)[activeMockupLevel].map((subject) => (
                        <div
                          key={subject.name}
                          className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 cursor-pointer group border border-transparent hover:border-slate-100 transition-all"
                        >
                          <ChevronLeft className="w-4 h-4 text-slate-200 group-hover:text-red-400 transition-colors" />
                          <div className="flex items-center gap-2.5 flex-1 justify-end">
                            <div className="text-right">
                              <div className="text-slate-800 font-bold text-sm">{subject.name}</div>
                              <div className="text-slate-400 text-xs">{subject.count} موضوع</div>
                            </div>
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ background: subject.bg }}>
                              {subject.icon}
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Special: exam prep card */}
                      <div className="p-3 rounded-2xl border border-red-100 bg-red-50 cursor-pointer">
                        <div className="flex items-center justify-between mb-2.5">
                          <ChevronLeft className="w-4 h-4 text-red-300" />
                          <div className="flex items-center gap-2.5">
                            <div className="text-right">
                              <div className="text-slate-800 font-bold text-sm">التحضير للامتحانات</div>
                              <div className="text-slate-400 text-xs">12 موضوع</div>
                            </div>
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl bg-red-100 shrink-0">🎯</div>
                          </div>
                        </div>
                        {/* Avatars */}
                        <div className="flex items-center gap-2 justify-end">
                          <span className="text-slate-400 text-xs font-medium">+99</span>
                          <div className="flex flex-row-reverse -space-x-1.5 space-x-reverse">
                            {[
                              { bg: "#3b82f6", label: "أ" },
                              { bg: "#10b981", label: "ف" },
                              { bg: "#f59e0b", label: "م" },
                              { bg: "#8b5cf6", label: "س" },
                              { bg: "#ec4899", label: "ن" },
                            ].map((a, i) => (
                              <div key={i} className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-[9px] font-black text-white shrink-0"
                                style={{ background: a.bg }}>
                                {a.label}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom rating bar */}
                  <div className="px-4 py-3.5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-center gap-3">
                    <div className="flex items-center gap-1">
                      <span className="text-amber-500 text-sm leading-none">★</span>
                      <span className="text-slate-700 font-bold text-sm">4.9/5</span>
                    </div>
                    <div className="w-px h-4 bg-slate-200" />
                    <span className="text-slate-500 text-xs font-medium">+2,000 طالب قيّمونا</span>
                  </div>
                </div>

                {/* Glow behind card */}
                <div className="absolute inset-0 -z-10 rounded-3xl opacity-25"
                  style={{ background: "radial-gradient(ellipse, rgba(220,38,38,0.3) 0%, transparent 70%)", filter: "blur(40px)", transform: "scale(1.2) translateY(8%)" }} />
              </div>
            </div>

            {/* ── RIGHT: Text content ── */}
            <div className="order-1 lg:order-1 text-right space-y-6">

              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold"
                style={{ background: "#fff0f0", border: "1.5px solid #fecaca", color: "#dc2626" }}>
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                منصة موثوقة في الكويت 🇰🇼
              </div>

              {/* Heading */}
              <h1 className="font-black text-slate-900 leading-[1.08]"
                style={{ fontSize: "clamp(2.4rem, 5.5vw, 4rem)" }}>
                طريقك نحو{" "}
                <span style={{ color: "#dc2626" }}>التفوق</span>
                <br />يبدأ هنا!
              </h1>

              {/* Description */}
              <p className="text-slate-500 text-lg leading-relaxed max-w-md">
                هل تحتاج مساعدة في الواجبات أو التحضير للاختبارات أو تسعى للتفوق في دراستك؟ نحن هنا لمساعدتك!
              </p>

              {/* Feature checklist */}
              <div className="space-y-3.5">
                {[
                  { text: "خطة تأسيس ومراجعة يومية", bold: "لطلاب المدارس" },
                  { text: "حجز فوري لمدرس في المراحل", bold: "الثانوية والجامعية" },
                  { text: "مدرسون خبراء في جميع التخصصات والمواد الدراسية", bold: null },
                  { text: "بدون التزام شهري، ويمكنك تغيير المدرس بسهولة", bold: null },
                  { text: "دعم مباشر من فريق المنصة متوفر على مدار الساعة", bold: null },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: "#dc2626" }}>
                      <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                    </div>
                    <p className="text-slate-600 text-base leading-relaxed">
                      {item.text}
                      {item.bold && <strong className="text-slate-900 font-bold"> {item.bold}</strong>}
                    </p>
                  </div>
                ))}
              </div>

              {/* CTA buttons */}
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => setLocation("/register")}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full font-bold text-white hover:opacity-90 hover:-translate-y-0.5 active:scale-95 transition-all shadow-xl"
                  style={{ background: "linear-gradient(135deg, #991b1b, #dc2626)", boxShadow: "0 8px 32px rgba(220,38,38,0.35)" }}
                  data-testid="cta-register"
                >
                  <Rocket className="w-5 h-5" />
                  ابدأ مجاناً
                </button>
                <button
                  onClick={() => setLocation("/tutors")}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full font-bold border-2 border-slate-200 text-slate-700 hover:border-red-300 hover:text-red-700 hover:bg-red-50/50 hover:-translate-y-0.5 active:scale-95 transition-all"
                  data-testid="browse-tutors"
                >
                  <Users className="w-5 h-5" />
                  تصفح المدرسين
                </button>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* ── Services Section ── */}
      <section className="py-24 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #0c1225 0%, #1a2540 50%, #0c1225 100%)" }}>
        {/* Decorative glows */}
        <div className="absolute top-0 right-0 w-[700px] h-[700px] rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(225,29,72,0.12) 0%, transparent 65%)", transform: "translate(25%, -35%)" }} />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none" style={{ background: "radial-gradient(circle, rgba(59,130,246,0.10) 0%, transparent 65%)", transform: "translate(-25%, 35%)" }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          {/* Heading */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-rose-500/15 border border-rose-500/25 text-rose-400 text-sm font-bold px-4 py-1.5 rounded-full mb-5">
              <Zap className="w-3.5 h-3.5" />
              خدماتنا التعليمية
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white mb-5 leading-tight">
              حلول تعليمية متكاملة{" "}
              <span style={{ background: "linear-gradient(to left, #f43f5e, #fb923c)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                مصمّمة لأبنائك
              </span>
            </h2>
            <p className="text-slate-400 text-base max-w-lg mx-auto leading-relaxed">
              نوفر لأبنائك أفضل تجربة تعليمية في الكويت — مرونة تامة، مدرسون متخصصون، ونتائج مضمونة.
            </p>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Home,
                title: "التدريس المنزلي",
                desc: "مدرس متخصص يصلك في المنزل وفق جدولك المرن لضمان بيئة تعلّم مريحة وفعّالة",
                grad: "from-rose-500 to-red-600",
                badge: "الأكثر طلباً",
                badgeStyle: { background: "linear-gradient(to left, #f43f5e, #fb923c)" },
              },
              {
                icon: Monitor,
                title: "التعلّم أونلاين",
                desc: "جلسات تفاعلية مباشرة عبر الإنترنت تتيح لأبنائك التعلم من أي مكان بأفضل الأسعار",
                grad: "from-blue-500 to-indigo-600",
                badge: "خصم 30%",
                badgeStyle: { background: "linear-gradient(to left, #3b82f6, #6366f1)" },
              },
              {
                icon: Users,
                title: "مجموعات صغيرة",
                desc: "جلسات جماعية من 2 إلى 5 طلاب مع مدرس متخصص بأسعار مخفضة وتجربة تعلّم تنافسية ممتعة",
                grad: "from-emerald-500 to-teal-600",
                badge: null,
                badgeStyle: {},
              },
              {
                icon: Lightbulb,
                title: "الاستشارات التعليمية",
                desc: "إرشاد تعليمي شامل من متخصصين لتحديد احتياجات أبنائك ووضع خطة دراسية فعّالة",
                grad: "from-amber-500 to-orange-600",
                badge: null,
                badgeStyle: {},
              },
            ].map(({ icon: Icon, title, desc, grad, badge, badgeStyle }) => (
              <div
                key={title}
                className="group relative rounded-2xl p-6 flex flex-col hover:-translate-y-2 transition-all duration-300"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                {badge && (
                  <div className="absolute -top-3 right-5 text-white text-[11px] font-black px-3 py-1 rounded-full shadow-lg" style={badgeStyle}>
                    {badge}
                  </div>
                )}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-white font-black text-lg mb-3 leading-snug">{title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed flex-1">{desc}</p>
                <div className="mt-5 flex items-center gap-1.5 text-rose-400 text-sm font-bold group-hover:gap-3 transition-all duration-200">
                  <span>اعرف أكثر</span>
                  <ArrowLeft className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>

          {/* Bottom stats bar */}
          <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { num: "+2,000", label: "طالب مستفيد" },
              { num: "+200", label: "مدرس متخصص" },
              { num: "4.9★", label: "متوسط التقييم" },
              { num: "100%", label: "رضا الأهل مضمون" },
            ].map(({ num, label }) => (
              <div key={label} className="text-center py-4 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="text-2xl font-black text-white mb-1">{num}</div>
                <div className="text-xs text-slate-400 font-medium">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
           كيف تعمل المنصة؟
      ══════════════════════════════════════════════════════ */}
      <section className="py-28 relative overflow-hidden" style={{ background: "linear-gradient(160deg, #f8faff 0%, #fff5f5 50%, #fafafa 100%)" }}>
        {/* Soft background blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-[0.07]" style={{ background: "radial-gradient(circle, #dc2626 0%, transparent 70%)" }} />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full opacity-[0.06]" style={{ background: "radial-gradient(circle, #f59e0b 0%, transparent 70%)" }} />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          {/* Header */}
          <div className="text-center mb-20">
            <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold mb-5" style={{ background: "rgba(220,38,38,0.08)", color: "#dc2626", border: "1px solid rgba(220,38,38,0.15)" }}>
              <Zap className="w-3.5 h-3.5" />
              سهل وسريع
            </span>
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 leading-tight">
              كيف تعمل منصة{" "}
              <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #991b1b, #dc2626)" }}>
                مستر جاهز؟
              </span>
            </h2>
            <p className="text-slate-500 text-lg max-w-md mx-auto leading-relaxed">
              أربع خطوات بسيطة تفصلك عن التفوق الدراسي
            </p>
          </div>

          {/* Steps grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {/* Desktop connector */}
            <div className="hidden lg:block absolute top-[52px] right-[calc(12.5%+28px)] left-[calc(12.5%+28px)] h-px z-0"
              style={{ background: "repeating-linear-gradient(to left, #e2e8f0 0px, #e2e8f0 8px, transparent 8px, transparent 18px)" }} />

            {[
              {
                step: 1, arabicNum: "١",
                icon: <UserPlus className="w-6 h-6" />,
                title: "سجّل مجاناً",
                desc: "أنشئ حسابك في أقل من دقيقة بدون أي رسوم أو بطاقة ائتمانية",
                iconBg: "linear-gradient(135deg, #fee2e2, #fecaca)",
                iconColor: "#dc2626",
                numBg: "#dc2626",
              },
              {
                step: 2, arabicNum: "٢",
                icon: <Search className="w-6 h-6" />,
                title: "اختر مدرسك",
                desc: "تصفّح عشرات المدرسين المعتمدين حسب المادة والمحافظة والسعر",
                iconBg: "linear-gradient(135deg, #ffedd5, #fed7aa)",
                iconColor: "#ea580c",
                numBg: "#ea580c",
              },
              {
                step: 3, arabicNum: "٣",
                icon: <CalendarCheck className="w-6 h-6" />,
                title: "احجز حصتك",
                desc: "اختر الوقت والمكان المناسبين وادفع بأمان تام",
                iconBg: "linear-gradient(135deg, #fef9c3, #fef08a)",
                iconColor: "#ca8a04",
                numBg: "#ca8a04",
              },
              {
                step: 4, arabicNum: "٤",
                icon: <Rocket className="w-6 h-6" />,
                title: "استمتع بالتفوق",
                desc: "ابدأ رحلتك التعليمية مع تقارير دورية لمتابعة تقدم ابنك",
                iconBg: "linear-gradient(135deg, #dcfce7, #bbf7d0)",
                iconColor: "#16a34a",
                numBg: "#16a34a",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="group relative flex flex-col items-center text-center bg-white rounded-3xl p-7 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
                style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.06)", border: "1px solid rgba(0,0,0,0.04)" }}
              >
                {/* Step number pill */}
                <div
                  className="absolute -top-4 right-1/2 translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black shadow-md"
                  style={{ background: item.numBg }}
                >
                  {item.arabicNum}
                </div>

                {/* Icon circle */}
                <div
                  className="w-[72px] h-[72px] rounded-2xl flex items-center justify-center mb-5 mt-3 transition-transform duration-300 group-hover:scale-110"
                  style={{ background: item.iconBg, color: item.iconColor }}
                >
                  {item.icon}
                </div>

                <h3 className="text-lg font-black text-slate-800 mb-2">{item.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="text-center mt-14">
            <button
              onClick={() => setLocation("/register")}
              className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-white shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
              style={{ background: "linear-gradient(135deg, #991b1b, #dc2626)" }}
            >
              ابدأ الآن مجاناً
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
           KUWAIT COVERAGE — نغطي جميع محافظات الكويت
      ══════════════════════════════════════════════════════ */}
      <section className="py-24 bg-slate-950 relative overflow-hidden">
        {/* Subtle bg FX */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full opacity-10"
            style={{ background: "radial-gradient(circle, rgba(220,38,38,0.4) 0%, transparent 70%)" }} />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full opacity-8"
            style={{ background: "radial-gradient(circle, rgba(251,191,36,0.3) 0%, transparent 70%)" }} />
          <div className="absolute inset-0 opacity-[0.025]"
            style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

            {/* ── Right: Text + Governorate List ── */}
            <div className="text-right">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold mb-6"
                style={{ background: "rgba(220,38,38,0.12)", border: "1px solid rgba(220,38,38,0.35)", color: "#fca5a5" }}>
                <MapPin className="w-3.5 h-3.5" />
                تغطية جغرافية شاملة
              </div>

              <h2 className="font-black text-white leading-tight mb-5"
                style={{ fontSize: "clamp(2rem, 4vw, 3.2rem)" }}>
                نغطي <span className="text-transparent bg-clip-text"
                  style={{ backgroundImage: "linear-gradient(135deg, #fbbf24, #f59e0b, #dc2626)" }}>
                  جميع محافظات
                </span>
                <br />الكويت 🇰🇼
              </h2>

              <p className="text-slate-400 leading-relaxed text-lg mb-8 max-w-md">
                مدرسونا المعتمدون متواجدون في كل أنحاء الكويت. سواء في العاصمة أو أي محافظة أخرى، نجد لك المدرس المناسب بضغطة واحدة.
              </p>

              <div className="space-y-2.5">
                {[
                  { icon: "🏛️", name: "محافظة العاصمة", desc: "الجابرية · الرميثية · الشامية", tutors: 18 },
                  { icon: "🌆", name: "محافظة حولي", desc: "السالمية · حولي · بيان", tutors: 12 },
                  { icon: "🏘️", name: "محافظة الفروانية", desc: "الفروانية · خيطان · الرقعي", tutors: 9 },
                  { icon: "🌄", name: "محافظة الجهراء", desc: "الجهراء · الصليبية", tutors: 7 },
                  { icon: "🏭", name: "محافظة الأحمدي", desc: "الأحمدي · الفنطاس · المهبولة", tutors: 6 },
                  { icon: "⚓", name: "محافظة مبارك الكبير", desc: "مبارك الكبير · أبو فطيرة", tutors: 5 },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-4 rounded-2xl border transition-all cursor-default group"
                    style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform">
                        {item.icon}
                      </div>
                      <div className="text-right">
                        <div className="text-white font-bold text-sm">{item.name}</div>
                        <div className="text-slate-500 text-xs mt-0.5">{item.desc}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-slate-400 text-xs font-medium">{item.tutors} مدرس</span>
                      <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Left: Coverage Dashboard Card ── */}
            <div className="relative flex justify-center">
              <div className="relative w-full max-w-[400px]">

                {/* Main coverage card */}
                <div
                  className="rounded-3xl p-6 shadow-2xl"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.09)",
                    backdropFilter: "blur(20px)",
                    boxShadow: "0 40px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
                  }}
                >
                  {/* Header */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                      <span className="text-green-400 text-xs font-semibold">جميع المناطق نشطة</span>
                    </div>
                    <span className="text-white/60 font-bold text-sm">🇰🇼 الكويت</span>
                  </div>

                  {/* Governorate grid */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { name: "العاصمة", icon: "🏛️", count: 18, highlight: true },
                      { name: "حولي", icon: "🌆", count: 12, highlight: false },
                      { name: "الفروانية", icon: "🏘️", count: 9, highlight: false },
                      { name: "الجهراء", icon: "🌄", count: 7, highlight: false },
                      { name: "الأحمدي", icon: "🏭", count: 6, highlight: false },
                      { name: "مبارك الكبير", icon: "⚓", count: 5, highlight: false },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="rounded-2xl p-4 text-center transition-all"
                        style={item.highlight
                          ? { background: "rgba(220,38,38,0.15)", border: "1px solid rgba(220,38,38,0.3)" }
                          : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }
                        }
                      >
                        <div className="text-2xl mb-2">{item.icon}</div>
                        <div className="text-white font-bold text-sm leading-tight">{item.name}</div>
                        <div className="text-slate-400 text-xs mt-1.5 font-medium">{item.count} مدرس</div>
                        <div className="mt-2 flex justify-center">
                          <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${item.highlight ? "bg-red-400" : "bg-green-400"}`} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Total bar */}
                  <div className="mt-5 pt-5 border-t border-white/[0.07] flex items-center justify-between">
                    <span className="text-slate-400 text-sm">إجمالي المدرسين</span>
                    <span className="text-white font-black text-xl">٥٧+ مدرس 🎓</span>
                  </div>
                </div>

                {/* Floating: Delivery time */}
                <div
                  className="absolute -top-5 -left-5 rounded-2xl px-5 py-3 shadow-2xl z-10"
                  style={{ background: "linear-gradient(135deg, #f59e0b, #fbbf24)", boxShadow: "0 16px 50px rgba(251,191,36,0.45)" }}
                >
                  <div className="text-white/80 text-xs font-medium">يصلك المدرس</div>
                  <div className="text-white font-black text-lg leading-tight">خلال ٢٤ ساعة ⚡</div>
                </div>

                {/* Floating: Online */}
                <div
                  className="absolute -bottom-5 -right-5 rounded-2xl px-4 py-3 shadow-2xl z-10"
                  style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)", boxShadow: "0 16px 50px rgba(124,58,237,0.4)" }}
                >
                  <div className="flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-white/80" />
                    <div>
                      <div className="text-white font-bold text-xs">تدريس أونلاين</div>
                      <div className="text-white/60 text-xs">من أي مكان</div>
                    </div>
                  </div>
                </div>

                {/* Glow behind card */}
                <div className="absolute inset-0 -z-10 rounded-3xl"
                  style={{ background: "radial-gradient(ellipse, rgba(220,38,38,0.12) 0%, transparent 70%)", filter: "blur(40px)", transform: "scale(1.3)" }} />
              </div>
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="mt-16 text-center">
            <button
              onClick={() => setLocation("/tutors")}
              className="inline-flex items-center gap-2 px-10 py-4 rounded-2xl font-bold text-white transition-all hover:opacity-90 hover:-translate-y-0.5 shadow-2xl"
              style={{ background: "linear-gradient(135deg, #991b1b, #dc2626)", boxShadow: "0 12px 40px rgba(220,38,38,0.35)" }}
            >
              ابحث عن مدرس في محافظتك
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">أبرز المدرسين</h2>
            <p className="text-muted-foreground">تعرف على أفضل المدرسين المعتمدين على منصتنا</p>
          </div>

          {topTutors && topTutors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {topTutors.slice(0, 4).map(tutor => (
                <TutorCard
                  key={tutor.id}
                  id={tutor.id}
                  name={tutor.name}
                  subject={tutor.subject}
                  rating={tutor.rating}
                  totalBookings={tutor.totalBookings}
                  hourlyRate={tutor.totalRevenue > 0 ? tutor.totalRevenue / Math.max(tutor.totalBookings, 1) : 150}
                  status="active"
                  avatarUrl={tutor.avatarUrl}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-64 bg-muted animate-pulse rounded-2xl" />
              ))}
            </div>
          )}

          <div className="text-center mt-10">
            <button
              onClick={() => setLocation("/tutors")}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full font-bold text-[#1557B0] border-2 border-[#1557B0]/30 hover:border-[#1557B0] hover:bg-[#1557B0]/5 hover:-translate-y-0.5 active:scale-95 transition-all"
              data-testid="view-all-tutors"
            >
              <Users className="w-5 h-5" />
              عرض جميع المدرسين
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>


      <TestimonialsSlider />

      {/* ══════════════════════════════════════════════════════
           لماذا مستر جاهز؟
      ══════════════════════════════════════════════════════ */}
      <section className="py-24 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm font-semibold mb-4">
              <Award className="w-3.5 h-3.5" />
              ميزتنا التنافسية
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white mb-4">
              لماذا تختار <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #991b1b, #dc2626)" }}>مستر جاهز؟</span>
            </h2>
            <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto text-lg">
              منصة مصممة خصيصاً لطلاب الكويت — جودة لا تُقارن
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <Shield className="w-6 h-6" />,
                title: "مدرسون معتمدون ومدرّبون",
                desc: "نفرز كل مدرس بعناية — شهادات علمية، خبرة حقيقية، وتقييم من الطلاب — لضمان أعلى جودة تعليمية.",
                gradient: "from-red-600 to-red-800",
                bg: "bg-red-50 dark:bg-red-950/30",
              },
              {
                icon: <Clock className="w-6 h-6" />,
                title: "مرونة تامة في المواعيد",
                desc: "احجز وقتاً يناسبك — صباحاً أو مساءً، أيام الأسبوع أو العطل — مع إمكانية التعلم في المنزل أو أونلاين.",
                gradient: "from-orange-500 to-red-600",
                bg: "bg-orange-50 dark:bg-orange-950/30",
              },
              {
                icon: <GraduationCap className="w-6 h-6" />,
                title: "حصة تجريبية مجانية",
                desc: "جرّب قبل أن تلتزم! احجز أول حصة مجاناً مع أي مدرس وتأكد من التوافق قبل الدفع.",
                gradient: "from-amber-500 to-orange-500",
                bg: "bg-amber-50 dark:bg-amber-950/30",
              },
              {
                icon: <HeartHandshake className="w-6 h-6" />,
                title: "دعم مستمر على مدار الساعة",
                desc: "فريق دعم متخصص متاح دائماً للإجابة على استفساراتك وحل أي مشكلة تواجهها خلال رحلتك التعليمية.",
                gradient: "from-red-700 to-pink-700",
                bg: "bg-pink-50 dark:bg-pink-950/30",
              },
              {
                icon: <BookMarked className="w-6 h-6" />,
                title: "تغطية شاملة لجميع المواد",
                desc: "رياضيات، فيزياء، كيمياء، عربي، إنجليزي وأكثر من 30 مادة أخرى — كل المراحل من الابتدائية إلى الثانوية.",
                gradient: "from-green-600 to-teal-600",
                bg: "bg-green-50 dark:bg-green-950/30",
              },
              {
                icon: <MapPin className="w-6 h-6" />,
                title: "نغطي الكويت بالكامل",
                desc: "خدماتنا متاحة في جميع محافظات الكويت — العاصمة، حولي، الفروانية، الأحمدي، الجهراء، ومبارك الكبير.",
                gradient: "from-blue-600 to-indigo-600",
                bg: "bg-blue-50 dark:bg-blue-950/30",
              },
            ].map((card, i) => (
              <div
                key={i}
                className={`group relative rounded-3xl p-6 border border-slate-100 dark:border-slate-800 ${card.bg} hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}
              >
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.gradient} flex items-center justify-center text-white mb-4 shadow-md group-hover:scale-110 transition-transform`}>
                  {card.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{card.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
           أسئلة شائعة
      ══════════════════════════════════════════════════════ */}
      <section className="py-24 bg-slate-50 dark:bg-slate-900/60">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm font-semibold mb-4">
              <Lightbulb className="w-3.5 h-3.5" />
              لديك سؤال؟
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">
              أسئلة <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #991b1b, #dc2626)" }}>شائعة</span>
            </h2>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "كيف أجد مدرساً مناسباً لابني؟",
                a: "تصفّح قائمة المدرسين المعتمدين، وصفّح حسب المادة الدراسية والمحافظة والسعر. يمكنك قراءة تقييمات الطلاب السابقين وطلب حصة تجريبية مجانية قبل الالتزام.",
              },
              {
                q: "هل الحصة التجريبية مجانية فعلاً؟",
                a: "نعم تماماً! أول حصة مع أي مدرس مجانية بالكامل بدون أي رسوم مخفية. نريدك أن تكون متأكداً من اختيارك قبل أي التزام مالي.",
              },
              {
                q: "ما طرق الدفع المتاحة؟",
                a: "نقبل بطاقات الفيزا والماستركارد وبطاقات الكويت (KNET) بشكل آمن ومشفّر. جميع المعاملات محمية بأعلى معايير الأمان.",
              },
              {
                q: "هل يمكن التدريس في المنزل وأونلاين معاً؟",
                a: "بالتأكيد! تختار أنت الأسلوب الذي يناسبك — حضورياً في المنزل، أو أونلاين عبر الفيديو، أو مزيج من الاثنين حسب الجدول.",
              },
              {
                q: "ماذا لو لم أكن راضياً عن المدرس؟",
                a: "راحتك ورضاك هما أولويتنا. إذا لم تكن راضياً بعد الحصة التجريبية، نساعدك في إيجاد مدرس أكثر توافقاً مع احتياجاتك بدون أي تعقيدات.",
              },
              {
                q: "هل المنصة متاحة في جميع محافظات الكويت؟",
                a: "نعم! نغطي جميع محافظات الكويت — العاصمة، حولي، الفروانية، الأحمدي، الجهراء، ومبارك الكبير — مع خيار التدريس الأونلاين في أي مكان.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 overflow-hidden"
              >
                <button
                  onClick={() => setActiveAccordion(activeAccordion === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-right hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                >
                  <span className="font-bold text-slate-900 dark:text-white text-sm md:text-base">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 transition-transform duration-300 flex-shrink-0 mr-3 ${activeAccordion === i ? "rotate-180 text-red-500" : ""}`}
                  />
                </button>
                {activeAccordion === i && (
                  <div className="px-5 pb-5">
                    <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed border-t border-slate-100 dark:border-slate-700 pt-4">
                      {item.a}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
           Final CTA — جاهز للبدء؟
      ══════════════════════════════════════════════════════ */}
      <section
        className="relative py-28 overflow-hidden"
        style={{ background: "linear-gradient(140deg, #7f1d1d 0%, #991b1b 30%, #dc2626 70%, #b45309 100%)" }}
      >
        {/* Decorative dots */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        {/* Glow blobs */}
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full pointer-events-none opacity-20"
          style={{ background: "radial-gradient(circle, #fbbf24 0%, transparent 65%)" }} />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full pointer-events-none opacity-15"
          style={{ background: "radial-gradient(circle, #f97316 0%, transparent 65%)" }} />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          {/* Stars */}
          <div className="flex justify-center gap-1 mb-6">
            {[1,2,3,4,5].map(s => (
              <Star key={s} className="w-5 h-5 fill-amber-400 text-amber-400" />
            ))}
            <span className="text-white/70 text-sm mr-2 self-center">+٢٠٠٠ طالب راضٍ</span>
          </div>

          <h2
            className="font-black text-white leading-tight mb-4"
            style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)" }}
          >
            جاهز تبدأ رحلة التفوق؟
          </h2>
          <p className="text-white/75 text-lg md:text-xl mb-10 max-w-xl mx-auto leading-relaxed">
            انضم لآلاف الطلاب الكويتيين الذين حققوا درجاتهم المثلى مع مستر جاهز
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={() => setLocation("/tutors")}
              className="inline-flex items-center gap-2.5 px-9 py-4 rounded-full font-bold text-red-700 bg-white hover:bg-white/90 hover:-translate-y-0.5 active:scale-95 transition-all shadow-2xl text-lg"
              data-testid="cta-browse-tutors"
            >
              <Users className="w-5 h-5" />
              تصفح المدرسين الآن
              <ArrowLeft className="w-4 h-4 opacity-60" />
            </button>
            <button
              onClick={() => setLocation("/register")}
              className="inline-flex items-center gap-2.5 px-9 py-4 rounded-full font-bold text-white border-2 border-white/40 hover:bg-white/15 hover:border-white/70 hover:-translate-y-0.5 active:scale-95 transition-all text-lg"
              data-testid="cta-signup"
            >
              <UserPlus className="w-5 h-5" />
              إنشاء حساب مجاني
            </button>
          </div>

          {/* Trust badges */}
          <div className="flex flex-wrap justify-center gap-6 mt-10">
            {["✅ حصة تجريبية مجانية", "🔒 دفع آمن", "📍 جميع محافظات الكويت"].map(badge => (
              <span key={badge} className="text-white/70 text-sm">{badge}</span>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
