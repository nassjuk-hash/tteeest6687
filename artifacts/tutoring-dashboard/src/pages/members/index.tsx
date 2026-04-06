import { AdminLayout } from "@/components/layout/AdminLayout";
import { useListStudents, useListTutors } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Users, Search, UserPlus, GraduationCap, Shield, BookOpen,
  Mail, Phone, Calendar, MoreVertical, Edit2, Trash2, ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

type Tab = "students" | "tutors" | "admins";

interface AdminUser {
  id: number; name: string; email: string; status: string;
  avatar_url: string | null; last_login: string | null; created_at: string;
  role_id: number | null; role_name: string | null; role_color: string | null;
}
interface Role { id: number; name: string; color: string; description: string | null; }

function StatusBadge({ status }: { status: string }) {
  const active = status === "active";
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
      active ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-red-50 text-red-600 border border-red-200"
    )}>
      <span className={cn("w-1.5 h-1.5 rounded-full", active ? "bg-emerald-500" : "bg-red-400")} />
      {active ? "نشط" : "موقوف"}
    </span>
  );
}

function RoleBadge({ name, color }: { name: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border"
      style={{ borderColor: color + "50", backgroundColor: color + "15", color }}>
      <Shield className="w-3 h-3" />{name}
    </span>
  );
}

