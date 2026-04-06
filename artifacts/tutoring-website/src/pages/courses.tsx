import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  Search, BookOpen, Clock, Users, Star, Shield, Video, HelpCircle,
  PlayCircle, ChevronLeft, Filter, X, GraduationCap, Award,
  Layers, HeartPulse, Loader2, ArrowLeft, Lock, Sparkles, CheckCircle,
} from "lucide-react";

/* ── Types ─────────────────────────────────────────────────────────────── */
interface Course {
  id: number;
  title: string;
  description: string | null;
  categoryId: number | null;
  type: "recorded" | "interactive" | "quiz";
  status: string;
  thumbnailUrl: string | null;
  instructorName: string | null;
  price: number;
  durationMinutes: number;
  totalLessons: number;
  tags: string[];
  allowedPackages: string[];
  sortOrder: number;
  createdAt: string;
}

interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
}

/* ── Helpers ────────────────────────────────────────────────────────────── */
const TYPE_MAP = {
  recorded:    { label: "مسجّل",   icon: PlayCircle,    bg: "bg-blue-100",   text: "text-blue-700",   dot: "bg-blue-400" },
  interactive: { label: "تفاعلي",  icon: Users,         bg: "bg-emerald-100", text: "text-emerald-700", dot: "bg-emerald-400" },
  quiz:        { label: "اختبار",  icon: HelpCircle,    bg: "bg-amber-100",  text: "text-amber-700",  dot: "bg-amber-400" },
};

const CARD_GRADIENTS = [
  "from-[#0B2447] via-[#1a3a6e] to-[#19A7CE]",
  "from-[#19A7CE] via-[#0e7cad] to-[#0B2447]",
  "from-[#1e3a5f] via-[#19A7CE] to-[#0a7fa3]",
  "from-[#0d2b54] via-[#1a4a6e] to-[#22b8d4]",
  "from-[#164e7a] via-[#19A7CE] to-[#0B2447]",
];

