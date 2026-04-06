import { AdminLayout } from "@/components/layout/AdminLayout";
import { useState, useEffect, useCallback } from "react";
import {
  BookOpen, GraduationCap, Layers, Plus, ChevronDown, ChevronRight,
  Edit2, Trash2, X, Check, Search, BarChart3, Grid3X3,
  Globe, Star, TrendingUp, Users, RefreshCw, AlertCircle,
  Eye, EyeOff, ListTree, LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const API = "/api";
const getToken = () => localStorage.getItem("admin_token") || "";
const authH = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` });

/* ── Types ─────────────────────────────────────────────────────────────── */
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

/* ── Color / Emoji palettes ─────────────────────────────────────────────── */
const COLORS = [
  "#2563eb","#dc2626","#16a34a","#7c3aed","#d97706",
  "#0891b2","#db2777","#9333ea","#15803d","#ca8a04",
  "#6366f1","#ef4444","#10b981","#f59e0b","#3b82f6",
];
const EMOJIS = [
  "📐","📝","🔬","🧪","🧬","⚛️","💻","🌍","🎓","📚",
  "📊","📈","🎨","🎵","🏃","📖","🔭","🧮","✏️","📏",
  "🇰🇼","🇬🇧","🇺🇸","🇦🇺","🏛️","🌐","⭐","🌟","💡","🔢",
  "ض","ع","ف","ق","م","ن",
];

/* ── UI helpers ─────────────────────────────────────────────────────────── */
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</label>
      {children}
    </div>
  );
}

function Inp({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition" />
  );
}

/* ── Stat Card ──────────────────────────────────────────────────────────── */
function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number | string; color: string }) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: color + "20" }}>
        <Icon className="w-6 h-6" style={{ color }} />
      </div>
      <div>
        <p className="text-2xl font-black text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/*   CURRICULA TAB                                                          */
/* ════════════════════════════════════════════════════════════════════════ */
function CurriculaTab({ curricula, grades, subjects, onRefresh }: {
  curricula: Curriculum[]; grades: Grade[]; subjects: Subject[]; onRefresh: () => void;
}) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [view, setView] = useState<"tree" | "grid">("tree");

  /* Curriculum CRUD */
  const [currModal, setCurrModal] = useState(false);
  const [editCurr, setEditCurr] = useState<Curriculum | null>(null);
  const [cName, setCName] = useState(""); const [cIcon, setCIcon] = useState("🌐");
  const [cColor, setCColor] = useState("#2563eb"); const [cCountry, setCCountry] = useState("");
  const [cDesc, setCDesc] = useState(""); const [saving, setSaving] = useState(false);

  /* Grade CRUD */
  const [gradeModal, setGradeModal] = useState<{ currId: number; curr: Curriculum } | null>(null);
  const [editGrade, setEditGrade] = useState<Grade | null>(null);
  const [gName, setGName] = useState(""); const [gLevel, setGLevel] = useState("1");

  function openAddCurr() { setEditCurr(null); setCName(""); setCIcon("🌐"); setCColor("#2563eb"); setCCountry(""); setCDesc(""); setCurrModal(true); }
  function openEditCurr(c: Curriculum) { setEditCurr(c); setCName(c.name); setCIcon(c.icon); setCColor(c.color); setCCountry(c.country); setCDesc(c.description || ""); setCurrModal(true); }

  async function saveCurr() {
    setSaving(true);
    const body = { name: cName, icon: cIcon, color: cColor, country: cCountry, description: cDesc };
    if (editCurr) {
      await fetch(`${API}/curricula/${editCurr.id}`, { method: "PATCH", headers: authH(), body: JSON.stringify(body) });
    } else {
      await fetch(`${API}/curricula`, { method: "POST", headers: authH(), body: JSON.stringify(body) });
    }
    setSaving(false); setCurrModal(false); onRefresh();
  }

  async function deleteCurr(id: number) {
    if (!confirm("هل أنت متأكد من حذف هذا المنهج وجميع صفوفه؟")) return;
    await fetch(`${API}/curricula/${id}`, { method: "DELETE", headers: authH() });
    onRefresh();
  }

  async function toggleCurrActive(c: Curriculum) {
    await fetch(`${API}/curricula/${c.id}`, { method: "PATCH", headers: authH(), body: JSON.stringify({ is_active: !c.is_active }) });
    onRefresh();
  }

  function openAddGrade(currId: number, curr: Curriculum) { setEditGrade(null); setGName(""); setGLevel("1"); setGradeModal({ currId, curr }); }
  function openEditGrade(g: Grade, curr: Curriculum) { setEditGrade(g); setGName(g.name); setGLevel(String(g.level)); setGradeModal({ currId: g.curriculum_id, curr }); }

  async function saveGrade() {
    if (!gradeModal) return;
    setSaving(true);
    if (editGrade) {
      const body = { name: gName, level: parseInt(gLevel) };
      await fetch(`${API}/grades/${editGrade.id}`, { method: "PATCH", headers: authH(), body: JSON.stringify(body) });
    } else {
      const body = { name: gName, level: parseInt(gLevel), curriculumId: gradeModal.currId };
      await fetch(`${API}/grades`, { method: "POST", headers: authH(), body: JSON.stringify(body) });
    }
    setSaving(false); setGradeModal(null); onRefresh();
  }

  async function deleteGrade(id: number) {
    if (!confirm("حذف هذا الصف؟")) return;
    await fetch(`${API}/grades/${id}`, { method: "DELETE", headers: authH() });
    onRefresh();
  }

  async function toggleGradeActive(g: Grade) {
    await fetch(`${API}/grades/${g.id}`, { method: "PATCH", headers: authH(), body: JSON.stringify({ is_active: !g.is_active }) });
    onRefresh();
  }

  const toggleExpand = (id: number) => setExpanded(p => ({ ...p, [id]: !p[id] }));
  const currGrades = (cid: number) => grades.filter(g => g.curriculum_id === cid).sort((a, b) => a.sort_order - b.sort_order || a.level - b.level);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => setView("tree")} className={cn("p-2 rounded-xl transition", view === "tree" ? "bg-primary text-white" : "bg-muted hover:bg-muted/80 text-muted-foreground")}>
            <ListTree className="w-4 h-4" />
          </button>
          <button onClick={() => setView("grid")} className={cn("p-2 rounded-xl transition", view === "grid" ? "bg-primary text-white" : "bg-muted hover:bg-muted/80 text-muted-foreground")}>
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
        <button onClick={openAddCurr} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary/90 transition shadow-sm">
          <Plus className="w-4 h-4" /> إضافة منهج
        </button>
      </div>

      {/* Tree View */}
      {view === "tree" && (
        <div className="space-y-3">
          {curricula.map(curr => {
            const grds = currGrades(curr.id);
            const isOpen = expanded[curr.id];
            return (
              <div key={curr.id} className="bg-card border border-border/50 rounded-2xl overflow-hidden shadow-sm">
                {/* Curriculum Row */}
                <div className="flex items-center gap-3 px-5 py-4">
                  <button onClick={() => toggleExpand(curr.id)} className="text-muted-foreground hover:text-foreground transition">
                    {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </button>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 shadow-sm" style={{ background: curr.color + "22" }}>
                    {curr.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-foreground">{curr.name}</span>
                      <Badge variant={curr.is_active ? "default" : "secondary"} className="text-xs">
                        {curr.is_active ? "نشط" : "معطل"}
                      </Badge>
                      <Badge variant="outline" className="text-xs">{grds.length} صف</Badge>
                    </div>
                    {curr.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{curr.description}</p>}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => toggleCurrActive(curr)} title={curr.is_active ? "تعطيل" : "تفعيل"}
                      className="p-1.5 rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition">
                      {curr.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button onClick={() => openEditCurr(curr)} className="p-1.5 rounded-lg hover:bg-muted/60 text-muted-foreground hover:text-foreground transition">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteCurr(curr.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Grades accordion */}
                {isOpen && (
                  <div className="border-t border-border/40 bg-muted/20 px-5 py-4 space-y-2">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">الصفوف الدراسية ({grds.length})</span>
                      <button onClick={() => openAddGrade(curr.id, curr)}
                        className="flex items-center gap-1 text-xs text-primary font-semibold hover:underline">
                        <Plus className="w-3 h-3" /> إضافة صف
                      </button>
                    </div>
                    {grds.length === 0 && (
                      <p className="text-center text-sm text-muted-foreground py-4">لا توجد صفوف مضافة بعد</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {grds.map(g => (
                        <div key={g.id} className={cn("flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-sm",
                          g.is_active ? "bg-card border-border/50" : "bg-muted/40 border-border/30 opacity-60")}>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">{g.level}</span>
                            <span className="font-medium truncate">{g.name}</span>
                          </div>
                          <div className="flex items-center gap-0.5 flex-shrink-0">
                            <button onClick={() => toggleGradeActive(g)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition">
                              {g.is_active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            </button>
                            <button onClick={() => openEditGrade(g, curr)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition">
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button onClick={() => deleteGrade(g.id)} className="p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-500 transition">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Grid View */}
      {view === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {curricula.map(curr => {
            const grds = currGrades(curr.id);
            const activeGrades = grds.filter(g => g.is_active).length;
            return (
              <div key={curr.id} className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition">
                <div className="h-2" style={{ background: curr.color }} />
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: curr.color + "20" }}>
                      {curr.icon}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEditCurr(curr)} className="p-1.5 rounded-lg hover:bg-muted/60 text-muted-foreground transition">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => deleteCurr(curr.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-bold text-foreground mb-1">{curr.name}</h3>
                  {curr.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{curr.description}</p>}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={curr.is_active ? "default" : "secondary"} className="text-xs">{curr.is_active ? "نشط" : "معطل"}</Badge>
                    <Badge variant="outline" className="text-xs">{grds.length} صف</Badge>
                    <Badge variant="outline" className="text-xs text-green-600">{activeGrades} نشط</Badge>
                  </div>
                  <button onClick={() => openAddGrade(curr.id, curr)}
                    className="mt-4 w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-xl py-2 hover:bg-primary/5 transition">
                    <Plus className="w-3.5 h-3.5" /> إضافة صف دراسي
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add New */}
          <button onClick={openAddCurr}
            className="border-2 border-dashed border-border/50 rounded-2xl p-5 flex flex-col items-center justify-center gap-3 text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition min-h-[180px]">
            <Plus className="w-8 h-8" />
            <span className="text-sm font-semibold">إضافة منهج جديد</span>
          </button>
        </div>
      )}

      {/* Curriculum Modal */}
      {currModal && (
        <Modal title={editCurr ? "تعديل المنهج" : "إضافة منهج جديد"} onClose={() => setCurrModal(false)}>
          <div className="px-6 py-5 space-y-4">
            <Field label="اسم المنهج"><Inp value={cName} onChange={setCName} placeholder="مثال: المنهج الكويتي" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="الدولة"><Inp value={cCountry} onChange={setCCountry} placeholder="kw / gb / us / eg" /></Field>
              <Field label="الأيقونة">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{cIcon}</span>
                  <select value={cIcon} onChange={e => setCIcon(e.target.value)}
                    className="flex-1 rounded-xl bg-muted/40 border border-border/50 px-2 py-2 text-sm">
                    {EMOJIS.map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
              </Field>
            </div>
            <Field label="اللون">
              <div className="flex flex-wrap gap-2">
                {COLORS.map(c => (
                  <button key={c} onClick={() => setCColor(c)}
                    className={cn("w-8 h-8 rounded-lg border-2 transition", cColor === c ? "border-foreground scale-110" : "border-transparent")}
                    style={{ background: c }} />
                ))}
              </div>
            </Field>
            <Field label="الوصف (اختياري)">
              <textarea value={cDesc} onChange={e => setCDesc(e.target.value)} rows={2} placeholder="وصف مختصر للمنهج..."
                className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
            </Field>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setCurrModal(false)} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted transition">إلغاء</button>
              <button onClick={saveCurr} disabled={saving || !cName.trim()}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editCurr ? "حفظ التعديلات" : "إضافة المنهج"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Grade Modal */}
      {gradeModal && (
        <Modal title={`${editGrade ? "تعديل الصف" : "إضافة صف"} — ${gradeModal.curr.name}`} onClose={() => setGradeModal(null)}>
          <div className="px-6 py-5 space-y-4">
            <Field label="اسم الصف الدراسي"><Inp value={gName} onChange={setGName} placeholder="مثال: الصف الأول الابتدائي" /></Field>
            <Field label="الترتيب (المستوى)">
              <input type="number" value={gLevel} onChange={e => setGLevel(e.target.value)} min={1} max={20}
                className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </Field>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setGradeModal(null)} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted transition">إلغاء</button>
              <button onClick={saveGrade} disabled={saving || !gName.trim()}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editGrade ? "حفظ" : "إضافة"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/*   SUBJECTS TAB                                                           */
/* ════════════════════════════════════════════════════════════════════════ */
function SubjectsTab({ subjects, curricula, grades, onRefresh }: {
  subjects: Subject[]; curricula: Curriculum[]; grades: Grade[]; onRefresh: () => void;
}) {
  const [modal, setModal] = useState(false);
  const [editSub, setEditSub] = useState<Subject | null>(null);
  const [sName, setSName] = useState(""); const [sIcon, setSIcon] = useState("📚");
  const [sColor, setSColor] = useState("#2563eb"); const [sDesc, setSDesc] = useState("");
  const [sCurrId, setSCurrId] = useState<string>(""); const [sGradeId, setSGradeId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  function openAdd() { setEditSub(null); setSName(""); setSIcon("📚"); setSColor("#2563eb"); setSDesc(""); setSCurrId(""); setSGradeId(""); setModal(true); }
  function openEdit(s: Subject) { setEditSub(s); setSName(s.name); setSIcon(s.icon); setSColor(s.color); setSDesc(s.description || ""); setSCurrId(s.curriculum_id ? String(s.curriculum_id) : ""); setSGradeId(s.grade_id ? String(s.grade_id) : ""); setModal(true); }

  async function save() {
    setSaving(true);
    const body = {
      name: sName, icon: sIcon, color: sColor, description: sDesc,
      curriculum_id: sCurrId ? parseInt(sCurrId) : null,
      grade_id: sGradeId ? parseInt(sGradeId) : null,
    };
    if (editSub) {
      await fetch(`${API}/subjects/${editSub.id}`, { method: "PATCH", headers: authH(), body: JSON.stringify(body) });
    } else {
      await fetch(`${API}/subjects`, { method: "POST", headers: authH(), body: JSON.stringify(body) });
    }
    setSaving(false); setModal(false); onRefresh();
  }

  async function del(id: number) {
    if (!confirm("حذف هذه المادة؟")) return;
    await fetch(`${API}/subjects/${id}`, { method: "DELETE", headers: authH() });
    onRefresh();
  }

  async function toggle(s: Subject) {
    await fetch(`${API}/subjects/${s.id}`, { method: "PATCH", headers: authH(), body: JSON.stringify({ is_active: !s.is_active }) });
    onRefresh();
  }

  const filteredGrades = sCurrId ? grades.filter(g => g.curriculum_id === parseInt(sCurrId)) : [];
  const filtered = subjects.filter(s => !search || s.name.includes(search));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث في المواد..."
            className="w-full rounded-xl bg-muted/40 border border-border/50 pr-9 pl-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary/90 transition shadow-sm flex-shrink-0">
          <Plus className="w-4 h-4" /> إضافة مادة
        </button>
      </div>

      {/* Subjects Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {filtered.map(s => (
          <div key={s.id}
            className={cn("bg-card border rounded-2xl p-4 flex flex-col gap-3 shadow-sm hover:shadow-md transition",
              s.is_active ? "border-border/50" : "border-border/30 opacity-60")}>
            <div className="flex items-start justify-between">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shadow-sm" style={{ background: s.color + "22" }}>
                {s.icon}
              </div>
              <div className="flex gap-0.5">
                <button onClick={() => toggle(s)} className="p-1 rounded-lg hover:bg-muted/60 text-muted-foreground transition">
                  {s.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button onClick={() => openEdit(s)} className="p-1 rounded-lg hover:bg-muted/60 text-muted-foreground transition">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => del(s.id)} className="p-1 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <p className="font-bold text-sm text-foreground">{s.name}</p>
              {s.curriculum_name && (
                <p className="text-xs text-muted-foreground mt-0.5">{s.curriculum_name}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {!s.curriculum_id && <Badge variant="secondary" className="text-xs">عام</Badge>}
              {s.grade_name && <Badge variant="outline" className="text-xs">{s.grade_name}</Badge>}
              <Badge variant={s.is_active ? "default" : "secondary"} className="text-xs">{s.is_active ? "نشط" : "معطل"}</Badge>
            </div>
          </div>
        ))}

        <button onClick={openAdd}
          className="border-2 border-dashed border-border/50 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition min-h-[140px]">
          <Plus className="w-7 h-7" />
          <span className="text-xs font-semibold">مادة جديدة</span>
        </button>
      </div>

      {/* Subject Modal */}
      {modal && (
        <Modal title={editSub ? "تعديل المادة" : "إضافة مادة جديدة"} onClose={() => setModal(false)}>
          <div className="px-6 py-5 space-y-4">
            <Field label="اسم المادة"><Inp value={sName} onChange={setSName} placeholder="مثال: الرياضيات" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="الأيقونة">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{sIcon}</span>
                  <select value={sIcon} onChange={e => setSIcon(e.target.value)}
                    className="flex-1 rounded-xl bg-muted/40 border border-border/50 px-2 py-2 text-sm">
                    {EMOJIS.map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
              </Field>
              <Field label="الوصف">
                <Inp value={sDesc} onChange={setSDesc} placeholder="وصف المادة..." />
              </Field>
            </div>
            <Field label="اللون">
              <div className="flex flex-wrap gap-2">
                {COLORS.map(c => (
                  <button key={c} onClick={() => setSColor(c)}
                    className={cn("w-7 h-7 rounded-lg border-2 transition", sColor === c ? "border-foreground scale-110" : "border-transparent")}
                    style={{ background: c }} />
                ))}
              </div>
            </Field>
            <Field label="المنهج (اختياري)">
              <select value={sCurrId} onChange={e => { setSCurrId(e.target.value); setSGradeId(""); }}
                className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm">
                <option value="">— عام (غير مرتبط بمنهج) —</option>
                {curricula.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </Field>
            {sCurrId && (
              <Field label="الصف الدراسي (اختياري)">
                <select value={sGradeId} onChange={e => setSGradeId(e.target.value)}
                  className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm">
                  <option value="">— جميع الصفوف —</option>
                  {filteredGrades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(false)} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-semibold hover:bg-muted transition">إلغاء</button>
              <button onClick={save} disabled={saving || !sName.trim()}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editSub ? "حفظ" : "إضافة"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/*   MATRIX TAB                                                             */
/* ════════════════════════════════════════════════════════════════════════ */
function MatrixTab({ curricula, grades, subjects }: { curricula: Curriculum[]; grades: Grade[]; subjects: Subject[] }) {
  const [selectedCurr, setSelectedCurr] = useState<number | null>(curricula[0]?.id ?? null);
  const curr = curricula.find(c => c.id === selectedCurr);
  const currGrades = grades.filter(g => g.curriculum_id === selectedCurr).sort((a, b) => a.level - b.level);
  const globalSubjects = subjects.filter(s => !s.curriculum_id);
  const currSubjects = subjects.filter(s => s.curriculum_id === selectedCurr);

  return (
    <div className="space-y-6">
      {/* Curriculum Tabs */}
      <div className="flex gap-2 flex-wrap">
        {curricula.map(c => (
          <button key={c.id} onClick={() => setSelectedCurr(c.id)}
            className={cn("flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition border",
              selectedCurr === c.id ? "bg-primary text-white border-primary shadow-sm" : "bg-card border-border/50 text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
            <span>{c.icon}</span> {c.name}
          </button>
        ))}
      </div>

      {curr && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Grades List */}
          <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border/40 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-sm">الصفوف الدراسية</h3>
              <Badge variant="outline" className="text-xs mr-auto">{currGrades.length} صف</Badge>
            </div>
            <div className="divide-y divide-border/30 max-h-[400px] overflow-y-auto">
              {currGrades.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">لا توجد صفوف مضافة</div>
              )}
              {currGrades.map(g => (
                <div key={g.id} className={cn("flex items-center gap-3 px-5 py-3 text-sm",
                  !g.is_active && "opacity-50")}>
                  <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-black flex items-center justify-center flex-shrink-0">{g.level}</span>
                  <span className="flex-1 font-medium">{g.name}</span>
                  <Badge variant={g.is_active ? "default" : "secondary"} className="text-xs">{g.is_active ? "نشط" : "معطل"}</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Subjects for this curriculum */}
          <div className="bg-card border border-border/50 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border/40 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <h3 className="font-bold text-sm">المواد المتاحة</h3>
            </div>
            <div className="p-4 space-y-4">
              {/* Curriculum-specific subjects */}
              {currSubjects.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">مواد {curr.name}</p>
                  <div className="flex flex-wrap gap-2">
                    {currSubjects.map(s => (
                      <span key={s.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
                        style={{ background: s.color }}>
                        {s.icon} {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {/* Global subjects */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">المواد العامة</p>
                <div className="flex flex-wrap gap-2">
                  {globalSubjects.map(s => (
                    <span key={s.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border"
                      style={{ color: s.color, borderColor: s.color + "44", background: s.color + "11" }}>
                      {s.icon} {s.name}
                    </span>
                  ))}
                </div>
              </div>
              {currSubjects.length === 0 && globalSubjects.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-4">لا توجد مواد مضافة</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/*   MAIN PAGE                                                              */
/* ════════════════════════════════════════════════════════════════════════ */
type Tab = "curricula" | "subjects" | "matrix";

export default function EducationalSystem() {
  const [tab, setTab] = useState<Tab>("curricula");
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true); setError("");
      const headers = authH();
      const [cRes, gRes, sRes] = await Promise.all([
        fetch(`${API}/curricula`, { headers }),
        fetch(`${API}/grades`, { headers }),
        fetch(`${API}/subjects`, { headers }),
      ]);
      const cData = await cRes.json();
      const gData = await gRes.json();
      const sData = await sRes.json();
      setCurricula(cData.curricula || []);
      setGrades(gData.grades || []);
      setSubjects(sData.subjects || []);
    } catch {
      setError("فشل في تحميل البيانات. تأكد من الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const activeGrades = grades.filter(g => g.is_active).length;
  const activeSubjects = subjects.filter(s => s.is_active).length;
  const activeCurricula = curricula.filter(c => c.is_active).length;

  const TABS: { id: Tab; label: string; icon: any }[] = [
    { id: "curricula", label: "المناهج والصفوف", icon: GraduationCap },
    { id: "subjects", label: "المواد الدراسية", icon: BookOpen },
    { id: "matrix", label: "مصفوفة المناهج", icon: Grid3X3 },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 p-1">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-foreground">النظام التعليمي</h1>
            <p className="text-muted-foreground text-sm mt-0.5">إدارة المناهج والصفوف الدراسية والمواد</p>
          </div>
          <button onClick={fetchAll} disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-semibold hover:bg-muted/60 transition disabled:opacity-50">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            تحديث
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard icon={Globe} label="المناهج النشطة" value={`${activeCurricula} / ${curricula.length}`} color="#2563eb" />
          <StatCard icon={GraduationCap} label="الصفوف الدراسية" value={`${activeGrades} / ${grades.length}`} color="#7c3aed" />
          <StatCard icon={BookOpen} label="المواد الدراسية" value={`${activeSubjects} / ${subjects.length}`} color="#16a34a" />
          <StatCard icon={Layers} label="إجمالي المحتوى" value={curricula.length + grades.length + subjects.length} color="#d97706" />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-muted/40 p-1 rounded-2xl w-fit">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cn("flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition",
                tab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-4">
              <RefreshCw className="w-8 h-8 text-primary animate-spin" />
              <p className="text-muted-foreground text-sm">جارٍ تحميل البيانات...</p>
            </div>
          </div>
        ) : (
          <>
            {tab === "curricula" && (
              <CurriculaTab curricula={curricula} grades={grades} subjects={subjects} onRefresh={fetchAll} />
            )}
            {tab === "subjects" && (
              <SubjectsTab subjects={subjects} curricula={curricula} grades={grades} onRefresh={fetchAll} />
            )}
            {tab === "matrix" && (
              <MatrixTab curricula={curricula} grades={grades} subjects={subjects} />
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
