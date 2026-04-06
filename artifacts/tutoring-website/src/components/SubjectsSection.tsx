import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import {
  BookOpen, ChevronLeft, ChevronRight, Users, GraduationCap,
  Star, Check, Search, ArrowRight
} from "lucide-react";

/* ── Types ──────────────────────────────────────────────────────────────────── */
interface Grade {
  id: number;
  name: string;
  level: number;
  is_active?: boolean;
  isActive?: boolean;
  sort_order?: number;
  sortOrder?: number;
}

interface Curriculum {
  id: number;
  name: string;
  icon: string;
  color: string;
  description?: string;
  is_active: boolean;
  sort_order: number;
  grades?: Grade[];
}

interface Subject {
  id: number;
  name: string;
  icon: string;
  color: string;
  grade_id: number | null;
  curriculum_id: number | null;
  description?: string;
  is_active: boolean;
}

/* ── Grade grouping ─────────────────────────────────────────────────────────── */
const STAGE_GROUPS = [
  { key: "kg",  label: "الروضة",        match: (n: string) => n.startsWith("KG"), color: "from-pink-500 to-rose-500",   bg: "bg-pink-50",   text: "text-pink-700",   icon: "🌸" },
  { key: "ele", label: "الابتدائية",    match: (n: string) => ["G1","G2","G3","G4","G5","G6"].includes(n), color: "from-amber-500 to-orange-500", bg: "bg-amber-50", text: "text-amber-700", icon: "🏫" },
  { key: "mid", label: "المتوسطة",      match: (n: string) => ["G7","G8","G9"].includes(n), color: "from-blue-500 to-indigo-600",   bg: "bg-blue-50",   text: "text-blue-700",   icon: "📚" },
  { key: "sec", label: "الثانوية",      match: (n: string) => ["G10","G11","G12"].includes(n), color: "from-violet-500 to-purple-600", bg: "bg-violet-50", text: "text-violet-700", icon: "🎓" },
];

function gradeLabel(name: string): string {
  const map: Record<string, string> = {
    KG1: "الروضة 1", KG2: "الروضة 2",
    G1: "الصف الأول",   G2: "الصف الثاني",  G3: "الصف الثالث",
    G4: "الصف الرابع",  G5: "الصف الخامس",  G6: "الصف السادس",
    G7: "الصف السابع",  G8: "الصف الثامن",  G9: "الصف التاسع",
    G10: "الصف العاشر", G11: "الحادي عشر",  G12: "الثاني عشر",
  };
  return map[name] ?? name;
}

/* ── Subject color palette ──────────────────────────────────────────────────── */
const PALETTES = [
  { grad: "from-red-500 to-rose-600",    light: "bg-red-50",    text: "text-red-600",    shadow: "shadow-red-100" },
  { grad: "from-blue-500 to-indigo-600", light: "bg-blue-50",   text: "text-blue-600",   shadow: "shadow-blue-100" },
  { grad: "from-emerald-500 to-teal-600",light: "bg-emerald-50",text: "text-emerald-600",shadow: "shadow-emerald-100" },
  { grad: "from-amber-500 to-orange-600",light: "bg-amber-50",  text: "text-amber-600",  shadow: "shadow-amber-100" },
  { grad: "from-violet-500 to-purple-600",light: "bg-violet-50",text: "text-violet-600", shadow: "shadow-violet-100" },
  { grad: "from-sky-500 to-cyan-600",    light: "bg-sky-50",    text: "text-sky-600",    shadow: "shadow-sky-100" },
  { grad: "from-pink-500 to-fuchsia-600",light: "bg-pink-50",   text: "text-pink-600",   shadow: "shadow-pink-100" },
  { grad: "from-lime-500 to-green-600",  light: "bg-lime-50",   text: "text-lime-600",   shadow: "shadow-lime-100" },
];

