import { useState, useEffect, useRef } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus, Pencil, Trash2, Loader2, Search, BookOpen, FileText,
  Download, Eye, Lock, Unlock, Upload, X, File, FileImage,
  ExternalLink, Tag, Users, Shield, ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LibraryItem {
  id: number;
  title: string;
  description: string | null;
  file_url: string | null;
  file_name: string | null;
  file_size: number | null;
  file_type: string | null;
  category: string;
  required_membership: string;
  author: string | null;
  tags: string[];
  is_active: boolean;
  download_count: number;
  created_at: string;
}

const CATEGORIES = [
  "عام",
  "قانون طبي",
  "أخطاء طبية",
  "تقييم المسؤولية",
  "الممارسة السريرية",
  "إدارة المخاطر",
  "توثيق طبي",
  "صحة عامة",
  "دراسات وأبحاث",
  "تشريعات ولوائح",
];

const MEMBERSHIP_LEVELS = [
  { value: "free",         label: "مجاني",            desc: "متاح للجميع",               color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "member",       label: "عضو",              desc: "يتطلب تسجيل عضوية",          color: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "professional", label: "عضو مهني",          desc: "يتطلب عضوية مهنية",         color: "bg-violet-50 text-violet-700 border-violet-200" },
  { value: "premium",      label: "عضو بريميوم",       desc: "يتطلب عضوية بريميوم",       color: "bg-amber-50 text-amber-700 border-amber-200" },
];

const BASE = "/api";

const EMPTY_FORM = {
  title: "", description: "", category: "عام",
  required_membership: "member", author: "", tags: "",
  is_active: true,
};

function formatFileSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(type: string | null) {
  if (!type) return File;
  if (type === "application/pdf") return FileText;
  if (type.startsWith("image/")) return FileImage;
  return File;
}

function getMembershipBadge(level: string) {
  return MEMBERSHIP_LEVELS.find(m => m.value === level) ?? MEMBERSHIP_LEVELS[1];
}

