import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import {
  PlayCircle, Clock, BookOpen, Users, ChevronDown, ChevronLeft,
  CheckCircle, Lock, Eye, Video, HelpCircle, FileText, Wifi,
  Award, Shield, Star, GraduationCap, Globe, Download, Medal,
  HeartPulse, ArrowLeft, Loader2, CheckCircle2, AlertCircle, Sparkles,
} from "lucide-react";

/* ── Types ─────────────────────────────────────────────────────────────── */
interface Course {
  id: number;
  title: string;
  description: string | null;
  type: "recorded" | "interactive" | "quiz";
  status: string;
  thumbnailUrl: string | null;
  instructorName: string | null;
  price: number;
  durationMinutes: number;
  totalLessons: number;
  tags: string[];
  allowedPackages: string[];
}

interface Lesson {
  id: number;
  title: string;
  type: "video" | "quiz" | "document" | "text" | "zoom";
  durationMinutes: number;
  isPreview: boolean;
  isLocked: boolean;
  sortOrder: number;
}

interface Chapter {
  id: number;
  title: string;
  description: string;
  sortOrder: number;
  lessons: Lesson[];
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
const TYPE_ICONS: Record<string, React.ElementType> = {
  video: PlayCircle, quiz: HelpCircle, document: FileText,
  text: Eye, zoom: Wifi,
};
const TYPE_LABELS: Record<string, string> = {
  video: "فيديو", quiz: "اختبار", document: "ملف", text: "نص", zoom: "Zoom",
};
const COURSE_TYPE_MAP: Record<string, { label: string; color: string }> = {
  recorded:    { label: "كورس مسجّل",   color: "#19A7CE" },
  interactive: { label: "جلسات تفاعلية", color: "#10b981" },
  quiz:        { label: "اختبارات",      color: "#f59e0b" },
};

function fmtDuration(minutes: number) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60), m = minutes % 60;
  if (h && m) return `${h}س ${m}د`;
  return h ? `${h} ساعة` : `${m} دقيقة`;
}

/* ── What You'll Learn ─────────────────────────────────────────────────── */
const LEARN_POINTS = [
  "أسس ومبادئ المسؤولية الطبية",
  "كيفية التعامل مع دعاوى الإهمال الطبي",
  "استراتيجيات إدارة المخاطر في القطاع الصحي",
  "أفضل الممارسات في توثيق السجلات الطبية",
  "اللوائح التنظيمية والقانونية الطبية",
  "آليات التحكيم والفصل في النزاعات الطبية",
];

/* ── Course Includes ───────────────────────────────────────────────────── */
const INCLUDES = [
  { icon: Video,      label: "محتوى فيديو عالي الجودة" },
  { icon: Download,   label: "موارد قابلة للتحميل" },
  { icon: Globe,      label: "وصول مدى الحياة" },
  { icon: Medal,      label: "شهادة إتمام معتمدة" },
  { icon: Shield,     label: "ضمان استرداد 30 يوم" },
];

/* ── Curriculum Lesson Row ───────────────────────────────────────────────── */
function LessonRow({ lesson }: { lesson: Lesson }) {
  const LIcon = TYPE_ICONS[lesson.type] ?? PlayCircle;
  const locked = lesson.isLocked;
  const preview = lesson.isPreview;

  return (
    <div className={`flex items-center gap-3 px-4 py-3 border-b border-slate-50 last:border-0 transition-colors ${locked ? "opacity-60" : "hover:bg-slate-50/60"}`}>
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
        locked ? "bg-slate-100" : preview ? "bg-emerald-50" : "bg-[#19A7CE]/10"
      }`}>
        {locked
          ? <Lock className="w-3.5 h-3.5 text-slate-400" />
          : <LIcon className="w-3.5 h-3.5 text-[#19A7CE]" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium leading-tight ${locked ? "text-slate-400" : "text-slate-700"}`}>
          {lesson.title || "درس بدون عنوان"}
        </p>
        <p className="text-[11px] text-slate-400 mt-0.5">{TYPE_LABELS[lesson.type] ?? "درس"}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {preview && !locked && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">معاينة</span>
        )}
        {lesson.durationMinutes > 0 && (
          <span className="text-[11px] text-slate-400">{fmtDuration(lesson.durationMinutes)}</span>
        )}
        {locked && <Lock className="w-3 h-3 text-slate-300" />}
      </div>
    </div>
  );
}

