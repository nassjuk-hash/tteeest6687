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
import { Plus, Trash2, UserCheck, Loader2, Search, Video, BookOpen, FlaskConical, Users, GraduationCap } from "lucide-react";

interface Enrollment {
  id: number; studentId: number; courseId: number;
  enrolledBy: string; status: string; progress: number;
  enrolledAt: string; completedAt: string | null; expiresAt: string | null;
  courseTitle: string | null; courseType: string | null;
}
interface Student { id: number; name: string; email: string; }
interface Course { id: number; title: string; type: string; status: string; }

const BASE = "/api";

const TYPE_ICON: Record<string, typeof Video> = {
  recorded: Video, interactive: FlaskConical, quiz: BookOpen,
};
const TYPE_LABEL: Record<string, string> = {
  recorded: "مسجل", interactive: "تفاعلي", quiz: "اختبار",
};
const STATUS_COLORS: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-blue-100 text-blue-700",
  dropped: "bg-red-100 text-red-600",
};
const STATUS_LABEL: Record<string, string> = {
  active: "نشط", completed: "مكتمل", dropped: "ملغي",
};

export default function EnrollmentsPage() {
  const { toast } = useToast();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ studentId: "", courseId: "", expiresAt: "" });
  const [studentSearch, setStudentSearch] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [eRes, sRes, cRes] = await Promise.all([
        fetch(`${BASE}/course-enrollments`),
        fetch(`${BASE}/students?limit=200`),
        fetch(`${BASE}/courses`),
      ]);
      const [eData, sData, cData] = await Promise.all([eRes.json(), sRes.json(), cRes.json()]);
      setEnrollments(Array.isArray(eData) ? eData : []);
      const studentsArr = Array.isArray(sData) ? sData : (sData?.students ?? []);
      setStudents(studentsArr);
      setCourses(Array.isArray(cData) ? cData.filter((c: Course) => c.status === "published") : []);
    } catch { toast({ title: "خطأ في التحميل", variant: "destructive" }); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const refresh = async () => {
    const r = await fetch(`${BASE}/course-enrollments`);
    const d = await r.json();
    setEnrollments(Array.isArray(d) ? d : []);
  };

  const handleEnroll = async () => {
    if (!form.studentId || !form.courseId) {
      toast({ title: "اختر العضو والكورس", variant: "destructive" }); return;
    }
    setSaving(true);
    try {
      const r = await fetch(`${BASE}/course-enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: parseInt(form.studentId),
          courseId: parseInt(form.courseId),
          enrolledBy: "admin",
          expiresAt: form.expiresAt || null,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "خطأ");
      toast({ title: "تم تسجيل العضو في الكورس" });
      setDialogOpen(false);
      setForm({ studentId: "", courseId: "", expiresAt: "" });
      setStudentSearch("");
      refresh();
    } catch (err: any) {
      toast({ title: err.message ?? "حدث خطأ", variant: "destructive" });
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await fetch(`${BASE}/course-enrollments/${deleteId}`, { method: "DELETE" });
    toast({ title: "تم إلغاء التسجيل" });
    setDeleteId(null);
    refresh();
  };

  const filtered = enrollments.filter(e => {
    if (!search) return true;
    return (e.courseTitle ?? "").includes(search) || String(e.studentId).includes(search);
  });

  const filteredStudents = students.filter(s =>
    !studentSearch || s.name.includes(studentSearch) || s.email.includes(studentSearch)
  );

  return (
    <AdminLayout>
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-[#19A7CE]" />
              تسجيلات الكورسات
            </h1>
            <p className="text-slate-500 text-sm mt-1">{enrollments.length} تسجيل</p>
          </div>
          <Button onClick={() => setDialogOpen(true)} style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white gap-2">
            <Plus className="w-4 h-4" /> تسجيل عضو في كورس
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "نشط", val: enrollments.filter(e => e.status === "active").length, color: "bg-emerald-500" },
            { label: "مكتمل", val: enrollments.filter(e => e.status === "completed").length, color: "bg-blue-500" },
            { label: "ملغي", val: enrollments.filter(e => e.status === "dropped").length, color: "bg-red-500" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-100 flex items-center gap-3">
              <div className={`w-3 h-8 rounded-full ${s.color}`} />
              <div>
                <div className="text-2xl font-black text-slate-900">{s.val}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بعنوان الكورس أو رقم العضو..." className="pr-9" />
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <UserCheck className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد تسجيلات بعد.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">الكورس</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">العضو</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">الحالة</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">التقدم</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">تاريخ التسجيل</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(e => {
                  const Icon = TYPE_ICON[e.courseType ?? "recorded"] ?? Video;
                  return (
                    <tr key={e.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                            <Icon className="w-4 h-4 text-blue-500" />
                          </div>
                          <div>
                            <div className="font-medium text-slate-800">{e.courseTitle ?? `كورس #${e.courseId}`}</div>
                            <div className="text-xs text-slate-400">{TYPE_LABEL[e.courseType ?? ""] ?? "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs">
                            {e.studentId}
                          </div>
                          <div className="text-slate-600">عضو #{e.studentId}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${STATUS_COLORS[e.status] ?? "bg-slate-100 text-slate-600"}`}>
                          {STATUS_LABEL[e.status] ?? e.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden w-20">
                            <div className="h-full bg-[#19A7CE] rounded-full" style={{ width: `${e.progress}%` }} />
                          </div>
                          <span className="text-xs text-slate-500">{e.progress}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">
                        {new Date(e.enrolledAt).toLocaleDateString("ar-SA")}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => setDeleteId(e.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 hover:text-red-500">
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

        {/* Enroll Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#19A7CE]" />
                تسجيل عضو في كورس
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label className="mb-2 block">بحث عن العضو</Label>
                <Input value={studentSearch} onChange={e => setStudentSearch(e.target.value)} placeholder="اسم أو بريد إلكتروني..." />
                <div className="mt-2 max-h-40 overflow-y-auto border rounded-lg bg-white">
                  {filteredStudents.slice(0, 10).map(s => (
                    <button key={s.id} onClick={() => { setForm(p => ({ ...p, studentId: String(s.id) })); setStudentSearch(s.name); }}
                      className={`w-full text-right px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2 ${form.studentId === String(s.id) ? "bg-blue-50" : ""}`}>
                      <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold">{s.name.charAt(0)}</div>
                      <span className="font-medium">{s.name}</span>
                      <span className="text-slate-400 text-xs mr-auto">{s.email}</span>
                    </button>
                  ))}
                  {filteredStudents.length === 0 && <p className="text-slate-400 text-sm text-center py-3">لا نتائج</p>}
                </div>
              </div>

              <div>
                <Label>الكورس *</Label>
                <select value={form.courseId} onChange={e => setForm(p => ({ ...p, courseId: e.target.value }))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm bg-white">
                  <option value="">— اختر الكورس —</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>

              <div>
                <Label>تاريخ انتهاء الصلاحية (اختياري)</Label>
                <Input type="date" value={form.expiresAt} onChange={e => setForm(p => ({ ...p, expiresAt: e.target.value }))} className="mt-1" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleEnroll} disabled={saving || !form.studentId || !form.courseId}
                style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }} className="text-white">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "تسجيل"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>إلغاء التسجيل</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من إلغاء تسجيل هذا العضو في الكورس؟</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">إلغاء التسجيل</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
