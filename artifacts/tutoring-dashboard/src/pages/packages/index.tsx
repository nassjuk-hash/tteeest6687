import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Edit, Trash2, Plus, CheckCircle, XCircle, Package, X, Layers, Eye, EyeOff } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

interface PackageFeature { text: string; included: boolean; }
interface Pkg {
  id: number; name: string; sessions: number; price: number;
  originalPrice: number | null; sessionDuration: string; validityDays: number;
  packageType: string; isActive: boolean; description: string | null;
  features: PackageFeature[]; sortOrder: number; createdAt: string;
}

const API_BASE = "/api";
async function fetchPackages(): Promise<Pkg[]> {
  const res = await fetch(`${API_BASE}/packages`);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}
async function savePackage(data: Omit<Pkg, "id" | "createdAt"> & { id?: number }): Promise<Pkg> {
  const { id, ...body } = data;
  const res = await fetch(id ? `${API_BASE}/packages/${id}` : `${API_BASE}/packages`, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Failed to save");
  return res.json();
}
async function deletePackage(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/packages/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error("Failed to delete");
}

const DEFAULT_FORM: Omit<Pkg, "id" | "createdAt"> = {
  name: "", sessions: 1, price: 0, originalPrice: null,
  sessionDuration: "30-45", validityDays: 30, packageType: "general",
  isActive: true, description: null, features: [], sortOrder: 0,
};

export default function Packages() {
  const { data: packages, isLoading } = useQuery({ queryKey: ["packages"], queryFn: fetchPackages });
  const queryClient = useQueryClient();
  const { formatCurrency, currencySymbol } = useSettings();
  const [open, setOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<Pkg | null>(null);
  const [form, setForm] = useState<Omit<Pkg, "id" | "createdAt">>(DEFAULT_FORM);
  const [newFeatureText, setNewFeatureText] = useState("");

  const saveMutation = useMutation({ mutationFn: savePackage, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["packages"] }); setOpen(false); } });
  const deleteMutation = useMutation({ mutationFn: deletePackage, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] }) });

  function openNew() { setEditingPkg(null); setForm(DEFAULT_FORM); setNewFeatureText(""); setOpen(true); }
  function openEdit(pkg: Pkg) {
    setEditingPkg(pkg);
    setForm({ name: pkg.name, sessions: pkg.sessions, price: pkg.price, originalPrice: pkg.originalPrice, sessionDuration: pkg.sessionDuration, validityDays: pkg.validityDays, packageType: pkg.packageType, isActive: pkg.isActive, description: pkg.description, features: [...pkg.features], sortOrder: pkg.sortOrder });
    setNewFeatureText(""); setOpen(true);
  }
  function handleSave() { saveMutation.mutate({ ...form, ...(editingPkg ? { id: editingPkg.id } : {}) } as any); }
  function addFeature() { const t = newFeatureText.trim(); if (!t) return; setForm(f => ({ ...f, features: [...f.features, { text: t, included: true }] })); setNewFeatureText(""); }
  function removeFeature(i: number) { setForm(f => ({ ...f, features: f.features.filter((_, idx) => idx !== i) })); }
  function toggleFeature(i: number) { setForm(f => ({ ...f, features: f.features.map((feat, idx) => idx === i ? { ...feat, included: !feat.included } : feat) })); }

  const activeCount = packages?.filter(p => p.isActive).length ?? 0;

  return (
    <AdminLayout>
      <div className="space-y-6 pb-4" dir="rtl">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-violet-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 w-44 h-44 rounded-full bg-purple-500/15 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 border border-violet-400/25">
                  <Package className="w-4 h-4 text-violet-300" />
                </div>
                <span className="text-violet-300 text-sm font-medium">لوحة الإدارة</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">إدارة الباقات</h1>
              <p className="text-white/45 text-sm mt-1">أضف وعدّل الباقات التعليمية المعروضة على الموقع</p>
            </div>
            <button onClick={openNew}
              className="flex items-center gap-2 rounded-xl bg-white text-slate-900 hover:bg-white/90 transition-all px-4 py-2.5 text-sm font-semibold shadow-lg shrink-0">
              <Plus className="h-4 w-4" />إضافة باقة
            </button>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "إجمالي الباقات", val: packages?.length, icon: Layers, accent: "border-violet-500/40" },
              { label: "الباقات النشطة", val: activeCount, icon: Eye, accent: "border-emerald-500/40" },
              { label: "الباقات المخفية", val: (packages?.length ?? 0) - activeCount, icon: EyeOff, accent: "border-slate-500/40" },
            ].map(s => (
              <div key={s.label} className={cn("rounded-xl bg-white/5 border px-4 py-3 flex items-center gap-3", s.accent)}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 shrink-0">
                  <s.icon className="w-4 h-4 text-white/70" />
                </div>
                <div>
                  {isLoading ? <div className="h-5 w-8 bg-white/15 rounded animate-pulse mb-0.5" /> : <p className="text-lg font-bold leading-none">{s.val ?? "—"}</p>}
                  <p className="text-white/45 text-[11px] mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Cards ── */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {isLoading ? (
            [...Array(4)].map((_, i) => <div key={i} className="rounded-2xl bg-card border p-5 space-y-4"><Skeleton className="h-6 w-32" /><Skeleton className="h-12 w-full" /><Skeleton className="h-16 w-full" /></div>)
          ) : packages?.map(pkg => (
            <div key={pkg.id} className={cn(
              "group rounded-2xl bg-card border border-border/60 shadow-sm hover:shadow-md hover:border-border transition-all duration-200 flex flex-col overflow-hidden",
              !pkg.isActive && "opacity-65"
            )}>
              {/* Header */}
              <div className="p-5 border-b border-border/40">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shrink-0">
                    <Package className="w-4.5 h-4.5 text-white" />
                  </div>
                  <span className={cn("text-[11px] font-semibold rounded-full px-2.5 py-0.5 border",
                    pkg.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-muted text-muted-foreground border-border/40")}>
                    {pkg.isActive ? "نشطة" : "مخفية"}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-foreground">{pkg.name}</h3>
                {pkg.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{pkg.description}</p>}
              </div>

              {/* Price */}
              <div className="p-5 text-center border-b border-border/40">
                {pkg.originalPrice && (
                  <p className="text-xs text-muted-foreground line-through mb-0.5">{pkg.originalPrice} {currencySymbol}</p>
                )}
                <p className="text-3xl font-black text-foreground">{pkg.price} <span className="text-sm font-medium text-muted-foreground">{currencySymbol}</span></p>
                <div className="flex items-center justify-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span>{pkg.sessions === 1 ? "جلسة واحدة" : `${pkg.sessions} جلسات`}</span>
                  <span>•</span>
                  <span>{pkg.sessionDuration} دقيقة</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">صلاحية {pkg.validityDays} يوم</div>
              </div>

              {/* Features */}
              <div className="p-4 flex-1 space-y-1.5 max-h-40 overflow-y-auto">
                {pkg.features.slice(0, 6).map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    {f.included ? <CheckCircle className="w-3.5 h-3.5 text-violet-600 shrink-0" /> : <XCircle className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0" />}
                    <span className={f.included ? "text-foreground" : "text-muted-foreground/50 line-through"}>{f.text}</span>
                  </div>
                ))}
                {pkg.features.length > 6 && <p className="text-xs text-muted-foreground text-center">+{pkg.features.length - 6} ميزات</p>}
              </div>

              {/* Actions */}
              <div className="border-t border-border/40 p-3 flex items-center gap-2">
                <button onClick={() => openEdit(pkg)}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-muted-foreground hover:text-primary hover:bg-primary/8 transition-all">
                  <Edit className="w-3.5 h-3.5" />تعديل
                </button>
                <button
                  onClick={() => { if (confirm("هل أنت متأكد من حذف هذه الباقة؟")) deleteMutation.mutate(pkg.id); }}
                  disabled={deleteMutation.isPending}
                  className="flex items-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-all">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Dialog ── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{editingPkg ? "تعديل الباقة" : "إضافة باقة جديدة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">اسم الباقة</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="مثال: الباقة الذهبية" className="rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label className="text-sm font-medium">السعر الحالي</Label>
                <Input type="number" min="0" step="0.5" value={form.price} onChange={e => setForm(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))} className="rounded-xl" /></div>
              <div className="space-y-1.5"><Label className="text-sm font-medium">السعر الأصلي (للخصم)</Label>
                <Input type="number" min="0" step="0.5" value={form.originalPrice ?? ""} placeholder="اتركه فارغاً" onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value === "" ? null : parseFloat(e.target.value) || null }))} className="rounded-xl" /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5"><Label className="text-sm font-medium">عدد الجلسات</Label>
                <Input type="number" min="1" value={form.sessions} onChange={e => setForm(f => ({ ...f, sessions: parseInt(e.target.value) || 1 }))} className="rounded-xl" /></div>
              <div className="space-y-1.5"><Label className="text-sm font-medium">مدة الجلسة (دقيقة)</Label>
                <Input value={form.sessionDuration} onChange={e => setForm(f => ({ ...f, sessionDuration: e.target.value }))} placeholder="45 أو 30-45" className="rounded-xl" /></div>
              <div className="space-y-1.5"><Label className="text-sm font-medium">صلاحية (يوم)</Label>
                <Input type="number" min="1" value={form.validityDays} onChange={e => setForm(f => ({ ...f, validityDays: parseInt(e.target.value) || 30 }))} className="rounded-xl" /></div>
            </div>
            <div className="flex items-center gap-6">
              <div className="space-y-1.5 flex-1"><Label className="text-sm font-medium">الترتيب</Label>
                <Input type="number" min="0" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: parseInt(e.target.value) || 0 }))} className="rounded-xl" /></div>
              <div className="flex items-center gap-3 pt-6">
                <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} />
                <Label>{form.isActive ? "نشطة (تظهر على الموقع)" : "مخفية"}</Label>
              </div>
            </div>
            <div className="space-y-1.5"><Label className="text-sm font-medium">وصف مختصر</Label>
              <Textarea value={form.description ?? ""} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} rows={2} className="rounded-xl" /></div>
            <div className="space-y-3">
              <Label className="text-sm font-medium">قائمة الميزات</Label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {form.features.length === 0 && <p className="text-sm text-muted-foreground text-center py-3">لا توجد ميزات بعد</p>}
                {form.features.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 bg-muted/40 rounded-xl px-3 py-2">
                    <button onClick={() => toggleFeature(i)} className="shrink-0">
                      {f.included ? <CheckCircle className="w-4 h-4 text-violet-600" /> : <XCircle className="w-4 h-4 text-muted-foreground/40" />}
                    </button>
                    <span className="flex-1 text-sm">{f.text}</span>
                    <button onClick={() => removeFeature(i)} className="text-muted-foreground hover:text-red-600 shrink-0"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={newFeatureText} onChange={e => setNewFeatureText(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }}
                  placeholder="اكتب ميزة واضغط Enter أو أضف" className="flex-1 rounded-xl" />
                <Button variant="outline" onClick={addFeature} className="rounded-xl"><Plus className="w-4 h-4" /></Button>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button className="rounded-xl" onClick={handleSave} disabled={saveMutation.isPending || !form.name}>
              {saveMutation.isPending ? "جاري الحفظ..." : editingPkg ? "حفظ التعديلات" : "إضافة الباقة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
