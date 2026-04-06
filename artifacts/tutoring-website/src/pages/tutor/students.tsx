import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, BookOpen, DollarSign, MessageCircle, GraduationCap } from "lucide-react";
import { tutorFetch } from "@/lib/tutorApi";
import TutorChatPanel from "@/components/tutor/TutorChatPanel";
import { usePlatformSettings } from "@/contexts/SettingsContext";

interface StudentRow {
  studentId: number;
  studentName: string | null;
  studentEmail: string | null;
  totalSessions: number;
  lastSession: string | null;
  totalSpent: number;
}

interface ChatTarget {
  studentId: number;
  studentName: string;
  studentAvatarUrl?: string | null;
}

const COLORS = [
  "from-violet-500 to-purple-600",
  "from-blue-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-orange-500 to-amber-500",
  "from-pink-500 to-rose-500",
  "from-indigo-500 to-blue-600",
];

export default function TutorStudents() {
  const { currencySymbol } = usePlatformSettings();
  const [chatTarget, setChatTarget] = useState<ChatTarget | null>(null);

  const { data: students = [], isLoading } = useQuery<StudentRow[]>({
    queryKey: ["tutor-students"],
    queryFn: () => tutorFetch("/tutor/portal/students"),
  });

  const openChat = (s: StudentRow) => {
    setChatTarget({ studentId: s.studentId, studentName: s.studentName ?? "طالب", studentAvatarUrl: (s as any).studentAvatarUrl ?? null });
  };

  const totalSessions = students.reduce((s, st) => s + st.totalSessions, 0);
  const totalSpent    = students.reduce((s, st) => s + Number(st.totalSpent), 0);

  return (
    <div className="space-y-5 pb-6">

      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-violet-950 to-slate-900 p-6 text-white shadow-2xl">
        <div className="tutor-orb-float pointer-events-none absolute -top-12 -left-12 w-56 h-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="tutor-orb-float-slow pointer-events-none absolute -bottom-8 right-8 w-44 h-44 rounded-full bg-purple-500/15 blur-3xl" />
        <div className="tutor-grid-pulse pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,.4) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.4) 1px,transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div className="relative">
          <div className="tutor-fade-up flex items-center gap-2 mb-3">
            <div className="flex items-center gap-1.5 rounded-full border border-violet-400/30 px-3 py-1 bg-violet-500/10">
              <GraduationCap className="w-3 h-3 text-violet-300" />
              <span className="text-violet-200 text-[11px] font-medium">إدارة الطلاب</span>
            </div>
          </div>
          <h1 className="tutor-fade-up tutor-delay-100 text-2xl font-black mb-1">طلابي</h1>
          <p className="tutor-fade-up tutor-delay-200 text-white/40 text-sm">قائمة الطلاب الذين احتجزوا معك — يمكنك بدء محادثة مباشرة مع أي طالب</p>
        </div>

        {/* KPI Strip */}
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          {[
            { label: "إجمالي الطلاب",   val: isLoading ? null : String(students.length),               accent: "border-violet-500/40" },
            { label: "إجمالي الجلسات",  val: isLoading ? null : String(totalSessions),                 accent: "border-blue-500/40" },
            { label: "إجمالي الإنفاق",  val: isLoading ? null : `${totalSpent.toFixed(0)} ${currencySymbol}`, accent: "border-emerald-500/40" },
          ].map((s, i) => (
            <div key={s.label} className={`tutor-fade-up rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3 ${s.accent} tutor-delay-${(i+3)*100}`}>
              <p className="text-white/45 text-[11px] mb-1.5">{s.label}</p>
              {s.val === null
                ? <div className="h-6 w-12 bg-white/15 rounded animate-pulse" />
                : <p className="tutor-count-pop text-2xl font-black text-white tabular-nums">{s.val}</p>
              }
            </div>
          ))}
        </div>
      </div>

      {/* Students List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3,4].map(i => <div key={i} className="h-20 bg-slate-800/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : students.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-slate-800/30 rounded-2xl border border-slate-700/50 gap-3">
          <Users className="w-12 h-12 text-slate-600" />
          <p className="text-slate-400">لا يوجد طلاب بعد</p>
          <p className="text-slate-600 text-xs">سيظهر الطلاب هنا بعد تأكيد أول حجز</p>
        </div>
      ) : (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl divide-y divide-slate-700/50 overflow-hidden">
          {students.map((s, idx) => {
            const gradient = COLORS[idx % COLORS.length];
            return (
              <div key={s.studentId} className="p-4 flex items-center gap-4 hover:bg-slate-700/20 transition-colors" data-testid={`student-row-${s.studentId}`}>
                <div className={`w-10 h-10 bg-gradient-to-br ${gradient} rounded-xl flex items-center justify-center text-white font-black shrink-0 shadow-lg`}>
                  {s.studentName?.charAt(0) ?? "؟"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-semibold text-sm">{s.studentName ?? "طالب"}</div>
                  <div className="text-slate-400 text-xs truncate">{s.studentEmail}</div>
                  {s.lastSession && (
                    <div className="text-slate-600 text-xs mt-0.5">
                      آخر جلسة: {new Date(s.lastSession).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-4 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5 bg-slate-700/50 border border-slate-600/50 rounded-lg px-2.5 py-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-primary" />
                      <span className="text-white font-bold">{s.totalSessions}</span>
                      <span className="text-slate-500">جلسة</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400 font-bold tabular-nums">{Number(s.totalSpent).toFixed(0)}</span>
                      <span className="text-emerald-700 text-[10px]">{currencySymbol}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => openChat(s)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-primary/10 text-primary border border-primary/20 rounded-xl text-xs font-semibold hover:bg-primary/25 transition-all"
                    data-testid={`chat-student-${s.studentId}`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">دردشة</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {chatTarget && (
        <TutorChatPanel
          studentId={chatTarget.studentId}
          studentName={chatTarget.studentName}
          studentAvatarUrl={chatTarget.studentAvatarUrl}
          onClose={() => setChatTarget(null)}
        />
      )}
    </div>
  );
}
