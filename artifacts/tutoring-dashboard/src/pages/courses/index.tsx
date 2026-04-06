import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus, Pencil, Trash2, Video, Loader2, BookOpen, FlaskConical,
  Clock, Layers, Tag, UserCheck, Eye, EyeOff, X, Link,
} from "lucide-react";

interface Category { id: number; name: string; color: string; }
interface Course {
  id: number; title: string; description: string | null; categoryId: number | null;
  type: string; status: string; thumbnailUrl: string | null; instructorName: string | null;
  durationMinutes: number; sortOrder: number; isActive: boolean;
  allowedPackages: string[]; tags: string[]; totalLessons: number;
  createdAt: string;
}
interface Package { id: number; name: string; }

const BASE = "/api";
const TYPE_LABELS: Record<string, { label: string; icon: typeof Video; color: string }> = {
  recorded:    { label: "مسجل",     icon: Video,         color: "#3B82F6" },
  interactive: { label: "تفاعلي",   icon: FlaskConical,  color: "#10B981" },
  quiz:        { label: "اختبار",   icon: BookOpen,      color: "#F59E0B" },
};
const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  draft:     { label: "مسودة",   color: "bg-slate-100 text-slate-600" },
  published: { label: "منشور",   color: "bg-emerald-100 text-emerald-700" },
  archived:  { label: "مؤرشف",  color: "bg-orange-100 text-orange-700" },
};

const EMPTY_FORM = {
  title: "", description: "", categoryId: "" as string | number, type: "recorded" as string,
  status: "draft" as string, thumbnailUrl: "", instructorName: "",
  durationMinutes: 0, sortOrder: 0, isActive: true,
  allowedPackages: [] as string[], tags: [] as string[], totalLessons: 0,
};

