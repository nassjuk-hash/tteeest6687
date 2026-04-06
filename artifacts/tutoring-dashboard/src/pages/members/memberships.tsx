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
import { Plus, Trash2, Package, Loader2, Search, Shield, Calendar, CheckCircle } from "lucide-react";

interface Membership {
  id: number; studentId: number; studentName: string | null; studentEmail: string | null;
  packageId: number; packageName: string; permissions: string[];
  remainingSessions: number; totalSessions: number;
  purchasedAt: string; expiresAt: string | null; isActive: boolean;
}
interface Student { id: number; name: string; email: string; }
interface Package { id: number; name: string; permissions: string[]; validityDays: number; sessions: number; price: number; }

const BASE = "/api";

const PERMISSION_LABELS: Record<string, string> = {
  cme_courses:       "كورسات CME المعتمدة",
  workshops:         "ورش العمل",
  risk_management:   "إدارة المخاطر",
  ai_tools:          "الأدوات الذكية",
  research_library:  "المكتبة البحثية",
  live_sessions:     "الجلسات المباشرة",
  certificates:      "الشهادات الإلكترونية",
  expert_consult:    "استشارات الخبراء",
  premium_content:   "المحتوى المميز",
  quizzes:           "الاختبارات",
};

export default function MembershipsPage() {
  const { toast } = useToast();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ studentId: "", packageId: "", expiresAt: "" });
  const [studentSearch, setStudentSearch] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [mRes, sRes, pRes] = await Promise.all([
        fetch(`${BASE}/member-memberships`),
        fetch(`${BASE}/students?limit=500`),
        fetch(`${BASE}/packages`),
      ]);
      const [mData, sData, pData] = await Promise.all([mRes.json(), sRes.json(), pRes.json()]);
      setMemberships(Array.isArray(mData) ? mData : []);
      const studentsArr = Array.isArray(sData) ? sData : (sData?.students ?? []);
      setStudents(studentsArr);
      setPackages(Array.isArray(pData) ? pData.filter((p: Package & { isActive: boolean }) => p.isActive) : []);
    } catch { toast({ title: "خطأ في التحميل", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const refresh = async () => {
    const r = await fetch(`${BASE}/member-memberships`);
    const d = await r.json();
    setMemberships(Array.isArray(d) ? d : []);
  };

  const selectedPackage = packages.find(p => String(p.id) === form.packageId);

  const handleAssign = async () => {
    if (!form.studentId || !form.packageId) {
      toast({ title: "اختر العضو والباقة", variant: "destructive" }); return;
    }
    setSaving(true);
    try {
      const r = await fetch(`${BASE}/member-memberships`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: parseInt(form.studentId),
          packageId: parseInt(form.packageId),
          expiresAt: form.expiresAt || null,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "خطأ");
      toast({ title: "تم تعيين العضوية" });
      setDialogOpen(false);
      setForm({ studentId: "", packageId: "", expiresAt: "" });
      setStudentSearch("");
      refresh();
    } catch (err: any) {
      toast({ title: err.message ?? "حدث خطأ", variant: "destructive" });
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await fetch(`${BASE}/member-memberships/${deleteId}`, { method: "DELETE" });
    toast({ title: "تم إلغاء العضوية" });
    setDeleteId(null);
    refresh();
  };

  const filtered = memberships.filter(m => {
    if (!search) return true;
    return (m.studentName ?? "").includes(search) || (m.studentEmail ?? "").includes(search) || m.packageName.includes(search);
  });

  const filteredStudents = students.filter(s =>
    !studentSearch || s.name.includes(studentSearch) || s.email.includes(studentSearch)
  );

  const isExpired = (expiresAt: string | null) => expiresAt && new Date(expiresAt) < new Date();

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Package className="w-6 h-6 text-[#19A7CE]" />
              عضويات الأعضاء
            </h1>
            <p className="text-slate-500 text-sm mt-1">تعيين وإدارة عضويات الأعضاء والصلاحيات</p>
          </div>
          <Button onClick={() => setDialogOpen(true)} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white gap-2">
            <Plus className="w-4 h-4" /> تعيين عضوية
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "إجمالي العضويات", val: memberships.length, color: "text-[#0B2447]" },
            { label: "نشطة", val: memberships.filter(m => m.isActive && !isExpired(m.expiresAt)).length, color: "text-emerald-600" },
            { label: "منتهية", val: memberships.filter(m => isExpired(m.expiresAt)).length, color: "text-red-500" },
            { label: "أعضاء مميزون", val: new Set(memberships.map(m => m.studentId)).size, color: "text-purple-600" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-100">
              <div className={`text-3xl font-black ${s.color}`}>{s.val}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو البريد أو الباقة..." className="pr-9" />
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد عضويات مسجلة.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">العضو</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">الباقة</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">الصلاحيات</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">الجلسات</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">الانتهاء</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(m => {
                  const expired = isExpired(m.expiresAt);
                  return (
                    <tr key={m.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${expired ? "opacity-60" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center text-white font-bold text-xs">
                            {(m.studentName ?? "؟").charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium text-slate-800">{m.studentName ?? `#${m.studentId}`}</div>
                            <div className="text-xs text-slate-400">{m.studentEmail ?? ""}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-[#0B2447]/10 text-[#0B2447]">
                          {m.packageName}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {m.permissions.length === 0 ? (
                          <span className="text-slate-400 text-xs">لا صلاحيات محددة</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {m.permissions.slice(0, 3).map(p => (
                              <span key={p} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1">
                                <CheckCircle className="w-2.5 h-2.5" />
                                {PERMISSION_LABELS[p] ?? p}
                              </span>
                            ))}
                            {m.permissions.length > 3 && (
                              <span className="text-[10px] text-slate-400">+{m.permissions.length - 3}</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {m.remainingSessions} / {m.totalSessions}
                      </td>
                      <td className="px-4 py-3">
                        {m.expiresAt ? (
                          <span className={`flex items-center gap-1 text-xs ${expired ? "text-red-500" : "text-slate-500"}`}>
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(m.expiresAt).toLocaleDateString("ar-SA")}
                            {expired && " (منتهية)"}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">غير محدد</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => setDeleteId(m.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Assign Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#19A7CE]" />
                تعيين عضوية لعضو
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label className="mb-2 block">بحث عن العضو *</Label>
                <Input value={studentSearch} onChange={e => setStudentSearch(e.target.value)} placeholder="اسم أو بريد إلكتروني..." />
                <div className="mt-2 max-h-40 overflow-y-auto border rounded-lg bg-white">
                  {filteredStudents.slice(0, 10).map(s => (
                    <button key={s.id} onClick={() => { setForm(p => ({ ...p, studentId: String(s.id) })); setStudentSearch(s.name); }}
                      className={`w-full text-right px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2 transition-colors ${form.studentId === String(s.id) ? "bg-blue-50 text-blue-700" : ""}`}>
                      <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold">{s.name.charAt(0)}</div>
                      <span className="font-medium">{s.name}</span>
                      <span className="text-slate-400 text-xs mr-auto">{s.email}</span>
                    </button>
                  ))}
                  {filteredStudents.length === 0 && <p className="text-slate-400 text-sm text-center py-3">لا نتائج</p>}
                </div>
              </div>

              <div>
                <Label>الباقة / خطة العضوية *</Label>
                <select value={form.packageId} onChange={e => setForm(p => ({ ...p, packageId: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm bg-white">
                  <option value="">— اختر الباقة —</option>
                  {packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              {selectedPackage && selectedPackage.permissions.length > 0 && (
                <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                  <p className="text-xs font-semibold text-emerald-700 mb-2">صلاحيات هذه الباقة:</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedPackage.permissions.map(p => (
                      <span key={p} className="text-[10px] px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle className="w-2.5 h-2.5" />
                        {PERMISSION_LABELS[p] ?? p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <Label>تاريخ انتهاء الصلاحية (اختياري — الافتراضي حسب الباقة)</Label>
                <Input type="date" value={form.expiresAt} onChange={e => setForm(p => ({ ...p, expiresAt: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleAssign} disabled={saving || !form.studentId || !form.packageId}
                style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "تعيين العضوية"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>إلغاء العضوية</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من إلغاء هذه العضوية؟</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">إلغاء العضوية</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