function fmtDuration(minutes: number): string {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}س ${m}د`;
  if (h) return `${h} ساعة`;
  return `${m} دقيقة`;
}

function fmtPrice(price: number): string {
  if (!price) return "مجاني";
  return `${price.toLocaleString("ar-SA")} ر.س`;
}

/* ── Skeleton Card ──────────────────────────────────────────────────────── */
function SkeletonCard() {
  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 animate-pulse">
      <div className="h-52 bg-gradient-to-br from-slate-200 to-slate-100" />
      <div className="p-5 space-y-3">
        <div className="h-3 bg-slate-200 rounded-full w-1/3" />
        <div className="h-5 bg-slate-200 rounded-full w-3/4" />
        <div className="h-3 bg-slate-200 rounded-full w-full" />
        <div className="h-3 bg-slate-200 rounded-full w-2/3" />
        <div className="flex gap-3 pt-2">
          <div className="h-8 bg-slate-200 rounded-xl flex-1" />
          <div className="h-8 bg-slate-200 rounded-xl w-20" />
        </div>
      </div>
    </div>
  );
}

/* ── Course Card ────────────────────────────────────────────────────────── */
function CourseCard({ course, index }: { course: Course; index: number }) {
  const [, setLocation] = useLocation();
  const typeInfo = TYPE_MAP[course.type] ?? TYPE_MAP.recorded;
  const TypeIcon = typeInfo.icon;
  const gradient = CARD_GRADIENTS[index % CARD_GRADIENTS.length];
  const isFree = !course.price;

  return (
    <div
      className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl border border-slate-100 hover:border-[#19A7CE]/30 transition-all duration-500 hover:-translate-y-1.5 flex flex-col cursor-pointer"
      onClick={() => setLocation(`/courses/${course.id}`)}
    >
      {/* ── Thumbnail ── */}
      <div className="relative h-52 overflow-hidden flex-shrink-0">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center relative`}>
            {/* decorative circles */}
            <div className="absolute top-4 right-4 w-16 h-16 rounded-full bg-white/5 border border-white/10" />
            <div className="absolute bottom-6 left-6 w-24 h-24 rounded-full bg-white/5 border border-white/10" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full bg-white/5 border border-white/10" />
            <GraduationCap className="w-16 h-16 text-white/60 relative z-10" />
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* Top badges */}
        <div className="absolute top-3 right-3 flex gap-2">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${typeInfo.bg} ${typeInfo.text} shadow-sm`}>
            <span className={`w-1.5 h-1.5 rounded-full ${typeInfo.dot}`} />
            <TypeIcon className="w-3 h-3" />
            {typeInfo.label}
          </span>
        </div>

        {/* Price badge */}
        <div className="absolute top-3 left-3">
          {isFree ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black bg-emerald-500 text-white shadow-md">
              <Sparkles className="w-3 h-3" />
              مجاني
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full text-[11px] font-black text-white shadow-md"
              style={{ background: "linear-gradient(135deg, #F5A623, #e08e00)" }}>
              {fmtPrice(course.price)}
            </span>
          )}
        </div>

        {/* Bottom stats strip */}
        <div className="absolute bottom-0 inset-x-0 px-4 py-3 flex items-center gap-3">
          {course.totalLessons > 0 && (
            <span className="flex items-center gap-1 text-white/90 text-[11px] font-semibold backdrop-blur-sm bg-black/20 px-2 py-0.5 rounded-full">
              <BookOpen className="w-3 h-3" />
              {course.totalLessons} درس
            </span>
          )}
          {course.durationMinutes > 0 && (
            <span className="flex items-center gap-1 text-white/90 text-[11px] font-semibold backdrop-blur-sm bg-black/20 px-2 py-0.5 rounded-full">
              <Clock className="w-3 h-3" />
              {fmtDuration(course.durationMinutes)}
            </span>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="p-5 flex flex-col flex-1">
        {/* Tags */}
        {course.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {course.tags.slice(0, 3).map(tag => (
              <span key={tag} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Title */}
        <h3 className="font-black text-slate-900 text-[15px] leading-snug mb-2 group-hover:text-[#0B2447] transition-colors line-clamp-2">
          {course.title}
        </h3>

        {/* Description */}
        {course.description && (
          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-3 flex-1">
            {course.description}
          </p>
        )}

        <div className="flex-1" />

        {/* Instructor */}
        {course.instructorName && (
          <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-100">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-black flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
              {course.instructorName.charAt(0)}
            </div>
            <span className="text-xs text-slate-600 font-medium">{course.instructorName}</span>
          </div>
        )}

        {/* Access info */}
        {course.allowedPackages?.length > 0 && (
          <div className="flex items-center gap-1.5 mb-3 text-[11px] text-slate-500">
            <Lock className="w-3 h-3 text-amber-500 flex-shrink-0" />
            <span>متاح بعضوية {course.allowedPackages.join("، ")}</span>
          </div>
        )}

        {/* CTA */}
        <button
          onClick={e => { e.stopPropagation(); setLocation(`/courses/${course.id}`); }}
          className="w-full py-2.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-[.98] shadow-md group-hover:shadow-lg"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
        >
          <PlayCircle className="w-4 h-4" />
          {isFree ? "ابدأ مجاناً" : "عرض الكورس"}
          <ChevronLeft className="w-3.5 h-3.5 opacity-70 group-hover:-translate-x-0.5 transition-transform" />
        </button>
      </div>
    </div>
  );
}

/* ── Stats Banner ───────────────────────────────────────────────────────── */
function StatBadge({ icon: Icon, value, label }: { icon: any; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-5 py-3">
      <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <div className="text-xl font-black text-white leading-none">{value}</div>
        <div className="text-xs text-white/70 mt-0.5">{label}</div>
      </div>
    </div>
  );
}

/* ── Main Page ──────────────────────────────────────────────────────────── */
export default function CoursesPage() {
  const [, setLocation] = useLocation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/courses").then(r => r.json()).catch(() => []),
      fetch("/api/course-categories").then(r => r.json()).catch(() => []),
    ]).then(([c, cat]) => {
      setCourses(Array.isArray(c) ? c.filter((x: Course) => x.status === "published") : []);
      setCategories(Array.isArray(cat) ? cat : []);
      setLoading(false);
    });
  }, []);

  const filtered = courses.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.title.toLowerCase().includes(q) ||
      (c.description ?? "").toLowerCase().includes(q) ||
      c.tags.some(t => t.toLowerCase().includes(q));
    const matchCat = activeCategory === null || c.categoryId === activeCategory;
    const matchType = !activeType || c.type === activeType;
    return matchSearch && matchCat && matchType;
  });

  const hasFilters = search || activeCategory !== null || activeType;

  return (
    <div className="min-h-screen bg-[#F4F7FB]" dir="rtl">
      <Navbar />

      {/* ═══ HERO ═══════════════════════════════════════════════════════ */}
      <section
        className="relative overflow-hidden py-24 px-4"
        style={{ background: "linear-gradient(155deg, #040d1f 0%, #0B2447 55%, #0d3068 85%, #0e3b72 100%)" }}
      >
        {/* dot pattern */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        {/* glow blobs */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(circle, #19A7CE, transparent 70%)" }} />
        <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, #19A7CE, transparent 70%)" }} />

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
            style={{ background: "rgba(25,167,206,0.15)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.3)" }}>
            <GraduationCap className="w-4 h-4" />
            منصة التعلم الطبي المتخصص
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-5 leading-tight tracking-tight">
            الكورسات والبرامج
            <span className="block mt-2" style={{ color: "#19A7CE" }}>التعليمية الطبية</span>
          </h1>

          <p className="text-slate-300 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            برامج تعليمية متخصصة في المسؤولية الطبية، إدارة المخاطر، والتعليم الطبي المستمر
            <span className="text-white/70"> — معتمدة دولياً</span>
          </p>

          {/* Search */}
          <div className="relative max-w-xl mx-auto mb-12">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              ref={searchRef}
              type="text"
              placeholder="ابحث عن كورس، تخصص، أو موضوع..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pr-12 pl-5 py-4 rounded-2xl bg-white/95 backdrop-blur text-slate-800 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/50 shadow-xl shadow-black/20 transition-all"
            />
            {search && (
              <button onClick={() => setSearch("")}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Stats */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <StatBadge icon={BookOpen} value={`${courses.length}+`} label="كورس متاح" />
            <StatBadge icon={Award} value="CME" label="معتمد دولياً" />
            <StatBadge icon={Shield} value="100%" label="محتوى طبي متخصص" />
          </div>
        </div>
      </section>

      {/* ═══ FILTERS ════════════════════════════════════════════════════ */}
      <section className="sticky top-[84px] z-30 bg-white/80 backdrop-blur-xl border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1.5 flex-shrink-0 pl-3 border-l border-slate-200 ml-1">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-xs font-bold text-slate-500 whitespace-nowrap">تصفية</span>
            </div>

            {/* All */}
            <button
              onClick={() => { setActiveCategory(null); setActiveType(null); }}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                !activeCategory && !activeType
                  ? "text-white shadow-md"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
              style={!activeCategory && !activeType ? { background: "linear-gradient(135deg, #0B2447, #19A7CE)" } : {}}
            >
              الكل {!loading && `(${courses.length})`}
            </button>

            {/* Categories */}
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeCategory === cat.id
                    ? "text-white shadow-md"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
                style={activeCategory === cat.id ? { background: cat.color || "#0B2447" } : {}}
              >
                {cat.name}
              </button>
            ))}

            {/* Type filters */}
            <div className="flex-shrink-0 h-5 w-px bg-slate-200 mx-1" />
            {Object.entries(TYPE_MAP).map(([key, val]) => {
              const TIcon = val.icon;
              return (
                <button
                  key={key}
                  onClick={() => setActiveType(activeType === key ? null : key)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    activeType === key ? `${val.bg} ${val.text} ring-1 ring-inset ring-current` : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <TIcon className="w-3 h-3" />
                  {val.label}
                </button>
              );
            })}

            {/* Clear */}
            {hasFilters && (
              <button
                onClick={() => { setSearch(""); setActiveCategory(null); setActiveType(null); }}
                className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-red-500 bg-red-50 hover:bg-red-100 transition-all ml-auto"
              >
                <X className="w-3 h-3" />
                مسح الكل
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ═══ COURSE GRID ════════════════════════════════════════════════ */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          /* ── Empty State ── */
          <div className="text-center py-24">
            <div className="w-24 h-24 rounded-3xl mx-auto mb-6 flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
              <BookOpen className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">
              {hasFilters ? "لا توجد نتائج مطابقة" : "لا توجد كورسات حالياً"}
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              {hasFilters
                ? "جرّب تغيير كلمة البحث أو إزالة الفلاتر"
                : "سيتم إضافة كورسات قريباً، تابعنا!"}
            </p>
            {hasFilters && (
              <button
                onClick={() => { setSearch(""); setActiveCategory(null); setActiveType(null); }}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white shadow-md hover:opacity-90 transition-opacity"
                style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
              >
                مسح الفلاتر
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Results count */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-slate-500">
                <span className="font-bold text-slate-800">{filtered.length}</span> كورس
                {hasFilters && <span className="mr-1 text-[#19A7CE]">— نتائج مصفّاة</span>}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filtered.map((course, i) => (
                <CourseCard key={course.id} course={course} index={i} />
              ))}
            </div>
          </>
        )}

        {/* ── Bottom CTA ── */}
        {!loading && courses.length > 0 && (
          <div className="mt-20 rounded-3xl overflow-hidden relative"
            style={{ background: "linear-gradient(135deg, #040d1f 0%, #0B2447 60%, #0d3068 100%)" }}>
            <div className="absolute inset-0 opacity-[0.03]"
              style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
            <div className="relative px-8 py-12 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-bold mb-4"
                style={{ background: "rgba(25,167,206,0.15)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.3)" }}>
                <Sparkles className="w-3 h-3" />
                احصل على وصول كامل
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-3">
                اشترك في العضوية للوصول إلى جميع الكورسات
              </h2>
              <p className="text-slate-400 text-sm max-w-xl mx-auto mb-7 leading-relaxed">
                احصل على وصول غير محدود لجميع الكورسات والبرامج التعليمية مع مزايا عضوية WACML
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
                {["محتوى CME معتمد", "دروس تفاعلية مع خبراء", "شهادات اجتياز معتمدة", "وصول مدى الحياة"].map(f => (
                  <span key={f} className="flex items-center gap-1.5 text-[13px] text-white/80">
                    <CheckCircle className="w-3.5 h-3.5 text-[#19A7CE]" />
                    {f}
                  </span>
                ))}
              </div>
              <button
                onClick={() => setLocation("/packages")}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-black text-[#0B2447] bg-white hover:bg-slate-50 shadow-lg hover:shadow-xl transition-all active:scale-[.98]"
              >
                <Award className="w-4 h-4" />
                استعرض خطط العضوية
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
