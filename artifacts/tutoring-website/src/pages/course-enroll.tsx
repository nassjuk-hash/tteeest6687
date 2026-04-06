import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import {
  CheckCircle, GraduationCap, Lock, Eye, EyeOff, ArrowLeft, ArrowRight,
  BookOpen, Video, Download, Award, ShieldCheck, Clock, Users, Star,
  Loader2, AlertCircle, ChevronRight, PartyPopper, Sparkles, Play,
  CreditCard, Building2, Banknote, CheckCircle2, User, Mail, Phone,
  FileText, Layers, Zap, Package,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";

/* ── Types ─────────────────────────────────────────────────── */
interface Course {
  id: number;
  title: string;
  description?: string;
  price: number;
  thumbnailUrl?: string;
  instructorName?: string;
  totalLessons?: number;
  totalChapters?: number;
  durationHours?: number;
  categoryName?: string;
  type?: string;
  tags?: string[];
  level?: string;
}

/* ── Steps ─────────────────────────────────────────────────── */
const STEP = { AUTH: "auth", REVIEW: "review", SUCCESS: "success" } as const;
type StepType = typeof STEP[keyof typeof STEP];

/* ── Confetti burst ─────────────────────────────────────────── */
function Confetti() {
  const colors = ["#19A7CE", "#F5A623", "#0B2447", "#10b981", "#f43f5e", "#a855f7"];
  const pieces = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    color: colors[i % colors.length],
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 1.5}s`,
    size: `${6 + Math.random() * 8}px`,
    duration: `${2 + Math.random() * 2}s`,
    rotate: `${Math.random() * 360}deg`,
  }));
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute animate-bounce"
          style={{
            left: p.left,
            top: `-${p.size}`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? "50%" : "2px",
            animationDuration: p.duration,
            animationDelay: p.delay,
            transform: `rotate(${p.rotate})`,
            opacity: 0.85,
          }}
        />
      ))}
    </div>
  );
}

/* ── Step Indicator ─────────────────────────────────────────── */
function StepIndicator({ current, isAuthenticated }: { current: StepType; isAuthenticated: boolean }) {
  const steps = isAuthenticated
    ? [{ key: STEP.REVIEW, label: "مراجعة الطلب", icon: FileText }, { key: STEP.SUCCESS, label: "التأكيد", icon: CheckCircle }]
    : [{ key: STEP.AUTH, label: "تسجيل الدخول", icon: User }, { key: STEP.REVIEW, label: "مراجعة الطلب", icon: FileText }, { key: STEP.SUCCESS, label: "التأكيد", icon: CheckCircle }];

  const currentIdx = steps.findIndex((s) => s.key === current);

  return (
    <div className="flex items-center justify-center gap-0 mb-10" dir="ltr">
      {steps.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        const Icon = s.icon;
        return (
          <div key={s.key} className="flex items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 border-2 ${
                  done
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : active
                    ? "border-[#19A7CE] bg-[#19A7CE] text-white shadow-lg shadow-[#19A7CE]/30"
                    : "border-slate-200 bg-white text-slate-400"
                }`}
              >
                {done ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
              </div>
              <span className={`text-xs font-semibold ${active ? "text-[#0B2447]" : done ? "text-emerald-600" : "text-slate-400"}`}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-20 h-0.5 mx-2 mb-6 transition-all ${done ? "bg-emerald-400" : "bg-slate-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── Course Summary Card ────────────────────────────────────── */
function CourseSummaryCard({ course, currencySymbol }: { course: Course; currencySymbol: string }) {
  const isFree = !course.price || course.price === 0;
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden sticky top-24">
      {/* Thumbnail */}
      <div className="relative h-44 bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center">
        {course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-3 opacity-80">
            <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
          </div>
        )}
        {isFree && (
          <div className="absolute top-3 right-3 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full">
            مجاني
          </div>
        )}
      </div>

      <div className="p-5">
        <h3 className="font-bold text-[#0B2447] text-base leading-snug mb-3">{course.title}</h3>

        {/* Price */}
        <div className="flex items-baseline gap-2 mb-4 pb-4 border-b border-slate-100">
          {isFree ? (
            <span className="text-2xl font-black text-emerald-600">مجاناً</span>
          ) : (
            <>
              <span className="text-2xl font-black text-[#0B2447]">
                {course.price.toLocaleString("ar-SA")}
              </span>
              <span className="text-sm font-semibold text-slate-500">{currencySymbol}</span>
            </>
          )}
        </div>

        {/* What's included */}
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">هذا الكورس يشمل</p>
        <ul className="space-y-2">
          {[
            { icon: Video, text: "فيديو عالي الجودة" },
            { icon: Download, text: "ملفات قابلة للتحميل" },
            { icon: Award, text: "شهادة معتمدة" },
            { icon: Clock, text: "وصول مدى الحياة" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2 text-sm text-slate-600">
              <Icon className="w-4 h-4 text-[#19A7CE] flex-shrink-0" />
              {text}
            </li>
          ))}
        </ul>

        {/* Trust badges */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
          {["دفع آمن", "ضمان 30 يوم", "CME معتمد"].map((b) => (
            <span key={b} className="flex items-center gap-1 text-xs text-slate-500 bg-slate-50 rounded-full px-2.5 py-1">
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              {b}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Auth Step ──────────────────────────────────────────────── */
function AuthStep({
  onDone,
}: {
  onDone: (student: { name: string; email: string; id: number }, token: string) => void;
}) {
  const { login } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });

  const update = (k: keyof typeof form, v: string) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "register" && form.password !== form.confirm) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }
    setLoading(true);
    try {
      const url = mode === "login" ? "/api/auth/student/login" : "/api/auth/student/register";
      const body =
        mode === "login"
          ? { email: form.email, password: form.password }
          : { name: form.name, email: form.email, phone: form.phone, password: form.password };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || "حدث خطأ");
      login(data.student || data, data.token || data.accessToken || "");
      onDone(data.student || data, data.token || data.accessToken || "");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
      <div className="text-center mb-8">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#19A7CE]/30">
          <Lock className="w-7 h-7 text-white" />
        </div>
        <h2 className="text-2xl font-black text-[#0B2447] mb-1">
          {mode === "login" ? "أهلاً بعودتك!" : "انضم إلى WACML"}
        </h2>
        <p className="text-slate-500 text-sm">
          {mode === "login" ? "سجّل دخولك لإتمام التسجيل في الكورس" : "أنشئ حسابك وابدأ رحلتك الطبية"}
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => { setMode(m); setError(null); }}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
              mode === m ? "bg-white text-[#0B2447] shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {m === "login" ? "تسجيل الدخول" : "حساب جديد"}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-4 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <div className="relative">
            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="الاسم الكامل"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              required
              className="w-full pr-10 pl-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-right"
            />
          </div>
        )}

        <div className="relative">
          <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="email"
            placeholder="البريد الإلكتروني"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            required
            className="w-full pr-10 pl-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-right"
          />
        </div>

        {mode === "register" && (
          <div className="relative">
            <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="tel"
              placeholder="رقم الجوال (اختياري)"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              className="w-full pr-10 pl-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-right"
            />
          </div>
        )}

        <div className="relative">
          <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type={showPw ? "text" : "password"}
            placeholder="كلمة المرور"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            required
            className="w-full pr-10 pl-10 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-right"
          />
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {mode === "register" && (
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type={showPw ? "text" : "password"}
              placeholder="تأكيد كلمة المرور"
              value={form.confirm}
              onChange={(e) => update("confirm", e.target.value)}
              required
              className="w-full pr-10 pl-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-right"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowLeft className="w-4 h-4" />}
          {loading ? "جاري المعالجة..." : mode === "login" ? "تسجيل الدخول والمتابعة" : "إنشاء الحساب والمتابعة"}
        </button>
      </form>
    </div>
  );
}

