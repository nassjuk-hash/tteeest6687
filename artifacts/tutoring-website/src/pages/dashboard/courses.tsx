import { useState, useEffect } from "react";
import { BookOpen, Clock, Users, Award, Loader2, AlertCircle, PlayCircle, CheckCircle2, ChevronRight, Filter, BarChart2, Play, ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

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

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDuration(mins: number) {
  if (mins < 60) return `${mins} دقيقة`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} ساعة ${m} د` : `${h} ساعة`;
}

const TYPE_LABEL: Record<string, string> = {
  recorded: "مسجّل",
  live: "مباشر",
  hybrid: "مختلط",
};

const TYPE_COLOR: Record<string, string> = {
  recorded: "bg-blue-100 text-blue-700",
  live: "bg-red-100 text-red-700",
  hybrid: "bg-purple-100 text-purple-700",
};

const STATUS_LABEL: Record<string, string> = {
  active: "قيد الدراسة",
  completed: "مكتملة",
  expired: "منتهية",
};

const STATUS_COLOR: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  completed: "bg-[#19A7CE]/10 text-[#0B2447]",
  expired: "bg-gray-100 text-gray-500",
};

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${value}%`,
            background: value === 100
              ? "linear-gradient(90deg,#22c55e,#16a34a)"
              : "linear-gradient(90deg,#19A7CE,#0B2447)",
          }}
        />
      </div>
      <span className="text-xs font-bold text-gray-600 w-8 text-left">{value}%</span>
    </div>
  );
}

export default function MyCoursesPage() {
  const { token } = useAuth();
  const [, setLocation] = useLocation();
  const [enrollments, setEnrollments] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/student/my-courses", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setEnrollments(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => { setError("فشل جلب الدورات"); setLoading(false); });
  }, [token]);

  const filtered = filter === "all"
    ? enrollments
    : enrollments.filter(e => e.status === filter);

  const stats = {
    total: enrollments.length,
    active: enrollments.filter(e => e.status === "active").length,
    completed: enrollments.filter(e => e.status === "completed").length,
    avgProgress: enrollments.length > 0
      ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
      : 0,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center shadow">
          <BookOpen className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">دوراتي التعليمية</h1>
          <p className="text-sm text-gray-500">جميع الدورات المسجّل بها</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Stats */}
      {enrollments.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "إجمالي الدورات", value: stats.total, icon: BookOpen, color: "text-[#0B2447]" },
            { label: "قيد الدراسة", value: stats.active, icon: PlayCircle, color: "text-blue-600" },
            { label: "مكتملة", value: stats.completed, icon: CheckCircle2, color: "text-green-600" },
            { label: "متوسط التقدم", value: `${stats.avgProgress}%`, icon: BarChart2, color: "text-[#19A7CE]" },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
              <s.icon className={`w-5 h-5 mx-auto mb-1 ${s.color}`} />
              <div className={`text-lg font-black ${s.color}`}>{s.value}</div>
              <div className="text-[10px] text-gray-400">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      {enrollments.length > 0 && (
        <div className="flex gap-2 bg-gray-100 p-1 rounded-xl w-fit">
          {(["all", "active", "completed"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${
                filter === f
                  ? "bg-white text-[#0B2447] shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {f === "all" ? "الكل" : f === "active" ? "نشطة" : "مكتملة"}
            </button>
          ))}
        </div>
      )}

      {/* Empty state */}
      {enrollments.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">لم يتم تسجيلك في أي دورة بعد</h3>
          <p className="text-sm text-gray-400 mb-6">تواصل مع الإدارة لتسجيلك في الدورات المناسبة</p>
        </div>
      )}

      {/* Course cards */}
      <div className="space-y-4">
        {filtered.map(e => {
          if (!e.course) return null;
          return (
            <div key={e.enrollmentId} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <div className="flex gap-0">
                {/* Thumbnail */}
                <div className="w-24 sm:w-36 flex-shrink-0 bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center">
                  {e.course.thumbnailUrl ? (
                    <img src={e.course.thumbnailUrl} alt={e.course.title} className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-8 h-8 text-white/50" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 p-4 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h3 className="font-black text-[#0B2447] text-sm sm:text-base leading-snug truncate">{e.course.title}</h3>
                      {e.course.instructorName && (
                        <p className="text-xs text-gray-400 mt-0.5">{e.course.instructorName}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TYPE_COLOR[e.course.type] ?? "bg-gray-100 text-gray-600"}`}>
                        {TYPE_LABEL[e.course.type] ?? e.course.type}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLOR[e.status] ?? "bg-gray-100 text-gray-600"}`}>
                        {STATUS_LABEL[e.status] ?? e.status}
                      </span>
                    </div>
                  </div>

                  {e.course.description && (
                    <p className="text-xs text-gray-500 mb-2 line-clamp-2">{e.course.description}</p>
                  )}

                  {/* Progress */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-gray-400">التقدم في الدورة</span>
                      {e.status === "completed" && (
                        <span className="text-[10px] text-green-600 flex items-center gap-0.5 font-bold">
                          <CheckCircle2 className="w-3 h-3" /> مكتملة
                        </span>
                      )}
                    </div>
                    <ProgressBar value={e.progress} />
                  </div>

                  {/* Meta */}
                  <div className="flex items-center gap-3 text-[10px] text-gray-400">
                    {e.course.durationMinutes > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(e.course.durationMinutes)}
                      </span>
                    )}
                    {e.course.totalLessons > 0 && (
                      <span className="flex items-center gap-1">
                        <PlayCircle className="w-3 h-3" />
                        {e.course.totalLessons} درس
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Award className="w-3 h-3" />
                      {formatDate(e.enrolledAt)}
                    </span>
                  </div>

                  {/* Tags */}
                  {e.course.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {e.course.tags.slice(0, 3).map((tag, i) => (
                        <span key={i} className="text-[9px] bg-[#19A7CE]/10 text-[#0B2447] px-1.5 py-0.5 rounded-full">{tag}</span>
                      ))}
                    </div>
                  )}

                  {/* CTA */}
                  <div className="mt-3 pt-3 border-t border-gray-50 flex items-center justify-between">
                    <button
                      onClick={() => setLocation(`/courses/${e.courseId}/learn`)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white shadow-md active:scale-95 transition-all"
                      style={{ background: e.status === "completed" ? "linear-gradient(135deg,#059669,#10b981)" : "linear-gradient(135deg,#0B2447,#19A7CE)" }}
                    >
                      <Play className="w-3 h-3" />
                      {e.status === "completed" ? "مراجعة الكورس" : e.progress > 0 ? "استكمل التعلم" : "ابدأ التعلم"}
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    {e.status === "completed" && (
                      <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                        <Award className="w-3 h-3" /> أكملت الكورس
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && enrollments.length > 0 && (
        <div className="text-center py-8 text-gray-400">
          <Filter className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">لا توجد دورات في هذا التصنيف</p>
        </div>
      )}
    </div>
  );
}