interface CreateMemberDialogProps {
  open: boolean; onClose: () => void; tab: Tab;
}
function CreateMemberDialog({ open, onClose, tab }: CreateMemberDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", subject: "", roleId: "" });

  const { data: rolesData } = useQuery<Role[]>({
    queryKey: ["members-roles"],
    queryFn: () => fetch(`${API}/api/members/roles`).then(r => r.json()),
  });

  const mutation = useMutation({
    mutationFn: async () => {
      let url = ""; let body: Record<string, unknown> = {};
      if (tab === "students") {
        url = `${API}/api/auth/student/register`;
        body = { name: form.name, email: form.email, phone: form.phone || undefined, password: form.password };
      } else if (tab === "tutors") {
        url = `${API}/api/tutors`;
        body = { name: form.name, email: form.email, phone: form.phone, subject: form.subject || "عام",
          hourlyRate: 100, sessionPrice: 100, commissionRate: 20, availableOnline: true, availableInPerson: false };
      } else {
        url = `${API}/api/members/admins`;
        body = { name: form.name, email: form.email, roleId: form.roleId ? Number(form.roleId) : undefined };
      }
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "تم إنشاء العضو بنجاح" });
      queryClient.invalidateQueries({ queryKey: [tab] });
      queryClient.invalidateQueries({ queryKey: ["members-admins"] });
      setForm({ name: "", email: "", phone: "", password: "", subject: "", roleId: "" });
      onClose();
    },
    onError: (e) => toast({ title: "حدث خطأ", description: String(e), variant: "destructive" }),
  });

  const tabLabel = tab === "students" ? "طالب" : tab === "tutors" ? "مدرس" : "مسؤول";
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>إنشاء {tabLabel} جديد</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>الاسم الكامل *</Label>
            <Input placeholder="أدخل الاسم" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>البريد الإلكتروني *</Label>
            <Input type="email" placeholder="example@email.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          {(tab === "students" || tab === "tutors") && (
            <div className="space-y-1.5">
              <Label>رقم الجوال</Label>
              <Input placeholder="05xxxxxxxx" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
          )}
          {tab === "students" && (
            <div className="space-y-1.5">
              <Label>كلمة المرور *</Label>
              <Input type="password" placeholder="6 أحرف على الأقل" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
            </div>
          )}
          {tab === "tutors" && (
            <div className="space-y-1.5">
              <Label>المادة</Label>
              <Input placeholder="الرياضيات, الفيزياء..." value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} />
            </div>
          )}
          {tab === "admins" && (
            <div className="space-y-1.5">
              <Label>الدور *</Label>
              <Select value={form.roleId} onValueChange={v => setForm(p => ({ ...p, roleId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الدور" />
                </SelectTrigger>
                <SelectContent>
                  {(rolesData ?? []).map(r => (
                    <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name || !form.email}>
            {mutation.isPending ? "جاري الإنشاء..." : "إنشاء"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StudentsList({ search }: { search: string }) {
  const { data, isLoading } = useListStudents({ page: 1, limit: 50, search: search || undefined });
  const students = data?.students ?? [];
  if (isLoading) return <MembersSkeletons />;
  if (!students.length) return <EmptyState label="لا يوجد طلاب" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-right text-muted-foreground">
            <th className="pb-3 pr-4 font-medium">الطالب</th>
            <th className="pb-3 font-medium">البريد</th>
            <th className="pb-3 font-medium">الجوال</th>
            <th className="pb-3 font-medium">الحجوزات</th>
            <th className="pb-3 font-medium">الحالة</th>
            <th className="pb-3 font-medium">تاريخ التسجيل</th>
            <th className="pb-3 pl-4 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {students.map((s) => (
            <tr key={s.id} className="hover:bg-muted/30 transition-colors">
              <td className="py-3 pr-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={s.avatarUrl ?? ""} />
                    <AvatarFallback className="text-xs bg-blue-100 text-blue-700">{s.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{s.name}</span>
                </div>
              </td>
              <td className="py-3 text-muted-foreground">{s.email}</td>
              <td className="py-3 text-muted-foreground">{s.phone ?? "—"}</td>
              <td className="py-3"><span className="font-semibold">{s.totalBookings}</span></td>
              <td className="py-3"><StatusBadge status={s.status} /></td>
              <td className="py-3 text-muted-foreground text-xs">
                {s.createdAt ? format(new Date(s.createdAt), "d MMM yyyy", { locale: ar }) : "—"}
              </td>
              <td className="py-3 pl-4">
                <Link href={`/students/${s.id}`}>
                  <Button variant="ghost" size="sm" className="text-xs">عرض</Button>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TutorsList({ search }: { search: string }) {
  const { data, isLoading } = useListTutors({ page: 1, limit: 50, search: search || undefined });
  const tutors = data?.tutors ?? [];
  if (isLoading) return <MembersSkeletons />;
  if (!tutors.length) return <EmptyState label="لا يوجد مدرسين" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-right text-muted-foreground">
            <th className="pb-3 pr-4 font-medium">المدرس</th>
            <th className="pb-3 font-medium">البريد</th>
            <th className="pb-3 font-medium">المادة</th>
            <th className="pb-3 font-medium">الحجوزات</th>
            <th className="pb-3 font-medium">الحالة</th>
            <th className="pb-3 font-medium">تاريخ التسجيل</th>
            <th className="pb-3 pl-4 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {tutors.map((t) => (
            <tr key={t.id} className="hover:bg-muted/30 transition-colors">
              <td className="py-3 pr-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={t.avatarUrl ?? ""} />
                    <AvatarFallback className="text-xs bg-violet-100 text-violet-700">{t.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{t.name}</span>
                </div>
              </td>
              <td className="py-3 text-muted-foreground">{t.email}</td>
              <td className="py-3">
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{t.subject}</span>
              </td>
              <td className="py-3"><span className="font-semibold">{t.totalBookings}</span></td>
              <td className="py-3"><StatusBadge status={t.status} /></td>
              <td className="py-3 text-muted-foreground text-xs">
                {t.createdAt ? format(new Date(t.createdAt), "d MMM yyyy", { locale: ar }) : "—"}
              </td>
              <td className="py-3 pl-4">
                <Link href={`/tutors/${t.id}`}>
                  <Button variant="ghost" size="sm" className="text-xs">عرض</Button>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminsList({ search, onEdit }: { search: string; onEdit: (a: AdminUser) => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<{ admins: AdminUser[] }>({
    queryKey: ["members-admins", search],
    queryFn: () => fetch(`${API}/api/members/admins?search=${encodeURIComponent(search)}`).then(r => r.json()),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetch(`${API}/api/members/admins/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { toast({ title: "تم حذف المسؤول" }); queryClient.invalidateQueries({ queryKey: ["members-admins"] }); },
  });
  const admins = data?.admins ?? [];
  if (isLoading) return <MembersSkeletons />;
  if (!admins.length) return <EmptyState label="لا يوجد مسؤولين" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-right text-muted-foreground">
            <th className="pb-3 pr-4 font-medium">المسؤول</th>
            <th className="pb-3 font-medium">البريد</th>
            <th className="pb-3 font-medium">الدور</th>
            <th className="pb-3 font-medium">الحالة</th>
            <th className="pb-3 font-medium">تاريخ الإنشاء</th>
            <th className="pb-3 pl-4 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {admins.map((a) => (
            <tr key={a.id} className="hover:bg-muted/30 transition-colors">
              <td className="py-3 pr-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={a.avatar_url ?? ""} />
                    <AvatarFallback className="text-xs bg-orange-100 text-orange-700">{a.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">{a.name}</span>
                </div>
              </td>
              <td className="py-3 text-muted-foreground">{a.email}</td>
              <td className="py-3">
                {a.role_name ? <RoleBadge name={a.role_name} color={a.role_color ?? "#6366f1"} /> : <span className="text-muted-foreground text-xs">بدون دور</span>}
              </td>
              <td className="py-3"><StatusBadge status={a.status} /></td>
              <td className="py-3 text-muted-foreground text-xs">
                {a.created_at ? format(new Date(a.created_at), "d MMM yyyy", { locale: ar }) : "—"}
              </td>
              <td className="py-3 pl-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" dir="rtl">
                    <DropdownMenuItem onClick={() => onEdit(a)} className="gap-2"><Edit2 className="w-3.5 h-3.5" />تعديل</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => deleteMutation.mutate(a.id)} className="gap-2 text-red-600"><Trash2 className="w-3.5 h-3.5" />حذف</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EditAdminDialog({ admin, onClose }: { admin: AdminUser | null; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", roleId: "", status: "active" });

  useEffect(() => {
    if (admin) setForm({ name: admin.name, email: admin.email, roleId: String(admin.role_id ?? ""), status: admin.status });
  }, [admin]);

  const { data: rolesData } = useQuery<Role[]>({ queryKey: ["members-roles"], queryFn: () => fetch(`${API}/api/members/roles`).then(r => r.json()) });

  const mutation = useMutation({
    mutationFn: () => fetch(`${API}/api/members/admins/${admin!.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.name, email: form.email, roleId: form.roleId ? Number(form.roleId) : null, status: form.status }),
    }).then(r => r.json()),
    onSuccess: () => { toast({ title: "تم التحديث" }); queryClient.invalidateQueries({ queryKey: ["members-admins"] }); onClose(); },
    onError: () => toast({ title: "حدث خطأ", variant: "destructive" }),
  });

  return (
    <Dialog open={!!admin} onOpenChange={onClose}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader><DialogTitle>تعديل المسؤول</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>الاسم</Label>
            <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>البريد</Label>
            <Input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>الدور</Label>
            <Select value={form.roleId} onValueChange={v => setForm(p => ({ ...p, roleId: v }))}>
              <SelectTrigger><SelectValue placeholder="اختر الدور" /></SelectTrigger>
              <SelectContent>{(rolesData ?? []).map(r => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>الحالة</Label>
            <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">نشط</SelectItem>
                <SelectItem value="suspended">موقوف</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>حفظ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MembersSkeletons() {
  return (
    <div className="space-y-3 p-4">
      {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-12 w-full" />)}
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="py-16 text-center text-muted-foreground">
      <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
      <p>{label}</p>
    </div>
  );
}

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "students", label: "الطلاب", icon: BookOpen },
  { id: "tutors", label: "المدرسين", icon: GraduationCap },
  { id: "admins", label: "المسؤلين", icon: Shield },
];

export default function Members() {
  const [activeTab, setActiveTab] = useState<Tab>("students");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data: studentsData } = useListStudents({ page: 1, limit: 1 });
  const { data: tutorsData } = useListTutors({ page: 1, limit: 1 });
  const { data: adminsData } = useQuery<{ admins: AdminUser[]; total: number }>({
    queryKey: ["members-admins", ""],
    queryFn: () => fetch(`${API}/api/members/admins`).then(r => r.json()),
  });

  const counts = {
    students: studentsData?.total ?? 0,
    tutors: tutorsData?.total ?? 0,
    admins: adminsData?.total ?? 0,
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">

        {/* ── Identity Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-2xl">
          {/* Decorative orbs */}
          <div className="pointer-events-none absolute -top-14 -left-14 w-56 h-56 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 right-8 w-48 h-48 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute top-4 left-1/3 w-28 h-28 rounded-full bg-indigo-400/10 blur-2xl" />
          {/* Subtle grid */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          {/* Content row */}
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Icon */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm shadow-inner">
                <Users className="w-7 h-7 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1 text-[11px] font-medium text-blue-200">
                    <Sparkles className="w-3 h-3" />
                    إدارة الأعضاء
                  </span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  أعضاء المنصة
                </h1>
                <p className="text-white/45 text-sm mt-0.5">عرض وإدارة جميع الطلاب والمدرسين والمسؤلين</p>
              </div>
            </div>
            <Button
              onClick={() => setCreateOpen(true)}
              className="shrink-0 gap-2 bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 text-white backdrop-blur-sm shadow-none transition-all duration-200"
            >
              <UserPlus className="w-4 h-4" />
              إنشاء عضو جديد
            </Button>
          </div>

          {/* KPI strip */}
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "الطلاب",    count: counts.students, accent: "border-blue-500/40",   icon: BookOpen },
              { label: "المدرسين", count: counts.tutors,   accent: "border-cyan-500/40",    icon: GraduationCap },
              { label: "المسؤلين", count: counts.admins,   accent: "border-indigo-500/40",  icon: Shield },
            ].map(s => (
              <div key={s.label} className={cn("flex items-center gap-3 rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3", s.accent)}>
                <s.icon className="w-4 h-4 text-white/40 shrink-0" />
                <div>
                  <p className="text-2xl font-bold text-white tabular-nums">{s.count}</p>
                  <p className="text-white/50 text-xs mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs + Search */}
        <div className="rounded-xl border bg-card">
          <div className="flex items-center justify-between gap-4 px-4 pt-4 flex-wrap">
            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-muted rounded-lg">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setActiveTab(t.id); setSearchInput(""); }}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                    activeTab === t.id ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                  <span className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    activeTab === t.id ? "bg-primary text-primary-foreground" : "bg-muted-foreground/20"
                  )}>
                    {counts[t.id]}
                  </span>
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pr-9 w-64"
                placeholder={`ابحث في ${TABS.find(t => t.id === activeTab)?.label ?? ""}...`}
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <div className="p-4 pt-3">
            {activeTab === "students" && <StudentsList search={search} />}
            {activeTab === "tutors" && <TutorsList search={search} />}
            {activeTab === "admins" && <AdminsList search={search} onEdit={setEditingAdmin} />}
          </div>
        </div>
      </div>

      <CreateMemberDialog open={createOpen} onClose={() => setCreateOpen(false)} tab={activeTab} />
      <EditAdminDialog admin={editingAdmin} onClose={() => setEditingAdmin(null)} />
    </AdminLayout>
  );
}