export default function CoursesPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [filter, setFilter] = useState({ type: "", status: "", search: "" });

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [cRes, catRes, pkgRes] = await Promise.all([
        fetch(`${BASE}/courses`),
        fetch(`${BASE}/course-categories`),
        fetch(`${BASE}/packages`),
      ]);
      setCourses(Array.isArray(await cRes.json().then(d => (setCourses(d), d))) ? [] : []);
      setCategories(await catRes.json());
      setPackages(await pkgRes.json());
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      try {
        const [cRes, catRes, pkgRes] = await Promise.all([
          fetch(`${BASE}/courses`),
          fetch(`${BASE}/course-categories`),
          fetch(`${BASE}/packages`),
        ]);
        const [cData, catData, pkgData] = await Promise.all([cRes.json(), catRes.json(), pkgRes.json()]);
        setCourses(Array.isArray(cData) ? cData : []);
        setCategories(Array.isArray(catData) ? catData : []);
        setPackages(Array.isArray(pkgData) ? pkgData : []);
      } catch { toast({ title: "خطأ في التحميل", variant: "destructive" }); }
      finally { setLoading(false); }
    };
    loadAll();
  }, []);

  const refresh = async () => {
    const r = await fetch(`${BASE}/courses`);
    const d = await r.json();
    setCourses(Array.isArray(d) ? d : []);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setTagInput("");
    setDialogOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setForm({
      title: c.title, description: c.description ?? "", categoryId: c.categoryId ?? "",
      type: c.type, status: c.status, thumbnailUrl: c.thumbnailUrl ?? "",
      instructorName: c.instructorName ?? "", durationMinutes: c.durationMinutes,
      sortOrder: c.sortOrder, isActive: c.isActive,
      allowedPackages: [...c.allowedPackages], tags: [...c.tags], totalLessons: c.totalLessons,
    });
    setTagInput("");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast({ title: "أدخل عنوان الكورس", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        categoryId: form.categoryId !== "" ? Number(form.categoryId) : null,
        durationMinutes: Number(form.durationMinutes),
        sortOrder: Number(form.sortOrder),
        totalLessons: Number(form.totalLessons),
      };
      const url = editing ? `${BASE}/courses/${editing.id}` : `${BASE}/courses`;
      const r = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error();
      toast({ title: editing ? "تم تحديث الكورس" : "تم إضافة الكورس" });
      setDialogOpen(false);
      refresh();
    } catch { toast({ title: "حدث خطأ", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`${BASE}/courses/${deleteId}`, { method: "DELETE" });
      toast({ title: "تم حذف الكورس" });
      setDeleteId(null);
      refresh();
    } catch { toast({ title: "خطأ في الحذف", variant: "destructive" }); }
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) setForm(p => ({ ...p, tags: [...p.tags, t] }));
    setTagInput("");
  };
  const removeTag = (t: string) => setForm(p => ({ ...p, tags: p.tags.filter(x => x !== t) }));
  const togglePkg = (name: string) => setForm(p => ({
    ...p,
    allowedPackages: p.allowedPackages.includes(name)
      ? p.allowedPackages.filter(x => x !== name)
      : [...p.allowedPackages, name],
  }));

  const filtered = courses.filter(c => {
    if (filter.type && c.type !== filter.type) return false;
    if (filter.status && c.status !== filter.status) return false;
    if (filter.search && !c.title.includes(filter.search) && !c.instructorName?.includes(filter.search)) return false;
    return true;
  });

  const getCatName = (id: number | null) => categories.find(c => c.id === id)?.name ?? "—";

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Video className="w-6 h-6 text-[#19A7CE]" />
              الكورسات الطبية
            </h1>
            <p className="text-slate-500 text-sm mt-1">{courses.length} كورس مسجل</p>
          </div>
          <Button onClick={() => setLocation("/courses/new")} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white gap-2">
            <Plus className="w-4 h-4" /> إنشاء كورس جديد
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <Input placeholder="بحث..." value={filter.search} onChange={e => setFilter(p => ({ ...p, search: e.target.value }))} className="w-48" />
          <select value={filter.type} onChange={e => setFilter(p => ({ ...p, type: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm bg-white text-slate-700">
            <option value="">جميع الأنواع</option>
            <option value="recorded">مسجل</option>
            <option value="interactive">تفاعلي</option>
            <option value="quiz">اختبار</option>
          </select>
          <select value={filter.status} onChange={e => setFilter(p => ({ ...p, status: e.target.value }))}
            className="border rounded-lg px-3 py-2 text-sm bg-white text-slate-700">
            <option value="">جميع الحالات</option>
            <option value="draft">مسودة</option>
            <option value="published">منشور</option>
            <option value="archived">مؤرشف</option>
          </select>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Video className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد كورسات. أضف أول كورس الآن.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(course => {
              const typeInfo = TYPE_LABELS[course.type] ?? TYPE_LABELS.recorded;
              const statusInfo = STATUS_LABELS[course.status] ?? STATUS_LABELS.draft;
              const TypeIcon = typeInfo.icon;
              return (
                <div key={course.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                  {/* Thumbnail */}
                  <div className="h-32 flex items-center justify-center relative"
                    style={{ background: `linear-gradient(135deg, ${typeInfo.color}22, ${typeInfo.color}44)` }}>
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} className="h-full w-full object-cover" />
                    ) : (
                      <TypeIcon className="w-12 h-12 opacity-40" style={{ color: typeInfo.color }} />
                    )}
                    <span className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full font-semibold ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                    <span className="absolute top-2 left-2 text-xs px-2 py-0.5 rounded-full font-semibold text-white"
                      style={{ backgroundColor: typeInfo.color }}>
                      {typeInfo.label}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-slate-900 mb-1 line-clamp-1">{course.title}</h3>
                    {course.description && <p className="text-slate-500 text-xs mb-2 line-clamp-2">{course.description}</p>}
                    <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-3">
                      <span className="flex items-center gap-1"><Tag className="w-3 h-3" />{getCatName(course.categoryId)}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.durationMinutes} د</span>
                      <span className="flex items-center gap-1"><Layers className="w-3 h-3" />{course.totalLessons} درس</span>
                    </div>
                    {course.allowedPackages.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {course.allowedPackages.map(p => (
                          <span key={p} className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">{p}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <button onClick={() => setLocation(`/courses/${course.id}/edit`)} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium hover:bg-blue-50 text-blue-600 transition-colors">
                        <Pencil className="w-3.5 h-3.5" /> تعديل
                      </button>
                      <button onClick={() => setDeleteId(course.id)} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium hover:bg-red-50 text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" /> حذف
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle>{editing ? "تعديل الكورس" : "إضافة كورس جديد"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>عنوان الكورس *</Label>
                  <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="مثال: إدارة المخاطر الطبية المتقدمة" className="mt-1" />
                </div>
                <div>
                  <Label>النوع</Label>
                  <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                    className="mt-1 w-full border rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="recorded">مسجل (Video)</option>
                    <option value="interactive">تفاعلي (Live)</option>
                    <option value="quiz">اختبار (Quiz)</option>
                  </select>
                </div>
                <div>
                  <Label>الحالة</Label>
                  <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
                    className="mt-1 w-full border rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="draft">مسودة</option>
                    <option value="published">منشور</option>
                    <option value="archived">مؤرشف</option>
                  </select>
                </div>
                <div>
                  <Label>التصنيف</Label>
                  <select value={form.categoryId} onChange={e => setForm(p => ({ ...p, categoryId: e.target.value }))}
                    className="mt-1 w-full border rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="">— بدون تصنيف —</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <Label>اسم المقدم</Label>
                  <Input value={form.instructorName} onChange={e => setForm(p => ({ ...p, instructorName: e.target.value }))} placeholder="د. محمد أحمد" className="mt-1" />
                </div>
                <div>
                  <Label>المدة (بالدقائق)</Label>
                  <Input type="number" value={form.durationMinutes} onChange={e => setForm(p => ({ ...p, durationMinutes: +e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label>عدد الدروس</Label>
                  <Input type="number" value={form.totalLessons} onChange={e => setForm(p => ({ ...p, totalLessons: +e.target.value }))} className="mt-1" />
                </div>
                <div className="col-span-2">
                  <Label>الوصف</Label>
                  <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="وصف الكورس..." className="mt-1 h-20" />
                </div>
                <div className="col-span-2">
                  <Label>رابط الصورة المصغرة</Label>
                  <Input value={form.thumbnailUrl} onChange={e => setForm(p => ({ ...p, thumbnailUrl: e.target.value }))} placeholder="https://..." className="mt-1" />
                </div>
              </div>

              {/* Tags */}
              <div>
                <Label className="block mb-2">الوسوم / Tags</Label>
                <div className="flex gap-2 mb-2">
                  <Input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())} placeholder="أضف وسماً..." className="flex-1" />
                  <Button type="button" variant="outline" onClick={addTag}>إضافة</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.tags.map(t => (
                    <span key={t} className="flex items-center gap-1 bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full border border-blue-100">
                      {t} <button onClick={() => removeTag(t)}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Allowed Packages */}
              <div>
                <Label className="block mb-2">الباقات المسموح بها (اتركها فارغة للجميع)</Label>
                <div className="flex flex-wrap gap-2">
                  {packages.map(pkg => (
                    <button key={pkg.id} onClick={() => togglePkg(pkg.name)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${form.allowedPackages.includes(pkg.name)
                        ? "bg-[#0B2447] text-white border-[#0B2447]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-[#0B2447]"}`}>
                      {pkg.name}
                    </button>
                  ))}
                </div>
                {form.allowedPackages.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1">مسموح لـ: {form.allowedPackages.join("، ")}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => setForm(p => ({ ...p, isActive: e.target.checked }))} className="w-4 h-4" />
                <label htmlFor="isActive" className="text-sm cursor-pointer">كورس نشط</label>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={saving} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editing ? "حفظ التغييرات" : "إضافة الكورس")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف الكورس</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف هذا الكورس؟ لا يمكن التراجع.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">حذف</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
