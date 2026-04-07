import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Users, Search, UserPlus, Stethoscope, Building2, ShieldCheck, Hospital,
  Mail, Phone, Calendar, MoreVertical, Trash2, Sparkles, Package,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

type MemberType = "doctor" | "clinic" | "insurance" | "hospital";

interface Member {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  member_type: MemberType;
  package_id: number | null;
  package_name: string | null;
  status: string;
  created_at: string;
}

interface Pkg {
  id: number;
  name: string;
  isActive: boolean;
}

interface Counts {
  doctor: number;
  clinic: number;
  insurance: number;
  hospital: number;
}

const TABS: { id: MemberType; label: string; icon: React.ElementType; color: string; accent: string }[] = [
  { id: "doctor",    label: "الأطباء",         icon: Stethoscope, color: "border-blue-500/40",    accent: "bg-blue-100 text-blue-700"    },
  { id: "clinic",    label: "العيادات",         icon: Building2,   color: "border-emerald-500/40", accent: "bg-emerald-100 text-emerald-700" },
  { id: "insurance", label: "شركات التأمين",   icon: ShieldCheck,  color: "border-violet-500/40",  accent: "bg-violet-100 text-violet-700"  },
  { id: "hospital",  label: "المستشفيات",       icon: Hospital,    color: "border-rose-500/40",    accent: "bg-rose-100 text-rose-700"     },
];

const MEMBER_TYPE_LABELS: Record<MemberType, string> = {
  doctor: "طبيب",
  clinic: "عيادة",
  insurance: "شركة تأمين",
  hospital: "مستشفى",
};

const PACKAGE_BADGE_COLORS = [
  "bg-blue-50 text-blue-700 border-blue-200",
  "bg-violet-50 text-violet-700 border-violet-200",
  "bg-emerald-50 text-emerald-700 border-emerald-200",
  "bg-amber-50 text-amber-700 border-amber-200",
  "bg-rose-50 text-rose-700 border-rose-200",
  "bg-cyan-50 text-cyan-700 border-cyan-200",
];

function getPackageBadgeColor(packageId: number | null): string {
  if (!packageId) return "bg-slate-100 text-slate-500 border-slate-200";
  return PACKAGE_BADGE_COLORS[packageId % PACKAGE_BADGE_COLORS.length];
}

function StatusBadge({ status }: { status: string }) {
  const active = status === "active";
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
      active
        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
        : "bg-red-50 text-red-600 border border-red-200"
    )}>
      <span className={cn("w-1.5 h-1.5 rounded-full", active ? "bg-emerald-500" : "bg-red-400")} />
      {active ? "نشط" : "موقوف"}
    </span>
  );
}

