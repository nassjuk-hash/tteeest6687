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
import {
  Edit, Trash2, Plus, CheckCircle, XCircle, Package, X, Layers,
  Eye, EyeOff, Star, Zap, Shield, Crown, Sparkles, Clock, CalendarDays,
  BookOpen, Video, FlaskConical, Award, Brain, Stethoscope, Activity,
  Users, Lock, Unlock, ChevronRight, GraduationCap, Search,
} from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

interface PackageFeature { text: string; included: boolean; }
interface Pkg {
  id: number; name: string; sessions: number; price: number;
  originalPrice: number | null; sessionDuration: string; validityDays: number;
  packageType: string; isActive: boolean; description: string | null;
  features: PackageFeature[]; sortOrder: number; createdAt: string;
  permissions?: string[];
  allowedCourseIds?: number[];
}
interface CourseOption { id: number; title: string; level: string; status: string; }

const ALL_PERMISSIONS = [
  { key: "cme_courses",      label: "كورسات CME المعتمدة",     icon: BookOpen,     color: "blue" },
  { key: "workshops",        label: "ورش العمل التفاعلية",     icon: Users,        color: "purple" },
  { key: "risk_management",  label: "إدارة المخاطر الطبية",    icon: Shield,       color: "orange" },
  { key: "ai_tools",         label: "الأدوات الذكية (AI)",     icon: Brain,        color: "violet" },
  { key: "research_library", label: "المكتبة البحثية",          icon: BookOpen,     color: "teal" },
  { key: "live_sessions",    label: "الجلسات المباشرة",        icon: Video,        color: "red" },
  { key: "certificates",     label: "الشهادات الإلكترونية",    icon: Award,        color: "gold" },
  { key: "expert_consult",   label: "استشارات الخبراء",        icon: Stethoscope,  color: "green" },
  { key: "premium_content",  label: "المحتوى المميز",          icon: Sparkles,     color: "pink" },
  { key: "quizzes",          label: "الاختبارات والتقييمات",   icon: Activity,     color: "cyan" },
];

const PERMISSION_COLOR_MAP: Record<string, string> = {
  blue:   "bg-blue-50 text-blue-700 border-blue-100",
  purple: "bg-purple-50 text-purple-700 border-purple-100",
  orange: "bg-orange-50 text-orange-700 border-orange-100",
  violet: "bg-violet-50 text-violet-700 border-violet-100",
  teal:   "bg-teal-50 text-teal-700 border-teal-100",
  red:    "bg-red-50 text-red-700 border-red-100",
  gold:   "bg-yellow-50 text-yellow-700 border-yellow-100",
  green:  "bg-emerald-50 text-emerald-700 border-emerald-100",
  pink:   "bg-pink-50 text-pink-700 border-pink-100",
  cyan:   "bg-cyan-50 text-cyan-700 border-cyan-100",
};

const PACKAGE_THEMES = [
  { gradient: "from-[#0B2447] to-[#19A7CE]", accent: "#19A7CE", ring: "ring-[#19A7CE]/20" },
  { gradient: "from-[#1a1a2e] to-[#7c3aed]", accent: "#7c3aed", ring: "ring-violet-500/20" },
  { gradient: "from-[#134e4a] to-[#14b8a6]", accent: "#14b8a6", ring: "ring-teal-500/20" },
  { gradient: "from-[#431407] to-[#f97316]", accent: "#f97316", ring: "ring-orange-500/20" },
  { gradient: "from-[#1e1b4b] to-[#6366f1]", accent: "#6366f1", ring: "ring-indigo-500/20" },
  { gradient: "from-[#0c4a6e] to-[#0284c7]", accent: "#0284c7", ring: "ring-sky-500/20" },
];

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
  permissions: [], allowedCourseIds: [],
};

type DialogTab = "basic" | "features" | "permissions";

