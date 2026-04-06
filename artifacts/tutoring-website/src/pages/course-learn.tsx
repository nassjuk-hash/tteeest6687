import { useState, useEffect, useCallback, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import {
  ChevronLeft, ChevronRight, CheckCircle2, Circle, Lock, Play,
  FileText, HelpCircle, AlignLeft, BookOpen, Menu, X, Award,
  Loader2, AlertCircle, ChevronDown, ChevronUp, Video, Volume2,
  Download, ExternalLink, SkipBack, SkipForward, Home, Layers,
  BarChart2, Clock, CheckCheck, Zap, Globe,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

/* ── Types ─────────────────────────────────────────────────── */
interface Lesson {
  id: number;
  chapterId: number;
  courseId: number;
  title: string;
  type: "video" | "quiz" | "document" | "text" | "zoom";
  videoUrl?: string;
  videoType?: string;
  fileUrl?: string;
  quizData?: { questions: QuizQuestion[] };
  durationMinutes: number;
  sortOrder: number;
  isPreview: boolean;
  isActive: boolean;
  isLocked: boolean;
  content?: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

interface Chapter {
  id: number;
  courseId: number;
  title: string;
  sortOrder: number;
  lessons: Lesson[];
}

interface Course {
  id: number;
  title: string;
  totalLessons: number;
  instructorName?: string;
  thumbnailUrl?: string;
}

/* ── Helpers ────────────────────────────────────────────────── */
const LESSON_ICONS: Record<string, React.ElementType> = {
  video: Play,
  zoom: Globe,
  document: FileText,
  text: AlignLeft,
  quiz: HelpCircle,
};

const LESSON_LABEL: Record<string, string> = {
  video: "فيديو",
  zoom: "Zoom مباشر",
  document: "ملف",
  text: "نص",
  quiz: "اختبار",
};

function fmtDuration(mins: number) {
  if (!mins) return "";
  if (mins < 60) return `${mins} د`;
  return `${Math.floor(mins / 60)}س ${mins % 60 > 0 ? `${mins % 60}د` : ""}`;
}

function getAllLessons(chapters: Chapter[]): Lesson[] {
  return chapters.flatMap((c) => c.lessons);
}

/* ── Video Player ───────────────────────────────────────────── */
function VideoPlayer({ url, videoType }: { url?: string; videoType?: string }) {
  if (!url) return (
    <div className="aspect-video bg-black flex items-center justify-center">
      <div className="text-center text-white/50">
        <Video className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p className="text-sm">لا يوجد فيديو لهذا الدرس</p>
      </div>
    </div>
  );

  const isYoutube = url.includes("youtube.com") || url.includes("youtu.be");
  const isVimeo = url.includes("vimeo.com");

  if (isYoutube) {
    const vid = url.includes("watch?v=") ? url.split("watch?v=")[1]?.split("&")[0]
      : url.includes("youtu.be/") ? url.split("youtu.be/")[1]?.split("?")[0]
      : url.split("/embed/")[1]?.split("?")[0] || "";
    return (
      <div className="aspect-video bg-black">
        <iframe
          src={`https://www.youtube.com/embed/${vid}?autoplay=0&rel=0`}
          className="w-full h-full"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        />
      </div>
    );
  }
  if (isVimeo) {
    const vid = url.split("vimeo.com/")[1]?.split("?")[0] || "";
    return (
      <div className="aspect-video bg-black">
        <iframe
          src={`https://player.vimeo.com/video/${vid}`}
          className="w-full h-full"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="aspect-video bg-black">
      <video src={url} controls className="w-full h-full" controlsList="nodownload">
        متصفحك لا يدعم تشغيل الفيديو
      </video>
    </div>
  );
}

/* ── Quiz Player ────────────────────────────────────────────── */
function QuizPlayer({ questions, onComplete }: { questions: QuizQuestion[]; onComplete: () => void }) {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(questions.length).fill(null));
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);

  if (!questions || questions.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="text-center">
          <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>لا توجد أسئلة في هذا الاختبار</p>
        </div>
      </div>
    );
  }

  const q = questions[current];
  const correct = answers.filter((a, i) => a === questions[i].correctIndex).length;
  const pct = Math.round((correct / questions.length) * 100);

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 ${pct >= 60 ? "bg-emerald-100" : "bg-red-100"}`}>
          {pct >= 60 ? <CheckCheck className="w-10 h-10 text-emerald-600" /> : <AlertCircle className="w-10 h-10 text-red-500" />}
        </div>
        <h3 className="text-2xl font-black mb-2" style={{ color: pct >= 60 ? "#059669" : "#dc2626" }}>
          {pct >= 60 ? "أحسنت! نجحت في الاختبار" : "حاول مجدداً"}
        </h3>
        <p className="text-slate-500 mb-6">
          حصلت على <span className="font-black text-2xl mx-1" style={{ color: "#0B2447" }}>{pct}%</span>
          ({correct}/{questions.length} إجابة صحيحة)
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => { setAnswers(Array(questions.length).fill(null)); setCurrent(0); setSelected(null); setSubmitted(false); setDone(false); }}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
          >
            إعادة الاختبار
          </button>
          {pct >= 60 && (
            <button
              onClick={onComplete}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white flex items-center gap-2"
              style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
            >
              <CheckCircle2 className="w-4 h-4" /> تم الانتهاء
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Progress */}
      <div className="flex items-center justify-between mb-6">
        <span className="text-sm text-slate-500 font-medium">سؤال {current + 1} من {questions.length}</span>
        <div className="flex gap-1.5">
          {questions.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full transition-all ${i < current ? "bg-emerald-400" : i === current ? "bg-[#19A7CE]" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>

      {/* Question */}
      <div className="bg-slate-50 rounded-2xl p-6 mb-5">
        <p className="text-[#0B2447] font-bold text-lg leading-relaxed">{q.question}</p>
      </div>

      {/* Options */}
      <div className="space-y-3 mb-6">
        {q.options.map((opt, i) => {
          const isSelected = selected === i;
          const isCorrect = submitted && i === q.correctIndex;
          const isWrong = submitted && isSelected && i !== q.correctIndex;
          return (
            <button
              key={i}
              disabled={submitted}
              onClick={() => setSelected(i)}
              className={`w-full p-4 rounded-xl border-2 text-right font-medium text-sm transition-all flex items-center gap-3 ${
                isCorrect ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                : isWrong ? "border-red-400 bg-red-50 text-red-600"
                : isSelected ? "border-[#19A7CE] bg-[#19A7CE]/5 text-[#0B2447]"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 text-xs font-black ${
                isCorrect ? "border-emerald-500 bg-emerald-500 text-white"
                : isWrong ? "border-red-400 bg-red-400 text-white"
                : isSelected ? "border-[#19A7CE] bg-[#19A7CE] text-white"
                : "border-slate-300 text-slate-400"
              }`}>
                {String.fromCharCode(65 + i)}
              </div>
              {opt}
            </button>
          );
        })}
      </div>

      {/* Action */}
      <div className="flex gap-3">
        {!submitted ? (
          <button
            onClick={() => { if (selected !== null) { const a = [...answers]; a[current] = selected; setAnswers(a); setSubmitted(true); } }}
            disabled={selected === null}
            className="flex-1 py-3 rounded-xl font-bold text-sm text-white disabled:opacity-50"
            style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
          >
            تأكيد الإجابة
          </button>
        ) : (
          <button
            onClick={() => {
              if (current < questions.length - 1) { setCurrent(c => c + 1); setSelected(null); setSubmitted(false); }
              else setDone(true);
            }}
            className="flex-1 py-3 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2"
            style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
          >
            {current < questions.length - 1 ? <><ChevronLeft className="w-4 h-4" />السؤال التالي</> : <><CheckCircle2 className="w-4 h-4" />إنهاء الاختبار</>}
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Lesson Content ─────────────────────────────────────────── */
function LessonContent({ lesson, onComplete, isCompleted }: {
  lesson: Lesson;
  onComplete: () => void;
  isCompleted: boolean;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Content area */}
      <div className="flex-1 overflow-y-auto">
        {lesson.type === "video" && (
          <div>
            <VideoPlayer url={lesson.videoUrl} videoType={lesson.videoType} />
            {lesson.fileUrl && (
              <div className="p-4 border-b border-slate-100">
                <a
                  href={lesson.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#19A7CE] text-sm font-medium hover:underline"
                >
                  <Download className="w-4 h-4" />
                  تحميل الملف المرفق
                </a>
              </div>
            )}
          </div>
        )}

        {lesson.type === "zoom" && (
          <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
            <div className="w-20 h-20 rounded-2xl bg-blue-600 flex items-center justify-center mb-6 shadow-xl shadow-blue-600/30">
              <Video className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-xl font-black text-[#0B2447] mb-2">جلسة Zoom مباشرة</h3>
            <p className="text-slate-500 mb-6 max-w-sm">هذا الدرس يتضمن جلسة تفاعلية مباشرة عبر Zoom. انضم في الوقت المحدد.</p>
            {lesson.videoUrl && (
              <a
                href={lesson.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold text-sm shadow-lg"
                style={{ background: "#2D8CFF" }}
              >
                <ExternalLink className="w-4 h-4" />
                انضم للجلسة عبر Zoom
              </a>
            )}
          </div>
        )}

        {lesson.type === "document" && (
          <div className="p-6">
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 text-center mb-4">
              <FileText className="w-12 h-12 text-[#19A7CE] mx-auto mb-4" />
              <h3 className="font-bold text-[#0B2447] mb-2">ملف الدرس</h3>
              <p className="text-slate-500 text-sm mb-4">اضغط لعرض أو تحميل الملف</p>
              {lesson.fileUrl ? (
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <a
                    href={lesson.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-sm"
                    style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
                  >
                    <ExternalLink className="w-4 h-4" /> عرض الملف
                  </a>
                  <a
                    href={lesson.fileUrl}
                    download
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50"
                  >
                    <Download className="w-4 h-4" /> تحميل
                  </a>
                </div>
              ) : (
                <p className="text-slate-400 text-sm">لا يوجد ملف متاح</p>
              )}
            </div>
            {lesson.content && (
              <div className="prose prose-slate max-w-none text-right">
                <div className="text-slate-700 leading-relaxed whitespace-pre-wrap">{lesson.content}</div>
              </div>
            )}
          </div>
        )}

        {lesson.type === "text" && (
          <div className="p-6 max-w-3xl mx-auto">
            {lesson.content ? (
              <div className="text-slate-700 leading-loose text-base whitespace-pre-wrap">{lesson.content}</div>
            ) : (
              <div className="text-center text-slate-400 py-12">
                <AlignLeft className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>لا يوجد محتوى نصي لهذا الدرس بعد</p>
              </div>
            )}
          </div>
        )}

        {lesson.type === "quiz" && (
          <QuizPlayer
            questions={lesson.quizData?.questions ?? []}
            onComplete={onComplete}
          />
        )}
      </div>

      {/* Bottom action bar */}
      {lesson.type !== "quiz" && (
        <div className="border-t border-slate-100 p-4 flex items-center justify-between bg-white">
          <div className="text-sm text-slate-500">
            {lesson.durationMinutes > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {fmtDuration(lesson.durationMinutes)}
              </span>
            )}
          </div>
          <button
            onClick={onComplete}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              isCompleted
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "text-white shadow-md"
            }`}
            style={isCompleted ? {} : { background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCompleted ? "تم الإكمال" : "تحديد كمكتمل"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Sidebar ─────────────────────────────────────────────────── */
function CourseSidebar({
  chapters,
  currentLessonId,
  completedIds,
  onSelectLesson,
}: {
  chapters: Chapter[];
  currentLessonId: number | null;
  completedIds: Set<number>;
  onSelectLesson: (lesson: Lesson) => void;
}) {
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set(chapters.map((c) => c.id)));
  const toggle = (id: number) => setExpanded((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const allLessons = getAllLessons(chapters);
  const totalLessons = allLessons.length;
  const completedCount = allLessons.filter((l) => completedIds.has(l.id)).length;

  return (
    <div className="flex flex-col h-full">
      {/* Course progress summary */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-white/60 text-xs">تقدمك في الكورس</span>
          <span className="text-white text-xs font-bold">
            {totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0}%
          </span>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0}%`,
              background: "linear-gradient(90deg,#19A7CE,#F5A623)",
            }}
          />
        </div>
        <p className="text-white/40 text-xs mt-1.5">{completedCount} / {totalLessons} دروس مكتملة</p>
      </div>

      {/* Chapters list */}
      <div className="flex-1 overflow-y-auto">
        {chapters.map((chapter, ci) => {
          const chLessons = chapter.lessons;
          const chCompleted = chLessons.filter((l) => completedIds.has(l.id)).length;
          const isOpen = expanded.has(chapter.id);
          return (
            <div key={chapter.id}>
              {/* Chapter header */}
              <button
                onClick={() => toggle(chapter.id)}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/5 transition-colors text-right group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 text-xs font-black text-white/60 group-hover:text-white/80">
                    {ci + 1}
                  </div>
                  <span className="text-white/80 text-sm font-bold truncate group-hover:text-white">{chapter.title}</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 mr-2">
                  <span className="text-white/40 text-xs">{chCompleted}/{chLessons.length}</span>
                  {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-white/40" /> : <ChevronDown className="w-3.5 h-3.5 text-white/40" />}
                </div>
              </button>

              {/* Lessons */}
              {isOpen && (
                <div>
                  {chLessons.map((lesson, li) => {
                    const isCurrent = lesson.id === currentLessonId;
                    const isDone = completedIds.has(lesson.id);
                    const LIcon = LESSON_ICONS[lesson.type] ?? Play;
                    return (
                      <button
                        key={lesson.id}
                        onClick={() => !lesson.isLocked && onSelectLesson(lesson)}
                        disabled={lesson.isLocked}
                        className={`w-full flex items-start gap-3 px-4 py-3 text-right transition-all ${
                          isCurrent
                            ? "bg-[#19A7CE]/20 border-r-2 border-[#19A7CE]"
                            : lesson.isLocked
                            ? "opacity-40 cursor-not-allowed"
                            : "hover:bg-white/5 cursor-pointer"
                        }`}
                      >
                        {/* Completion icon */}
                        <div className="mt-0.5 flex-shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : lesson.isLocked ? (
                            <Lock className="w-4 h-4 text-white/30" />
                          ) : isCurrent ? (
                            <div className="w-4 h-4 rounded-full border-2 border-[#19A7CE] flex items-center justify-center">
                              <div className="w-1.5 h-1.5 rounded-full bg-[#19A7CE]" />
                            </div>
                          ) : (
                            <Circle className="w-4 h-4 text-white/20" />
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs leading-snug ${isCurrent ? "text-white font-bold" : "text-white/70"}`}>
                            {lesson.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <LIcon className="w-3 h-3 text-white/30" />
                            <span className="text-[10px] text-white/30">{LESSON_LABEL[lesson.type]}</span>
                            {lesson.durationMinutes > 0 && (
                              <span className="text-[10px] text-white/30">{fmtDuration(lesson.durationMinutes)}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Learning Page
══════════════════════════════════════════════════════════════ */
export default function CourseLearnPage() {
  const [, params] = useRoute("/courses/:id/learn");
  const [, setLocation] = useLocation();
  const courseId = parseInt(params?.id ?? "", 10);
  const { student, token, isAuthenticated } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [savingProgress, setSavingProgress] = useState(false);
  const [notEnrolled, setNotEnrolled] = useState(false);

  /* ── Load data ── */
  useEffect(() => {
    if (isNaN(courseId)) return;
    if (!isAuthenticated) { setLocation(`/courses/${courseId}/enroll`); return; }

    Promise.all([
      fetch(`/api/courses/${courseId}`).then((r) => r.json()),
      fetch(`/api/courses/${courseId}/curriculum`).then((r) => r.json()),
      fetch(`/api/auth/student/enrollment-status/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
    ]).then(([c, cur, enroll]) => {
      if (!enroll.enrolled) { setNotEnrolled(true); setLoading(false); return; }
      setCourse(c);
      const chaps: Chapter[] = Array.isArray(cur) ? cur : [];
      setChapters(chaps);
      const all = getAllLessons(chaps);
      if (all.length > 0) setCurrentLesson(all[0]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [courseId, isAuthenticated, token]);

  /* ── Restore completed from localStorage ── */
  useEffect(() => {
    const key = `course_${courseId}_completed`;
    const stored = localStorage.getItem(key);
    if (stored) {
      try { setCompletedIds(new Set(JSON.parse(stored))); } catch {}
    }
  }, [courseId]);

  /* ── Navigation helpers ── */
  const allLessons = getAllLessons(chapters);
  const currentIdx = allLessons.findIndex((l) => l.id === currentLesson?.id);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  const markComplete = useCallback(async () => {
    if (!currentLesson) return;
    const newSet = new Set(completedIds);
    newSet.add(currentLesson.id);
    setCompletedIds(newSet);

    const key = `course_${courseId}_completed`;
    localStorage.setItem(key, JSON.stringify([...newSet]));

    if (token) {
      setSavingProgress(true);
      try {
        await fetch("/api/auth/student/update-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ courseId, completedLessonIds: [...newSet] }),
        });
      } catch {}
      setSavingProgress(false);
    }

    if (nextLesson) setCurrentLesson(nextLesson);
  }, [currentLesson, completedIds, courseId, token, nextLesson]);

  /* ── Loading / error states ── */
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B2447]">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-[#19A7CE]" />
        <p className="text-white/60 font-medium">جاري تحميل الكورس...</p>
      </div>
    </div>
  );

  if (notEnrolled) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B2447]">
      <div className="text-center">
        <Lock className="w-12 h-12 text-white/30 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">يجب التسجيل أولاً</h2>
        <p className="text-white/50 mb-6 text-sm">لم تسجّل في هذا الكورس بعد</p>
        <button
          onClick={() => setLocation(`/courses/${courseId}/enroll`)}
          className="px-6 py-3 rounded-xl text-white font-bold text-sm"
          style={{ background: "linear-gradient(135deg,#19A7CE,#0B2447)" }}
        >
          سجّل في الكورس
        </button>
      </div>
    </div>
  );

  const progress = allLessons.length > 0 ? Math.round((completedIds.size / allLessons.length) * 100) : 0;

  return (
    <div className="flex flex-col h-screen bg-[#0F1729] overflow-hidden" dir="rtl">
      {/* ── TOP BAR ── */}
      <header className="flex items-center justify-between px-4 h-14 border-b border-white/10 bg-[#0B2447] flex-shrink-0 z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/70 hover:text-white transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            onClick={() => setLocation(`/courses/${courseId}`)}
            className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
            <span className="hidden sm:block">الكورس</span>
          </button>
          {course && (
            <span className="text-white font-bold text-sm truncate max-w-[200px] sm:max-w-[350px]">
              {course.title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Progress pill */}
          <div className="hidden sm:flex items-center gap-2 bg-white/5 rounded-full px-3 py-1.5">
            <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progress}%`, background: "linear-gradient(90deg,#19A7CE,#F5A623)" }}
              />
            </div>
            <span className="text-white/60 text-xs font-bold">{progress}%</span>
          </div>
          {savingProgress && <Loader2 className="w-4 h-4 text-white/40 animate-spin" />}
          <button
            onClick={() => setLocation("/dashboard/courses")}
            className="hidden sm:flex items-center gap-1.5 text-white/50 hover:text-white text-xs transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>دوراتي</span>
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`flex-shrink-0 bg-[#0B1E3D] border-l border-white/10 flex flex-col transition-all duration-300 overflow-hidden ${
            sidebarOpen ? "w-72 sm:w-80" : "w-0"
          }`}
        >
          <div className="w-72 sm:w-80 h-full flex flex-col">
            <div className="p-3 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-white/40" />
                <span className="text-white/60 text-xs font-bold">محتوى الكورس</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="text-white/30 hover:text-white/60">
                <X className="w-4 h-4" />
              </button>
            </div>
            <CourseSidebar
              chapters={chapters}
              currentLessonId={currentLesson?.id ?? null}
              completedIds={completedIds}
              onSelectLesson={setCurrentLesson}
            />
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden bg-white">
          {currentLesson ? (
            <>
              {/* Lesson Header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-white flex-shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  {(() => { const I = LESSON_ICONS[currentLesson.type] ?? Play; return <I className="w-4 h-4 text-[#19A7CE] flex-shrink-0" />; })()}
                  <h2 className="font-black text-[#0B2447] text-sm sm:text-base truncate">{currentLesson.title}</h2>
                  {completedIds.has(currentLesson.id) && (
                    <span className="flex-shrink-0 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5 hidden sm:block">
                      مكتمل ✓
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => prevLesson && setCurrentLesson(prevLesson)}
                    disabled={!prevLesson}
                    title="الدرس السابق"
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => nextLesson && setCurrentLesson(nextLesson)}
                    disabled={!nextLesson}
                    title="الدرس التالي"
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Lesson body */}
              <div className="flex-1 overflow-y-auto">
                <LessonContent
                  lesson={currentLesson}
                  isCompleted={completedIds.has(currentLesson.id)}
                  onComplete={markComplete}
                />
              </div>

              {/* Bottom navigation */}
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50 flex-shrink-0">
                <button
                  onClick={() => prevLesson && setCurrentLesson(prevLesson)}
                  disabled={!prevLesson}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                  {prevLesson ? prevLesson.title.slice(0, 25) + (prevLesson.title.length > 25 ? "..." : "") : "الدرس السابق"}
                </button>

                <div className="hidden sm:flex items-center gap-1.5">
                  {allLessons.map((l, i) => (
                    <button
                      key={l.id}
                      onClick={() => setCurrentLesson(l)}
                      className={`w-2 h-2 rounded-full transition-all ${
                        l.id === currentLesson.id ? "bg-[#19A7CE] scale-125"
                        : completedIds.has(l.id) ? "bg-emerald-400"
                        : "bg-slate-200 hover:bg-slate-300"
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={() => nextLesson && setCurrentLesson(nextLesson)}
                  disabled={!nextLesson}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-md"
                  style={{ background: nextLesson ? "linear-gradient(135deg,#0B2447,#19A7CE)" : undefined, backgroundColor: nextLesson ? undefined : "#e2e8f0", color: nextLesson ? "white" : "#94a3b8" }}
                >
                  {nextLesson ? nextLesson.title.slice(0, 25) + (nextLesson.title.length > 25 ? "..." : "") : "الدرس التالي"}
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center p-8">
                <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-black text-slate-600 mb-2">اختر درساً للبدء</h3>
                <p className="text-slate-400 text-sm">اختر أي درس من القائمة على اليمين للبدء في التعلم</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
