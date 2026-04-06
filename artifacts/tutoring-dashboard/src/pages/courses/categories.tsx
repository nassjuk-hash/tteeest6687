import { useState, useEffect } from "react";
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
import { Plus, Pencil, Trash2, Tag, Loader2, ToggleLeft, ToggleRight } from "lucide-react";

interface Category {
  id: number;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

const ICON_OPTIONS = [
  "BookOpen", "Video", "FlaskConical", "Heart", "Shield", "Brain",
  "Stethoscope", "Pill", "Activity", "Award", "FileText", "Microscope",
];

const COLOR_OPTIONS = [
  "#19A7CE", "#0B2447", "#F5A623", "#10B981", "#8B5CF6", "#EF4444",
  "#F59E0B", "#3B82F6", "#EC4899", "#14B8A6",
];

const BASE = "/api";

export default function CourseCategoriesPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: "", description: "", icon: "BookOpen", color: "#19A7CE", sortOrder: 0, isActive: true });
  const [saving, setSaving] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/course-categories`);
      const data = await r.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch { toast({ title: "خطأ في تحميل التصنيفات", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCategories(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", description: "", icon: "BookOpen", color: "#19A7CE", sortOrder: 0, isActive: true });
    setDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({ name: cat.name, description: cat.description ?? "", icon: cat.icon, color: cat.color, sortOrder: cat.sortOrder, isActive: cat.isActive });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast({ title: "أدخل اسم التصنيف", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const url = editing ? `${BASE}/course-categories/${editing.id}` : `${BASE}/course-categories`;
      const method = editing ? "PUT" : "POST";
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!r.ok) throw new Error();
      toast({ title: editing ? "تم تحديث التصنيف" : "تم إضافة التصنيف" });
      setDialogOpen(false);
      fetchCategories();
    } catch { toast({ title: "حدث خطأ", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`${BASE}/course-categories/${deleteId}`, { method: "DELETE" });
      toast({ title: "تم حذف التصنيف" });
      setDeleteId(null);
      fetchCategories();
    } catch { toast({ title: "خطأ في الحذف", variant: "destructive" }); }
  };

  const toggleActive = async (cat: Category) => {
    await fetch(`${BASE}/course-categories/${cat.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !cat.isActive }),
    });
    fetchCategories();
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Tag className="w-6 h-6 text-[#19A7CE]" />
              تصنيفات الكورسات
            </h1>
            <p className="text-slate-500 text-sm mt-1">إدارة تصنيفات الكورسات الطبية</p>
          </div>
          <Button onClick={openAdd} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white gap-2">
            <Plus className="w-4 h-4" /> إضافة تصنيف
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
        ) : categories.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Tag className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد تصنيفات بعد. أضف أول تصنيف الآن.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map(cat => (
              <div key={cat.id} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg font-bold"
                      style={{ backgroundColor: cat.color }}>
                      {cat.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{cat.name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${cat.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {cat.isActive ? "نشط" : "مخفي"}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => toggleActive(cat)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                      {cat.isActive ? <ToggleRight className="w-4 h-4 text-emerald-500" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => openEdit(cat)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteId(cat.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {cat.description && <p className="text-slate-500 text-sm">{cat.description}</p>}
                <div className="flex items-center gap-2 mt-3 text-xs text-slate-400">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span>{cat.color}</span>
                  <span>•</span>
                  <span>ترتيب {cat.sortOrder}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle>{editing ? "تعديل التصنيف" : "إضافة تصنيف جديد"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label>اسم التصنيف *</Label>
                <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: المسؤولية الطبية" className="mt-1" />
              </div>
              <div>
                <Label>الوصف</Label>
                <Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="وصف مختصر للتصنيف" className="mt-1" />
              </div>
              <div>
                <Label className="mb-2 block">اللون</Label>
                <div className="flex gap-2 flex-wrap">
                  {COLOR_OPTIONS.map(c => (
                    <button key={c} onClick={() => setForm(p => ({ ...p, color: c }))}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${form.color === c ? "border-slate-700 scale-110" : "border-transparent"}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label>ترتيب العرض</Label>
                  <Input type="number" value={form.sortOrder} onChange={e => setForm(p => ({ ...p, sortOrder: parseInt(e.target.value) || 0 }))} className="mt-1" />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isActive} onChange={e => setForm(p => ({ ...p, isActive: e.target.checked }))} className="w-4 h-4" />
                    <span className="text-sm">نشط</span>
                  </label>
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={saving} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editing ? "حفظ التغييرات" : "إضافة")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف التصنيف</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف هذا التصنيف؟ لا يمكن التراجع.</AlertDialogDescription>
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