async function fetchCourses(): Promise<CourseOption[]> {
  const res = await fetch(`${API_BASE}/courses`);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.courses ?? data ?? []).map((c: any) => ({
    id: c.id, title: c.title, level: c.level ?? "", status: c.status ?? "published",
  }));
}

export default function Packages() {
  const { data: packages, isLoading } = useQuery({ queryKey: ["packages"], queryFn: fetchPackages });
  const { data: allCourses = [] } = useQuery({ queryKey: ["courses-for-packages"], queryFn: fetchCourses });
  const queryClient = useQueryClient();
  const { formatCurrency, currencySymbol } = useSettings();
  const [open, setOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<Pkg | null>(null);
  const [form, setForm] = useState<Omit<Pkg, "id" | "createdAt">>(DEFAULT_FORM);
  const [newFeatureText, setNewFeatureText] = useState("");
  const [activeTab, setActiveTab] = useState<DialogTab>("basic");
  const [courseSearch, setCourseSearch] = useState("");

  const saveMutation = useMutation({
    mutationFn: savePackage,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["packages"] }); setOpen(false); }
  });
  const deleteMutation = useMutation({
    mutationFn: deletePackage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["packages"] })
  });

  function openEdit(pkg: Pkg) {
    setEditingPkg(pkg);
    setForm({
      name: pkg.name, sessions: pkg.sessions, price: pkg.price,
      originalPrice: pkg.originalPrice, sessionDuration: pkg.sessionDuration,
      validityDays: pkg.validityDays, packageType: pkg.packageType,
      isActive: pkg.isActive, description: pkg.description,
      features: [...pkg.features], sortOrder: pkg.sortOrder,
      permissions: [...(pkg.permissions ?? [])],
      allowedCourseIds: [...(pkg.allowedCourseIds ?? [])],
    });
    setCourseSearch(""); setNewFeatureText(""); setActiveTab("basic"); setOpen(true);
  }
  function openNew() { setEditingPkg(null); setForm(DEFAULT_FORM); setNewFeatureText(""); setCourseSearch(""); setActiveTab("basic"); setOpen(true); }
  function handleSave() { saveMutation.mutate({ ...form, ...(editingPkg ? { id: editingPkg.id } : {}) } as any); }
  function addFeature() { const t = newFeatureText.trim(); if (!t) return; setForm(f => ({ ...f, features: [...f.features, { text: t, included: true }] })); setNewFeatureText(""); }
  function removeFeature(i: number) { setForm(f => ({ ...f, features: f.features.filter((_, idx) => idx !== i) })); }
  function toggleFeature(i: number) { setForm(f => ({ ...f, features: f.features.map((feat, idx) => idx === i ? { ...feat, included: !feat.included } : feat) })); }
  function togglePermission(key: string) {
    setForm(f => ({
      ...f,
      permissions: f.permissions?.includes(key)
        ? f.permissions.filter(k => k !== key)
        : [...(f.permissions ?? []), key],
    }));
  }
  function toggleCourse(courseId: number) {
    setForm(f => ({
      ...f,
      allowedCourseIds: (f.allowedCourseIds ?? []).includes(courseId)
        ? (f.allowedCourseIds ?? []).filter(id => id !== courseId)
        : [...(f.allowedCourseIds ?? []), courseId],
    }));
  }

  const activeCount = packages?.filter(p => p.isActive).length ?? 0;
  const sorted = [...(packages ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  const getTheme = (idx: number) => PACKAGE_THEMES[idx % PACKAGE_THEMES.length];
  const getDiscount = (pkg: Pkg) => pkg.originalPrice && pkg.originalPrice > pkg.price
    ? Math.round((1 - pkg.price / pkg.originalPrice) * 100) : null;

  return (
    <AdminLayout>
      <div className="space-y-8 pb-8" dir="rtl">

        {/* ━━━━━━ HEADER BANNER ━━━━━━ */}
        <div className="relative overflow-hidden rounded-3xl shadow-2xl"
          style={{ background: "linear-gradient(135deg, #0B2447 0%, #0d3060 40%, #19A7CE 100%)" }}>

          {/* Background decorations */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-20 -left-10 w-64 h-64 rounded-full bg-[#19A7CE]/20 blur-3xl" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-32 bg-white/3 blur-3xl" />
            <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path d="M 32 0 L 0 0 0 32" fill="none" stroke="white" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </div>

          <div className="relative px-8 pt-8 pb-6">
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Crown className="w-6 h-6 text-[#F5A623]" />
                  </div>
                  <div>
                    <p className="text-[#19A7CE] text-xs font-semibold uppercase tracking-widest">WACML Platform</p>
                    <h1 className="text-white text-2xl font-black leading-tight">خطط العضوية</h1>
                  </div>
                </div>
                <p className="text-white/50 text-sm max-w-md">
                  أنشئ وأدر خطط عضوية منصة WACML مع تحديد الصلاحيات والكورسات المتاحة لكل خطة
                </p>
              </div>
              <button onClick={openNew}
                className="flex items-center gap-2 rounded-2xl bg-white text-[#0B2447] hover:bg-white/95 active:scale-95 transition-all px-5 py-3 text-sm font-bold shadow-xl shrink-0">
                <Plus className="h-4 w-4" />
                خطة جديدة
              </button>
            </div>

            {/* Stats strip */}
            <div className="grid grid-cols-3 gap-3 mt-6">
              {[
                { label: "إجمالي الخطط", val: packages?.length ?? "—", icon: Layers,   gradient: "from-white/10 to-white/5",    border: "border-white/15" },
                { label: "خطط نشطة",    val: activeCount,              icon: Zap,      gradient: "from-emerald-500/20 to-emerald-500/5", border: "border-emerald-400/25" },
                { label: "خطط مخفية",   val: (packages?.length ?? 0) - activeCount, icon: EyeOff, gradient: "from-slate-500/20 to-slate-500/5", border: "border-slate-400/20" },
              ].map((s, i) => (
                <div key={i} className={cn("rounded-2xl border bg-gradient-to-br px-4 py-3.5 flex items-center gap-3", s.gradient, s.border)}>
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <s.icon className="w-4 h-4 text-white/80" />
                  </div>
                  <div>
                    {isLoading
                      ? <div className="h-6 w-8 bg-white/15 rounded animate-pulse mb-1" />
                      : <p className="text-xl font-black text-white leading-none">{s.val}</p>}
                    <p className="text-white/50 text-[11px] mt-0.5">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ━━━━━━ PACKAGE CARDS ━━━━━━ */}
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
                <div className="h-28 bg-gradient-to-br from-slate-200 to-slate-100 animate-pulse" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-10 w-24" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-24 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50/50">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center mx-auto mb-4 opacity-50">
              <Package className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-slate-600 font-semibold text-lg mb-1">لا توجد خطط عضوية بعد</h3>
            <p className="text-slate-400 text-sm mb-5">أنشئ أول خطة عضوية لمنصة WACML</p>
            <Button onClick={openNew} className="rounded-xl gap-2" style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
              <Plus className="w-4 h-4" /> إضافة خطة
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {sorted.map((pkg, idx) => {
              const theme = getTheme(idx);
              const discount = getDiscount(pkg);
              const permLabels = (pkg.permissions ?? [])
                .map(k => ALL_PERMISSIONS.find(p => p.key === k))
                .filter(Boolean);

              return (
                <div key={pkg.id} className={cn(
                  "group relative rounded-3xl border bg-white shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden ring-1",
                  !pkg.isActive ? "opacity-60 ring-slate-200/60 border-slate-200" : `ring-transparent hover:${theme.ring} border-slate-100/80`
                )}>
                  {/* Popular badge */}
                  {idx === 0 && pkg.isActive && (
                    <div className="absolute top-4 left-4 z-10 flex items-center gap-1 bg-[#F5A623] text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md">
                      <Star className="w-2.5 h-2.5 fill-white" />
                      الأكثر شيوعاً
                    </div>
                  )}

                  {/* Discount badge */}
                  {discount && (
                    <div className="absolute top-4 right-4 z-10 bg-red-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-md">
                      -{discount}%
                    </div>
                  )}

                  {/* Gradient Top */}
                  <div className={cn("h-24 bg-gradient-to-br relative", theme.gradient)}>
                    <div className="absolute inset-0 overflow-hidden">
                      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10 blur-xl" />
                      <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-black/10 blur-lg" />
                    </div>
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
                      <div className="w-12 h-12 rounded-2xl bg-white shadow-lg flex items-center justify-center">
                        <Crown className="w-6 h-6" style={{ color: theme.accent }} />
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex flex-col flex-1 pt-8">
                    {/* Name & Status */}
                    <div className="px-5 pb-4 text-center border-b border-slate-100">
                      <h3 className="font-black text-slate-900 text-base mt-1">{pkg.name}</h3>
                      {pkg.description && (
                        <p className="text-slate-500 text-xs mt-1.5 line-clamp-2 leading-relaxed">{pkg.description}</p>
                      )}
                      <div className="flex items-center justify-center mt-2.5">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 text-[10px] font-semibold px-3 py-1 rounded-full border",
                          pkg.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        )}>
                          <span className={cn("w-1.5 h-1.5 rounded-full", pkg.isActive ? "bg-emerald-500" : "bg-slate-400")} />
                          {pkg.isActive ? "نشطة" : "مخفية"}
                        </span>
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="px-5 py-5 text-center border-b border-slate-100">
                      {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                        <p className="text-slate-400 text-xs line-through mb-1 font-medium">
                          {pkg.originalPrice} {currencySymbol}
                        </p>
                      )}
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-4xl font-black text-slate-900 leading-none">{pkg.price}</span>
                        <span className="text-sm font-bold text-slate-500 mb-1">{currencySymbol}</span>
                      </div>
                      <div className="flex items-center justify-center gap-3 mt-3 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-full px-3 py-1.5 border border-slate-100">
                          <Zap className="w-3 h-3 text-[#19A7CE]" />
                          {pkg.sessions === 1 ? "جلسة واحدة" : `${pkg.sessions} جلسات`}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-full px-3 py-1.5 border border-slate-100">
                          <CalendarDays className="w-3 h-3 text-[#19A7CE]" />
                          {pkg.validityDays} يوم
                        </div>
                      </div>
                      {pkg.sessionDuration && (
                        <div className="flex items-center justify-center gap-1.5 mt-2 text-xs text-slate-400">
                          <Clock className="w-3 h-3" />
                          {pkg.sessionDuration} دقيقة للجلسة
                        </div>
                      )}
                    </div>

                    {/* Permissions */}
                    {(pkg.permissions ?? []).length > 0 && (
                      <div className="px-4 py-3.5 border-b border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Unlock className="w-3 h-3" /> الصلاحيات المتضمنة
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {permLabels.slice(0, 4).map((p, i) => p && (
                            <span key={i} className={cn("text-[10px] px-2 py-0.5 rounded-full border font-medium", PERMISSION_COLOR_MAP[p.color])}>
                              {p.label}
                            </span>
                          ))}
                          {permLabels.length > 4 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                              +{permLabels.length - 4}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Features */}
                    {pkg.features.length > 0 && (
                      <div className="px-4 py-3.5 flex-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">المميزات</p>
                        <div className="space-y-2">
                          {pkg.features.slice(0, 5).map((f, i) => (
                            <div key={i} className="flex items-center gap-2.5 text-xs">
                              {f.included
                                ? <CheckCircle className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
                                : <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                              <span className={cn("leading-tight", !f.included && "text-slate-300 line-through")}>
                                {f.text}
                              </span>
                            </div>
                          ))}
                          {pkg.features.length > 5 && (
                            <p className="text-[10px] text-slate-400 pt-0.5 flex items-center gap-1">
                              <ChevronRight className="w-3 h-3" />
                              {pkg.features.length - 5} ميزات إضافية
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="border-t border-slate-100 p-3 flex items-center gap-2 mt-auto">
                      <button onClick={() => openEdit(pkg)}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-slate-500 hover:text-white transition-all duration-200 group/edit"
                        style={{ "--accent": theme.accent } as React.CSSProperties}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = theme.accent; (e.currentTarget as HTMLButtonElement).style.color = "white"; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = ""; (e.currentTarget as HTMLButtonElement).style.color = ""; }}
                      >
                        <Edit className="w-3.5 h-3.5" /> تعديل
                      </button>
                      <div className="w-px h-6 bg-slate-100" />
                      <button
                        onClick={() => { if (confirm("هل أنت متأكد من حذف هذه الخطة؟")) deleteMutation.mutate(pkg.id); }}
                        disabled={deleteMutation.isPending}
                        className="flex items-center gap-1.5 rounded-xl py-2.5 px-3 text-xs font-semibold text-red-400 hover:text-red-600 hover:bg-red-50 transition-all">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Add Card */}
            <button onClick={openNew}
              className="rounded-3xl border-2 border-dashed border-slate-200 hover:border-[#19A7CE] bg-slate-50/50 hover:bg-[#19A7CE]/5 transition-all duration-300 flex flex-col items-center justify-center gap-3 min-h-64 group">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 group-hover:bg-[#0B2447] flex items-center justify-center transition-all duration-300">
                <Plus className="w-7 h-7 text-slate-400 group-hover:text-white transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-500 group-hover:text-[#0B2447] transition-colors">إضافة خطة جديدة</p>
                <p className="text-xs text-slate-400 mt-0.5">انقر لإنشاء خطة عضوية</p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* ━━━━━━ DIALOG ━━━━━━ */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col rounded-3xl p-0" dir="rtl">
          {/* Dialog Header */}
          <div className="px-7 pt-6 pb-0">
            <DialogHeader>
              <DialogTitle className="text-xl font-black text-slate-900 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                  <Crown className="w-4 h-4 text-white" />
                </div>
                {editingPkg ? "تعديل خطة العضوية" : "إضافة خطة عضوية جديدة"}
              </DialogTitle>
            </DialogHeader>

            {/* Tabs */}
            <div className="flex gap-1 mt-5 bg-slate-100 p-1 rounded-xl w-fit">
              {([
                { id: "basic",       label: "البيانات الأساسية", icon: Package },
                { id: "features",    label: "المميزات",          icon: Star },
                { id: "permissions", label: "الصلاحيات",         icon: Shield },
              ] as const).map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                    activeTab === tab.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  )}>
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-7 py-5">
            {/* ── Tab: Basic ── */}
            {activeTab === "basic" && (
              <div className="space-y-5">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">اسم الخطة *</Label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="مثال: الخطة الذهبية" className="rounded-xl h-11 border-slate-200 focus:border-[#19A7CE]" />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">الوصف</Label>
                  <Textarea value={form.description ?? ""} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))}
                    rows={2} placeholder="وصف مختصر للخطة..." className="rounded-xl border-slate-200 resize-none focus:border-[#19A7CE]" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">السعر *</Label>
                    <div className="relative">
                      <Input type="number" min="0" step="0.5" value={form.price}
                        onChange={e => setForm(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
                        className="rounded-xl h-11 pl-14 border-slate-200 focus:border-[#19A7CE]" />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">{currencySymbol}</span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">السعر قبل الخصم</Label>
                    <div className="relative">
                      <Input type="number" min="0" step="0.5" value={form.originalPrice ?? ""}
                        placeholder="اتركه فارغاً"
                        onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value === "" ? null : parseFloat(e.target.value) || null }))}
                        className="rounded-xl h-11 pl-14 border-slate-200 focus:border-[#19A7CE]" />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">{currencySymbol}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">عدد الجلسات</Label>
                    <Input type="number" min="1" value={form.sessions}
                      onChange={e => setForm(f => ({ ...f, sessions: parseInt(e.target.value) || 1 }))}
                      className="rounded-xl h-11 border-slate-200" />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">مدة الجلسة (د)</Label>
                    <Input value={form.sessionDuration}
                      onChange={e => setForm(f => ({ ...f, sessionDuration: e.target.value }))}
                      placeholder="45 أو 30-45" className="rounded-xl h-11 border-slate-200" />
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">الصلاحية (يوم)</Label>
                    <Input type="number" min="1" value={form.validityDays}
                      onChange={e => setForm(f => ({ ...f, validityDays: parseInt(e.target.value) || 30 }))}
                      className="rounded-xl h-11 border-slate-200" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-semibold text-slate-700 mb-1.5 block">الترتيب</Label>
                    <Input type="number" min="0" value={form.sortOrder}
                      onChange={e => setForm(f => ({ ...f, sortOrder: parseInt(e.target.value) || 0 }))}
                      className="rounded-xl h-11 border-slate-200" />
                  </div>
                  <div className="flex items-end pb-1">
                    <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3 border border-slate-200 w-full">
                      <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} />
                      <div>
                        <p className="text-sm font-semibold text-slate-700">{form.isActive ? "خطة نشطة" : "خطة مخفية"}</p>
                        <p className="text-xs text-slate-400">{form.isActive ? "تظهر على الموقع" : "مخفية من العملاء"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Tab: Features ── */}
            {activeTab === "features" && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input value={newFeatureText} onChange={e => setNewFeatureText(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addFeature(); } }}
                    placeholder="اكتب ميزة واضغط Enter..." className="flex-1 rounded-xl h-11 border-slate-200" />
                  <Button variant="outline" onClick={addFeature} className="rounded-xl h-11 px-4 border-slate-200">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                {form.features.length === 0 ? (
                  <div className="text-center py-10 rounded-2xl border-2 border-dashed border-slate-100 bg-slate-50/50">
                    <Star className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">لا توجد مميزات بعد</p>
                    <p className="text-xs text-slate-300 mt-1">أضف مميزات لهذه الخطة</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {form.features.map((f, i) => (
                      <div key={i} className={cn(
                        "flex items-center gap-3 rounded-xl px-4 py-3 border transition-all",
                        f.included ? "bg-emerald-50/50 border-emerald-100" : "bg-slate-50 border-slate-100 opacity-60"
                      )}>
                        <button onClick={() => toggleFeature(i)} className="shrink-0 transition-transform hover:scale-110">
                          {f.included
                            ? <CheckCircle className="w-5 h-5 text-emerald-500" />
                            : <XCircle className="w-5 h-5 text-slate-300" />}
                        </button>
                        <span className={cn("flex-1 text-sm", !f.included && "line-through text-slate-400")}>{f.text}</span>
                        <button onClick={() => removeFeature(i)} className="text-slate-300 hover:text-red-400 transition-colors shrink-0">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Tab: Permissions ── */}
            {activeTab === "permissions" && (
              <div className="space-y-5">

                {/* General permissions */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-4 h-4 text-[#19A7CE]" />
                    <p className="text-sm font-bold text-[#0B2447]">صلاحيات عامة</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {ALL_PERMISSIONS.map(perm => {
                      const PermIcon = perm.icon;
                      const isSelected = form.permissions?.includes(perm.key);
                      return (
                        <button key={perm.key} onClick={() => togglePermission(perm.key)}
                          className={cn(
                            "flex items-center gap-3 p-3.5 rounded-2xl border-2 text-right transition-all duration-150",
                            isSelected
                              ? "border-[#19A7CE] bg-[#19A7CE]/8 shadow-sm shadow-[#19A7CE]/10"
                              : "border-slate-100 bg-slate-50/50 hover:border-slate-200 hover:bg-slate-50"
                          )}>
                          <div className={cn(
                            "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all",
                            isSelected ? "bg-[#19A7CE] shadow-md shadow-[#19A7CE]/20" : "bg-white border border-slate-100"
                          )}>
                            <PermIcon className={cn("w-4 h-4", isSelected ? "text-white" : "text-slate-400")} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={cn("text-xs font-semibold leading-tight", isSelected ? "text-[#0B2447]" : "text-slate-600")}>
                              {perm.label}
                            </p>
                          </div>
                          {isSelected && <CheckCircle className="w-4 h-4 text-[#19A7CE] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-slate-200" />

                {/* Specific courses access */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-[#F5A623]" />
                      <p className="text-sm font-bold text-[#0B2447]">كورسات محددة</p>
                    </div>
                    {(form.allowedCourseIds ?? []).length > 0 && (
                      <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                        {form.allowedCourseIds?.length} كورس مختار
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mb-3">
                    اختر الكورسات التي يحق لأصحاب هذه الباقة الوصول إليها. إذا لم تختر أي كورس، تسري الصلاحيات العامة أعلاه فقط.
                  </p>

                  {/* Search */}
                  <div className="relative mb-3">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      value={courseSearch}
                      onChange={e => setCourseSearch(e.target.value)}
                      placeholder="بحث عن كورس..."
                      className="w-full pr-9 pl-3 py-2.5 text-sm border border-slate-200 rounded-xl outline-none focus:border-[#19A7CE] bg-slate-50"
                    />
                  </div>

                  {/* Course list */}
                  <div className="max-h-52 overflow-y-auto space-y-1.5 border border-slate-100 rounded-2xl p-2 bg-slate-50/50">
                    {allCourses.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">لا توجد كورسات منشورة بعد</p>
                    ) : allCourses
                      .filter(c => c.title.toLowerCase().includes(courseSearch.toLowerCase()))
                      .map(course => {
                        const isSel = (form.allowedCourseIds ?? []).includes(course.id);
                        return (
                          <button key={course.id} onClick={() => toggleCourse(course.id)}
                            className={cn(
                              "w-full flex items-center gap-3 p-2.5 rounded-xl border text-right transition-all",
                              isSel
                                ? "border-[#F5A623] bg-amber-50/80 shadow-sm"
                                : "border-transparent hover:border-slate-200 hover:bg-white"
                            )}>
                            <div className={cn(
                              "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                              isSel ? "bg-[#F5A623]" : "bg-slate-200"
                            )}>
                              <GraduationCap className={cn("w-3.5 h-3.5", isSel ? "text-white" : "text-slate-500")} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={cn("text-xs font-semibold truncate", isSel ? "text-[#0B2447]" : "text-slate-600")}>
                                {course.title}
                              </p>
                              {course.level && (
                                <p className="text-[10px] text-slate-400">{course.level}</p>
                              )}
                            </div>
                            {isSel && <CheckCircle className="w-4 h-4 text-[#F5A623] shrink-0" />}
                          </button>
                        );
                      })
                    }
                  </div>
                </div>

                {/* Summary */}
                {((form.permissions ?? []).length > 0 || (form.allowedCourseIds ?? []).length > 0) && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5 flex items-center gap-3">
                    <Unlock className="w-5 h-5 text-emerald-500 shrink-0" />
                    <p className="text-sm text-emerald-700 font-medium">
                      {(form.permissions ?? []).length} صلاحية عامة
                      {(form.allowedCourseIds ?? []).length > 0 && ` · ${form.allowedCourseIds?.length} كورس محدد`}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="px-7 py-4 border-t border-slate-100 gap-2 flex items-center">
            <Button variant="outline" className="rounded-xl flex-1" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button onClick={handleSave} disabled={saveMutation.isPending || !form.name}
              className="rounded-xl flex-[2] h-11 font-bold"
              style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
              {saveMutation.isPending ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> جاري الحفظ...</span>
              ) : editingPkg ? "حفظ التعديلات" : "إضافة الخطة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