export default function LibraryPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterMembership, setFilterMembership] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editing, setEditing] = useState<LibraryItem | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/research-library`);
      const d = await r.json();
      const parsed = (Array.isArray(d) ? d : []).map((item: any) => ({
        ...item,
        tags: Array.isArray(item.tags)
          ? item.tags
          : (() => { try { return JSON.parse(item.tags || "[]"); } catch { return []; } })(),
      }));
      setItems(parsed);
    } catch { toast({ title: "خطأ في تحميل البيانات", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchItems(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setSelectedFile(null);
    setDialogOpen(true);
  };

  const openEdit = (item: LibraryItem) => {
    setEditing(item);
    setForm({
      title: item.title, description: item.description ?? "",
      category: item.category, required_membership: item.required_membership,
      author: item.author ?? "", tags: (Array.isArray(item.tags) ? item.tags : []).join(", "), is_active: item.is_active,
    });
    setSelectedFile(null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast({ title: "أدخل عنوان البحث", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("category", form.category);
      fd.append("required_membership", form.required_membership);
      fd.append("author", form.author);
      fd.append("tags", JSON.stringify(form.tags.split(",").map(t => t.trim()).filter(Boolean)));
      fd.append("is_active", String(form.is_active));
      if (selectedFile) fd.append("file", selectedFile);

      const url = editing ? `${BASE}/research-library/${editing.id}` : `${BASE}/research-library`;
      const method = editing ? "PUT" : "POST";
      const r = await fetch(url, { method, body: fd });
      if (!r.ok) throw new Error();
      toast({ title: editing ? "تم التحديث بنجاح" : "تم إضافة البحث" });
      setDialogOpen(false);
      fetchItems();
    } catch { toast({ title: "حدث خطأ أثناء الحفظ", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`${BASE}/research-library/${deleteId}`, { method: "DELETE" });
      toast({ title: "تم حذف البحث" });
      setDeleteId(null);
      fetchItems();
    } catch { toast({ title: "خطأ في الحذف", variant: "destructive" }); }
  };

  const toggleActive = async (item: LibraryItem) => {
    try {
      const fd = new FormData();
      fd.append("is_active", String(!item.is_active));
      await fetch(`${BASE}/research-library/${item.id}`, { method: "PUT", body: fd });
      fetchItems();
    } catch { toast({ title: "خطأ", variant: "destructive" }); }
  };

  const filtered = items.filter(item => {
    if (filterCategory !== "all" && item.category !== filterCategory) return false;
    if (filterMembership !== "all" && item.required_membership !== filterMembership) return false;
    if (search && !item.title.includes(search) && !(item.description ?? "").includes(search)) return false;
    return true;
  });

  const stats = {
    total: items.length,
    active: items.filter(i => i.is_active).length,
    free: items.filter(i => i.required_membership === "free").length,
    member: items.filter(i => i.required_membership !== "free").length,
    downloads: items.reduce((s, i) => s + i.download_count, 0),
  };

  const categories = [...new Set(items.map(i => i.category))];

  return (
    <AdminLayout>
      <div className="space-y-6 pb-8" dir="rtl">

        {/* ── Header Banner ── */}
        <div className="relative overflow-hidden rounded-3xl shadow-xl"
          style={{ background: "linear-gradient(135deg, #0B2447 0%, #1a3a6b 50%, #19A7CE 100%)" }}>
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-12 -left-8 w-48 h-48 rounded-full bg-[#19A7CE]/20 blur-3xl" />
            <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="lib-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#lib-grid)" />
            </svg>
          </div>

          <div className="relative px-8 pt-8 pb-6">
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-[#19A7CE]" />
                  </div>
                  <div>
                    <p className="text-[#19A7CE] text-xs font-semibold uppercase tracking-widest">WACML</p>
                    <h1 className="text-white text-2xl font-black">مكتبة الأبحاث الطبية</h1>
                  </div>
                </div>
                <p className="text-white/50 text-sm max-w-lg">
                  إدارة الأبحاث والمستندات القانونية الطبية وتحديد مستوى الوصول حسب العضوية
                </p>
              </div>
              <Button onClick={openAdd}
                className="rounded-2xl bg-white text-[#0B2447] hover:bg-white/95 font-bold px-5 py-3 h-auto gap-2 shadow-xl shrink-0">
                <Plus className="w-4 h-4" /> إضافة بحث / ملف
              </Button>
            </div>

            {/* Stats strip */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6">
              {[
                { label: "إجمالي المحتوى", val: stats.total,     color: "border-white/15" },
                { label: "منشور",          val: stats.active,    color: "border-emerald-400/25" },
                { label: "مجاني",          val: stats.free,      color: "border-[#19A7CE]/30" },
                { label: "بعضوية",         val: stats.member,    color: "border-[#F5A623]/30" },
                { label: "إجمالي التحميل", val: stats.downloads, color: "border-violet-400/25" },
              ].map((s, i) => (
                <div key={i} className={cn("rounded-2xl bg-white/5 border px-4 py-3 text-center", s.color)}>
                  <p className="text-xl font-black text-white">{s.val}</p>
                  <p className="text-white/50 text-[11px] mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Filters ── */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="بحث في المكتبة..." className="pr-10 rounded-xl h-10" />
          </div>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white text-slate-700 h-10">
            <option value="all">كل التصنيفات</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={filterMembership} onChange={e => setFilterMembership(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white text-slate-700 h-10">
            <option value="all">كل مستويات العضوية</option>
            {MEMBERSHIP_LEVELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 rounded-3xl border-2 border-dashed border-slate-200">
            <BookOpen className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 font-semibold">لا توجد ملفات في المكتبة</p>
            <p className="text-slate-400 text-sm mt-1 mb-5">أضف أول بحث أو مستند طبي</p>
            <Button onClick={openAdd}
              style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
              className="text-white rounded-xl gap-2">
              <Plus className="w-4 h-4" /> إضافة ملف
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(item => (
              <LibraryCard key={item.id} item={item} onEdit={openEdit} onDelete={setDeleteId} onToggle={toggleActive} />
            ))}
          </div>
        )}

        {/* ── Add/Edit Dialog ── */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl" dir="rtl">
            <DialogHeader className="pb-2">
              <DialogTitle className="text-xl font-black flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                  <BookOpen className="w-4 h-4 text-white" />
                </div>
                {editing ? "تعديل بيانات المحتوى" : "إضافة بحث / ملف جديد"}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-5 py-2">
              {/* Title */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">عنوان البحث / الملف *</Label>
                <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="مثال: دليل إدارة مخاطر المسؤولية الطبية 2025"
                  className="rounded-xl h-11 border-slate-200" />
              </div>

              {/* Description */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">الوصف</Label>
                <Textarea value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="نبذة مختصرة عن محتوى البحث أو الملف..."
                  rows={3} className="rounded-xl border-slate-200 resize-none" />
              </div>

              {/* Author */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">المؤلف / المصدر</Label>
                <Input value={form.author} onChange={e => setForm(p => ({ ...p, author: e.target.value }))}
                  placeholder="اسم المؤلف أو الجهة المصدرة" className="rounded-xl h-11 border-slate-200" />
              </div>

              {/* Category + Membership */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">التصنيف</Label>
                  <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white">
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">مستوى الوصول</Label>
                  <select value={form.required_membership}
                    onChange={e => setForm(p => ({ ...p, required_membership: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white">
                    {MEMBERSHIP_LEVELS.map(m => <option key={m.value} value={m.value}>{m.label} — {m.desc}</option>)}
                  </select>
                </div>
              </div>

              {/* Tags */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">الكلمات المفتاحية (مفصولة بفاصلة)</Label>
                <Input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
                  placeholder="مسؤولية طبية, قانون, أخطاء طبية" className="rounded-xl h-11 border-slate-200" />
              </div>

              {/* File Upload */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">
                  {editing ? "رفع ملف جديد (اختياري — يستبدل الملف الحالي)" : "رفع الملف"}
                </Label>
                {editing?.file_url && !selectedFile && (
                  <div className="mb-2 flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2.5 border border-slate-200">
                    <FileText className="w-4 h-4 text-[#19A7CE]" />
                    <span className="text-sm text-slate-600 truncate flex-1">{editing.file_name}</span>
                    <span className="text-xs text-slate-400">{formatFileSize(editing.file_size)}</span>
                    <a href={editing.file_url} target="_blank" rel="noreferrer"
                      className="text-[#19A7CE] hover:underline text-xs">عرض</a>
                  </div>
                )}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all",
                    selectedFile ? "border-[#19A7CE] bg-[#19A7CE]/5" : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                  )}>
                  {selectedFile ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[#19A7CE]/10 flex items-center justify-center">
                        <File className="w-5 h-5 text-[#19A7CE]" />
                      </div>
                      <p className="font-semibold text-sm text-slate-700">{selectedFile.name}</p>
                      <p className="text-xs text-slate-400">{formatFileSize(selectedFile.size)}</p>
                      <button onClick={e => { e.stopPropagation(); setSelectedFile(null); }}
                        className="text-xs text-red-500 hover:underline flex items-center gap-1">
                        <X className="w-3 h-3" /> إزالة
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-8 h-8 text-slate-300" />
                      <p className="text-sm font-semibold text-slate-500">اضغط لاختيار ملف</p>
                      <p className="text-xs text-slate-400">PDF, Word, PowerPoint, Excel, صور — حتى 50MB</p>
                    </div>
                  )}
                </div>
                <input ref={fileInputRef} type="file" className="hidden"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt"
                  onChange={e => setSelectedFile(e.target.files?.[0] ?? null)} />
              </div>

              {/* Active toggle */}
              <label className="flex items-center gap-3 cursor-pointer bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
                <input type="checkbox" checked={form.is_active}
                  onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))}
                  className="w-4 h-4 accent-[#19A7CE]" />
                <div>
                  <p className="text-sm font-semibold text-slate-700">نشر في الموقع</p>
                  <p className="text-xs text-slate-400">يظهر في مكتبة الأبحاث للأعضاء</p>
                </div>
              </label>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl flex-1">إلغاء</Button>
              <Button onClick={handleSave} disabled={saving || !form.title}
                className="rounded-xl flex-[2] h-11 font-bold"
                style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                {saving
                  ? <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> جاري الحفظ...</span>
                  : editing ? "حفظ التغييرات" : "إضافة إلى المكتبة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Delete Confirm ── */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف من المكتبة</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف هذا البحث؟ سيتم حذف الملف المرفق نهائياً.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">حذف نهائي</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}

function LibraryCard({ item, onEdit, onDelete, onToggle }: {
  item: LibraryItem;
  onEdit: (i: LibraryItem) => void;
  onDelete: (id: number) => void;
  onToggle: (i: LibraryItem) => void;
}) {
  const membership = getMembershipBadge(item.required_membership);
  const FileIcon = getFileIcon(item.file_type);

  return (
    <div className={cn(
      "bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden",
      !item.is_active && "opacity-60 grayscale",
      item.is_active ? "border-slate-100" : "border-slate-200"
    )}>
      <div className="h-1.5" style={{ background: item.is_active ? "linear-gradient(90deg,#0B2447,#19A7CE)" : "#e2e8f0" }} />

      <div className="p-5 flex-1 space-y-3">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
            item.file_url ? "bg-gradient-to-br from-[#0B2447] to-[#19A7CE]" : "bg-slate-100"
          )}>
            <FileIcon className={cn("w-5 h-5", item.file_url ? "text-white" : "text-slate-400")} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-slate-900 text-sm leading-tight line-clamp-2">{item.title}</h3>
            {item.author && <p className="text-slate-400 text-xs mt-0.5 truncate">{item.author}</p>}
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium flex items-center gap-1">
            <Tag className="w-2.5 h-2.5" /> {item.category}
          </span>
          <span className={cn("text-[10px] px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1", membership.color)}>
            {item.required_membership === "free" ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
            {membership.label}
          </span>
          {!item.is_active && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">مخفي</span>
          )}
        </div>

        {/* Description */}
        {item.description && (
          <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
        )}

        {/* File info */}
        {item.file_name && (
          <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-2.5 py-2">
            <FileText className="w-3.5 h-3.5 text-[#19A7CE] shrink-0" />
            <span className="text-xs text-slate-500 truncate flex-1">{item.file_name}</span>
            {item.file_size && <span className="text-[10px] text-slate-400 shrink-0">{formatFileSize(item.file_size)}</span>}
          </div>
        )}

        {/* Tags */}
        {(Array.isArray(item.tags) ? item.tags : []).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {(Array.isArray(item.tags) ? item.tags : []).slice(0, 4).map((t, i) => (
              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-[#0B2447]/6 text-[#0B2447] font-medium">{t}</span>
            ))}
          </div>
        )}

        {/* Downloads */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Download className="w-3.5 h-3.5" />
          <span>{item.download_count} تحميل</span>
          {item.file_url && (
            <a href={item.file_url} target="_blank" rel="noreferrer"
              className="mr-auto flex items-center gap-1 text-[#19A7CE] hover:underline">
              <ExternalLink className="w-3 h-3" /> عرض
            </a>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-slate-100 px-4 py-3 flex items-center gap-2">
        <button onClick={() => onToggle(item)}
          className={cn(
            "flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-all",
            item.is_active
              ? "text-slate-500 hover:bg-slate-100"
              : "text-emerald-600 hover:bg-emerald-50"
          )}>
          {item.is_active ? <Eye className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {item.is_active ? "مرئي" : "إظهار"}
        </button>
        <button onClick={() => onEdit(item)}
          className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-[#0B2447] hover:bg-[#0B2447]/8 transition-all">
          <Pencil className="w-3.5 h-3.5" /> تعديل
        </button>
        <button onClick={() => onDelete(item.id)}
          className="mr-auto flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-all">
          <Trash2 className="w-3.5 h-3.5" /> حذف
        </button>
      </div>
    </div>
  );
}
