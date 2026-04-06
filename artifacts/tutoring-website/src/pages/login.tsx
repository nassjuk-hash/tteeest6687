import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, Mail, Lock, LogIn, Phone } from "lucide-react";
import { useLoginStudent } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { cn } from "@/lib/utils";

type LoginTab = "phone" | "email";

export default function LoginPage() {
  const [tab, setTab] = useState<LoginTab>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();

  const { mutateAsync: loginStudent, isPending } = useLoginStudent();

  const getIdentifier = () => {
    if (tab === "phone") {
      const digits = phone.replace(/\D/g, "");
      return `+965${digits}`;
    }
    return email;
  };

  const isValid = () => {
    if (tab === "phone") return phone.replace(/\D/g, "").length === 8;
    return email.trim().length > 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid() || !password) {
      toast({ title: "خطأ", description: "يرجى إدخال بياناتك كاملة", variant: "destructive" });
      return;
    }
    try {
      const identifier = getIdentifier();
      const res = await loginStudent({ data: { email: identifier, password } });
      login(res.student as any, res.token);
      toast({ title: "مرحباً بك!", description: `أهلاً ${res.student.name}` });
      setLocation("/dashboard/bookings");
    } catch {
      toast({ title: "خطأ في تسجيل الدخول", description: "البيانات غير صحيحة، تحقق وحاول مجدداً", variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-rose-50 via-white to-slate-50" dir="rtl">
      <Navbar />

      <div className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-slate-900 mb-1">تسجيل الدخول</h1>
            <p className="text-slate-500 text-sm">أدخل بياناتك للوصول إلى حسابك</p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-8">

            {/* ── Tabs ── */}
            <div className="flex bg-slate-100 rounded-xl p-1 mb-6 gap-1">
              <button
                type="button"
                onClick={() => setTab("phone")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200",
                  tab === "phone"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                <Phone className="w-4 h-4" />
                رقم الهاتف
              </button>
              <button
                type="button"
                onClick={() => setTab("email")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200",
                  tab === "email"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                <Mail className="w-4 h-4" />
                البريد الإلكتروني
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* ── Phone Input ── */}
              {tab === "phone" && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">رقم الهاتف</Label>
                  <div className="flex items-stretch gap-0 border border-slate-200 rounded-xl overflow-hidden focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-rose-100 transition-all">
                    {/* Country prefix */}
                    <div className="flex items-center gap-1.5 px-3 bg-slate-50 border-l border-slate-200 shrink-0 select-none">
                      <span className="text-xl leading-none">🇰🇼</span>
                      <span className="text-sm font-bold text-slate-700 tracking-wide">+965</span>
                    </div>
                    {/* Number input */}
                    <input
                      type="tel"
                      inputMode="numeric"
                      placeholder="XXXX XXXX"
                      value={phone}
                      onChange={e => {
                        const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
                        const formatted = digits.length > 4 ? `${digits.slice(0, 4)} ${digits.slice(4)}` : digits;
                        setPhone(formatted);
                      }}
                      className="flex-1 px-4 py-3 text-sm text-left outline-none bg-white placeholder:text-slate-300 font-mono tracking-widest"
                      dir="ltr"
                      required
                    />
                    {/* Digit counter */}
                    <div className="flex items-center px-3 bg-slate-50 border-r border-slate-200 shrink-0">
                      <span className={cn(
                        "text-xs font-medium tabular-nums transition-colors",
                        phone.replace(/\D/g, "").length === 8 ? "text-green-500" : "text-slate-300"
                      )}>
                        {phone.replace(/\D/g, "").length}/8
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 flex items-center gap-1">
                    <span>مثال:</span>
                    <span className="font-mono text-slate-500 dir-ltr" dir="ltr">+965 5000 0000</span>
                  </p>
                </div>
              )}

              {/* ── Email Input ── */}
              {tab === "email" && (
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-slate-700">البريد الإلكتروني</Label>
                  <div className="relative">
                    <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="example@email.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="pr-10 text-left"
                      dir="ltr"
                      required
                    />
                  </div>
                </div>
              )}

              {/* ── Password ── */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700">كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="أدخل كلمة المرور"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="pr-10 pl-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 text-base font-bold bg-gradient-to-l from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 border-0 shadow-md shadow-rose-200/50"
                disabled={isPending || !isValid()}
              >
                {isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    جاري تسجيل الدخول...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <LogIn className="w-4 h-4" />
                    تسجيل الدخول
                  </div>
                )}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-500">
                ليس لديك حساب؟{" "}
                <Link href="/register">
                  <span className="text-primary font-semibold hover:underline cursor-pointer">سجل الآن مجاناً</span>
                </Link>
              </p>
            </div>

          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            بتسجيل دخولك، أنت توافق على{" "}
            <span className="text-primary cursor-pointer hover:underline">شروط الاستخدام</span>
            {" "}و{" "}
            <span className="text-primary cursor-pointer hover:underline">سياسة الخصوصية</span>
          </p>
        </div>
      </div>

      <Footer />
    </div>
  );
}
