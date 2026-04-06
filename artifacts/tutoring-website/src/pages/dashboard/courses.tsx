import { useState, useEffect, useRef } from "react";
import {
  BookOpen, Clock, PlayCircle, CheckCircle2, BarChart2, Play,
  ArrowLeft, Award, Sparkles, GraduationCap, Target, TrendingUp,
  Flame, Trophy, Star, ChevronRight, Zap, Medal, BookMarked,
  CircleDashed, Layers, Download, Share2, Eye, Users, Calendar,
  LayoutGrid, List, Search, Filter, X, Check, Lock,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

/* ── Types ─────────────────────────────────────────────────── */
interface EnrolledCourse {
  enrollmentId: number;
  courseId: number;
  status: string;
  progress: number;
  enrolledAt: string;
  completedAt: string | null;
  expiresAt: string | null;
  course: {
    id: number;
    title: string;
    description: string | null;
    type: string;
    thumbnailUrl: string | null;
    instructorName: string | null;
    durationMinutes: number;
    totalLessons: number;
    tags: string[];
  } | null;
}

/* ── Helpers ────────────────────────────────────────────────── */
const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

function fmtDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtDuration(mins: number) {
  if (!mins || mins <= 0) return null;
  if (mins < 60) return `${mins} دقيقة`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m > 0 ? `${h}س ${m}د` : `${h} ساعة`;
}

const TYPE_LABEL: Record<string, string> = { recorded: "مسجّل", live: "مباشر", hybrid: "مختلط" };
const TYPE_DOT: Record<string, string> = { recorded: "bg-blue-500", live: "bg-red-500", hybrid: "bg-purple-500" };
const COURSE_GRADIENTS = [
  "from-[#0B2447] to-[#19A7CE]",
  "from-[#1a1a2e] to-[#16213e]",
  "from-[#0d3b66] to-[#07a0c4]",
  "from-[#1b263b] to-[#415a77]",
  "from-[#023e8a] to-[#0077b6]",
  "from-[#264653] to-[#2a9d8f]",
];

function getGradient(id: number) {
  return COURSE_GRADIENTS[id % COURSE_GRADIENTS.length];
}

/* ── Animated Counter ───────────────────────────────────────── */
function AnimCounter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef(false);
  useEffect(() => {
    if (ref.current) return;
    ref.current = true;
    let start = 0;
    const step = Math.ceil(to / 30);
    const timer = setInterval(() => {
      start = Math.min(start + step, to);
      setVal(start);
      if (start >= to) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [to]);
  return <>{val}{suffix}</>;
}

/* ── Circular Progress ──────────────────────────────────────── */
function CircularProgress({ value, size = 64 }: { value: number; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * (value / 100);
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth="4" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="url(#prog)" strokeWidth="4"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.8s ease" }}
      />
      <defs>
        <linearGradient id="prog" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#19A7CE" />
          <stop offset="100%" stopColor="#F5A623" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ── Milestone Badge ────────────────────────────────────────── */
function MilestoneBadge({ count }: { count: number }) {
  const milestones = [
    { at: 1, icon: Star, label: "أول كورس", color: "#F5A623" },
    { at: 3, icon: Medal, label: "متعلم نشط", color: "#19A7CE" },
    { at: 5, icon: Trophy, label: "متميز", color: "#F5A623" },
    { at: 10, icon: GraduationCap, label: "خبير", color: "#0B2447" },
  ];
  const earned = milestones.filter(m => count >= m.at);
  if (earned.length === 0) return null;
  return (
    <div className="flex gap-2 flex-wrap">
      {earned.map((m, i) => {
        const Icon = m.icon;
        return (
          <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold" style={{ borderColor: m.color + "40", background: m.color + "10", color: m.color }}>
            <Icon className="w-3.5 h-3.5" />
            {m.label}
          </div>
        );
      })}
    </div>
  );
}

/* ── Course Card (Grid) ─────────────────────────────────────── */
function CourseCardGrid({ e, onStart }: { e: EnrolledCourse; onStart: () => void }) {
  if (!e.course) return null;
  const isCompleted = e.status === "completed";
  const isNew = e.progress === 0;
  const dur = fmtDuration(e.course.durationMinutes);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group">
      {/* Cover */}
      <div className={`relative h-44 bg-gradient-to-br ${getGradient(e.courseId)} overflow-hidden`}>
        {e.course.thumbnailUrl ? (
          <img src={e.course.thumbnailUrl} alt={e.course.title} className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center opacity-20">
            <GraduationCap className="w-16 h-16 text-white" />
          </div>
        )}
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
          <button
            onClick={onStart}
            className="opacity-0 group-hover:opacity-100 w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white flex items-center justify-center transition-all duration-300 hover:scale-110"
          >
            <Play className="w-6 h-6 text-white fill-white mr-0.5" />
          </button>
        </div>
        {/* Badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {isCompleted && (
            <span className="flex items-center gap-1 text-[10px] font-black bg-emerald-500 text-white px-2 py-1 rounded-full shadow">
              <CheckCircle2 className="w-3 h-3" /> مكتمل
            </span>
          )}
          {isNew && !isCompleted && (
            <span className="text-[10px] font-black bg-[#F5A623] text-white px-2 py-1 rounded-full shadow">جديد</span>
          )}
          {e.course.type && (
            <span className="flex items-center gap-1 text-[10px] font-bold bg-black/40 text-white backdrop-blur-sm px-2 py-1 rounded-full">
              <span className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT[e.course.type] ?? "bg-gray-400"}`} />
              {TYPE_LABEL[e.course.type] ?? e.course.type}
            </span>
          )}
        </div>
        {/* Progress overlay at bottom */}
        <div className="absolute bottom-0 inset-x-0 h-1.5 bg-black/20">
          <div
            className="h-full transition-all duration-700"
            style={{
              width: `${e.progress}%`,
              background: isCompleted ? "#22c55e" : "linear-gradient(90deg,#19A7CE,#F5A623)",
            }}
          />
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        <h3 className="font-black text-[#0B2447] text-sm leading-snug mb-1 line-clamp-2">{e.course.title}</h3>
        {e.course.instructorName && (
          <p className="text-xs text-slate-400 mb-3 flex items-center gap-1">
            <Users className="w-3 h-3" />{e.course.instructorName}
          </p>
        )}

        {/* Progress row */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${e.progress}%`, background: isCompleted ? "#22c55e" : "linear-gradient(90deg,#19A7CE,#0B2447)" }}
            />
          </div>
          <span className="text-xs font-black" style={{ color: isCompleted ? "#059669" : "#0B2447" }}>{e.progress}%</span>
        </div>

        {/* Meta */}
        <div className="flex items-center gap-3 text-[10px] text-slate-400 mb-4">
          {e.course.totalLessons > 0 && (
            <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{e.course.totalLessons} درس</span>
          )}
          {dur && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{dur}</span>}
          <span className="flex items-center gap-1 mr-auto"><Calendar className="w-3 h-3" />{fmtDate(e.enrolledAt)}</span>
        </div>

        {/* CTA */}
        <button
          onClick={onStart}
          className="w-full py-2.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-md"
          style={{ background: isCompleted ? "linear-gradient(135deg,#059669,#10b981)" : "linear-gradient(135deg,#0B2447,#19A7CE)" }}
        >
          <Play className="w-3.5 h-3.5" />
          {isCompleted ? "مراجعة الكورس" : isNew ? "ابدأ التعلم الآن" : "استكمل من حيث توقفت"}
          <ArrowLeft className="w-3 h-3" />
        </button>

        {isCompleted && (
          <button className="w-full mt-2 py-2 rounded-xl text-xs font-bold text-emerald-700 border border-emerald-200 bg-emerald-50 flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition-colors">
            <Award className="w-3.5 h-3.5" /> تحميل الشهادة
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Course Card (List) ─────────────────────────────────────── */
function CourseCardList({ e, onStart }: { e: EnrolledCourse; onStart: () => void }) {
  if (!e.course) return null;
  const isCompleted = e.status === "completed";
  const isNew = e.progress === 0;
  const dur = fmtDuration(e.course.durationMinutes);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex">
      {/* Cover strip */}
      <div className={`w-28 sm:w-40 flex-shrink-0 bg-gradient-to-br ${getGradient(e.courseId)} relative flex items-center justify-center`}>
        {e.course.thumbnailUrl ? (
          <img src={e.course.thumbnailUrl} alt={e.course.title} className="w-full h-full object-cover" />
        ) : (
          <GraduationCap className="w-8 h-8 text-white/30" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1" style={{ background: isCompleted ? "#22c55e" : `linear-gradient(90deg, #19A7CE ${e.progress}%, transparent ${e.progress}%)` }} />
      </div>

      {/* Content */}
      <div className="flex-1 p-4 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-black text-[#0B2447] text-sm leading-snug">{e.course.title}</h3>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              {isNew && !isCompleted && <span className="text-[9px] font-black bg-[#F5A623] text-white px-1.5 py-0.5 rounded-full">جديد</span>}
            </div>
          </div>
          {e.course.instructorName && <p className="text-[10px] text-slate-400 mb-2">{e.course.instructorName}</p>}

          {/* Progress */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${e.progress}%`, background: isCompleted ? "#22c55e" : "linear-gradient(90deg,#19A7CE,#0B2447)", transition: "width 0.7s ease" }} />
            </div>
            <span className="text-xs font-black" style={{ color: isCompleted ? "#059669" : "#0B2447" }}>{e.progress}%</span>
          </div>

          <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
            {e.course.totalLessons > 0 && <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{e.course.totalLessons} درس</span>}
            {dur && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{dur}</span>}
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtDate(e.enrolledAt)}</span>
          </div>
        </div>

        {/* CTA row */}
        <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-50">
          <button
            onClick={onStart}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white active:scale-95 transition-all shadow-sm"
            style={{ background: isCompleted ? "linear-gradient(135deg,#059669,#10b981)" : "linear-gradient(135deg,#0B2447,#19A7CE)" }}
          >
            <Play className="w-3 h-3" />
            {isCompleted ? "مراجعة" : isNew ? "ابدأ" : "استكمل"}
          </button>
          {isCompleted && (
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-bold text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-colors">
              <Award className="w-3 h-3" /> الشهادة
            </button>
          )}
          <div className="mr-auto flex items-center gap-1.5">
            {e.course.tags.slice(0, 2).map((tag, i) => (
              <span key={i} className="text-[9px] bg-[#19A7CE]/10 text-[#0B2447] px-2 py-0.5 rounded-full font-medium">{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Continue Learning Banner ───────────────────────────────── */
function ContinueLearning({ e, onStart }: { e: EnrolledCourse; onStart: () => void }) {
  if (!e.course) return null;
  const lessonsLeft = e.course.totalLessons > 0
    ? Math.round(e.course.totalLessons * (1 - e.progress / 100))
    : null;

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${getGradient(e.courseId)} p-6 shadow-xl`}>
      {/* Decorative blobs */}
      <div className="absolute -top-8 -left-8 w-32 h-32 rounded-full bg-white/5" />
      <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full bg-white/5" />

      <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {/* Icon */}
        <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center flex-shrink-0 border border-white/20">
          <GraduationCap className="w-8 h-8 text-white" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-white/60 text-xs font-bold mb-0.5 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#F5A623]" /> استكمل من حيث توقفت
          </p>
          <h3 className="text-white font-black text-lg leading-snug mb-2 truncate">{e.course.title}</h3>
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-1 max-w-48 h-2 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#19A7CE] to-[#F5A623]" style={{ width: `${e.progress}%`, transition: "width 0.8s ease" }} />
            </div>
            <span className="text-white font-black text-sm">{e.progress}%</span>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-white/60">
            {e.course.totalLessons > 0 && <span>{e.course.totalLessons} درس</span>}
            {lessonsLeft !== null && lessonsLeft > 0 && <span className="text-[#F5A623] font-bold">{lessonsLeft} درس متبقي</span>}
            {e.course.instructorName && <span>{e.course.instructorName}</span>}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={onStart}
          className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-black text-sm transition-all active:scale-95 shadow-lg flex-shrink-0 border border-white/20"
          style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)", color: "white" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.25)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.15)"; }}
        >
          <Play className="w-4 h-4 fill-white" />
          استكمل التعلم
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Dashboard Page
══════════════════════════════════════════════════════════════ */
export default function MyCoursesPage() {
  const { token, student } = useAuth();
  const [, setLocation] = useLocation();
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/student/my-courses", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => { setEnrollments(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token]);

  /* ── Derived data ── */
  const stats = {
    total: enrollments.length,
    active: enrollments.filter(e => e.status === "active").length,
    completed: enrollments.filter(e => e.status === "completed").length,
    avgProgress: enrollments.length > 0 ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length) : 0,
    totalHours: Math.round(enrollments.reduce((s, e) => s + (e.course?.durationMinutes ?? 0), 0) / 60),
  };

  const inProgress = enrollments.filter(e => e.status === "active" && e.progress > 0);
  const continueCourse = inProgress.sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())[0] ?? null;

  const filtered = enrollments
    .filter(e => filter === "all" || e.status === filter)
    .filter(e => !search || e.course?.title.toLowerCase().includes(search.toLowerCase()));

  const goLearn = (courseId: number) => setLocation(`/courses/${courseId}/learn`);

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="space-y-5 animate-pulse" dir="rtl">
        <div className="h-32 bg-slate-100 rounded-2xl" />
        <div className="grid grid-cols-4 gap-3">
          {[1,2,3,4].map(i => <div key={i} className="h-20 bg-slate-100 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[1,2].map(i => <div key={i} className="h-72 bg-slate-100 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">

      {/* ══ HERO BANNER ══════════════════════════════════════════ */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B2447] via-[#0d3057] to-[#19A7CE] p-6 sm:p-8 shadow-xl">
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute -bottom-8 right-20 w-28 h-28 rounded-full bg-[#F5A623]/10" />
        <div className="absolute top-4 left-4 opacity-10">
          <GraduationCap className="w-24 h-24 text-white" />
        </div>

        <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="flex-1">
            <p className="text-[#19A7CE] text-xs font-bold mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F5A623]" /> مرحباً بك في مساحة التعلم
            </p>
            <h1 className="text-white font-black text-2xl sm:text-3xl mb-1">
              {student?.name ? `أهلاً، ${student.name.split(" ")[0]}!` : "دوراتي التعليمية"}
            </h1>
            <p className="text-white/50 text-sm">
              {stats.total === 0
                ? "ابدأ رحلتك التعليمية مع WACML"
                : `لديك ${stats.total} دورة · أكملت ${stats.completed} · متوسط تقدمك ${stats.avgProgress}%`}
            </p>
            {stats.total > 0 && <MilestoneBadge count={stats.completed} />}
          </div>

          {/* Overall progress circle */}
          {stats.total > 0 && (
            <div className="flex flex-col items-center flex-shrink-0">
              <div className="relative">
                <CircularProgress value={stats.avgProgress} size={80} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white font-black text-sm">{stats.avgProgress}%</span>
                </div>
              </div>
              <p className="text-white/40 text-[10px] mt-1">متوسط التقدم</p>
            </div>
          )}
        </div>
      </div>

      {/* ══ STATS STRIP ══════════════════════════════════════════ */}
      {stats.total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "دوراتي", value: stats.total, icon: BookOpen, color: "#0B2447", bg: "from-[#0B2447]/5 to-[#19A7CE]/5", border: "#0B2447" },
            { label: "قيد الدراسة", value: stats.active, icon: Flame, color: "#F5A623", bg: "from-[#F5A623]/10 to-orange-50", border: "#F5A623" },
            { label: "مكتملة", value: stats.completed, icon: Trophy, color: "#059669", bg: "from-emerald-50 to-teal-50", border: "#059669" },
            { label: "ساعات دراسية", value: stats.totalHours, icon: Clock, color: "#19A7CE", bg: "from-[#19A7CE]/10 to-cyan-50", border: "#19A7CE" },
          ].map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className={`bg-gradient-to-br ${s.bg} rounded-2xl p-4 border`} style={{ borderColor: s.color + "25" }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: s.color + "20" }}>
                    <Icon className="w-4 h-4" style={{ color: s.color }} />
                  </div>
                  <TrendingUp className="w-3 h-3 opacity-30" style={{ color: s.color }} />
                </div>
                <div className="text-2xl font-black" style={{ color: s.color }}>
                  <AnimCounter to={s.value} />
                </div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">{s.label}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══ CONTINUE LEARNING ════════════════════════════════════ */}
      {continueCourse && (
        <div>
          <ContinueLearning e={continueCourse} onStart={() => goLearn(continueCourse.courseId)} />
        </div>
      )}

      {/* ══ EMPTY STATE ══════════════════════════════════════════ */}
      {enrollments.length === 0 && (
        <div className="relative overflow-hidden bg-white rounded-3xl border border-slate-100 shadow-sm py-16 px-8 text-center">
          <div className="absolute inset-0 bg-gradient-to-br from-[#19A7CE]/5 to-[#0B2447]/5 pointer-events-none" />
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-[#19A7CE]/30">
              <GraduationCap className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-xl font-black text-[#0B2447] mb-2">ابدأ رحلتك التعليمية</h3>
            <p className="text-slate-400 text-sm mb-8 max-w-sm mx-auto leading-relaxed">
              لم تسجّل في أي دورة بعد. استكشف دوراتنا المتخصصة في المسؤولية الطبية وطوّر مهاراتك.
            </p>
            <button
              onClick={() => setLocation("/courses")}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-white font-black text-sm shadow-xl shadow-[#19A7CE]/30 active:scale-95 transition-all"
              style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
            >
              <Zap className="w-4 h-4" />
              استكشف الدورات
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ══ COURSES LIST ════════════════════════════════════════ */}
      {enrollments.length > 0 && (
        <div>
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-5">
            <h2 className="font-black text-[#0B2447] text-lg flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#19A7CE]" /> جميع دوراتي
            </h2>

            <div className="flex-1" />

            {/* Search */}
            <div className="relative flex-1 sm:flex-none sm:w-48">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث عن دورة..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-right bg-white"
              />
              {search && <button onClick={() => setSearch("")} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500"><X className="w-3 h-3" /></button>}
            </div>

            {/* Filter tabs */}
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              {(["all", "active", "completed"] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${filter === f ? "bg-white text-[#0B2447] shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                >
                  {f === "all" ? `الكل (${stats.total})` : f === "active" ? `نشطة (${stats.active})` : `مكتملة (${stats.completed})`}
                </button>
              ))}
            </div>

            {/* View toggle */}
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-lg transition-all ${viewMode === "grid" ? "bg-white shadow-sm text-[#0B2447]" : "text-slate-400"}`}>
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? "bg-white shadow-sm text-[#0B2447]" : "text-slate-400"}`}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* No search results */}
          {filtered.length === 0 && (
            <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-400 text-sm font-medium">لا توجد نتائج</p>
              <button onClick={() => { setSearch(""); setFilter("all"); }} className="mt-2 text-[#19A7CE] text-xs hover:underline">إعادة تعيين</button>
            </div>
          )}

          {/* Grid view */}
          {viewMode === "grid" && filtered.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map(e => (
                <CourseCardGrid key={e.enrollmentId} e={e} onStart={() => goLearn(e.courseId)} />
              ))}
            </div>
          )}

          {/* List view */}
          {viewMode === "list" && filtered.length > 0 && (
            <div className="space-y-3">
              {filtered.map(e => (
                <CourseCardList key={e.enrollmentId} e={e} onStart={() => goLearn(e.courseId)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══ GO TO COURSES CTA ════════════════════════════════════ */}
      {enrollments.length > 0 && (
        <div className="bg-gradient-to-br from-slate-50 to-[#19A7CE]/5 rounded-2xl border border-[#19A7CE]/10 p-6 flex items-center justify-between">
          <div>
            <h4 className="font-black text-[#0B2447] mb-0.5">هل تريد المزيد من الدورات؟</h4>
            <p className="text-slate-400 text-xs">استكشف كتالوج دوراتنا المتخصصة في المسؤولية الطبية</p>
          </div>
          <button
            onClick={() => setLocation("/courses")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-sm shadow-md active:scale-95 transition-all flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
          >
            <BookMarked className="w-4 h-4" />
            الكتالوج
          </button>
        </div>
      )}
    </div>
  );
}
