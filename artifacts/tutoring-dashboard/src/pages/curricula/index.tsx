import { AdminLayout } from "@/components/layout/AdminLayout";
import { useState, useEffect, useCallback } from "react";
import {
  Plus, Edit2, Trash2, X, Check, BookOpen, GraduationCap,
  Layers, ChevronLeft, ChevronRight, Search, Globe, Sparkles,
  MoreVertical, Eye, EyeOff, ArrowUp, ArrowDown, LayoutGrid, List,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Types ─────────────────────────────────────────────────────────────────── */
interface Grade {
  id: number; curriculum_id: number; name: string; level: number;
  is_active: boolean; sort_order: number; curriculum_name?: string;
}
interface Curriculum {
  id: number; name: string; icon: string; color: string; country: string;
  description?: string; is_active: boolean; sort_order: number;
  grades: Grade[] | null;
}
interface Subject {
  id: number; curriculum_id: number | null; grade_id: number | null;
  name: string; icon: string; color: string; description?: string;
  is_active: boolean; sort_order: number;
  grade_name?: string; curriculum_name?: string;
}

/* ── Color palette ──────────────────────────────────────────────────────────── */
const COLORS = [
  "#2563eb","#dc2626","#16a34a","#7c3aed","#d97706",
  "#0891b2","#db2777","#9333ea","#15803d","#ca8a04",
  "#6366f1","#ef4444","#10b981","#f59e0b","#3b82f6",
];

const EMOJIS = [
  "📐","📝","🔬","🧪","🧬","⚛️","💻","🌍","🎓","📚",
  "📊","📈","🎨","🎵","🏃","📖","🔭","🧮","✏️","📏",
  "🇬🇧","🇺🇸","🇦🇪","🇸🇦","🇦🇺","🏛️","🌐","⭐","🌟","💡",
  "ض","ع","ف","ق","م","ن","ه","و","ي","ب",
];

/* ── Confirm dialog ─────────────────────────────────────────────────────────── */
function useConfirm() {
  return (msg: string) => window.confirm(msg);
}

/* ── Modal ──────────────────────────────────────────────────────────────────── */
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-card border border-border/60 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/40 sticky top-0 bg-card z-10">
          <h3 className="font-bold text-base">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted/60 text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── Field ──────────────────────────────────────────────────────────────────── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className={cn("w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition", className)} />
  );
}

