import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, Mail, Lock, LogIn, Phone, ShieldCheck, GraduationCap, FileText } from "lucide-react";
import { useLoginStudent } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const NAVY = "#0B2447";
const TEAL = "#19A7CE";
const GOLD = "#F5A623";

type LoginTab = "email" | "phone";

const FEATURES = [
  { icon: ShieldCheck,   text: "إدارة مخاطر المسؤولية الطبية" },
  { icon: GraduationCap, text: "دورات CME معتمدة دولياً"       },
  { icon: FileText,      text: "تحليل المطالبات الطبية الذكي" },
];

export default function LoginPage() {
  const [tab, setTab]                   = useState<LoginTab>("email");
  const [phone, setPhone]               = useState("");
  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [, setLocation]                 = useLocation();
  const { login }                       = useAuth();
  const { toast }                       = useToast();

  const { mutateAsync: loginStudent, isPending } = useLoginStudent();

  const getIdentifier = () => {
    if (tab === "phone") {
      const digits = phone.replace(/\D/g, "");
      return `+962${digits}`;
    }
    return email;
  };

  const isValid = () => {
    if (tab === "phone") return phone.replace(/\D/g, "").length === 9;
    return email.trim().length > 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid() || !password) {
      toast({ title: "خطأ", description: "يرجى إدخال بياناتك كاملة", variant: "destructive" });
      return;
    }
    try {
      const res = await loginStudent({ data: { email: getIdentifier(), password } });
      login(res.student as any, res.token);
      toast({ title: "مرحباً بك!", description: `أهلاً ${res.student.name}` });
      setLocation("/dashboard/bookings");
    } catch {
      toast({ title: "خطأ في تسجيل الدخول", description: "البيانات غير صحيحة، تحقق وحاول مجدداً", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex" dir="rtl">

      {/* ── Left panel: Branding ── */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] relative overflow-hidden text-white p-12"
        style={{ background: `linear-gradient(145deg, ${NAVY} 0%, #0d3060 60%, #091a36 100%)` }}>
        {/* Background patterns */}
        <div className="pointer-events-none absolute -top-20 -right-16 w-80 h-80 rounded-full blur-3xl"
          style={{ background: `${TEAL}22` }} />
        <div className="pointer-events-none absolute -bottom-16 left-8 w-64 h-64 rounded-full blur-3xl"
          style={{ background: `${GOLD}16` }} />
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "28px 28px" }} />

        {/* Logo */}
        <div className="relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-black text-white text-lg"
              style={{ background: `linear-gradient(135deg, ${TEAL}, ${NAVY})`, border: `2px solid ${TEAL}50` }}>
              W
            </div>
            <div>
              <div className="font-black text-xl tracking-tight">WACML</div>
              <div className="text-[10px] text-white/50 leading-none">West Asia Center for Medical Liability</div>
            </div>
          </div>
        </div>

        {/* Hero text */}
        <div className="relative">
          <h1 className="text-3xl font-extrabold leading-tight mb-4">
            منصة المسؤولية
            <span className="block" style={{ color: TEAL }}>الطبية في غرب آسيا</span>
          </h1>
          <p className="text-white/55 text-sm leading-relaxed mb-10 max-w-xs">
            المنصة الإقليمية الأولى لإدارة وتطوير وتحليل المسؤولية الطبية والمهنية للقطاع الصحي.
          </p>

          <div className="space-y-4">
            {FEATURES.map(f => (
              <div key={f.text} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: `${TEAL}22`, border: `1px solid ${TEAL}35` }}>
                  <f.icon className="w-4 h-4" style={{ color: TEAL }} />
                </div>
                <span className="text-sm text-white/75">{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom badges */}
        <div className="relative flex flex-wrap gap-2">
          {["CME معتمد دولياً", "40+ تخصص طبي", "متاح بـ 3 لغات"].map(b => (
            <span key={b} className="px-3 py-1 rounded-full text-[11px] font-semibold border"
              style={{ background: `${TEAL}15`, borderColor: `${TEAL}30`, color: TEAL }}>
              {b}
            </span>
          ))}
        </div>
      </div>

      {/* ── Right panel: Login form ── */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white p-6 py-12">
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white"
            style={{ background: `linear-gradient(135deg, ${TEAL}, ${NAVY})` }}>
            W
          </div>
          <span className="font-black text-lg" style={{ color: NAVY }}>WACML</span>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-extrabold mb-1" style={{ color: NAVY }}>تسجيل الدخول</h2>
            <p className="text-slate-500 text-sm">مرحباً مجدداً! أدخل بياناتك للوصول إلى حسابك</p>
          </div>

          {/* ── Tabs ── */}
          <div className="flex rounded-xl p-1 mb-6 gap-1" style={{ background: "#f1f5f9" }}>
            {[
              { id: "email" as LoginTab, icon: Mail,  label: "البريد الإلكتروني" },
              { id: "phone" as LoginTab, icon: Phone, label: "رقم الهاتف"        },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200",
                  tab === t.id
                    ? "bg-white shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                )}
                style={tab === t.id ? { color: NAVY } : {}}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ── Email ── */}
            {tab === "email" && (
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold text-slate-700">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="example@email.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="pr-10 text-left h-12 rounded-xl border-slate-200 focus-visible:ring-1 text-sm"
                    style={{ "--tw-ring-color": TEAL } as any}
                    dir="ltr"
                    required
                  />
                </div>
              </div>
            )}

            {/* ── Phone (Jordan) ── */}
            {tab === "phone" && (
              <div className="space-y-2">
                <Label className="text-sm font-semibold text-slate-700">رقم الهاتف</Label>
                <div className="flex items-stretch rounded-xl border border-slate-200 overflow-hidden h-12 focus-within:border-[#19A7CE] focus-within:ring-1 focus-within:ring-[#19A7CE]/30 transition-all">
                  <div className="flex items-center gap-1.5 px-3 bg-slate-50 border-l border-slate-200 shrink-0 select-none">
                    <span className="text-xl leading-none">🇯🇴</span>
                    <span className="text-sm font-bold text-slate-700 tracking-wide">+962</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="7X XXX XXXX"
                    value={phone}
                    onChange={e => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
                      let formatted = digits;
                      if (digits.length > 2 && digits.length <= 5) formatted = `${digits.slice(0, 2)} ${digits.slice(2)}`;
                      else if (digits.length > 5) formatted = `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
                      setPhone(formatted);
                    }}
                    className="flex-1 px-4 text-sm text-left outline-none bg-white placeholder:text-slate-300 font-mono tracking-widest"
                    dir="ltr"
                    required
                  />
                  <div className="flex items-center px-3 bg-slate-50 border-r border-slate-200 shrink-0">
                    <span className={cn(
                      "text-xs font-medium tabular-nums transition-colors",
                      phone.replace(/\D/g, "").length === 9 ? "text-emerald-500" : "text-slate-300"
                    )}>
                      {phone.replace(/\D/g, "").length}/9
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <span>مثال:</span>
                  <span className="font-mono text-slate-500" dir="ltr">+962 79 000 0000</span>
                </p>
              </div>
            )}

            {/* ── Password ── */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-semibold text-slate-700">كلمة المرور</Label>
                <span className="text-xs cursor-pointer hover:underline" style={{ color: TEAL }}>نسيت كلمة المرور؟</span>
              </div>
              <div className="relative">
                <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="أدخل كلمة المرور"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="pr-10 pl-10 h-12 rounded-xl border-slate-200 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* ── Submit ── */}
            <button
              type="submit"
              disabled={isPending || !isValid()}
              className="w-full h-12 rounded-xl font-bold text-white text-sm transition-all hover:opacity-90 active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg mt-2"
              style={{
                background: `linear-gradient(135deg, ${TEAL}, ${NAVY})`,
                boxShadow: `0 8px 24px ${TEAL}35`,
              }}
            >
              {isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  جاري تسجيل الدخول...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  تسجيل الدخول
                </>
              )}
            </button>
          </form>

          {/* ── Register link ── */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">
              ليس لديك حساب؟{" "}
              <Link href="/register">
                <span className="font-semibold hover:underline cursor-pointer" style={{ color: TEAL }}>
                  سجل الآن مجاناً
                </span>
              </Link>
            </p>
          </div>

          <p className="text-center text-xs text-slate-400 mt-5">
            بتسجيل دخولك، أنت توافق على{" "}
            <span className="hover:underline cursor-pointer" style={{ color: TEAL }}>شروط الاستخدام</span>
            {" "}و{" "}
            <span className="hover:underline cursor-pointer" style={{ color: TEAL }}>سياسة الخصوصية</span>
          </p>
        </div>
      </div>
    </div>
  );
}
