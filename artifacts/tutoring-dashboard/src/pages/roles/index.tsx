import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Shield, Plus, Edit2, Trash2, Users, Lock, Check, ShieldCheck, Sparkles, KeyRound,
} from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

interface Role {
  id: number; name: string; description: string | null; color: string;
  permissions: Record<string, boolean>; is_system: boolean; member_count: number;
}

const PERMISSIONS = [
  { key: "tutors", label: "إدارة المدرسين", group: "المستخدمون" },
  { key: "students", label: "إدارة الطلاب", group: "المستخدمون" },
  { key: "members", label: "إدارة الأعضاء", group: "المستخدمون" },
  { key: "bookings", label: "إدارة الحجوزات", group: "العمليات" },
  { key: "finance", label: "النظام المالي", group: "العمليات" },
  { key: "packages", label: "الباقات", group: "العمليات" },
  { key: "curricula", label: "المناهج والمواد", group: "المحتوى" },
  { key: "reviews", label: "التقييمات", group: "المحتوى" },
  { key: "messages", label: "الرسائل", group: "المحتوى" },
  { key: "reports", label: "التقارير", group: "التحليلات" },
  { key: "settings", label: "الإعدادات", group: "النظام" },
  { key: "roles", label: "إدارة الأدوار", group: "النظام" },
];

const COLORS = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4", "#6366f1"];

interface RoleFormData {
  name: string; description: string; color: string;
  permissions: Record<string, boolean>;
}
const emptyForm = (): RoleFormData => ({ name: "", description: "", color: "#6366f1", permissions: {} });

function PermissionToggle({ perm, checked, onChange, disabled }: {
  perm: (typeof PERMISSIONS)[number]; checked: boolean; onChange: (v: boolean) => void; disabled: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all",
        checked
          ? "bg-primary/10 border-primary/30 text-primary font-medium"
          : "bg-muted/40 border-border/60 text-muted-foreground hover:border-border",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <span className={cn(
        "w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
        checked ? "bg-primary border-primary" : "border-muted-foreground/40"
      )}>
        {checked && <Check className="w-2.5 h-2.5 text-white" />}
      </span>
      {perm.label}
    </button>
  );
}