/* ── Chapter Accordion ───────────────────────────────────────────────────── */
function ChapterAccordion({ chapter, index, defaultOpen }: { chapter: Chapter; index: number; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? index === 0);
  const totalDuration = chapter.lessons.reduce((s, l) => s + l.durationMinutes, 0);

  return (
    <div className="border border-slate-200 rounded-2xl overflow-hidden mb-3 shadow-sm">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-5 py-4 text-right bg-white hover:bg-slate-50/80 transition-colors"
      >
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-black flex-shrink-0"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
          {index + 1}
        </div>
        <div className="flex-1 text-right">
          <p className="text-[13px] font-bold text-slate-800">{chapter.title}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {chapter.lessons.length} درس
            {totalDuration > 0 && ` · ${fmtDuration(totalDuration)}`}
          </p>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 flex-shrink-0 ${open ? "rotate-180" : ""}`} />
      </button>

      <div className={`overflow-hidden transition-all duration-300 ${open ? "max-h-[2000px]" : "max-h-0"}`}>
        <div className="bg-slate-50/50">
          {chapter.lessons.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-6">لا توجد دروس في هذا الفصل بعد</p>
          ) : (
            chapter.lessons.map(lesson => <LessonRow key={lesson.id} lesson={lesson} />)
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Enroll Button ─────────────────────────────────────────────────────── */
function EnrollButton({
  course, enrolled, enrolling, onEnroll,
}: {
  course: Course; enrolled: boolean; enrolling: boolean; onEnroll: () => void;
}) {
  const [, setLocation] = useLocation();
  const isFree = !course.price;

  if (enrolled) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 justify-center py-3 px-4 rounded-2xl bg-emerald-50 border border-emerald-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span className="text-sm font-bold text-emerald-700">أنت مسجّل في هذا الكورس</span>
        </div>
        <button
          onClick={() => setLocation("/dashboard/courses")}
          className="w-full py-3.5 rounded-2xl text-sm font-black text-white shadow-lg hover:shadow-xl transition-all hover:opacity-90 active:scale-[.98] flex items-center justify-center gap-2"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
        >
          <PlayCircle className="w-4 h-4" />
          استكمل التعلم
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onEnroll}
      disabled={enrolling}
      className="w-full py-4 rounded-2xl text-base font-black text-white shadow-xl hover:shadow-2xl transition-all hover:opacity-90 active:scale-[.98] flex items-center justify-center gap-2 disabled:opacity-70"
      style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
    >
      {enrolling ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <GraduationCap className="w-5 h-5" />
      )}
      {enrolling ? "جاري التسجيل..." : isFree ? "ابدأ مجاناً الآن" : "سجّل في الكورس"}
      {!enrolling && <ArrowLeft className="w-4 h-4" />}
    </button>
  );
}

/* ── Main Page ─────────────────────────────────────────────────────────── */
export default function CourseDetailPage() {
  const [, params] = useRoute("/courses/:id");
  const [, setLocation] = useLocation();
  const courseId = parseInt(params?.id ?? "", 10);

  const { student, token, isAuthenticated } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [curriculum, setCurriculum] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMsg, setEnrollMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"about" | "curriculum">("about");
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isNaN(courseId)) return;
    Promise.all([
      fetch(`/api/courses/${courseId}`).then(r => r.json()).catch(() => null),
      fetch(`/api/courses/${courseId}/curriculum`).then(r => r.json()).catch(() => []),
    ]).then(([c, cur]) => {
      if (c && !c.error) setCourse(c);
      if (Array.isArray(cur)) setCurriculum(cur);
      setLoading(false);
    });
  }, [courseId]);

  useEffect(() => {
    if (!isAuthenticated || !token || isNaN(courseId)) return;
    fetch(`/api/auth/student/enrollment-status/${courseId}`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.json()).then(d => setEnrolled(d.enrolled)).catch(() => {});
  }, [isAuthenticated, token, courseId]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      setLocation(`/login?redirect=/courses/${courseId}`);
      return;
    }
    setEnrolling(true);
    setEnrollMsg(null);
    try {
      const r = await fetch("/api/auth/student/enroll-course", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courseId }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "فشل التسجيل");
      setEnrolled(true);
      setEnrollMsg({ type: "success", text: "تم التسجيل بنجاح! مرحباً بك في الكورس." });
    } catch (err: any) {
      setEnrollMsg({ type: "error", text: err.message });
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB]" dir="rtl">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin mx-auto mb-3" style={{ color: "#19A7CE" }} />
            <p className="text-slate-500 text-sm">جاري تحميل الكورس...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F4F7FB]" dir="rtl">
        <Navbar />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <h2 className="text-xl font-black text-slate-700 mb-2">الكورس غير موجود</h2>
            <button onClick={() => setLocation("/courses")}
              className="text-sm font-bold px-5 py-2 rounded-xl text-white mt-2"
              style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
              العودة للكورسات
            </button>
          </div>
        </div>
      </div>
    );
  }

  const typeInfo = COURSE_TYPE_MAP[course.type] ?? COURSE_TYPE_MAP.recorded;
  const totalLessons = curriculum.reduce((s, ch) => s + ch.lessons.length, 0);
  const totalDuration = curriculum.reduce((s, ch) => s + ch.lessons.reduce((ls, l) => ls + l.durationMinutes, 0), 0);
  const isFree = !course.price;

  return (
    <div className="min-h-screen bg-[#F4F7FB]" dir="rtl">
      <Navbar />

      {/* ═══ HERO ══════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden"
        style={{ background: "linear-gradient(155deg, #040d1f 0%, #0B2447 55%, #0d3068 85%, #0e3b72 100%)" }}>
        {/* thumbnail overlay */}
        {course.thumbnailUrl && (
          <div className="absolute inset-0">
            <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover opacity-10" />
            <div className="absolute inset-0" style={{ background: "linear-gradient(to left, rgba(4,13,31,0.95) 0%, rgba(11,36,71,0.92) 60%, rgba(13,48,104,0.85) 100%)" }} />
          </div>
        )}
        {/* dot grid */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-white/50 text-xs mb-6">
            <button onClick={() => setLocation("/")} className="hover:text-white/80 transition-colors">الرئيسية</button>
            <ChevronLeft className="w-3 h-3" />
            <button onClick={() => setLocation("/courses")} className="hover:text-white/80 transition-colors">الكورسات</button>
            <ChevronLeft className="w-3 h-3" />
            <span className="text-white/70 truncate max-w-[160px]">{course.title}</span>
          </div>

          <div className="grid lg:grid-cols-[1fr_380px] gap-10 items-start">
            {/* Left hero content */}
            <div>
              {/* Type + tags badges */}
              <div className="flex flex-wrap gap-2 mb-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white border border-white/20"
                  style={{ background: "rgba(25,167,206,0.2)" }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#19A7CE]" />
                  {typeInfo.label}
                </span>
                {isFree && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-500/30">
                    <Sparkles className="w-3 h-3" /> مجاني
                  </span>
                )}
                {course.tags?.slice(0, 2).map(t => (
                  <span key={t} className="px-3 py-1 rounded-full text-xs font-medium text-white/60 bg-white/10 border border-white/10">{t}</span>
                ))}
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight mb-5 max-w-2xl">
                {course.title}
              </h1>

              {/* Description */}
              {course.description && (
                <p className="text-white/70 text-base leading-relaxed mb-7 max-w-xl">
                  {course.description}
                </p>
              )}

              {/* Stats row */}
              <div className="flex flex-wrap gap-5 mb-6">
                {[
                  { icon: BookOpen, value: `${totalLessons || course.totalLessons} درس`, label: "إجمالي الدروس" },
                  { icon: Clock, value: fmtDuration(totalDuration || course.durationMinutes), label: "مدة الكورس" },
                  { icon: GraduationCap, value: curriculum.length ? `${curriculum.length} فصل` : "—", label: "الفصول" },
                ].map(({ icon: Icon, value, label }) => (
                  <div key={label} className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#19A7CE]" />
                    </div>
                    <div>
                      <div className="text-base font-black text-white leading-none">{value}</div>
                      <div className="text-[11px] text-white/50 mt-0.5">{label}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Instructor */}
              {course.instructorName && (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-base flex-shrink-0"
                    style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)" }}>
                    {course.instructorName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-white text-sm font-bold">{course.instructorName}</div>
                    <div className="text-white/50 text-xs">المحاضر</div>
                  </div>
                </div>
              )}
            </div>

            {/* Right — Sticky Enrollment Card (visible on desktop) */}
            <div ref={sidebarRef} className="hidden lg:block">
              <EnrollmentCard
                course={course} enrolled={enrolled} enrolling={enrolling}
                onEnroll={handleEnroll} msg={enrollMsg}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ═══ MOBILE ENROLL BANNER ═══════════════════════════════════════ */}
      <div className="lg:hidden px-4 -mt-4 relative z-10 mb-4">
        <div className="bg-white rounded-2xl shadow-xl p-5 border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <span className="text-2xl font-black" style={{ color: "#0B2447" }}>
              {isFree ? "مجاني" : `${course.price.toLocaleString("ar-SA")} ر.س`}
            </span>
            {!isFree && <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-lg">ادفع مرة واحدة</span>}
          </div>
          <EnrollButton course={course} enrolled={enrolled} enrolling={enrolling} onEnroll={handleEnroll} />
          {enrollMsg && (
            <div className={`mt-3 flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl ${
              enrollMsg.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
            }`}>
              {enrollMsg.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {enrollMsg.text}
            </div>
          )}
        </div>
      </div>

      {/* ═══ MAIN CONTENT ═══════════════════════════════════════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-[1fr_380px] gap-8 items-start">

          {/* ── Left Content ── */}
          <div>
            {/* Tabs */}
            <div className="flex gap-1 bg-white rounded-2xl p-1.5 border border-slate-100 shadow-sm mb-8 w-fit">
              {(["about", "curriculum"] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    activeTab === tab
                      ? "text-white shadow-md"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  style={activeTab === tab ? { background: "linear-gradient(135deg, #0B2447, #19A7CE)" } : {}}
                >
                  {tab === "about" ? "عن الكورس" : "محتوى الكورس"}
                </button>
              ))}
            </div>

            {/* ── About Tab ── */}
            {activeTab === "about" && (
              <div className="space-y-8">
                {/* What you'll learn */}
                <div className="bg-white rounded-3xl p-7 border border-slate-100 shadow-sm">
                  <h2 className="text-lg font-black text-slate-800 mb-5 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    ما ستتعلمه
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {LEARN_POINTS.map((point, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <CheckCircle className="w-4 h-4 text-[#19A7CE] flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-slate-700 leading-relaxed">{point}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Description */}
                {course.description && (
                  <div className="bg-white rounded-3xl p-7 border border-slate-100 shadow-sm">
                    <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                        <BookOpen className="w-4 h-4 text-white" />
                      </div>
                      عن هذا الكورس
                    </h2>
                    <p className="text-slate-600 leading-relaxed text-sm">{course.description}</p>
                  </div>
                )}

                {/* Requirements */}
                <div className="bg-white rounded-3xl p-7 border border-slate-100 shadow-sm">
                  <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                      <AlertCircle className="w-4 h-4 text-white" />
                    </div>
                    المتطلبات
                  </h2>
                  <div className="space-y-2">
                    {["لا يشترط خبرة مسبقة في المجال القانوني", "شهادة طبية أو دراسة في القطاع الصحي مفيدة", "رغبة في التطوير المهني والتعلم المستمر"].map((req, i) => (
                      <div key={i} className="flex items-center gap-2.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#19A7CE] flex-shrink-0" />
                        <span className="text-sm text-slate-600">{req}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tags */}
                {course.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {course.tags.map(tag => (
                      <span key={tag} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-600">{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Curriculum Tab ── */}
            {activeTab === "curriculum" && (
              <div>
                {/* Stats bar */}
                <div className="flex items-center gap-4 mb-6 text-sm text-slate-500 bg-white px-5 py-3.5 rounded-2xl border border-slate-100 shadow-sm">
                  <span className="font-bold text-slate-700">{curriculum.length} فصل</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                  <span>{totalLessons} درس</span>
                  {totalDuration > 0 && (
                    <>
                      <span className="w-1 h-1 rounded-full bg-slate-300" />
                      <span>{fmtDuration(totalDuration)} إجمالي</span>
                    </>
                  )}
                </div>

                {curriculum.length === 0 ? (
                  <div className="text-center py-16 bg-white rounded-3xl border border-slate-100">
                    <BookOpen className="w-10 h-10 mx-auto mb-3 text-slate-200" />
                    <p className="text-slate-400 text-sm">لم يُضَف محتوى للكورس بعد</p>
                  </div>
                ) : (
                  curriculum.map((ch, i) => (
                    <ChapterAccordion key={ch.id} chapter={ch} index={i} defaultOpen={i === 0} />
                  ))
                )}
              </div>
            )}
          </div>

          {/* ── Right Sticky Sidebar (Desktop) ── */}
          <div className="hidden lg:block sticky top-[100px]">
            <EnrollmentCard
              course={course} enrolled={enrolled} enrolling={enrolling}
              onEnroll={handleEnroll} msg={enrollMsg}
            />
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

/* ── Enrollment Card ─────────────────────────────────────────────────────── */
function EnrollmentCard({
  course, enrolled, enrolling, onEnroll, msg,
}: {
  course: Course; enrolled: boolean; enrolling: boolean; onEnroll: () => void;
  msg: { type: "success" | "error"; text: string } | null;
}) {
  const isFree = !course.price;

  return (
    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
      {/* Thumbnail / gradient top */}
      <div className="relative h-44 overflow-hidden">
        {course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #040d1f, #0B2447, #19A7CE)" }}>
            <GraduationCap className="w-16 h-16 text-white/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        {/* Preview badge */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 text-white text-[11px] font-bold">
          <Eye className="w-3 h-3" /> معاينة متاحة
        </div>
      </div>

      <div className="p-6">
        {/* Price */}
        <div className="flex items-center justify-between mb-5">
          <div>
            {isFree ? (
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-emerald-500" />
                <span className="text-3xl font-black text-emerald-600">مجاني</span>
              </div>
            ) : (
              <div>
                <span className="text-3xl font-black" style={{ color: "#0B2447" }}>
                  {course.price.toLocaleString("ar-SA")}
                </span>
                <span className="text-base font-bold text-slate-500 mr-1">ر.س</span>
              </div>
            )}
          </div>
          {!isFree && (
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-100">
              دفع لمرة واحدة
            </span>
          )}
        </div>

        {/* Enroll button */}
        <EnrollButton course={course} enrolled={enrolled} enrolling={enrolling} onEnroll={onEnroll} />

        {/* Message */}
        {msg && (
          <div className={`mt-3 flex items-center gap-2 text-xs font-semibold px-3 py-2.5 rounded-xl ${
            msg.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-red-50 text-red-600 border border-red-100"
          }`}>
            {msg.type === "success" ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            {msg.text}
          </div>
        )}

        <p className="text-[11px] text-slate-400 text-center mt-3">ضمان استرداد الأموال خلال 30 يوم</p>

        {/* Divider */}
        <div className="border-t border-slate-100 my-5" />

        {/* Includes */}
        <h3 className="text-xs font-black text-slate-700 mb-3 uppercase tracking-wide">هذا الكورس يشمل</h3>
        <div className="space-y-3">
          {INCLUDES.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2.5">
              <Icon className="w-4 h-4 flex-shrink-0" style={{ color: "#19A7CE" }} />
              <span className="text-xs text-slate-600">{label}</span>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="border-t border-slate-100 my-5" />

        {/* Security badges */}
        <div className="flex items-center justify-center gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Shield className="w-3.5 h-3.5 text-[#19A7CE]" />
            دفع آمن
          </div>
          <div className="w-px h-3 bg-slate-200" />
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Award className="w-3.5 h-3.5 text-[#F5A623]" />
            شهادة معتمدة
          </div>
          <div className="w-px h-3 bg-slate-200" />
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
            CME معتمد
          </div>
        </div>
      </div>
    </div>
  );
}
