import { useState, useEffect } from "react";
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
  Plus, Pencil, Trash2, Loader2, Search, Shield, Phone, Mail,
  Globe, MapPin, Star, CheckCircle, Building2, X, FileText,
  Users, Handshake, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface InsuranceCompany {
  id: number;
  name: string;
  name_en: string | null;
  license_number: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string;
  website: string | null;
  coverage_types: string[];
  notes: string | null;
  is_active: boolean;
  is_partner: boolean;
  logo_url: string | null;
  created_at: string;
}

const COVERAGE_OPTIONS = [
  "مسؤولية طبية عامة",
  "مسؤولية الأطباء",
  "أخطاء مهنية",
  "مسؤولية المستشفيات",
  "مسؤولية الصيادلة",
  "مسؤولية التمريض",
  "مسؤولية المختبرات",
  "تأمين الممتلكات الطبية",
  "تأمين الحوادث",
  "تأمين الحياة",
];

const BASE = "/api";
const EMPTY_FORM = {
  name: "", name_en: "", license_number: "", contact_person: "",
  email: "", phone: "", address: "", city: "", country: "Kuwait",
  website: "", coverage_types: [] as string[], notes: "",
  is_active: true, is_partner: false, logo_url: "",
};

export default function InsurancePage() {
  const { toast } = useToast();
  const [companies, setCompanies] = useState<InsuranceCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editing, setEditing] = useState<InsuranceCompany | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "coverage">("info");

  const fetch_companies = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${BASE}/insurance-companies`);
      const d = await r.json();
      setCompanies(Array.isArray(d) ? d : []);
    } catch { toast({ title: "خطأ في تحميل البيانات", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch_companies(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setActiveTab("info");
    setDialogOpen(true);
  };

  const openEdit = (c: InsuranceCompany) => {
    setEditing(c);
    setForm({
      name: c.name, name_en: c.name_en ?? "", license_number: c.license_number ?? "",
      contact_person: c.contact_person ?? "", email: c.email ?? "",
      phone: c.phone ?? "", address: c.address ?? "", city: c.city ?? "",
      country: c.country, website: c.website ?? "",
      coverage_types: [...c.coverage_types],
      notes: c.notes ?? "", is_active: c.is_active, is_partner: c.is_partner,
      logo_url: c.logo_url ?? "",
    });
    setActiveTab("info");
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast({ title: "أدخل اسم الشركة", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const url = editing ? `${BASE}/insurance-companies/${editing.id}` : `${BASE}/insurance-companies`;
      const r = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          name_en: form.name_en || null,
          license_number: form.license_number || null,
          contact_person: form.contact_person || null,
          email: form.email || null,
          phone: form.phone || null,
          address: form.address || null,
          city: form.city || null,
          website: form.website || null,
          notes: form.notes || null,
          logo_url: form.logo_url || null,
        }),
      });
      if (!r.ok) throw new Error();
      toast({ title: editing ? "تم التحديث بنجاح" : "تم إضافة الشركة" });
      setDialogOpen(false);
      fetch_companies();
    } catch { toast({ title: "حدث خطأ أثناء الحفظ", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`${BASE}/insurance-companies/${deleteId}`, { method: "DELETE" });
      toast({ title: "تم حذف الشركة" });
      setDeleteId(null);
      fetch_companies();
    } catch { toast({ title: "خطأ في الحذف", variant: "destructive" }); }
  };

  const toggleCoverage = (val: string) =>
    setForm(p => ({
      ...p,
      coverage_types: p.coverage_types.includes(val)
        ? p.coverage_types.filter(x => x !== val)
        : [...p.coverage_types, val],
    }));

  const filtered = companies.filter(c =>
    !search || c.name.includes(search) || (c.name_en ?? "").toLowerCase().includes(search.toLowerCase()) || (c.city ?? "").includes(search)
  );
  const partners = filtered.filter(c => c.is_partner);
  const regular = filtered.filter(c => !c.is_partner);

  const stats = {
    total: companies.length,
    active: companies.filter(c => c.is_active).length,
    partners: companies.filter(c => c.is_partner).length,
    cities: new Set(companies.map(c => c.city).filter(Boolean)).size,
  };

  return (
    <AdminLayout>
      <div className="space-y-6 pb-8" dir="rtl">

        {/* ── Header ── */}
        <div className="relative overflow-hidden rounded-3xl shadow-xl"
          style={{ background: "linear-gradient(135deg, #0B2447 0%, #0e3060 50%, #1a5f7a 100%)" }}>
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-12 -left-8 w-48 h-48 rounded-full bg-[#19A7CE]/15 blur-3xl" />
            <svg className="absolute inset-0 w-full h-full opacity-[0.035]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="ins-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path d="M 28 0 L 0 0 0 28" fill="none" stroke="white" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#ins-grid)" />
            </svg>
          </div>
          <div className="relative px-8 pt-8 pb-6">
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-[#19A7CE]" />
                  </div>
                  <div>
                    <p className="text-[#19A7CE] text-xs font-semibold uppercase tracking-widest">WACML</p>
                    <h1 className="text-white text-2xl font-black">شركات التأمين</h1>
                  </div>
                </div>
                <p className="text-white/50 text-sm max-w-lg">
                  إدارة شركات التأمين الطبي الشريكة وتتبع أنواع التغطية التأمينية المتعاقد عليها
                </p>
              </div>
              <Button onClick={openAdd}
                className="rounded-2xl bg-white text-[#0B2447] hover:bg-white/95 font-bold px-5 py-3 h-auto gap-2 shadow-xl shrink-0">
                <Plus className="w-4 h-4" /> إضافة شركة
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              {[
                { label: "إجمالي الشركات", val: stats.total,    icon: Building2,  border: "border-white/15" },
                { label: "شركات نشطة",     val: stats.active,   icon: Activity,   border: "border-emerald-400/25" },
                { label: "شركاء WACML",    val: stats.partners, icon: Handshake,  border: "border-[#F5A623]/30" },
                { label: "المدن المغطاة",  val: stats.cities,   icon: MapPin,     border: "border-[#19A7CE]/30" },
              ].map((s, i) => (
                <div key={i} className={cn("rounded-2xl bg-white/5 border px-4 py-3.5 flex items-center gap-3", s.border)}>
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <s.icon className="w-4 h-4 text-white/70" />
                  </div>
                  <div>
                    <p className="text-xl font-black text-white">{s.val}</p>
                    <p className="text-white/50 text-[11px] mt-0.5">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Search ── */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو المدينة..." className="pr-10 rounded-xl h-11" />
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 rounded-3xl border-2 border-dashed border-slate-200">
            <Building2 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 font-semibold">لا توجد شركات تأمين مسجلة</p>
            <p className="text-slate-400 text-sm mt-1 mb-5">أضف أول شركة تأمين طبي شريكة</p>
            <Button onClick={openAdd} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white rounded-xl gap-2">
              <Plus className="w-4 h-4" /> إضافة شركة
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Partners */}
            {partners.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Handshake className="w-4 h-4 text-[#F5A623]" />
                  <h2 className="font-bold text-slate-700 text-sm">الشركاء الاستراتيجيون</h2>
                  <span className="text-xs bg-[#F5A623]/10 text-[#F5A623] px-2 py-0.5 rounded-full border border-[#F5A623]/20">{partners.length}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {partners.map(c => <CompanyCard key={c.id} company={c} onEdit={openEdit} onDelete={setDeleteId} isPartner />)}
                </div>
              </div>
            )}

            {/* Regular */}
            {regular.length > 0 && (
              <div>
                {partners.length > 0 && (
                  <div className="flex items-center gap-2 mb-3">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <h2 className="font-bold text-slate-700 text-sm">شركات التأمين المسجلة</h2>
                    <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{regular.length}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {regular.map(c => <CompanyCard key={c.id} company={c} onEdit={openEdit} onDelete={setDeleteId} />)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Dialog ── */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-hidden flex flex-col p-0 rounded-3xl" dir="rtl">
            <div className="px-7 pt-6 pb-0 border-b border-slate-100">
              <DialogHeader className="mb-4">
                <DialogTitle className="text-xl font-black flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                    <Building2 className="w-4 h-4 text-white" />
                  </div>
                  {editing ? "تعديل بيانات الشركة" : "إضافة شركة تأمين جديدة"}
                </DialogTitle>
              </DialogHeader>
              <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit mb-5">
                {([
                  { id: "info",     label: "البيانات الأساسية", icon: FileText },
                  { id: "coverage", label: "أنواع التغطية",     icon: Shield },
                ] as const).map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                      activeTab === tab.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                    )}>
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-7 py-5">
              {activeTab === "info" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">اسم الشركة (عربي) *</Label>
                      <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                        placeholder="شركة التأمين الطبي الكويتية" className="rounded-xl h-11 border-slate-200" />
                    </div>
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">اسم الشركة (إنجليزي)</Label>
                      <Input value={form.name_en} onChange={e => setForm(p => ({ ...p, name_en: e.target.value }))}
                        placeholder="Kuwait Medical Insurance" className="rounded-xl h-11 border-slate-200" dir="ltr" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">رقم الترخيص</Label>
                      <Input value={form.license_number} onChange={e => setForm(p => ({ ...p, license_number: e.target.value }))}
                        placeholder="KW-INS-XXXX" className="rounded-xl h-11 border-slate-200" />
                    </div>
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">المدينة</Label>
                      <Input value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))}
                        placeholder="الكويت" className="rounded-xl h-11 border-slate-200" />
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">مسؤول التواصل</Label>
                    <Input value={form.contact_person} onChange={e => setForm(p => ({ ...p, contact_person: e.target.value }))}
                      placeholder="الاسم الكامل" className="rounded-xl h-11 border-slate-200" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">البريد الإلكتروني</Label>
                      <Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                        placeholder="info@company.com" className="rounded-xl h-11 border-slate-200" dir="ltr" />
                    </div>
                    <div>
                      <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">رقم الهاتف</Label>
                      <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                        placeholder="+965 XXXX XXXX" className="rounded-xl h-11 border-slate-200" dir="ltr" />
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">الموقع الإلكتروني</Label>
                    <Input value={form.website} onChange={e => setForm(p => ({ ...p, website: e.target.value }))}
                      placeholder="https://www.company.com" className="rounded-xl h-11 border-slate-200" dir="ltr" />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">العنوان</Label>
                    <Textarea value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                      placeholder="العنوان التفصيلي للشركة" rows={2} className="rounded-xl border-slate-200 resize-none" />
                  </div>

                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">ملاحظات</Label>
                    <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                      placeholder="أي معلومات إضافية..." rows={2} className="rounded-xl border-slate-200 resize-none" />
                  </div>

                  <div className="flex gap-4">
                    <label className="flex items-center gap-3 cursor-pointer flex-1 bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
                      <input type="checkbox" checked={form.is_active} onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} className="w-4 h-4 accent-[#19A7CE]" />
                      <div>
                        <p className="text-sm font-semibold text-slate-700">شركة نشطة</p>
                        <p className="text-xs text-slate-400">تظهر في القائمة</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer flex-1 bg-[#F5A623]/5 rounded-xl px-4 py-3 border border-[#F5A623]/20">
                      <input type="checkbox" checked={form.is_partner} onChange={e => setForm(p => ({ ...p, is_partner: e.target.checked }))} className="w-4 h-4 accent-[#F5A623]" />
                      <div>
                        <p className="text-sm font-semibold text-slate-700">شريك استراتيجي</p>
                        <p className="text-xs text-slate-400">يظهر بشارة الشريك</p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {activeTab === "coverage" && (
                <div className="space-y-4">
                  <div className="bg-[#0B2447]/5 border border-[#0B2447]/10 rounded-2xl p-4">
                    <p className="text-sm font-semibold text-[#0B2447] flex items-center gap-2 mb-1">
                      <Shield className="w-4 h-4 text-[#19A7CE]" />
                      أنواع التغطية التأمينية
                    </p>
                    <p className="text-xs text-slate-500">حدد أنواع التأمين التي تقدمها هذه الشركة لأعضاء المنصة</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {COVERAGE_OPTIONS.map(opt => {
                      const selected = form.coverage_types.includes(opt);
                      return (
                        <button key={opt} onClick={() => toggleCoverage(opt)}
                          className={cn(
                            "flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-right transition-all",
                            selected
                              ? "border-[#19A7CE] bg-[#19A7CE]/8"
                              : "border-slate-100 bg-slate-50/50 hover:border-slate-200"
                          )}>
                          <div className={cn(
                            "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all shrink-0",
                            selected ? "border-[#19A7CE] bg-[#19A7CE]" : "border-slate-300"
                          )}>
                            {selected && <CheckCircle className="w-3 h-3 text-white" />}
                          </div>
                          <span className={cn("text-sm font-medium", selected ? "text-[#0B2447]" : "text-slate-600")}>
                            {opt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {form.coverage_types.length > 0 && (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5">
                      <p className="text-sm text-emerald-700 font-medium">{form.coverage_types.length} نوع تغطية محدد</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <DialogFooter className="px-7 py-4 border-t border-slate-100 gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl flex-1">إلغاء</Button>
              <Button onClick={handleSave} disabled={saving || !form.name}
                className="rounded-xl flex-[2] h-11 font-bold"
                style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                {saving ? <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> جاري الحفظ...</span>
                  : editing ? "حفظ التغييرات" : "إضافة الشركة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف شركة التأمين</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف هذه الشركة؟ لا يمكن التراجع.</AlertDialogDescription>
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

function CompanyCard({ company: c, onEdit, onDelete, isPartner }: {
  company: InsuranceCompany;
  onEdit: (c: InsuranceCompany) => void;
  onDelete: (id: number) => void;
  isPartner?: boolean;
}) {
  return (
    <div className={cn(
      "bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col",
      isPartner ? "border-[#F5A623]/30 ring-1 ring-[#F5A623]/15" : "border-slate-100",
      !c.is_active && "opacity-60"
    )}>
      {/* Top stripe */}
      <div className="h-1.5" style={{ background: isPartner ? "#F5A623" : "linear-gradient(90deg,#0B2447,#19A7CE)" }} />

      <div className="p-5 flex-1">
        <div className="flex items-start gap-3 mb-3">
          {c.logo_url ? (
            <img src={c.logo_url} alt={c.name} className="w-12 h-12 rounded-xl object-contain border border-slate-100" />
          ) : (
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg,#0B2447,#1a5f7a)" }}>
              <Building2 className="w-6 h-6 text-white/80" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-slate-900 text-sm leading-tight">{c.name}</h3>
              {isPartner && (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#F5A623]/10 text-[#F5A623] border border-[#F5A623]/25">
                  <Star className="w-2.5 h-2.5 fill-[#F5A623]" /> شريك
                </span>
              )}
            </div>
            {c.name_en && <p className="text-slate-400 text-xs mt-0.5" dir="ltr">{c.name_en}</p>}
          </div>
          <span className={cn(
            "text-[10px] px-2 py-0.5 rounded-full font-semibold border shrink-0",
            c.is_active ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"
          )}>
            {c.is_active ? "نشطة" : "غير نشطة"}
          </span>
        </div>

        {c.license_number && (
          <div className="flex items-center gap-1.5 mb-3 bg-slate-50 rounded-lg px-2.5 py-1.5">
            <FileText className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="text-xs text-slate-500 font-mono">{c.license_number}</span>
          </div>
        )}

        <div className="space-y-1.5">
          {c.contact_person && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Users className="w-3.5 h-3.5 shrink-0 text-[#19A7CE]" />
              <span>{c.contact_person}</span>
            </div>
          )}
          {c.phone && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Phone className="w-3.5 h-3.5 shrink-0 text-[#19A7CE]" />
              <span dir="ltr">{c.phone}</span>
            </div>
          )}
          {c.email && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Mail className="w-3.5 h-3.5 shrink-0 text-[#19A7CE]" />
              <span className="truncate" dir="ltr">{c.email}</span>
            </div>
          )}
          {(c.city || c.country) && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#19A7CE]" />
              <span>{[c.city, c.country].filter(Boolean).join("، ")}</span>
            </div>
          )}
          {c.website && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Globe className="w-3.5 h-3.5 shrink-0 text-[#19A7CE]" />
              <a href={c.website} target="_blank" rel="noreferrer" className="truncate hover:text-[#19A7CE] transition-colors">{c.website}</a>
            </div>
          )}
        </div>

        {c.coverage_types.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap gap-1">
              {c.coverage_types.slice(0, 3).map((t, i) => (
                <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-[#0B2447]/8 text-[#0B2447] border border-[#0B2447]/10 font-medium">
                  {t}
                </span>
              ))}
              {c.coverage_types.length > 3 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">+{c.coverage_types.length - 3}</span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 p-3 flex gap-2">
        <button onClick={() => onEdit(c)}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 hover:text-[#0B2447] hover:bg-[#0B2447]/8 transition-all">
          <Pencil className="w-3.5 h-3.5" /> تعديل
        </button>
        <div className="w-px h-6 bg-slate-100 self-center" />
        <button onClick={() => onDelete(c.id)}
          className="flex items-center gap-1.5 rounded-xl py-2 px-3 text-xs font-semibold text-red-400 hover:text-red-600 hover:bg-red-50 transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