function RoleDialog({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: Role | null }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<RoleFormData>(editing ? {
    name: editing.name, description: editing.description ?? "",
    color: editing.color, permissions: editing.permissions,
  } : emptyForm());

  const groups = [...new Set(PERMISSIONS.map(p => p.group))];

  const mutation = useMutation({
    mutationFn: () => {
      const url = editing ? `${API}/api/members/roles/${editing.id}` : `${API}/api/members/roles`;
      return fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, description: form.description || undefined, color: form.color, permissions: form.permissions }),
      }).then(r => r.json());
    },
    onSuccess: () => {
      toast({ title: editing ? "تم تحديث الدور" : "تم إنشاء الدور" });
      queryClient.invalidateQueries({ queryKey: ["members-roles"] });
      onClose();
    },
    onError: () => toast({ title: "حدث خطأ", variant: "destructive" }),
  });

  const isSystem = editing?.is_system ?? false;
  const toggleAll = () => {
    const allChecked = PERMISSIONS.every(p => form.permissions[p.key]);
    const next: Record<string, boolean> = {};
    if (!allChecked) PERMISSIONS.forEach(p => { next[p.key] = true; });
    setForm(f => ({ ...f, permissions: next }));
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{editing ? "تعديل الدور" : "إنشاء دور جديد"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {/* Name + Color */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>اسم الدور *</Label>
              <Input
                placeholder="مثال: محرر المحتوى"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                disabled={isSystem}
              />
            </div>
            <div className="space-y-1.5">
              <Label>اللون</Label>
              <div className="flex gap-2 flex-wrap pt-1">
                {COLORS.map(c => (
                  <button
                    key={c} type="button" disabled={isSystem}
                    onClick={() => setForm(f => ({ ...f, color: c }))}
                    className={cn(
                      "w-6 h-6 rounded-full transition-transform",
                      form.color === c && "ring-2 ring-offset-1 ring-foreground scale-110"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label>الوصف</Label>
            <Textarea
              placeholder="وصف مختصر لهذا الدور..."
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={2}
              disabled={isSystem}
            />
          </div>

          {/* Permissions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>الصلاحيات</Label>
              {!isSystem && (
                <Button variant="ghost" size="sm" className="text-xs h-7" onClick={toggleAll}>
                  {PERMISSIONS.every(p => form.permissions[p.key]) ? "إلغاء الكل" : "تحديد الكل"}
                </Button>
              )}
            </div>
            {isSystem && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-700">
                <Lock className="w-4 h-4 shrink-0" />
                هذا الدور يمتلك صلاحيات كاملة على جميع الأقسام ولا يمكن تعديله
              </div>
            )}
            {!isSystem && groups.map(group => (
              <div key={group}>
                <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">{group}</p>
                <div className="flex flex-wrap gap-2">
                  {PERMISSIONS.filter(p => p.group === group).map(p => (
                    <PermissionToggle
                      key={p.key} perm={p}
                      checked={!!form.permissions[p.key]}
                      onChange={v => setForm(f => ({ ...f, permissions: { ...f.permissions, [p.key]: v } }))}
                      disabled={false}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          {!isSystem && (
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name}>
              {mutation.isPending ? "جاري الحفظ..." : "حفظ"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Roles() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);

  const { data: roles, isLoading } = useQuery<Role[]>({
    queryKey: ["members-roles"],
    queryFn: () => fetch(`${API}/api/members/roles`).then(r => r.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetch(`${API}/api/members/roles/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { toast({ title: "تم حذف الدور" }); queryClient.invalidateQueries({ queryKey: ["members-roles"] }); },
    onError: () => toast({ title: "لا يمكن حذف هذا الدور", variant: "destructive" }),
  });

  const openCreate = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (r: Role) => { setEditing(r); setDialogOpen(true); };

  const totalPermissions = PERMISSIONS.length;
  const activeMembers = (roles ?? []).reduce((sum, r) => sum + r.member_count, 0);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">

        {/* ── Identity Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-violet-950 to-slate-900 p-6 text-white shadow-2xl">
          {/* Decorative orbs */}
          <div className="pointer-events-none absolute -top-14 -left-14 w-56 h-56 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 right-8 w-48 h-48 rounded-full bg-purple-500/15 blur-3xl" />
          <div className="pointer-events-none absolute top-4 left-1/3 w-28 h-28 rounded-full bg-fuchsia-400/10 blur-2xl" />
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
                <ShieldCheck className="w-7 h-7 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-200">
                    <Sparkles className="w-3 h-3" />
                    نظام الصلاحيات
                  </span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  تخصيص الأدوار
                </h1>
                <p className="text-white/45 text-sm mt-0.5">إدارة أدوار المسؤلين وتحديد صلاحياتهم</p>
              </div>
            </div>
            <Button
              onClick={openCreate}
              className="shrink-0 gap-2 bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 text-white backdrop-blur-sm shadow-none transition-all duration-200"
            >
              <Plus className="w-4 h-4" />
              إنشاء دور جديد
            </Button>
          </div>

          {/* KPI strip */}
          <div className="relative mt-5 grid grid-cols-3 gap-3">
            {[
              { label: "الأدوار المُعرَّفة",  value: roles?.length ?? 0,  accent: "border-violet-500/40",  icon: Shield },
              { label: "إجمالي الصلاحيات",   value: totalPermissions,     accent: "border-purple-500/40",  icon: KeyRound },
              { label: "الأعضاء المُعيَّنون", value: activeMembers,        accent: "border-fuchsia-500/40", icon: Users },
            ].map(s => (
              <div key={s.label} className={cn("flex items-center gap-3 rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3", s.accent)}>
                <s.icon className="w-4 h-4 text-white/40 shrink-0" />
                <div>
                  <p className="text-2xl font-bold text-white tabular-nums">{s.value}</p>
                  <p className="text-white/50 text-xs mt-0.5">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Roles Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-52" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(roles ?? []).map(role => {
              const permCount = Object.values(role.permissions).filter(Boolean).length;
              const isAll = (role.permissions as Record<string, unknown>).all === true;
              return (
                <div key={role.id} className="rounded-xl border bg-card p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
                  {/* Role header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: role.color + "20" }}>
                        {role.is_system ? (
                          <ShieldCheck className="w-5 h-5" style={{ color: role.color }} />
                        ) : (
                          <Shield className="w-5 h-5" style={{ color: role.color }} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-sm">{role.name}</h3>
                          {role.is_system && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">نظام</span>
                          )}
                        </div>
                        {role.description && <p className="text-xs text-muted-foreground mt-0.5">{role.description}</p>}
                      </div>
                    </div>
                    {!role.is_system && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(role)}>
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600"
                          onClick={() => deleteMutation.mutate(role.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Users className="w-3.5 h-3.5" />
                      <span>{role.member_count} عضو</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Lock className="w-3.5 h-3.5" />
                      <span>{isAll ? "جميع الصلاحيات" : `${permCount} صلاحية`}</span>
                    </div>
                  </div>

                  {/* Permissions preview */}
                  {!isAll && (
                    <div className="flex flex-wrap gap-1.5">
                      {PERMISSIONS.filter(p => role.permissions[p.key]).slice(0, 6).map(p => (
                        <span key={p.key} className="text-[11px] px-2 py-0.5 rounded-full border"
                          style={{ borderColor: role.color + "40", backgroundColor: role.color + "10", color: role.color }}>
                          {p.label}
                        </span>
                      ))}
                      {permCount > 6 && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border">+{permCount - 6}</span>
                      )}
                      {permCount === 0 && <span className="text-xs text-muted-foreground">لا توجد صلاحيات</span>}
                    </div>
                  )}
                  {isAll && (
                    <div className="flex flex-wrap gap-1.5">
                      {PERMISSIONS.slice(0, 4).map(p => (
                        <span key={p.key} className="text-[11px] px-2 py-0.5 rounded-full border"
                          style={{ borderColor: role.color + "40", backgroundColor: role.color + "10", color: role.color }}>
                          {p.label}
                        </span>
                      ))}
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border">+{PERMISSIONS.length - 4}</span>
                    </div>
                  )}

                  {/* Edit button for system */}
                  <button onClick={() => openEdit(role)} className="text-xs text-muted-foreground hover:text-foreground transition-colors text-right mt-auto">
                    عرض التفاصيل ←
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RoleDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditing(null); }}
        editing={editing}
      />
    </AdminLayout>
  );
}