function PackageBadge({ name, packageId }: { name: string | null; packageId: number | null }) {
  if (!name) {
    return <span className="text-muted-foreground text-xs">بدون باقة</span>;
  }
  return (
    <span className={cn(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border",
      getPackageBadgeColor(packageId)
    )}>
      <Package className="w-3 h-3" />
      {name}
    </span>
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

interface CreateMemberDialogProps {
  open: boolean;
  onClose: () => void;
  defaultType: MemberType;
  packages: Pkg[];
}

function CreateMemberDialog({ open, onClose, defaultType, packages }: CreateMemberDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    member_type: defaultType,
    package_id: "",
  });

  useEffect(() => {
    setForm(p => ({ ...p, member_type: defaultType }));
  }, [defaultType, open]);

  const mutation = useMutation({
    mutationFn: async () => {
      const body = {
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        member_type: form.member_type,
        package_id: (form.package_id && form.package_id !== "none") ? parseInt(form.package_id, 10) : null,
      };
      const res = await fetch(`${API}/api/members/entities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "تم إنشاء العضو بنجاح" });
      queryClient.invalidateQueries({ queryKey: ["members-entities"] });
      queryClient.invalidateQueries({ queryKey: ["members-counts"] });
      setForm({ name: "", email: "", phone: "", member_type: defaultType, package_id: "" });
      onClose();
    },
    onError: (e) => toast({ title: "حدث خطأ", description: String(e), variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>إنشاء عضو جديد</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>نوع الكيان *</Label>
            <Select value={form.member_type} onValueChange={v => setForm(p => ({ ...p, member_type: v as MemberType }))}>
              <SelectTrigger>
                <SelectValue placeholder="اختر نوع الكيان" />
              </SelectTrigger>
              <SelectContent>
                {TABS.map(t => (
                  <SelectItem key={t.id} value={t.id}>{t.label.replace(/ال/, "")} — {MEMBER_TYPE_LABELS[t.id]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>الاسم الكامل *</Label>
            <Input
              placeholder="أدخل الاسم"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>البريد الإلكتروني *</Label>
            <Input
              type="email"
              placeholder="example@email.com"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>رقم الجوال</Label>
            <Input
              placeholder="05xxxxxxxx"
              value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>الباقة</Label>
            <Select value={form.package_id} onValueChange={v => setForm(p => ({ ...p, package_id: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="اختر الباقة (اختياري)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون باقة</SelectItem>
                {packages.map(pkg => (
                  <SelectItem key={pkg.id} value={String(pkg.id)}>{pkg.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !form.name || !form.email}
          >
            {mutation.isPending ? "جاري الإنشاء..." : "إنشاء"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface MembersListProps {
  memberType: MemberType;
  search: string;
  packageFilter: string;
}

function MembersList({ memberType, search, packageFilter }: MembersListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const params = new URLSearchParams({ member_type: memberType });
  if (search) params.set("search", search);
  if (packageFilter && packageFilter !== "all") params.set("package_id", packageFilter);

  const { data, isLoading } = useQuery<{ members: Member[]; total: number }>({
    queryKey: ["members-entities", memberType, search, packageFilter],
    queryFn: () => fetch(`${API}/api/members/entities?${params}`).then(r => r.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      fetch(`${API}/api/members/entities/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => {
      toast({ title: "تم حذف العضو" });
      queryClient.invalidateQueries({ queryKey: ["members-entities"] });
      queryClient.invalidateQueries({ queryKey: ["members-counts"] });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      fetch(`${API}/api/members/entities/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: status === "active" ? "suspended" : "active" }),
      }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members-entities"] });
    },
  });

  const members = data?.members ?? [];
  if (isLoading) return <MembersSkeletons />;
  if (!members.length) return <EmptyState label={`لا يوجد ${MEMBER_TYPE_LABELS[memberType]}ون مسجلون`} />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-right text-muted-foreground">
            <th className="pb-3 pr-4 font-medium">العضو</th>
            <th className="pb-3 font-medium">البريد</th>
            <th className="pb-3 font-medium">الجوال</th>
            <th className="pb-3 font-medium">الباقة</th>
            <th className="pb-3 font-medium">تاريخ الاشتراك</th>
            <th className="pb-3 font-medium">الحالة</th>
            <th className="pb-3 pl-4 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {members.map((m) => {
            const tab = TABS.find(t => t.id === m.member_type);
            return (
              <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className={cn("text-xs", tab?.accent)}>
                        {m.name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{m.name}</span>
                  </div>
                </td>
                <td className="py-3 text-muted-foreground">{m.email}</td>
                <td className="py-3 text-muted-foreground">{m.phone ?? "—"}</td>
                <td className="py-3">
                  <PackageBadge name={m.package_name} packageId={m.package_id} />
                </td>
                <td className="py-3 text-muted-foreground text-xs">
                  {m.created_at ? format(new Date(m.created_at), "d MMM yyyy", { locale: ar }) : "—"}
                </td>
                <td className="py-3">
                  <StatusBadge status={m.status} />
                </td>
                <td className="py-3 pl-4">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" dir="rtl">
                      <DropdownMenuItem
                        onClick={() => toggleStatusMutation.mutate({ id: m.id, status: m.status })}
                        className="gap-2"
                      >
                        {m.status === "active" ? "إيقاف" : "تفعيل"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => deleteMutation.mutate(m.id)}
                        className="gap-2 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />حذف
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Members() {
  const [activeTab, setActiveTab] = useState<MemberType>("doctor");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [packageFilter, setPackageFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data: counts } = useQuery<Counts>({
    queryKey: ["members-counts"],
    queryFn: () => fetch(`${API}/api/members/entities/counts`).then(r => r.json()),
  });

  const { data: packagesData } = useQuery<Pkg[]>({
    queryKey: ["packages"],
    queryFn: () => fetch(`${API}/api/packages`).then(r => r.json()),
  });

  const packages = (packagesData ?? []).filter(p => p.isActive);
  const currentTab = TABS.find(t => t.id === activeTab)!;

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">

        {/* ── Identity Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-bl from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-2xl">
          <div className="pointer-events-none absolute -top-14 -left-14 w-56 h-56 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-10 right-8 w-48 h-48 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute top-4 left-1/3 w-28 h-28 rounded-full bg-indigo-400/10 blur-2xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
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
                <h1 className="text-2xl font-bold tracking-tight text-white">أعضاء المنصة</h1>
                <p className="text-white/45 text-sm mt-0.5">
                  عرض وإدارة الأطباء والعيادات وشركات التأمين والمستشفيات
                </p>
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
          <div className="relative mt-5 grid grid-cols-4 gap-3">
            {TABS.map(t => (
              <div
                key={t.id}
                className={cn(
                  "flex items-center gap-3 rounded-xl bg-white/5 backdrop-blur-sm border px-4 py-3 cursor-pointer transition-all",
                  t.color,
                  activeTab === t.id ? "bg-white/15 ring-1 ring-white/20" : "hover:bg-white/10"
                )}
                onClick={() => { setActiveTab(t.id); setSearchInput(""); setPackageFilter("all"); }}
              >
                <t.icon className="w-4 h-4 text-white/40 shrink-0" />
                <div>
                  <p className="text-2xl font-bold text-white tabular-nums">
                    {counts?.[t.id] ?? 0}
                  </p>
                  <p className="text-white/50 text-xs mt-0.5">{t.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Tabs + Controls ── */}
        <div className="rounded-xl border bg-card">
          <div className="flex items-center justify-between gap-4 px-4 pt-4 flex-wrap">
            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-muted rounded-lg">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setActiveTab(t.id); setSearchInput(""); setPackageFilter("all"); }}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
                    activeTab === t.id
                      ? "bg-background shadow text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                  <span className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                    activeTab === t.id ? "bg-primary text-primary-foreground" : "bg-muted-foreground/20"
                  )}>
                    {counts?.[t.id] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            {/* Search + Package Filter */}
            <div className="flex items-center gap-2">
              <Select value={packageFilter} onValueChange={setPackageFilter}>
                <SelectTrigger className="w-44 h-9 text-sm">
                  <SelectValue placeholder="تصفية بالباقة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الباقات</SelectItem>
                  {packages.map(pkg => (
                    <SelectItem key={pkg.id} value={String(pkg.id)}>{pkg.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pr-9 w-56 h-9"
                  placeholder={`ابحث في ${currentTab.label}...`}
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="p-4 pt-3">
            <MembersList
              memberType={activeTab}
              search={search}
              packageFilter={packageFilter}
            />
          </div>
        </div>
      </div>

      <CreateMemberDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultType={activeTab}
        packages={packages}
      />
    </AdminLayout>
  );
}