/* ── Emoji picker ───────────────────────────────────────────────────────────── */
function EmojiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm hover:bg-muted/60 transition">
        <span className="text-2xl leading-none">{value}</span>
        <span className="text-muted-foreground">اختر رمز</span>
      </button>
      {open && (
        <div className="absolute top-full mt-1 right-0 z-20 bg-card border border-border/60 rounded-xl shadow-xl p-3 w-64">
          <div className="grid grid-cols-8 gap-1">
            {EMOJIS.map(e => (
              <button key={e} type="button" onClick={() => { onChange(e); setOpen(false); }}
                className={cn("w-8 h-8 rounded-lg text-lg flex items-center justify-center hover:bg-muted/60 transition font-arabic",
                  e === value ? "bg-primary/20 ring-1 ring-primary" : "")}>
                {e}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Color picker ───────────────────────────────────────────────────────────── */
function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLORS.map(c => (
        <button key={c} type="button" onClick={() => onChange(c)}
          style={{ backgroundColor: c }}
          className={cn("w-7 h-7 rounded-full transition-transform hover:scale-110 border-2",
            c === value ? "border-white shadow-md scale-110" : "border-transparent")} />
      ))}
      <input type="color" value={value} onChange={e => onChange(e.target.value)}
        className="w-7 h-7 rounded-full border-2 border-border/50 cursor-pointer bg-transparent" title="لون مخصص" />
    </div>
  );
}

/* ── Subject card ───────────────────────────────────────────────────────────── */
function SubjectCard({ s, onEdit, onDelete, onToggle }: {
  s: Subject; onEdit: () => void; onDelete: () => void; onToggle: () => void;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div className={cn(
      "group relative rounded-2xl border bg-card p-4 flex flex-col items-center gap-3 transition-all hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
      s.is_active ? "border-border/40" : "border-border/20 opacity-50"
    )}>
      {/* Icon circle */}
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-sm overflow-hidden"
        style={{ backgroundColor: s.color + "20", border: `2px solid ${s.color}30` }}>
        {s.icon && (s.icon.startsWith("http") || s.icon.startsWith("/") || s.icon.startsWith("data:")) ? (
          <img src={s.icon} alt={s.name} className="w-10 h-10 object-contain" />
        ) : (
          <span className="leading-none">{s.icon}</span>
        )}
      </div>
      <p className="text-sm font-semibold text-center leading-tight">{s.name}</p>
      {s.grade_name && <p className="text-[10px] text-muted-foreground text-center">{s.grade_name}</p>}

      {/* Actions menu */}
      <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={e => { e.stopPropagation(); setMenu(!menu); }}
          className="w-7 h-7 rounded-lg bg-card border border-border/40 flex items-center justify-center hover:bg-muted/60 shadow-sm">
          <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        {menu && (
          <div className="absolute top-full mt-1 left-0 bg-card border border-border/40 rounded-xl shadow-lg overflow-hidden min-w-[120px] z-10">
            <button onClick={() => { onEdit(); setMenu(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/60 text-right">
              <Edit2 className="w-3 h-3" /> تعديل
            </button>
            <button onClick={() => { onToggle(); setMenu(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/60 text-right">
              {s.is_active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              {s.is_active ? "إخفاء" : "إظهار"}
            </button>
            <button onClick={() => { onDelete(); setMenu(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-red-50 dark:hover:bg-red-500/10 text-red-500 text-right">
              <Trash2 className="w-3 h-3" /> حذف
            </button>
          </div>
        )}
      </div>

      {/* Color accent */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-b-2xl" style={{ backgroundColor: s.color }} />
    </div>
  );
}

/* ── Grade row ──────────────────────────────────────────────────────────────── */
function GradeRow({ g, isSelected, onClick, onEdit, onDelete, subjectCount }: {
  g: Grade; isSelected: boolean; onClick: () => void;
  onEdit: () => void; onDelete: () => void; subjectCount: number;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div onClick={onClick}
      className={cn(
        "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 cursor-pointer transition-all border text-sm group",
        isSelected
          ? "bg-primary/10 border-primary/30 text-primary font-semibold"
          : "border-transparent hover:bg-muted/40 text-foreground"
      )}>
      <div className="flex items-center gap-2 min-w-0">
        <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", isSelected ? "bg-primary" : "bg-muted-foreground/30")} />
        <span className="truncate">{g.name}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={cn("text-xs rounded-full px-2 py-0.5",
          isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground")}>
          {subjectCount}
        </span>
        <div className="opacity-0 group-hover:opacity-100 flex gap-0.5">
          <button onClick={e => { e.stopPropagation(); onEdit(); }}
            className="w-6 h-6 rounded hover:bg-muted/60 flex items-center justify-center text-muted-foreground">
            <Edit2 className="w-3 h-3" />
          </button>
          <button onClick={e => { e.stopPropagation(); onDelete(); }}
            className="w-6 h-6 rounded hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center text-muted-foreground hover:text-red-500">
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main page ──────────────────────────────────────────────────────────────── */
export default function CurriculaPage() {
  const confirm = useConfirm();

  /* ─ State ─ */
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeCurriculum, setActiveCurriculum] = useState<number | null>(null);
  const [activeGrade, setActiveGrade] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  /* ─ Modals ─ */
  type ModalType = "curriculum" | "grade" | "subject" | null;
  const [modal, setModal] = useState<{ type: ModalType; item?: any }>({ type: null });

  const [form, setForm] = useState<Record<string, any>>({});

  /* ─ Loaders ─ */
  const loadCurricula = useCallback(async () => {
    const r = await fetch("/api/curricula");
    const d = await r.json();
    const list: Curriculum[] = d.curricula ?? [];
    setCurricula(list);
    if (!activeCurriculum && list.length > 0) setActiveCurriculum(list[0].id);
  }, [activeCurriculum]);

  const loadSubjects = useCallback(async () => {
    const [r1, r2] = await Promise.all([
      fetch(activeCurriculum ? `/api/subjects?curriculumId=${activeCurriculum}` : "/api/subjects"),
      fetch("/api/subjects"),
    ]);
    const [d1, d2] = await Promise.all([r1.json(), r2.json()]);
    setSubjects(d1.subjects ?? []);
    setAllSubjects(d2.subjects ?? []);
  }, [activeCurriculum]);

  const loadGrades = useCallback(async () => {
    const url = activeCurriculum
      ? `/api/grades?curriculumId=${activeCurriculum}`
      : "/api/grades";
    const r = await fetch(url);
    const d = await r.json();
    setGrades(d.grades ?? []);
  }, [activeCurriculum]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadCurricula(), loadSubjects(), loadGrades()]);
    setLoading(false);
  }, [loadCurricula, loadSubjects, loadGrades]);

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { if (activeCurriculum) { loadSubjects(); loadGrades(); setActiveGrade("all"); } }, [activeCurriculum]);

  /* ─ Filtered subjects ─ */
  const filteredSubjects = subjects.filter(s => {
    const matchGrade = activeGrade === "all" ? true : (s.grade_id === activeGrade || (activeGrade === 0 && !s.grade_id));
    const matchSearch = search === "" || s.name.includes(search);
    return matchGrade && matchSearch;
  });

  /* ─ Open modal ─ */
  const openModal = (type: ModalType, item?: any) => {
    setModal({ type, item });
    if (item) {
      const isUrlIcon = item.icon && (item.icon.startsWith("http") || item.icon.startsWith("/") || item.icon.startsWith("data:"));
      setForm({ ...item, _iconMode: isUrlIcon ? "url" : "emoji" });
    } else {
      setForm({
        color: "#3b82f6",
        icon: type === "curriculum" ? "📚" : type === "subject" ? "📐" : "",
        country: "all",
        is_active: true,
        _iconMode: "emoji",
        ...(type === "subject" && activeGrade !== "all" ? { grade_id: activeGrade } : {}),
        ...(type === "subject" ? { curriculum_id: activeCurriculum } : {}),
      });
    }
  };

  /* ─ Save ─ */
  const save = async () => {
    const { type, item } = modal;
    const endpoint = type === "curriculum" ? "curricula" : type === "grade" ? "grades" : "subjects";
    const { _iconMode, ...rest } = form;
    const body = { ...rest };
    if (type === "grade" && !body.curriculum_id) body.curriculum_id = activeCurriculum;
    if (type === "subject" && !body.curriculum_id) body.curriculum_id = activeCurriculum;
    if (type === "subject" && !body.grade_id && activeGrade !== "all") body.grade_id = activeGrade;

    if (item) {
      await fetch(`/api/${endpoint}/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    } else {
      await fetch(`/api/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    }
    setModal({ type: null });
    await loadAll();
  };

  const remove = async (type: string, id: number) => {
    if (!confirm("هل أنت متأكد من الحذف؟")) return;
    await fetch(`/api/${type}/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const toggle = async (type: string, item: any) => {
    await fetch(`/api/${type}/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !item.is_active }),
    });
    await loadAll();
  };

  /* ─ Active curriculum data ─ */
  const curriculumObj = curricula.find(c => c.id === activeCurriculum);
  const curriculumGrades = grades.filter(g => g.curriculum_id === activeCurriculum);
  const subjectsByGrade = (gid: number) => subjects.filter(s => s.grade_id === gid).length;

  const countryLabel: Record<string, string> = { all: "🌐 الكل", uae: "🇦🇪 الإمارات", sa: "🇸🇦 السعودية" };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6 max-w-[1400px]">

        {/* ── Hero Banner ─────────────────────────────────────────────────── */}
        <div className="relative rounded-2xl bg-gradient-to-bl from-slate-900 via-indigo-950 to-slate-900 overflow-hidden p-8">
          {/* Grid overlay */}
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.6) 1px,transparent 1px)", backgroundSize: "32px 32px" }} />
          {/* Orbs */}
          <div className="absolute top-4 left-20 w-40 h-40 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute bottom-0 right-10 w-56 h-56 rounded-full bg-purple-500/15 blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end gap-6 justify-between">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-indigo-300" />
                </div>
                <span className="text-indigo-300 text-sm font-medium">إدارة المحتوى الأكاديمي</span>
              </div>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-white mb-2">
                استكشف المواد التي<br />
                <span className="text-indigo-300">يُدرّسها خبراؤنا الخصوصيون</span>
              </h1>
              <p className="text-white/50 text-sm max-w-md">
                نوفر لكم أكثر من 200 معلم خصوصي محترف، يُدرّسون أكثر من 35 مادة دراسية ويغطون جميع المناهج والمراحل التعليمية.
              </p>
            </div>
            {/* KPIs */}
            <div className="flex gap-4 shrink-0">
              {[
                { label: "مناهج", value: curricula.length, color: "text-indigo-300" },
                { label: "صف دراسي", value: grades.length, color: "text-purple-300" },
                { label: "مادة", value: allSubjects.length, color: "text-pink-300" },
              ].map(k => (
                <div key={k.label} className="text-center">
                  <p className={cn("text-2xl font-black", k.color)}>{k.value}</p>
                  <p className="text-white/40 text-xs">{k.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Curriculum tabs ─────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 flex-wrap">
          {curricula.map(c => (
            <button key={c.id} onClick={() => setActiveCurriculum(c.id)}
              className={cn(
                "flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all border",
                activeCurriculum === c.id
                  ? "text-white border-transparent shadow-lg"
                  : "bg-card border-border/40 text-muted-foreground hover:border-border"
              )}
              style={activeCurriculum === c.id ? { backgroundColor: c.color } : {}}>
              <span className="text-base leading-none">{c.icon}</span>
              {c.name}
              <span className={cn("text-xs rounded-full px-1.5 py-0.5",
                activeCurriculum === c.id ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>
                {allSubjects.filter(s => s.curriculum_id === c.id || s.curriculum_id === null).length}
              </span>
            </button>
          ))}

          {/* Add curriculum button */}
          <button onClick={() => openModal("curriculum")}
            className="flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium border border-dashed border-border/60 text-muted-foreground hover:border-primary/50 hover:text-primary transition-all">
            <Plus className="w-3.5 h-3.5" /> إضافة منهج
          </button>
        </div>

        {/* ── Main content ─────────────────────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: "20px" }}>

          {/* LEFT: Grades panel */}
          <div className="space-y-3">
            {/* Panel header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {curriculumObj && (
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-base"
                    style={{ backgroundColor: curriculumObj.color + "20" }}>
                    {curriculumObj.icon}
                  </div>
                )}
                <h3 className="font-bold text-sm">الصفوف الدراسية</h3>
              </div>
              <button onClick={() => openModal("grade")}
                className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors font-medium">
                <Plus className="w-3.5 h-3.5" /> إضافة
              </button>
            </div>

            {/* Curriculum info card */}
            {curriculumObj && (
              <div className="rounded-xl border border-border/40 bg-card p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                  style={{ backgroundColor: curriculumObj.color + "20" }}>
                  {curriculumObj.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{curriculumObj.name}</p>
                  <p className="text-xs text-muted-foreground">{countryLabel[curriculumObj.country] ?? curriculumObj.country}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openModal("curriculum", curriculumObj)}
                    className="w-7 h-7 rounded-lg hover:bg-muted/60 flex items-center justify-center text-muted-foreground">
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button onClick={() => remove("curricula", curriculumObj.id)}
                    className="w-7 h-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center text-muted-foreground hover:text-red-500">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* All grades option */}
            <div className="bg-card border border-border/40 rounded-xl overflow-hidden">
              <div onClick={() => setActiveGrade("all")}
                className={cn("flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer transition-all border-b border-border/30 text-sm",
                  activeGrade === "all" ? "bg-primary/10 text-primary font-semibold" : "hover:bg-muted/40 text-muted-foreground")}>
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  <span>جميع الصفوف</span>
                </div>
                <span className={cn("text-xs rounded-full px-2 py-0.5",
                  activeGrade === "all" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground")}>
                  {subjects.filter(s => s.curriculum_id === activeCurriculum).length}
                </span>
              </div>

              {/* Grade rows */}
              <div className="p-2 space-y-0.5">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-9 rounded-xl bg-muted/40 animate-pulse" />
                  ))
                ) : curriculumGrades.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    لا توجد صفوف بعد
                    <button onClick={() => openModal("grade")} className="block mx-auto mt-2 text-primary underline underline-offset-2">أضف صفاً</button>
                  </div>
                ) : (
                  curriculumGrades.map(g => (
                    <GradeRow key={g.id} g={g}
                      isSelected={activeGrade === g.id}
                      onClick={() => setActiveGrade(g.id)}
                      onEdit={() => openModal("grade", g)}
                      onDelete={() => remove("grades", g.id)}
                      subjectCount={subjectsByGrade(g.id)} />
                  ))
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Subjects grid */}
          <div className="space-y-4">
            {/* Subjects toolbar */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="flex-1 min-w-48 relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحث عن مادة..."
                  className="w-full rounded-xl bg-card border border-border/40 pr-9 pl-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>

              {/* View toggle */}
              <div className="flex gap-1 bg-card border border-border/40 rounded-xl p-1">
                <button onClick={() => setView("grid")}
                  className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                    view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button onClick={() => setView("list")}
                  className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                    view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <List className="w-4 h-4" />
                </button>
              </div>

              {/* Add subject */}
              <button onClick={() => openModal("subject")}
                className="flex items-center gap-2 bg-primary text-primary-foreground rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm">
                <Plus className="w-4 h-4" /> إضافة مادة
              </button>
            </div>

            {/* Count badge */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {filteredSubjects.length} مادة
                {activeGrade !== "all" && curriculumGrades.find(g => g.id === activeGrade) && (
                  <span className="font-medium text-foreground"> في {curriculumGrades.find(g => g.id === activeGrade)?.name}</span>
                )}
              </span>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="rounded-2xl border border-border/30 bg-card p-4 flex flex-col items-center gap-3 animate-pulse">
                    <div className="w-16 h-16 rounded-2xl bg-muted" />
                    <div className="h-4 w-20 rounded bg-muted" />
                  </div>
                ))}
              </div>
            ) : filteredSubjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <div className="w-16 h-16 rounded-2xl bg-muted/40 flex items-center justify-center">
                  <BookOpen className="w-7 h-7 text-muted-foreground/30" />
                </div>
                <p className="text-muted-foreground text-sm">لا توجد مواد في هذا القسم</p>
                <button onClick={() => openModal("subject")}
                  className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors">
                  <Plus className="w-4 h-4" /> أضف أول مادة
                </button>
              </div>
            ) : view === "grid" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredSubjects.map(s => (
                  <SubjectCard key={s.id} s={s}
                    onEdit={() => openModal("subject", s)}
                    onDelete={() => remove("subjects", s.id)}
                    onToggle={() => toggle("subjects", s)} />
                ))}
                {/* Add card */}
                <button onClick={() => openModal("subject")}
                  className="rounded-2xl border-2 border-dashed border-border/40 p-4 flex flex-col items-center gap-3 text-muted-foreground hover:border-primary/40 hover:text-primary transition-all min-h-[120px] justify-center">
                  <Plus className="w-6 h-6" />
                  <span className="text-xs font-medium">إضافة مادة</span>
                </button>
              </div>
            ) : (
              /* List view */
              <div className="bg-card border border-border/40 rounded-2xl overflow-hidden">
                <table className="w-full">
                  <thead className="border-b border-border/40">
                    <tr className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
                      <th className="text-right py-3 px-4">المادة</th>
                      <th className="text-right py-3 px-4">الصف</th>
                      <th className="text-right py-3 px-4">الحالة</th>
                      <th className="text-right py-3 px-4"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {filteredSubjects.map(s => (
                      <tr key={s.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xl shrink-0"
                              style={{ backgroundColor: s.color + "20" }}>
                              {s.icon}
                            </div>
                            <span className="font-medium text-sm">{s.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {s.grade_name ?? "—"}
                        </td>
                        <td className="py-3 px-4">
                          <span className={cn("text-xs rounded-full px-2.5 py-1 font-medium",
                            s.is_active ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10" : "bg-muted text-muted-foreground")}>
                            {s.is_active ? "نشط" : "مخفي"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => openModal("subject", s)}
                              className="w-7 h-7 rounded-lg hover:bg-muted/60 flex items-center justify-center text-muted-foreground">
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => toggle("subjects", s)}
                              className="w-7 h-7 rounded-lg hover:bg-muted/60 flex items-center justify-center text-muted-foreground">
                              {s.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button onClick={() => remove("subjects", s.id)}
                              className="w-7 h-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center text-muted-foreground hover:text-red-500">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────────── */}

      {/* Curriculum modal */}
      {modal.type === "curriculum" && (
        <Modal title={modal.item ? "تعديل المنهج" : "إضافة منهج جديد"} onClose={() => setModal({ type: null })}>
          <div className="p-6 space-y-4">
            <Field label="اسم المنهج">
              <Input value={form.name ?? ""} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="مثال: المنهج البريطاني" />
            </Field>
            <Field label="الرمز (Emoji)">
              <EmojiPicker value={form.icon ?? "📚"} onChange={v => setForm(f => ({ ...f, icon: v }))} />
            </Field>
            <Field label="اللون">
              <ColorPicker value={form.color ?? "#3b82f6"} onChange={v => setForm(f => ({ ...f, color: v }))} />
            </Field>
            <Field label="الدولة">
              <div className="flex gap-2">
                {[{ k: "all", l: "🌐 الكل" }, { k: "uae", l: "🇦🇪 الإمارات" }, { k: "sa", l: "🇸🇦 السعودية" }].map(({ k, l }) => (
                  <button key={k} type="button" onClick={() => setForm(f => ({ ...f, country: k }))}
                    className={cn("flex-1 rounded-xl border py-2 text-sm font-medium transition-all",
                      form.country === k ? "bg-primary text-primary-foreground border-primary" : "border-border/50 hover:bg-muted/40")}>
                    {l}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="وصف قصير (اختياري)">
              <Input value={form.description ?? ""} onChange={v => setForm(f => ({ ...f, description: v }))} placeholder="وصف المنهج..." />
            </Field>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setModal({ type: null })} className="flex-1 rounded-xl border border-border/60 py-2.5 text-sm font-medium hover:bg-muted/40 transition-colors">إلغاء</button>
            <button onClick={save} disabled={!form.name?.trim()}
              className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> حفظ
            </button>
          </div>
        </Modal>
      )}

      {/* Grade modal */}
      {modal.type === "grade" && (
        <Modal title={modal.item ? "تعديل الصف" : "إضافة صف دراسي"} onClose={() => setModal({ type: null })}>
          <div className="p-6 space-y-4">
            <Field label="المنهج">
              <select value={form.curriculum_id ?? activeCurriculum ?? ""}
                onChange={e => setForm(f => ({ ...f, curriculum_id: parseInt(e.target.value) }))}
                className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                {curricula.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </Field>
            <Field label="اسم الصف الدراسي">
              <Input value={form.name ?? ""} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="مثال: الصف الأول الابتدائي" />
            </Field>
            <Field label="الترتيب / المستوى">
              <Input value={String(form.level ?? 1)} onChange={v => setForm(f => ({ ...f, level: parseInt(v) || 1 }))} placeholder="1" />
            </Field>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setModal({ type: null })} className="flex-1 rounded-xl border border-border/60 py-2.5 text-sm font-medium hover:bg-muted/40 transition-colors">إلغاء</button>
            <button onClick={save} disabled={!form.name?.trim()}
              className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> حفظ
            </button>
          </div>
        </Modal>
      )}

      {/* Subject modal */}
      {modal.type === "subject" && (
        <Modal title={modal.item ? "تعديل المادة" : "إضافة مادة دراسية"} onClose={() => setModal({ type: null })}>
          <div className="p-6 space-y-4">
            <Field label="المنهج">
              <select value={form.curriculum_id ?? activeCurriculum ?? ""}
                onChange={e => setForm(f => ({ ...f, curriculum_id: parseInt(e.target.value), grade_id: null }))}
                className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                {curricula.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </Field>
            <Field label="الصف الدراسي (اختياري)">
              <select value={form.grade_id ?? ""}
                onChange={e => setForm(f => ({ ...f, grade_id: e.target.value ? parseInt(e.target.value) : null }))}
                className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                <option value="">جميع الصفوف</option>
                {grades.filter(g => g.curriculum_id === (form.curriculum_id ?? activeCurriculum)).map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </Field>
            <Field label="اسم المادة">
              <Input value={form.name ?? ""} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="مثال: الرياضيات" />
            </Field>
            <Field label="الأيقونة / الصورة">
              {/* Toggle: emoji vs image URL */}
              <div className="flex gap-1 mb-2 bg-muted/40 border border-border/50 rounded-xl p-1">
                {[
                  { k: "emoji", l: "🎨 رمز Emoji" },
                  { k: "url", l: "🖼 رابط صورة" },
                ].map(({ k, l }) => (
                  <button key={k} type="button"
                    onClick={() => setForm(f => ({ ...f, _iconMode: k }))}
                    className={cn(
                      "flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all",
                      (form._iconMode ?? "emoji") === k
                        ? "bg-card shadow text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}>
                    {l}
                  </button>
                ))}
              </div>
              {(form._iconMode ?? "emoji") === "emoji" ? (
                <EmojiPicker value={form.icon ?? "📐"} onChange={v => setForm(f => ({ ...f, icon: v }))} />
              ) : (
                <div className="space-y-2">
                  <Input
                    value={form.icon?.startsWith("http") || form.icon?.startsWith("/") ? form.icon : ""}
                    onChange={v => setForm(f => ({ ...f, icon: v }))}
                    placeholder="https://example.com/math-icon.png"
                  />
                  {form.icon && (form.icon.startsWith("http") || form.icon.startsWith("/")) && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <img src={form.icon} alt="preview" className="w-10 h-10 rounded-xl object-contain border border-border/40" />
                      <span>معاينة الصورة</span>
                    </div>
                  )}
                </div>
              )}
            </Field>
            <Field label="اللون">
              <ColorPicker value={form.color ?? "#3b82f6"} onChange={v => setForm(f => ({ ...f, color: v }))} />
            </Field>
            <Field label="وصف (اختياري)">
              <Input value={form.description ?? ""} onChange={v => setForm(f => ({ ...f, description: v }))} placeholder="وصف المادة..." />
            </Field>
          </div>
          <div className="flex gap-3 px-6 pb-6">
            <button onClick={() => setModal({ type: null })} className="flex-1 rounded-xl border border-border/60 py-2.5 text-sm font-medium hover:bg-muted/40 transition-colors">إلغاء</button>
            <button onClick={save} disabled={!form.name?.trim()}
              className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              <Check className="w-4 h-4" /> حفظ
            </button>
          </div>
        </Modal>
      )}
    </AdminLayout>
  );
}
