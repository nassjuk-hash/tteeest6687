import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, Mail, Lock, User, Phone, UserPlus } from "lucide-react";
import { useRegisterStudent } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();

  const { mutateAsync: registerStudent, isPending } = useRegisterStudent();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !password) {
      toast({ title: "خطأ", description: "يرجى تعبئة جميع الحقول المطلوبة", variant: "destructive" });
      return;
    }
    if (phone.length < 8) {
      toast({ title: "خطأ", description: "رقم الهاتف الكويتي يجب أن يكون 8 أرقام", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "خطأ", description: "كلمة المرور يجب أن تكون 6 أحرف على الأقل", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "خطأ", description: "كلمتا المرور غير متطابقتين", variant: "destructive" });
      return;
    }
    const kuwaiti = `+965${phone}`;
    const effectiveEmail = email || `kw_${phone}@placeholder.mrstahiz.kw`;
    try {
      const res = await registerStudent({ data: { name, email: effectiveEmail, password, phone: kuwaiti } });
      login(res.student as any, res.token);
      toast({ title: "مرحباً بك!", description: `تم إنشاء حسابك بنجاح يا ${res.student.name}` });
      setLocation("/dashboard/bookings");
    } catch (err: any) {
      const msg = err?.message || "حدث خطأ، يرجى المحاولة مرة أخرى";
      toast({ title: "خطأ في التسجيل", description: msg.includes("exists") ? "هذا البريد الإلكتروني مسجل مسبقاً" : msg, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex flex-col" dir="rtl">
      <Navbar />

      <div className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <Link href="/">
              <div className="inline-flex items-center gap-2 cursor-pointer justify-center">
                <img
                  src={`${import.meta.env.BASE_URL}logo.png`}
                  alt="مستر جاهز"
                  className="h-12 w-auto object-contain"
                />
              </div>
            </Link>
            <h1 className="text-2xl font-bold text-foreground mt-5 mb-1">إنشاء حساب جديد</h1>
            <p className="text-muted-foreground text-sm">انضم إلينا وابدأ رحلتك التعليمية اليوم</p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg border border-border/50 p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">الاسم الكامل <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="أدخل اسمك الكامل"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pr-10"
                    required
                  />
                </div>
              </div>

              {/* Phone – Kuwait required */}
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">رقم الهاتف (الكويت) <span className="text-destructive">*</span></Label>
                <div className="flex gap-2">
                  <div className="flex items-center gap-1.5 px-3 rounded-lg border border-input bg-slate-50 text-sm font-bold text-slate-600 shrink-0 select-none">
                    🇰🇼 <span>+965</span>
                  </div>
                  <div className="relative flex-1">
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="XXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      className="tracking-widest"
                      dir="ltr"
                      maxLength={8}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Divider OR */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-xs text-slate-400 font-medium">أو أضف بريدك الإلكتروني</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-slate-600">البريد الإلكتروني <span className="text-slate-400 text-xs font-normal">(اختياري)</span></Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="example@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pr-10"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">كلمة المرور <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="6 أحرف على الأقل"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10 pl-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium">تأكيد كلمة المرور <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="أعد كتابة كلمة المرور"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pr-10"
                    required
                  />
                </div>
              </div>

              <Button type="submit" className="w-full h-11 text-base font-medium mt-2" disabled={isPending}>
                {isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    جاري إنشاء الحساب...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    إنشاء الحساب مجاناً
                  </div>
                )}
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-border/50 text-center">
              <p className="text-sm text-muted-foreground">
                لديك حساب بالفعل؟{" "}
                <Link href="/login">
                  <span className="text-primary font-semibold hover:underline cursor-pointer">سجل دخولك</span>
                </Link>
              </p>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            بإنشاء حساب، أنت توافق على{" "}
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