/* ── SubjectIcon ──────────────────────────────────────────────────────────── */
function SubjectIcon({ icon, idx, big }: { icon: string; idx: number; big?: boolean }) {
  const p = PALETTES[idx % PALETTES.length];
  const isUrl = icon && (icon.startsWith("http") || icon.startsWith("/") || icon.startsWith("data:"));
  const size = big ? "w-16 h-16 text-3xl" : "w-12 h-12 text-2xl";
  return (
    <div className={`${size} rounded-2xl ${p.light} flex items-center justify-center mx-auto mb-3 transition-all duration-300 group-hover:scale-110`}>
      {isUrl
        ? <img src={icon} alt="" className="w-8 h-8 object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        : <span>{icon || "📚"}</span>}
    </div>
  );
}

/* ── Step Indicator ─────────────────────────────────────────────────────────── */
function StepBar({ step, curriculum, grade }: { step: number; curriculum?: Curriculum; grade?: Grade }) {
  const steps = [
    { n: 1, label: "المنهج",  value: curriculum ? `${curriculum.icon} ${curriculum.name}` : null },
    { n: 2, label: "الصف",   value: grade ? gradeLabel(grade.name) : null },
    { n: 3, label: "المادة", value: null },
  ];
  return (
    <div className="flex items-center justify-center gap-0 mb-10" dir="rtl">
      {steps.map((s, i) => {
        const done  = step > s.n;
        const active = step === s.n;
        return (
          <div key={s.n} className="flex items-center">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all duration-300 ${
              done  ? "bg-emerald-100 text-emerald-700" :
              active? "bg-gradient-to-l from-rose-500 to-red-600 text-white shadow-md shadow-red-200" :
                      "bg-gray-100 text-gray-400"
            }`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black ${
                done ? "bg-emerald-500 text-white" : active ? "bg-white/25 text-white" : "bg-gray-200 text-gray-400"
              }`}>
                {done ? <Check className="w-3 h-3" /> : s.n}
              </span>
              <span>{s.value ?? s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-8 h-0.5 mx-1 rounded-full transition-all duration-500 ${step > s.n ? "bg-emerald-400" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Main Component ──────────────────────────────────────────────────────────── */
export function SubjectsSection() {
  const [, setLocation] = useLocation();
  const [curricula, setCurricula]         = useState<Curriculum[]>([]);
  const [subjects, setSubjects]           = useState<Subject[]>([]);
  const [step, setStep]                   = useState<1 | 2 | 3>(1);
  const [curriculum, setCurriculum]       = useState<Curriculum | null>(null);
  const [grade, setGrade]                 = useState<Grade | null>(null);
  const [loadingCurricula, setLoadingCurricula] = useState(true);
  const [loadingSubjects, setLoadingSubjects]   = useState(false);
  const [search, setSearch]               = useState("");
  const contentRef = useRef<HTMLDivElement>(null);

  /* fetch curricula (includes grades) */
  useEffect(() => {
    fetch("/api/curricula")
      .then(r => r.json())
      .then(data => setCurricula((data.curricula ?? []).filter((c: Curriculum) => c.is_active)))
      .catch(() => {})
      .finally(() => setLoadingCurricula(false));
  }, []);

  /* fetch subjects when grade selected */
  useEffect(() => {
    if (!curriculum || !grade) return;
    setLoadingSubjects(true);
    setSubjects([]);
    fetch(`/api/subjects?curriculumId=${curriculum.id}&gradeId=${grade.id}`)
      .then(r => r.json())
      .then(data => setSubjects((data.subjects ?? []).filter((s: Subject) => s.is_active)))
      .catch(() => {})
      .finally(() => setLoadingSubjects(false));
  }, [curriculum, grade]);

  /* smooth scroll to content only when navigating forward */
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  /* helpers */
  const activeGrades = (curriculum?.grades ?? []).filter(g => g.isActive !== false && g.is_active !== false);

  function pickCurriculum(c: Curriculum) {
    setCurriculum(c);
    setGrade(null);
    setSubjects([]);
    setStep(2);
  }

  function pickGrade(g: Grade) {
    setGrade(g);
    setStep(3);
  }

  function goBack() {
    if (step === 3) { setGrade(null); setSubjects([]); setStep(2); }
    else if (step === 2) { setCurriculum(null); setGrade(null); setStep(1); }
  }

  const filtered = subjects.filter(s => !search || s.name.includes(search));

  /* group grades by stage */
  const gradeGroups = STAGE_GROUPS.map(sg => ({
    ...sg,
    grades: activeGrades.filter(g => sg.match(g.name)),
  })).filter(sg => sg.grades.length > 0);

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">

      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1B2B5E] via-[#1557B0] to-[#0e9488] pt-20 pb-32">
        <div className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full bg-white/5 -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[350px] h-[350px] rounded-full bg-white/5 translate-x-1/2 translate-y-1/2 pointer-events-none" />

        <div className="relative max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 text-white text-sm font-bold px-4 py-2 rounded-full mb-8">
            <BookOpen className="w-4 h-4" />
            اختر منهجك → صفك → مادتك
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-4">
            ابحث عن مدرسك
            <span className="block mt-1 bg-gradient-to-l from-yellow-300 to-amber-400 bg-clip-text text-transparent">
              بطريقتك
            </span>
          </h1>
          <p className="text-blue-100 text-base max-w-xl mx-auto mb-8 leading-relaxed">
            حدد المنهج ثم الصف الدراسي ثم المادة — سنعرض لك أفضل المدرسين المتخصصين
          </p>

          {/* Stats */}
          <div className="flex flex-wrap justify-center gap-4">
            {[
              { icon: <Users className="w-4 h-4" />,           val: "+200", label: "مدرس" },
              { icon: <BookOpen className="w-4 h-4" />,         val: "+35",  label: "مادة" },
              { icon: <GraduationCap className="w-4 h-4" />,    val: "12",   label: "صف دراسي" },
              { icon: <Star className="w-4 h-4 fill-current" />, val: "4.9",  label: "تقييم" },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2.5 text-white">
                <div className="text-yellow-300">{s.icon}</div>
                <span className="font-black">{s.val}</span>
                <span className="text-blue-200 text-sm">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 70" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 70L60 62C120 54 240 38 360 32C480 26 600 38 720 42C840 46 960 46 1080 38C1200 30 1320 16 1380 9L1440 2V70H0Z" fill="#f9fafb"/>
          </svg>
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <div ref={contentRef} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20">

        {/* Step bar */}
        <StepBar step={step} curriculum={curriculum ?? undefined} grade={grade ?? undefined} />

        {/* Back button */}
        {step > 1 && (
          <button
            onClick={goBack}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 font-bold mb-8 transition-colors group"
          >
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            رجوع
          </button>
        )}

        {/* ─── STEP 1: Curriculum ─────────────────────────────────────── */}
        {step === 1 && (
          <div>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-black text-gray-900 mb-2">اختر المنهج الدراسي</h2>
              <p className="text-gray-500 text-sm">حدد المنهج المناسب لك للبدء</p>
            </div>

            {loadingCurricula ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1,2,3].map(i => <div key={i} className="h-40 rounded-3xl bg-white animate-pulse shadow-sm" />)}
              </div>
            ) : curricula.length === 0 ? (
              <div className="text-center py-16 text-gray-400">لا توجد مناهج متاحة حالياً</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {curricula.map((c, idx) => {
                  const p = PALETTES[idx % PALETTES.length];
                  const gradeCount = (c.grades ?? []).filter(g => g.isActive !== false).length;
                  return (
                    <button
                      key={c.id}
                      onClick={() => pickCurriculum(c)}
                      className={`group relative bg-white rounded-3xl p-8 flex flex-col items-center text-center border-2 border-gray-100 hover:border-transparent transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl ${p.shadow} shadow-md overflow-hidden`}
                    >
                      {/* Hover gradient */}
                      <div className={`absolute inset-0 bg-gradient-to-br ${p.grad} opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl`} />

                      <div className="relative z-10">
                        <div className={`w-20 h-20 rounded-2xl ${p.light} group-hover:bg-white/20 flex items-center justify-center text-4xl mx-auto mb-5 transition-all duration-300 group-hover:scale-110`}>
                          {c.icon}
                        </div>
                        <h3 className="text-xl font-black text-gray-900 group-hover:text-white transition-colors duration-300 mb-2">
                          {c.name}
                        </h3>
                        {c.description && (
                          <p className="text-sm text-gray-400 group-hover:text-white/80 transition-colors duration-300 mb-3">
                            {c.description}
                          </p>
                        )}
                        <div className={`inline-flex items-center gap-1 text-xs font-bold ${p.text} group-hover:text-white/90 transition-colors duration-300`}>
                          <GraduationCap className="w-3.5 h-3.5" />
                          {gradeCount} صف دراسي
                        </div>
                      </div>

                      {/* Arrow */}
                      <div className="relative z-10 mt-5 flex items-center gap-1 text-xs font-bold text-gray-300 group-hover:text-white/80 transition-colors duration-300">
                        اختر
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─── STEP 2: Grade ──────────────────────────────────────────── */}
        {step === 2 && curriculum && (
          <div>
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-bold mb-4">
                <span>{curriculum.icon}</span>
                {curriculum.name}
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">اختر الصف الدراسي</h2>
              <p className="text-gray-500 text-sm">حدد الصف الذي تدرس فيه</p>
            </div>

            {gradeGroups.length === 0 ? (
              <div className="text-center py-16 text-gray-400">لا توجد صفوف دراسية في هذا المنهج</div>
            ) : (
              <div className="space-y-6">
                {gradeGroups.map((sg) => (
                  <div key={sg.key}>
                    {/* Stage header */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-1 h-8 rounded-full bg-gradient-to-b ${sg.color}`} />
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{sg.icon}</span>
                        <span className="text-base font-black text-gray-800">{sg.label}</span>
                        <span className="text-xs text-gray-400 font-medium">({sg.grades.length} صف)</span>
                      </div>
                    </div>

                    {/* Grade buttons */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {sg.grades.map((g) => (
                        <button
                          key={g.id}
                          onClick={() => pickGrade(g)}
                          className={`group relative bg-white rounded-2xl p-4 flex flex-col items-center text-center border-2 border-gray-100 hover:border-transparent transition-all duration-200 hover:-translate-y-1 hover:shadow-lg overflow-hidden`}
                        >
                          <div className={`absolute inset-0 bg-gradient-to-br ${sg.color} opacity-0 group-hover:opacity-100 transition-opacity duration-200`} />
                          <div className="relative z-10">
                            <div className={`w-10 h-10 rounded-xl ${sg.bg} group-hover:bg-white/20 flex items-center justify-center text-lg mx-auto mb-2 transition-colors duration-200`}>
                              {sg.icon}
                            </div>
                            <span className={`text-xs font-black ${sg.text} group-hover:text-white transition-colors duration-200 leading-tight block`}>
                              {gradeLabel(g.name)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── STEP 3: Subjects ───────────────────────────────────────── */}
        {step === 3 && curriculum && grade && (
          <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
                    {curriculum.icon} {curriculum.name}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
                  <span className="inline-flex items-center gap-1 bg-violet-50 text-violet-700 px-3 py-1 rounded-full text-xs font-bold">
                    🎓 {gradeLabel(grade.name)}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-gray-900">اختر المادة الدراسية</h2>
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-56">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="بحث عن مادة..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full bg-white border-2 border-gray-100 focus:border-blue-300 rounded-xl py-2.5 pr-9 pl-4 text-sm outline-none transition-colors"
                />
              </div>
            </div>

            {loadingSubjects ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {[1,2,3,4,5,6,7,8].map(i => (
                  <div key={i} className="bg-white rounded-2xl h-36 animate-pulse shadow-sm" />
                ))}
              </div>
            ) : filtered.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {filtered.map((subject, idx) => {
                  const p = PALETTES[idx % PALETTES.length];
                  return (
                    <button
                      key={subject.id}
                      onClick={() => setLocation(`/tutors?subject=${encodeURIComponent(subject.name)}`)}
                      className={`group relative bg-white rounded-2xl p-5 flex flex-col items-center text-center border-2 border-gray-100 transition-all duration-300 hover:-translate-y-2 hover:border-transparent hover:shadow-xl ${p.shadow} shadow-md overflow-hidden`}
                      data-testid={`subject-card-${subject.name}`}
                    >
                      <div className={`absolute inset-0 bg-gradient-to-br ${p.grad} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                      <div className="relative z-10 w-full">
                        <SubjectIcon icon={subject.icon} idx={idx} />
                        <span className="text-sm font-black text-gray-800 group-hover:text-white transition-colors duration-300 leading-tight block">
                          {subject.name}
                        </span>
                        {subject.description && (
                          <span className="text-xs text-gray-400 group-hover:text-white/80 transition-colors duration-300 mt-1 block">
                            {subject.description}
                          </span>
                        )}
                        <div className={`mt-3 text-xs font-bold ${p.text} group-hover:text-white/90 transition-colors duration-300 flex items-center justify-center gap-1`}>
                          ابحث عن مدرس <ChevronLeft className="w-3 h-3" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-20">
                <div className="w-20 h-20 rounded-3xl bg-gray-100 flex items-center justify-center mx-auto mb-5">
                  <BookOpen className="w-10 h-10 text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-600 mb-2">
                  {search ? `لا توجد مواد تطابق "${search}"` : `لا توجد مواد لـ ${gradeLabel(grade.name)} في ${curriculum.name}`}
                </h3>
                <p className="text-gray-400 text-sm mb-6">
                  {search ? "جرب كلمات بحث مختلفة" : "يمكنك تصفح جميع المدرسين"}
                </p>
                <button
                  onClick={() => setLocation("/tutors")}
                  className="px-6 py-3 rounded-xl bg-gradient-to-l from-rose-500 to-red-600 text-white font-bold hover:opacity-90 transition-opacity"
                >
                  تصفح كل المدرسين
                </button>
              </div>
            )}

            {/* Bottom CTA */}
            {filtered.length > 0 && (
              <div className="mt-14 rounded-3xl overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-l from-[#1B2B5E] via-[#1557B0] to-rose-600" />
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 30% 50%, white 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
                <div className="relative px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-5">
                  <div className="text-right">
                    <h3 className="text-xl font-black text-white mb-1">لم تجد مادتك؟</h3>
                    <p className="text-blue-200 text-sm">تصفح جميع المدرسين أو تواصل معنا للمساعدة</p>
                  </div>
                  <div className="flex gap-3 flex-shrink-0">
                    <button onClick={() => setLocation("/tutors")} className="px-6 py-3 rounded-xl bg-white text-[#1557B0] font-black hover:bg-blue-50 transition-colors shadow-lg text-sm">
                      كل المدرسين
                    </button>
                    <button onClick={() => setLocation("/contact")} className="px-6 py-3 rounded-xl bg-white/15 backdrop-blur-sm border border-white/30 text-white font-bold hover:bg-white/25 transition-colors text-sm">
                      تواصل معنا
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
