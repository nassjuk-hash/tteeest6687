import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Crown, CheckCircle, Lock, Eye, EyeOff, ArrowRight, ArrowLeft,
  Shield, Banknote, Copy, Loader2, Sparkles, User, Mail, Phone,
  CheckCircle2, GraduationCap, Award, Star, Check, AlertCircle,
  Building, CreditCard, Clock, ChevronRight, Upload, FileCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";

/* ── Types ─────────────────────────────────────────────────── */
interface PackageData {
  id: number;
  name: string;
  price: number;
  originalPrice: number | null;
  sessions: number;
  sessionDuration: string;
  validityDays: number;
  description: string | null;
  features: { text: string; included: boolean }[];
}

/* ── Schemas ────────────────────────────────────────────────── */
const loginSchema = z.object({
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});
const registerSchema = z.object({
  name: z.string().min(2, "الاسم مطلوب"),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  phone: z.string().optional(),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

const STEPS = [
  { id: "auth", label: "تسجيل الدخول", icon: User },
  { id: "review", label: "مراجعة الطلب", icon: CheckCircle },
  { id: "success", label: "تأكيد الاشتراك", icon: Award },
];

/* ── Step Indicator ─────────────────────────────────────────── */
function StepIndicator({ current }: { current: string }) {
  const idx = STEPS.findIndex(s => s.id === current);
  return (
    <div className="flex items-center justify-center gap-0" dir="ltr">
      {STEPS.map((step, i) => {
        const Icon = step.icon;
        const done = i < idx;
        const active = i === idx;
        return (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border-2 transition-all ${
                  done ? "bg-[#19A7CE] border-[#19A7CE] text-white" :
                  active ? "bg-[#0B2447] border-[#0B2447] text-white shadow-lg shadow-[#0B2447]/25" :
                  "bg-white/20 border-white/30 text-white/50"
                }`}
              >
                {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
              </div>
              <span className={`text-[10px] font-bold hidden sm:block mt-1 ${
                active ? "text-white" : done ? "text-[#19A7CE]" : "text-white/40"
              }`}>{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`w-16 sm:w-24 h-0.5 mx-2 rounded transition-all ${done ? "bg-[#19A7CE]" : "bg-white/20"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Package Summary Card ───────────────────────────────────── */
function PackageSummary({ pkg }: { pkg: PackageData }) {
  const { currencySymbol } = usePlatformSettings();
  const discount = pkg.originalPrice && pkg.originalPrice > pkg.price
    ? Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)
    : null;

  return (
    <div className="bg-gradient-to-br from-[#0B2447] to-[#0d3057] rounded-2xl p-6 text-white relative overflow-hidden">
      <div className="absolute -top-6 -left-6 w-20 h-20 rounded-full bg-white/5" />
      <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-[#19A7CE]/10" />

      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <Crown className="w-5 h-5 text-[#F5A623]" />
          <span className="text-white/60 text-sm font-bold">الباقة المختارة</span>
        </div>
        <h3 className="text-xl font-black mb-1">{pkg.name}</h3>
        {pkg.description && <p className="text-white/50 text-xs mb-4">{pkg.description}</p>}

        <div className="flex items-end gap-1 mb-3">
          {pkg.originalPrice && (
            <span className="text-white/30 text-sm line-through ml-1">{pkg.originalPrice.toLocaleString("ar-SA")}</span>
          )}
          <span className="text-4xl font-black">{pkg.price.toLocaleString("ar-SA")}</span>
          <span className="text-white/50 text-sm mb-1">{currencySymbol}</span>
          {discount && (
            <span className="mr-2 text-[10px] bg-[#F5A623] text-white font-black px-2 py-0.5 rounded-full mb-1">وفّر {discount}٪</span>
          )}
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-white/50 mb-4">
          {pkg.sessions > 0 && (
            <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-[#19A7CE]" />
              {pkg.sessions} جلسات
            </span>
          )}
          {pkg.validityDays > 0 && (
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-[#19A7CE]" />
              {pkg.validityDays} يوم
            </span>
          )}
        </div>

        {pkg.features.filter(f => f.included).slice(0, 4).map((f, i) => (
          <div key={i} className="flex items-center gap-2 text-xs text-white/60 mb-1.5">
            <CheckCircle2 className="w-3 h-3 text-[#19A7CE] flex-shrink-0" />
            {f.text}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Checkout Page
══════════════════════════════════════════════════════════════ */
export default function PackageCheckoutPage() {
  const params = useParams<{ id: string }>();
  const packageId = params?.id ? parseInt(params.id) : null;
  const [, setLocation] = useLocation();
  const { student, isAuthenticated, login, token } = useAuth();
  const { currencySymbol } = usePlatformSettings();
  const { toast } = useToast();

  const [pkg, setPkg] = useState<PackageData | null>(null);
  const [pkgLoading, setPkgLoading] = useState(true);
  const [step, setStep] = useState<"auth" | "review" | "success">(isAuthenticated ? "review" : "auth");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [showPass, setShowPass] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [subscriptionResult, setSubscriptionResult] = useState<any>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptUploaded, setReceiptUploaded] = useState(false);
  const [activeSubscription, setActiveSubscription] = useState<any>(null);
  const [isUpgrade, setIsUpgrade] = useState(false);
  const [priceDifference, setPriceDifference] = useState<number | null>(null);

  /* ── Fetch package ── */
  useEffect(() => {
    if (!packageId) return;
    fetch("/api/public/packages")
      .then(r => r.json())
      .then((data: PackageData[]) => {
        const found = Array.isArray(data) ? data.find((p: PackageData) => p.id === packageId) : null;
        setPkg(found ?? null);
        setPkgLoading(false);
      })
      .catch(() => setPkgLoading(false));
  }, [packageId]);

  /* ── Skip auth step if already logged in ── */
  useEffect(() => {
    if (isAuthenticated && step === "auth") setStep("review");
  }, [isAuthenticated]);

  /* ── Detect upgrade when entering review step ── */
  useEffect(() => {
    if (step !== "review" || !token || !pkg) return;
    fetch("/api/auth/student/my-packages", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then((data: any[]) => {
        if (!Array.isArray(data)) return;
        const active = data.find(d => d.isActive && d.packageId !== pkg.id);
        if (!active) return;
        const activePkg = active.packageDetails;
        if (!activePkg) return;
        const diff = pkg.price - activePkg.price;
        if (diff > 0) {
          setActiveSubscription(active);
          setIsUpgrade(true);
          setPriceDifference(diff);
        }
      })
      .catch(() => {});
  }, [step, token, pkg]);

  /* ── Login form ── */
  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });
  const regForm = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const handleLogin = async (data: LoginForm) => {
    setAuthLoading(true);
    try {
      const r = await fetch("/api/auth/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const res = await r.json();
      if (!r.ok) throw new Error(res.error ?? "فشل تسجيل الدخول");
      login(res.student, res.token);
      setStep("review");
    } catch (e: any) {
      toast({ title: "خطأ", description: e.message, variant: "destructive" });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (data: RegisterForm) => {
    setAuthLoading(true);
    try {
      const r = await fetch("/api/auth/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const res = await r.json();
      if (!r.ok) throw new Error(res.error ?? "فشل إنشاء الحساب");
      login(res.student, res.token);
      setStep("review");
    } catch (e: any) {
      toast({ title: "خطأ", description: e.message, variant: "destructive" });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!token || !packageId) return;
    setSubmitting(true);
    try {
      const endpoint = isUpgrade
        ? "/api/auth/student/request-upgrade"
        : "/api/auth/student/purchase-package";
      const body = isUpgrade
        ? { newPackageId: packageId }
        : { packageId };
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const res = await r.json();
      if (!r.ok) throw new Error(res.error ?? "فشل الاشتراك");
      setSubscriptionResult(res);
      setStep("success");
    } catch (e: any) {
      toast({ title: "خطأ", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  /* ── Bank account info (static for now) ── */
  const BANK_INFO = {
    bankName: "البنك العربي — Kuwait",
    accountName: "مركز غرب آسيا للمسؤولية الطبية",
    accountNumber: "KW74ARAB0000000000007153291301",
    swift: "ARABKWKW",
  };

  if (pkgLoading) {
    return (
      <div className="min-h-screen bg-[#F0F4FA] flex items-center justify-center" dir="rtl">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#19A7CE]" />
          <p className="text-slate-400">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="min-h-screen bg-[#F0F4FA] flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <p className="text-slate-600 font-bold">الباقة غير موجودة</p>
          <button onClick={() => setLocation("/packages")} className="mt-4 text-[#19A7CE] text-sm hover:underline flex items-center gap-1 mx-auto">
            <ArrowRight className="w-4 h-4" /> العودة للباقات
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F4FA]" dir="rtl">
      <Navbar />

      {/* Header */}
      <div style={{ background: "linear-gradient(155deg,#040c1e,#0B2447)" }} className="py-10 px-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="relative max-w-3xl mx-auto">
          <button
            onClick={() => setLocation("/packages")}
            className="flex items-center gap-2 text-white/40 text-sm mb-6 hover:text-white/70 transition-colors"
          >
            <ArrowRight className="w-4 h-4" /> العودة للباقات
          </button>
          <h1 className="text-2xl font-black text-white mb-6 text-center">إتمام الاشتراك</h1>
          <StepIndicator current={step} />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── LEFT: Main content ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* ══ STEP: AUTH ══ */}
            {step === "auth" && (
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                {/* Tabs */}
                <div className="flex border-b border-slate-100">
                  {(["login", "register"] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setAuthMode(mode)}
                      className={`flex-1 py-4 font-bold text-sm transition-all ${
                        authMode === mode
                          ? "text-[#0B2447] border-b-2 border-[#0B2447]"
                          : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      {mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}
                    </button>
                  ))}
                </div>

                <div className="p-8">
                  {authMode === "login" ? (
                    <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-5">
                      <div>
                        <Label className="text-slate-700 font-bold text-sm mb-1.5 block">البريد الإلكتروني</Label>
                        <div className="relative">
                          <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input {...loginForm.register("email")} type="email" placeholder="doctor@hospital.com" className="pr-10 h-12 rounded-xl border-slate-200 text-right focus:border-[#0B2447] focus:ring-[#0B2447]/10" />
                        </div>
                        {loginForm.formState.errors.email && <p className="text-red-500 text-xs mt-1">{loginForm.formState.errors.email.message}</p>}
                      </div>

                      <div>
                        <Label className="text-slate-700 font-bold text-sm mb-1.5 block">كلمة المرور</Label>
                        <div className="relative">
                          <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input {...loginForm.register("password")} type={showPass ? "text" : "password"} placeholder="••••••••" className="pr-10 pl-10 h-12 rounded-xl border-slate-200 text-right focus:border-[#0B2447]" />
                          <button type="button" onClick={() => setShowPass(v => !v)} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {loginForm.formState.errors.password && <p className="text-red-500 text-xs mt-1">{loginForm.formState.errors.password.message}</p>}
                      </div>

                      <Button
                        type="submit"
                        disabled={authLoading}
                        className="w-full h-12 rounded-xl font-black text-base"
                        style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
                      >
                        {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                          <><ArrowLeft className="w-4 h-4 ml-1" />تسجيل الدخول والمتابعة</>
                        )}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={regForm.handleSubmit(handleRegister)} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-700 font-bold text-sm mb-1.5 block">الاسم الكامل</Label>
                          <div className="relative">
                            <User className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input {...regForm.register("name")} placeholder="د. محمد أحمد" className="pr-10 h-11 rounded-xl border-slate-200 text-right" />
                          </div>
                          {regForm.formState.errors.name && <p className="text-red-500 text-xs mt-1">{regForm.formState.errors.name.message}</p>}
                        </div>
                        <div>
                          <Label className="text-slate-700 font-bold text-sm mb-1.5 block">رقم الهاتف</Label>
                          <div className="relative">
                            <Phone className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input {...regForm.register("phone")} placeholder="+965 XXXX XXXX" className="pr-10 h-11 rounded-xl border-slate-200 text-right" />
                          </div>
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-700 font-bold text-sm mb-1.5 block">البريد الإلكتروني</Label>
                        <div className="relative">
                          <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input {...regForm.register("email")} type="email" placeholder="doctor@hospital.com" className="pr-10 h-11 rounded-xl border-slate-200 text-right" />
                        </div>
                        {regForm.formState.errors.email && <p className="text-red-500 text-xs mt-1">{regForm.formState.errors.email.message}</p>}
                      </div>
                      <div>
                        <Label className="text-slate-700 font-bold text-sm mb-1.5 block">كلمة المرور</Label>
                        <div className="relative">
                          <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input {...regForm.register("password")} type={showPass ? "text" : "password"} placeholder="••••••••" className="pr-10 pl-10 h-11 rounded-xl border-slate-200 text-right" />
                          <button type="button" onClick={() => setShowPass(v => !v)} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {regForm.formState.errors.password && <p className="text-red-500 text-xs mt-1">{regForm.formState.errors.password.message}</p>}
                      </div>

                      <Button
                        type="submit"
                        disabled={authLoading}
                        className="w-full h-12 rounded-xl font-black text-base"
                        style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
                      >
                        {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                          <><ArrowLeft className="w-4 h-4 ml-1" />إنشاء حساب والمتابعة</>
                        )}
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ══ STEP: REVIEW ══ */}
            {step === "review" && (
              <div className="space-y-5">
                {/* Logged in as */}
                {student && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    <div>
                      <p className="text-emerald-700 font-bold text-sm">مسجّل الدخول بنجاح</p>
                      <p className="text-emerald-600 text-xs">{student.name} — {student.email}</p>
                    </div>
                  </div>
                )}

                {/* Upgrade Banner */}
                {isUpgrade && priceDifference !== null && activeSubscription && (
                  <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 text-right">
                    <div className="flex items-center gap-2 mb-2">
                      <Crown className="w-5 h-5 text-amber-600" />
                      <span className="font-black text-amber-800 text-sm">ترقية العضوية</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm flex-wrap">
                      <span className="px-2 py-1 rounded-full bg-slate-200 text-slate-600 text-xs font-bold">{activeSubscription.packageName}</span>
                      <ArrowLeft className="w-4 h-4 text-amber-600 rotate-180" />
                      <span className="px-2 py-1 rounded-full bg-amber-200 text-amber-800 text-xs font-black">{pkg.name}</span>
                    </div>
                    <p className="text-amber-700 text-xs mt-2">
                      تاريخ انتهاء عضويتك الحالية يبقى دون تغيير — تدفع الفرق فقط
                    </p>
                    {activeSubscription.expiresAt && (
                      <p className="text-amber-600 text-xs mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        ينتهي في: {new Date(activeSubscription.expiresAt).toLocaleDateString("ar-SA")}
                      </p>
                    )}
                  </div>
                )}

                {/* Order summary */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100">
                    <h3 className="font-black text-[#0B2447] flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-[#19A7CE]" />
                      {isUpgrade ? "مراجعة طلب الترقية" : "مراجعة طلب الاشتراك"}
                    </h3>
                  </div>

                  <div className="p-6">
                    <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                      <span className="text-slate-500 text-sm">الباقة</span>
                      <span className="font-black text-[#0B2447]">{pkg.name}</span>
                    </div>
                    {isUpgrade && activeSubscription && (
                      <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                        <span className="text-slate-500 text-sm">الترقية من</span>
                        <span className="font-bold text-slate-500">{activeSubscription.packageName}</span>
                      </div>
                    )}
                    {pkg.sessions > 0 && (
                      <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                        <span className="text-slate-500 text-sm">عدد الجلسات</span>
                        <span className="font-bold text-[#0B2447]">{pkg.sessions} جلسة</span>
                      </div>
                    )}
                    {!isUpgrade && pkg.validityDays > 0 && (
                      <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                        <span className="text-slate-500 text-sm">مدة الصلاحية</span>
                        <span className="font-bold text-[#0B2447]">{pkg.validityDays} يوم</span>
                      </div>
                    )}
                    {isUpgrade && activeSubscription?.expiresAt && (
                      <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                        <span className="text-slate-500 text-sm">تاريخ الانتهاء</span>
                        <span className="font-bold text-[#0B2447]">{new Date(activeSubscription.expiresAt).toLocaleDateString("ar-SA")} (دون تغيير)</span>
                      </div>
                    )}
                    {isUpgrade && (
                      <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                        <span className="text-slate-500 text-sm">سعر الباقة الكاملة</span>
                        <span className="text-slate-400 line-through text-sm">{pkg.price.toLocaleString("ar-SA")} {currencySymbol}</span>
                      </div>
                    )}
                    {!isUpgrade && pkg.originalPrice && (
                      <div className="flex items-center justify-between py-3 border-b border-dashed border-slate-100">
                        <span className="text-slate-500 text-sm">السعر الأصلي</span>
                        <span className="text-slate-400 text-sm line-through">{pkg.originalPrice.toLocaleString("ar-SA")} {currencySymbol}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-4 mt-1">
                      <span className="font-black text-[#0B2447] text-base">
                        {isUpgrade ? "فرق الترقية المطلوب" : "الإجمالي"}
                      </span>
                      <span className="text-2xl font-black text-[#0B2447]">
                        {(isUpgrade && priceDifference !== null ? priceDifference : pkg.price).toLocaleString("ar-SA")} <span className="text-base text-slate-400">{currencySymbol}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Payment method: bank transfer */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100">
                    <h3 className="font-black text-[#0B2447] flex items-center gap-2">
                      <Banknote className="w-5 h-5 text-[#19A7CE]" /> طريقة الدفع — تحويل بنكي
                    </h3>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="bg-gradient-to-br from-[#0B2447]/5 to-[#19A7CE]/5 rounded-2xl p-5 border border-[#0B2447]/10">
                      <div className="flex items-center gap-2 mb-4">
                        <Building className="w-4 h-4 text-[#0B2447]" />
                        <span className="font-black text-[#0B2447] text-sm">{BANK_INFO.bankName}</span>
                      </div>
                      {[
                        { label: "اسم الحساب", value: BANK_INFO.accountName, field: "name" },
                        { label: "رقم الحساب / IBAN", value: BANK_INFO.accountNumber, field: "iban" },
                        { label: "رمز SWIFT", value: BANK_INFO.swift, field: "swift" },
                      ].map(({ label, value, field }) => (
                        <div key={field} className="flex items-center justify-between py-2.5 border-b border-[#0B2447]/8 last:border-0">
                          <span className="text-slate-500 text-xs">{label}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0B2447] text-xs sm:text-sm">{value}</span>
                            <button
                              onClick={() => copyText(value, field)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                              style={{ background: copiedField === field ? "rgba(5,150,105,0.1)" : "rgba(25,167,206,0.1)" }}
                            >
                              {copiedField === field
                                ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                : <Copy className="w-3.5 h-3.5 text-[#19A7CE]" />}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
                      <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-amber-700 font-bold text-sm mb-1">تعليمات الدفع</p>
                        <ul className="text-amber-600 text-xs space-y-1 leading-relaxed">
                          <li>• قم بالتحويل البنكي بالمبلغ المحدد أعلاه</li>
                          <li>• احتفظ بإيصال التحويل</li>
                          <li>• سيتم تفعيل العضوية خلال 24 ساعة عمل بعد التحقق</li>
                          <li>• للاستفسار: support@wacml.com</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Guarantees */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { icon: Shield, text: "آمن 100٪" },
                    { icon: Lock, text: "مشفّر" },
                    { icon: Star, text: "ضمان 7 أيام" },
                  ].map(({ icon: Icon, text }, i) => (
                    <div key={i} className="bg-white border border-slate-100 rounded-xl p-3 text-center">
                      <Icon className="w-5 h-5 text-[#19A7CE] mx-auto mb-1" />
                      <p className="text-xs text-slate-500 font-medium">{text}</p>
                    </div>
                  ))}
                </div>

                {/* Submit */}
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="w-full h-14 rounded-2xl font-black text-base shadow-xl"
                  style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)", boxShadow: "0 8px 24px rgba(25,167,206,0.3)" }}
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>
                      <Crown className="w-5 h-5 ml-1.5" />
                      {isUpgrade ? "تأكيد طلب الترقية" : "تأكيد الاشتراك وإرسال الطلب"}
                      <ArrowLeft className="w-5 h-5 mr-1.5" />
                    </>
                  )}
                </Button>

                <p className="text-center text-slate-400 text-xs">
                  بالضغط على تأكيد، أنت توافق على شروط الخدمة وسياسة الخصوصية
                </p>
              </div>
            )}

            {/* ══ STEP: SUCCESS ══ */}
            {step === "success" && (
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden text-center">
                {/* Celebration header */}
                <div className="relative py-14 px-8 overflow-hidden"
                  style={{ background: "linear-gradient(155deg,#0B2447,#19A7CE)" }}>
                  <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
                  <div className="relative">
                    <div className="w-20 h-20 rounded-full bg-white/15 border-4 border-white/20 flex items-center justify-center mx-auto mb-4 shadow-xl">
                      <CheckCircle2 className="w-10 h-10 text-white" />
                    </div>
                    <h2 className="text-2xl font-black text-white mb-2">
                      {subscriptionResult?.isUpgrade ? "تم إرسال طلب الترقية بنجاح!" : "تم إرسال طلبك بنجاح!"}
                    </h2>
                    <p className="text-white/60 text-sm">
                      أهلاً {student?.name?.split(" ")[0] ?? ""}،{" "}
                      {subscriptionResult?.isUpgrade
                        ? `طلب ترقيتك إلى "${pkg.name}" قيد المراجعة`
                        : `طلب اشتراكك في "${pkg.name}" قيد المراجعة`}
                    </p>
                  </div>
                </div>

                <div className="p-8 space-y-6">
                  {/* What's next */}
                  <div className="text-right">
                    <h4 className="font-black text-[#0B2447] mb-4 flex items-center gap-2">
                      <ChevronRight className="w-5 h-5 text-[#19A7CE]" /> الخطوات التالية
                    </h4>
                    <div className="space-y-3">
                      {[
                        { step: "1", text: "قم بتحويل المبلغ للحساب البنكي المذكور أعلاه", done: false },
                        { step: "2", text: "ارفع إيصال التحويل مباشرةً من هنا (الخطوة أدناه)", done: false },
                        { step: "3", text: "سيتم التحقق وتفعيل عضويتك خلال 24 ساعة عمل", done: false },
                        { step: "4", text: "ستصلك رسالة بريد إلكتروني بتأكيد تفعيل العضوية", done: false },
                      ].map(({ step, text }) => (
                        <div key={step} className="flex items-start gap-3 text-right">
                          <div className="w-6 h-6 rounded-full bg-[#19A7CE]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-[#19A7CE] text-xs font-black">{step}</span>
                          </div>
                          <p className="text-slate-600 text-sm leading-relaxed">{text}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── Receipt Upload ── */}
                  <div className="border-2 border-dashed rounded-2xl p-5 text-right transition-all"
                    style={{ borderColor: receiptUploaded ? "#10b981" : "#19A7CE40", background: receiptUploaded ? "#f0fdf4" : "#f8faff" }}>
                    {receiptUploaded ? (
                      <div className="flex items-center gap-3">
                        <FileCheck className="w-8 h-8 text-emerald-500 flex-shrink-0" />
                        <div>
                          <p className="font-black text-emerald-700">تم رفع الإيصال بنجاح ✓</p>
                          <p className="text-emerald-600 text-xs mt-0.5">سيراجع فريقنا الإيصال ويفعّل عضويتك قريباً</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 mb-3">
                          <Upload className="w-5 h-5 text-[#19A7CE]" />
                          <p className="font-black text-[#0B2447] text-sm">ارفع إيصال التحويل البنكي</p>
                        </div>
                        <p className="text-slate-400 text-xs mb-4">صورة أو PDF بحجم أقصى 5MB — JPG, PNG, PDF</p>

                        <label className="cursor-pointer block">
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            className="hidden"
                            onChange={e => setReceiptFile(e.target.files?.[0] ?? null)}
                          />
                          <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all w-fit
                            ${receiptFile ? "border-[#19A7CE] bg-[#19A7CE]/5 text-[#0B2447]" : "border-slate-200 text-slate-500 hover:border-[#19A7CE]/50 hover:text-[#0B2447]"}`}>
                            <Upload className="w-4 h-4" />
                            {receiptFile ? receiptFile.name : "اختر الملف"}
                          </div>
                        </label>

                        {receiptFile && (
                          <button
                            onClick={async () => {
                              if (!subscriptionResult?.subscriptionId || !token) return;
                              setReceiptUploading(true);
                              try {
                                const fd = new FormData();
                                fd.append("receipt", receiptFile);
                                const r = await fetch(`/api/auth/student/membership-receipt/${subscriptionResult.subscriptionId}`, {
                                  method: "POST",
                                  headers: { Authorization: `Bearer ${token}` },
                                  body: fd,
                                });
                                const d = await r.json();
                                if (!r.ok) throw new Error(d.error ?? "خطأ في الرفع");
                                setReceiptUploaded(true);
                                toast({ title: "تم رفع الإيصال بنجاح" });
                              } catch (err: any) {
                                toast({ title: err.message, variant: "destructive" });
                              } finally {
                                setReceiptUploading(false);
                              }
                            }}
                            disabled={receiptUploading}
                            className="mt-3 flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-white text-sm disabled:opacity-60 transition-all"
                            style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
                          >
                            {receiptUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                            {receiptUploading ? "جارٍ الرفع..." : "رفع الإيصال"}
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* Bank info reminder */}
                  <div className="bg-[#0B2447]/5 rounded-2xl p-5 text-right">
                    <h5 className="font-black text-[#0B2447] text-sm mb-3">بيانات الحساب البنكي</h5>
                    {[
                      { label: "البنك", value: BANK_INFO.bankName },
                      { label: "اسم الحساب", value: BANK_INFO.accountName },
                      { label: "IBAN", value: BANK_INFO.accountNumber },
                      { label: "المبلغ", value: `${pkg.price.toLocaleString("ar-SA")} ${currencySymbol}` },
                    ].map(({ label, value }, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-[#0B2447]/8 last:border-0">
                        <span className="text-slate-500 text-xs">{label}</span>
                        <span className="text-[#0B2447] font-bold text-xs">{value}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => setLocation("/dashboard/membership")}
                      className="flex-1 py-3.5 rounded-xl font-black text-white text-sm flex items-center justify-center gap-2"
                      style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}
                    >
                      <GraduationCap className="w-4 h-4" />
                      لوحة التحكم
                    </button>
                    <button
                      onClick={() => setLocation("/courses")}
                      className="flex-1 py-3.5 rounded-xl font-bold text-[#0B2447] text-sm border-2 border-[#0B2447]/20 hover:border-[#0B2447]/40 transition-all flex items-center justify-center gap-2"
                    >
                      <Award className="w-4 h-4" />
                      استكشف الدورات
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT: Summary ── */}
          <div className="hidden lg:block">
            <div className="sticky top-6 space-y-4">
              <PackageSummary pkg={pkg} />

              {/* Trust signals */}
              <div className="bg-white rounded-2xl border border-slate-100 p-5 space-y-3">
                <h4 className="font-black text-[#0B2447] text-sm">لماذا WACML؟</h4>
                {[
                  { icon: GraduationCap, text: "أكثر من 500 دورة CME معتمدة" },
                  { icon: Award, text: "شهادات معترف بها دولياً" },
                  { icon: Shield, text: "خصوصية وأمان بياناتك" },
                  { icon: Star, text: "98٪ من الأعضاء يوصون بنا" },
                ].map(({ icon: Icon, text }, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-sm text-slate-500">
                    <Icon className="w-4 h-4 text-[#19A7CE] flex-shrink-0" />
                    {text}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-center gap-2 text-slate-400 text-xs">
                <Lock className="w-3 h-3" />
                محمي بتشفير SSL
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