/* ── Review Step ────────────────────────────────────────────── */
function ReviewStep({
  course,
  currencySymbol,
  onConfirm,
  confirming,
  error,
}: {
  course: Course;
  currencySymbol: string;
  onConfirm: () => void;
  confirming: boolean;
  error: string | null;
}) {
  const isFree = !course.price || course.price === 0;

  return (
    <div className="space-y-5">
      {/* Order summary header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h2 className="text-xl font-black text-[#0B2447] mb-5 flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#19A7CE]" />
          ملخص طلب التسجيل
        </h2>

        {/* Course row */}
        <div className="flex gap-4 p-4 bg-slate-50 rounded-xl mb-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-7 h-7 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[#0B2447] text-sm leading-snug mb-1">{course.title}</p>
            <div className="flex flex-wrap gap-2 text-xs text-slate-500">
              {course.categoryName && (
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  {course.categoryName}
                </span>
              )}
              {course.totalLessons != null && (
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  {course.totalLessons} درس
                </span>
              )}
              {course.level && (
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  {course.level}
                </span>
              )}
            </div>
          </div>
          <div className="text-left flex-shrink-0">
            {isFree ? (
              <span className="text-emerald-600 font-black text-base">مجاني</span>
            ) : (
              <span className="text-[#0B2447] font-black text-base">
                {course.price.toLocaleString("ar-SA")} {currencySymbol}
              </span>
            )}
          </div>
        </div>

        {/* Totals */}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-slate-500">
            <span className="font-medium">المجموع الفرعي</span>
            <span>
              {isFree ? "مجاني" : `${course.price.toLocaleString("ar-SA")} ${currencySymbol}`}
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span className="font-medium">الضريبة</span>
            <span>{isFree ? "-" : "0.00"}</span>
          </div>
          <div className="border-t border-slate-100 pt-2 flex justify-between font-black text-[#0B2447] text-base">
            <span>الإجمالي</span>
            <span>
              {isFree ? (
                <span className="text-emerald-600">مجاناً</span>
              ) : (
                `${course.price.toLocaleString("ar-SA")} ${currencySymbol}`
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Payment method (if paid) */}
      {!isFree && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h3 className="font-bold text-[#0B2447] mb-4 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#19A7CE]" />
            طريقة الدفع
          </h3>
          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-[#19A7CE] bg-[#19A7CE]/5 cursor-pointer">
              <div className="w-8 h-8 rounded-full bg-[#19A7CE] flex items-center justify-center">
                <Banknote className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-bold text-[#0B2447] text-sm">تحويل بنكي</p>
                <p className="text-xs text-slate-500">سيتم إرسال تفاصيل الحساب بعد التأكيد</p>
              </div>
              <div className="mr-auto">
                <div className="w-5 h-5 rounded-full border-2 border-[#19A7CE] flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#19A7CE]" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-slate-200 bg-slate-50 cursor-pointer opacity-60">
              <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="font-bold text-slate-500 text-sm">بطاقة ائتمانية</p>
                <p className="text-xs text-slate-400">قريباً</p>
              </div>
              <span className="mr-auto text-xs bg-slate-200 text-slate-500 rounded-full px-2 py-0.5 font-medium">قريباً</span>
            </div>
          </div>
        </div>
      )}

      {/* Guarantees */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100 p-5">
        <p className="font-bold text-emerald-800 text-sm mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          ضمانات WACML
        </p>
        <ul className="space-y-2">
          {["ضمان استرداد الأموال خلال 30 يوم", "شهادة معتمدة من WACML", "وصول مدى الحياة للمحتوى", "دعم فني متاح 24/7"].map((g) => (
            <li key={g} className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
              {g}
            </li>
          ))}
        </ul>
      </div>

      {error === "__requires_package__" ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-800 text-sm mb-1">هذا الكورس يحتاج اشتراك</p>
              <p className="text-xs text-amber-700 mb-3">
                ليس لديك باقة نشطة تتضمن الوصول لهذا الكورس. اشترك في إحدى الباقات لفتح الوصول.
              </p>
              <a href="/packages"
                className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-600 text-white px-3 py-1.5 rounded-lg hover:bg-amber-700 transition-colors">
                <Package className="w-3.5 h-3.5" />
                عرض الباقات المتاحة
              </a>
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-red-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          {error}
        </div>
      ) : null}

      {/* CTA */}
      <button
        onClick={onConfirm}
        disabled={confirming}
        className="w-full py-4 rounded-2xl font-black text-white text-base flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-60 shadow-xl shadow-[#19A7CE]/25"
        style={{ background: "linear-gradient(135deg, #0B2447 0%, #19A7CE 100%)" }}
      >
        {confirming ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <ShieldCheck className="w-5 h-5" />
        )}
        {confirming
          ? "جاري التسجيل..."
          : isFree
          ? "تأكيد التسجيل المجاني"
          : "تأكيد الطلب وإتمام التسجيل"}
        {!confirming && <ArrowLeft className="w-4 h-4" />}
      </button>

      <p className="text-center text-xs text-slate-400">
        بالضغط على "تأكيد التسجيل" فأنت توافق على{" "}
        <span className="text-[#19A7CE] cursor-pointer hover:underline">شروط الاستخدام</span>
        {" "}و{" "}
        <span className="text-[#19A7CE] cursor-pointer hover:underline">سياسة الخصوصية</span>
      </p>
    </div>
  );
}

/* ── Success Step ───────────────────────────────────────────── */
function SuccessStep({ course, onGoToCourse }: { course: Course; onGoToCourse: () => void }) {
  return (
    <div className="text-center">
      <Confetti />

      <div className="relative inline-flex mb-8">
        <div className="w-28 h-28 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-2xl shadow-emerald-500/40 animate-pulse">
          <CheckCircle className="w-14 h-14 text-white" />
        </div>
        <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-[#F5A623] flex items-center justify-center animate-bounce shadow-lg">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div className="absolute -bottom-2 -left-2 w-8 h-8 rounded-full bg-[#19A7CE] flex items-center justify-center animate-bounce shadow-lg" style={{ animationDelay: "0.3s" }}>
          <Star className="w-4 h-4 text-white fill-white" />
        </div>
      </div>

      <h2 className="text-3xl font-black text-[#0B2447] mb-2">تم التسجيل بنجاح! 🎉</h2>
      <p className="text-slate-500 text-base mb-8 leading-relaxed max-w-sm mx-auto">
        مبروك! أنت الآن مسجّل في كورس{" "}
        <span className="font-bold text-[#0B2447]">{course.title}</span>.
        <br />
        ابدأ رحلتك التعليمية الآن.
      </p>

      {/* Course card */}
      <div className="bg-gradient-to-br from-[#0B2447] to-[#19A7CE] rounded-2xl p-6 mb-8 text-white text-right">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-black text-base leading-snug">{course.title}</p>
            {course.categoryName && <p className="text-white/60 text-xs mt-0.5">{course.categoryName}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          {course.totalLessons != null && (
            <span className="flex items-center gap-1.5 bg-white/10 rounded-full px-3 py-1">
              <BookOpen className="w-3.5 h-3.5" /> {course.totalLessons} درس
            </span>
          )}
          {course.totalChapters != null && (
            <span className="flex items-center gap-1.5 bg-white/10 rounded-full px-3 py-1">
              <Layers className="w-3.5 h-3.5" /> {course.totalChapters} فصل
            </span>
          )}
          <span className="flex items-center gap-1.5 bg-white/10 rounded-full px-3 py-1">
            <Award className="w-3.5 h-3.5" /> شهادة معتمدة
          </span>
        </div>
      </div>

      {/* Next steps */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-8 text-right">
        <p className="font-bold text-[#0B2447] mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#F5A623]" />
          الخطوات التالية
        </p>
        <ul className="space-y-3">
          {[
            { icon: Play, text: "ابدأ بمشاهدة أول درس مباشرة" },
            { icon: Download, text: "حمّل المواد التعليمية المرفقة" },
            { icon: Users, text: "انضم لمجتمع الطلاب المتميزين" },
            { icon: Award, text: "أكمل الكورس واحصل على شهادتك" },
          ].map(({ icon: Icon, text }, i) => (
            <li key={i} className="flex items-center gap-3 text-sm text-slate-600">
              <div className="w-7 h-7 rounded-full bg-[#0B2447]/5 flex items-center justify-center flex-shrink-0">
                <Icon className="w-3.5 h-3.5 text-[#0B2447]" />
              </div>
              {text}
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={onGoToCourse}
        className="w-full py-4 rounded-2xl font-black text-white text-base flex items-center justify-center gap-3 shadow-xl shadow-[#19A7CE]/25 active:scale-95 transition-all mb-3"
        style={{ background: "linear-gradient(135deg, #0B2447 0%, #19A7CE 100%)" }}
      >
        <Play className="w-5 h-5" />
        ابدأ التعلم الآن
        <ArrowLeft className="w-4 h-4" />
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════════════════════ */
export default function CourseEnrollPage() {
  const [, params] = useRoute("/courses/:id/enroll");
  const [, setLocation] = useLocation();
  const courseId = parseInt(params?.id ?? "", 10);

  const { student, token, isAuthenticated, login } = useAuth();
  const { currencySymbol } = usePlatformSettings();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<StepType>(isAuthenticated ? STEP.REVIEW : STEP.AUTH);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  /* Load course */
  useEffect(() => {
    if (isNaN(courseId)) return;
    fetch(`/api/courses/${courseId}`)
      .then((r) => r.json())
      .then((data) => setCourse(data))
      .finally(() => setLoading(false));
  }, [courseId]);

  /* Check if already enrolled */
  useEffect(() => {
    if (!isAuthenticated || !token || isNaN(courseId)) return;
    fetch(`/api/auth/student/enrollment-status/${courseId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.enrolled) setStep(STEP.SUCCESS);
      });
  }, [isAuthenticated, token, courseId]);

  /* When auth changes, advance step */
  useEffect(() => {
    if (isAuthenticated && step === STEP.AUTH) setStep(STEP.REVIEW);
  }, [isAuthenticated]);

  const handleAuthDone = (s: any, t: string) => {
    login(s, t);
    setStep(STEP.REVIEW);
  };

  const handleConfirm = async () => {
    setConfirmError(null);
    setConfirming(true);
    try {
      const res = await fetch("/api/auth/student/enroll-course", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json();
      if (res.status === 403 && data.requiresPackage) {
        setConfirmError("__requires_package__");
        return;
      }
      if (!res.ok) throw new Error(data.error || data.message || "حدث خطأ");
      setStep(STEP.SUCCESS);
    } catch (err: any) {
      if (err.message !== "__requires_package__") setConfirmError(err.message);
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F8FAFC" }}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#19A7CE]" />
          <p className="text-slate-500 font-medium">جاري تحميل الكورس...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F8FAFC" }}>
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-700 mb-2">الكورس غير موجود</h2>
          <button onClick={() => setLocation("/courses")} className="text-[#19A7CE] text-sm hover:underline">
            العودة للكورسات
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg, #F0F4F8 0%, #F8FAFC 100%)" }}>
      {/* Top bar */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setLocation(`/courses/${courseId}`)}
            className="flex items-center gap-2 text-slate-500 hover:text-[#0B2447] text-sm font-medium transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
            العودة للكورس
          </button>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <span className="font-black text-[#0B2447] text-sm">WACML</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Lock className="w-3 h-3" />
            <span>دفع آمن ومشفّر</span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Page title */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-[#0B2447] mb-1">
            {step === STEP.SUCCESS ? "تم التسجيل بنجاح!" : "إتمام التسجيل في الكورس"}
          </h1>
          {step !== STEP.SUCCESS && (
            <p className="text-slate-500 text-sm">خطوات بسيطة للوصول لمحتوى الكورس</p>
          )}
        </div>

        {/* Steps indicator */}
        {step !== STEP.SUCCESS && (
          <StepIndicator current={step} isAuthenticated={isAuthenticated} />
        )}

        {/* Main layout */}
        <div className={step === STEP.SUCCESS ? "max-w-lg mx-auto" : "grid lg:grid-cols-[1fr_360px] gap-8 items-start"}>
          {/* Left / Main content */}
          <div>
            {step === STEP.AUTH && <AuthStep onDone={handleAuthDone} />}
            {step === STEP.REVIEW && (
              <ReviewStep
                course={course}
                currencySymbol={currencySymbol}
                onConfirm={handleConfirm}
                confirming={confirming}
                error={confirmError}
              />
            )}
            {step === STEP.SUCCESS && (
              <SuccessStep course={course} onGoToCourse={() => setLocation(`/courses/${courseId}`)} />
            )}
          </div>

          {/* Right / Course summary */}
          {step !== STEP.SUCCESS && (
            <div>
              <CourseSummaryCard course={course} currencySymbol={currencySymbol} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
