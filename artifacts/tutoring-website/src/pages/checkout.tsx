import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GraduationCap, CheckCircle, CreditCard, Lock, Eye, EyeOff, ArrowRight, Zap, MapPin, Video, Home, Banknote, Upload, CheckCircle2, Loader2, Copy, Navigation } from "lucide-react";
import { useRegisterStudent, useLoginStudent, useGetTutor, useStudentCheckout, getGetTutorQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const STEPS = { AUTH: "auth", REVIEW: "review", PAYMENT: "payment", SUCCESS: "success" };

const loginSchema = z.object({
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

const registerSchema = z.object({
  name: z.string().min(2, "الاسم يجب أن يكون حرفين على الأقل"),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  phone: z.string().optional(),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

function luhnCheck(card: string) {
  const num = card.replace(/\s/g, "");
  let sum = 0;
  for (let i = 0; i < num.length; i++) {
    let d = parseInt(num[num.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function formatCardNumber(value: string) {
  return value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

export default function CheckoutPage() {
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const tutorId = params.get("tutorId");
  const slot = params.get("slot");
  const initialStep = params.get("step") as keyof typeof STEPS | null;

  const { student, isAuthenticated, login, token } = useAuth();
  const { toast } = useToast();
  const { currencySymbol } = usePlatformSettings();

  const [step, setStep] = useState(
    isAuthenticated ? (tutorId ? STEPS.REVIEW : STEPS.REVIEW) : STEPS.AUTH
  );
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [sessionType, setSessionType] = useState<"online" | "in_person">("online");
  const [location, setLocation2] = useState("");
  const [locationError, setLocationError] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardError, setCardError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "wamid">("card");
  const [wamidPaymentId, setWamidPaymentId] = useState<number | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptUploaded, setReceiptUploaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [locating, setLocating] = useState(false);

  const detectLocation = async () => {
    if (!navigator.geolocation) {
      toast({ title: "غير مدعوم", description: "متصفحك لا يدعم تحديد الموقع", variant: "destructive" });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${coords.latitude}&lon=${coords.longitude}&format=json&accept-language=ar`
          );
          const data = await res.json();
          const addr = data.address ?? {};
          const parts = [
            addr.state ?? addr.county ?? "",
            addr.suburb ?? addr.neighbourhood ?? addr.city_district ?? addr.town ?? addr.city ?? "",
            addr.road ?? addr.street ?? "",
            addr.house_number ?? "",
          ].filter(Boolean);
          const formatted = parts.join("، ");
          setLocation2(formatted || data.display_name || `${coords.latitude}, ${coords.longitude}`);
          setLocationError("");
          toast({ title: "تم تحديد موقعك", description: formatted || "تم الحصول على الموقع بنجاح" });
        } catch {
          setLocation2(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`);
          toast({ title: "تم تحديد الموقع", description: "تعذر تحويل الإحداثيات لعنوان نصي" });
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        const msg = err.code === 1 ? "يرجى السماح بالوصول إلى الموقع من إعدادات المتصفح"
          : err.code === 2 ? "تعذر الحصول على الموقع، تأكد من تفعيل GPS"
          : "انتهت مهلة تحديد الموقع، حاول مجدداً";
        toast({ title: "تعذر تحديد الموقع", description: msg, variant: "destructive" });
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  useEffect(() => {
    if (isAuthenticated && step === STEPS.AUTH) {
      setStep(STEPS.REVIEW);
    }
  }, [isAuthenticated]);

  const tutorIdNum = Number(tutorId);
  const { data: tutor } = useGetTutor(tutorIdNum, {
    query: { enabled: !!tutorId && !isNaN(tutorIdNum), queryKey: getGetTutorQueryKey(tutorIdNum) }
  });

  const { mutateAsync: loginMutation, isPending: loginPending } = useLoginStudent();
  const { mutateAsync: registerMutation, isPending: registerPending } = useRegisterStudent();
  const { mutateAsync: checkoutMutation, isPending: checkoutPending } = useStudentCheckout();

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });
  const registerForm = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const handleLogin = async (data: LoginForm) => {
    try {
      const res = await loginMutation({ data });
      login(res.student as any, res.token);
      setStep(STEPS.REVIEW);
    } catch (err: any) {
      toast({ title: "خطأ في تسجيل الدخول", description: err?.message ?? "يرجى التحقق من بياناتك", variant: "destructive" });
    }
  };

  const handleRegister = async (data: RegisterForm) => {
    try {
      const res = await registerMutation({ data });
      login(res.student as any, res.token);
      setStep(STEPS.REVIEW);
    } catch (err: any) {
      toast({ title: "خطأ في التسجيل", description: err?.message ?? "يرجى المحاولة مرة أخرى", variant: "destructive" });
    }
  };

  const handlePayment = async () => {
    setCardError("");

    if (paymentMethod === "card") {
      const rawCard = cardNumber.replace(/\s/g, "");
      if (!rawCard || rawCard.length < 16) { setCardError("رقم البطاقة غير مكتمل"); return; }
      if (!luhnCheck(rawCard)) { setCardError("رقم البطاقة غير صحيح"); return; }
      if (!cardExpiry || !/^\d{2}\/\d{2}$/.test(cardExpiry)) { setCardError("تاريخ الانتهاء غير صحيح (MM/YY)"); return; }
      if (!cardCvv || cardCvv.length < 3) { setCardError("رمز CVV غير صحيح"); return; }
      if (!cardName.trim()) { setCardError("يرجى إدخال اسم حامل البطاقة"); return; }
    }

    if (sessionType === "in_person" && !location.trim()) {
      setCardError("يرجى إدخال عنوان منزلك لأنه درس منزلي");
      return;
    }

    try {
      if (tutorId) {
        const rawCard = cardNumber.replace(/\s/g, "");
        const res: any = await checkoutMutation({
          data: {
            tutorId: Number(tutorId),
            date: slot ?? new Date().toISOString(),
            duration: 60,
            sessionType,
            location: sessionType === "in_person" ? location.trim() : null,
            paymentMethod,
            cardNumber: paymentMethod === "card" ? rawCard : undefined,
            cardHolder: paymentMethod === "card" ? cardName : undefined,
            expiryDate: paymentMethod === "card" ? cardExpiry : undefined,
            cvv: paymentMethod === "card" ? cardCvv : undefined,
          } as any
        });
        if (res?.paymentId) setWamidPaymentId(res.paymentId);
      }
      setStep(STEPS.SUCCESS);
    } catch (err: any) {
      toast({ title: "فشل الحجز", description: err?.message ?? "يرجى المحاولة مرة أخرى", variant: "destructive" });
    }
  };

  const handleReceiptUpload = async () => {
    if (!receiptFile || !wamidPaymentId) return;
    setReceiptUploading(true);
    try {
      const form = new FormData();
      form.append("receipt", receiptFile);
      const r = await fetch(`/api/auth/student/wamid-receipt/${wamidPaymentId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!r.ok) throw new Error((await r.json()).error ?? "فشل رفع الإيصال");
      setReceiptUploaded(true);
      toast({ title: "تم رفع الإيصال ✓", description: "سيتم مراجعته وتأكيد الحجز قريباً" });
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setReceiptUploading(false);
    }
  };

  const price = tutor?.sessionPrice ?? tutor?.hourlyRate ?? 0;

  const StepIndicator = () => {
    const steps = [
      { key: STEPS.AUTH, label: "تسجيل الدخول" },
      { key: STEPS.REVIEW, label: "مراجعة الطلب" },
      { key: STEPS.PAYMENT, label: "الدفع" },
    ];
    const currentIdx = steps.findIndex(s => s.key === step);
    return (
      <div className="flex items-center justify-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
              i < currentIdx ? "bg-green-500 text-white" : i === currentIdx ? "bg-primary text-white" : "bg-muted text-muted-foreground"
            }`}>
              {i < currentIdx ? <CheckCircle className="w-4 h-4" /> : i + 1}
            </div>
            <span className={`text-sm hidden sm:block ${i === currentIdx ? "font-semibold text-primary" : "text-muted-foreground"}`}>
              {s.label}
            </span>
            {i < steps.length - 1 && <div className={`w-8 h-0.5 ${i < currentIdx ? "bg-green-500" : "bg-muted"}`} />}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col" dir="rtl">
      <div className="bg-white border-b border-border px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <button onClick={() => setLocation("/")} className="text-muted-foreground hover:text-foreground">
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="flex items-center">
            <img src="/logo.png" alt="مستر جاهز" className="h-8 w-auto" />
          </div>
          <div className="flex items-center gap-1 text-muted-foreground text-sm mr-auto">
            <Lock className="w-3 h-3" />
            <span>آمن ومشفر</span>
          </div>
        </div>
      </div>

      <div className="flex-1 py-10 px-4">
        <div className="max-w-lg mx-auto">
          {step !== STEPS.SUCCESS && <StepIndicator />}

          {step === STEPS.AUTH && (
            <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold text-foreground mb-1">
                  {isLogin ? "تسجيل الدخول" : "إنشاء حساب جديد"}
                </h1>
                <p className="text-muted-foreground text-sm">
                  {isLogin ? "أدخل بيانات حسابك للمتابعة" : "أنشئ حساباً مجانياً للبدء"}
                </p>
              </div>

              {isLogin ? (
                <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
                  <div>
                    <Label htmlFor="email">البريد الإلكتروني</Label>
                    <Input id="email" type="email" {...loginForm.register("email")} className="mt-1" data-testid="login-email" />
                    {loginForm.formState.errors.email && (
                      <p className="text-destructive text-xs mt-1">{loginForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="password">كلمة المرور</Label>
                    <div className="relative mt-1">
                      <Input id="password" type={showPassword ? "text" : "password"} {...loginForm.register("password")} className="pl-10" data-testid="login-password" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {loginForm.formState.errors.password && (
                      <p className="text-destructive text-xs mt-1">{loginForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full bg-primary text-white" disabled={loginPending} data-testid="login-submit">
                    {loginPending ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={registerForm.handleSubmit(handleRegister)} className="space-y-4">
                  <div>
                    <Label htmlFor="name">الاسم الكامل</Label>
                    <Input id="name" {...registerForm.register("name")} className="mt-1" data-testid="register-name" />
                    {registerForm.formState.errors.name && (
                      <p className="text-destructive text-xs mt-1">{registerForm.formState.errors.name.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="reg-email">البريد الإلكتروني</Label>
                    <Input id="reg-email" type="email" {...registerForm.register("email")} className="mt-1" data-testid="register-email" />
                    {registerForm.formState.errors.email && (
                      <p className="text-destructive text-xs mt-1">{registerForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="phone">رقم الهاتف (اختياري)</Label>
                    <Input id="phone" type="tel" {...registerForm.register("phone")} className="mt-1" data-testid="register-phone" />
                  </div>
                  <div>
                    <Label htmlFor="reg-password">كلمة المرور</Label>
                    <div className="relative mt-1">
                      <Input id="reg-password" type={showPassword ? "text" : "password"} {...registerForm.register("password")} className="pl-10" data-testid="register-password" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {registerForm.formState.errors.password && (
                      <p className="text-destructive text-xs mt-1">{registerForm.formState.errors.password.message}</p>
                    )}
                  </div>
                  <Button type="submit" className="w-full bg-primary text-white" disabled={registerPending} data-testid="register-submit">
                    {registerPending ? "جاري التسجيل..." : "إنشاء الحساب"}
                  </Button>
                </form>
              )}

              <div className="mt-4 text-center">
                <button
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-primary text-sm font-medium hover:underline"
                  data-testid="toggle-auth-mode"
                >
                  {isLogin ? "ليس لديك حساب؟ إنشاء حساب جديد" : "لديك حساب بالفعل؟ تسجيل الدخول"}
                </button>
              </div>
            </div>
          )}

          {step === STEPS.REVIEW && (
            <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
              <h2 className="text-xl font-bold text-foreground mb-6">مراجعة الطلب</h2>

              {tutor ? (
                <div className="bg-muted/50 rounded-xl p-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-xl">
                      {tutor.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-foreground">{tutor.name}</div>
                      <div className="text-sm text-muted-foreground">{tutor.subject}</div>
                      {slot && <div className="text-xs text-primary mt-1">الموعد: {slot}</div>}
                    </div>
                    <div className="mr-auto text-xl font-bold text-primary">{price} {currencySymbol}</div>
                  </div>
                </div>
              ) : (
                <div className="bg-muted/50 rounded-xl p-6 mb-6 text-center text-muted-foreground">
                  <p>لم يتم اختيار مدرس بعد. <button onClick={() => setLocation("/tutors")} className="text-primary hover:underline">تصفح المدرسين</button></p>
                </div>
              )}

              {/* Session type selector */}
              <div className="mb-5">
                <p className="text-sm font-medium text-foreground mb-2">نوع الجلسة</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSessionType("online")}
                    className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all ${sessionType === "online" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}
                  >
                    <Video className={`w-5 h-5 ${sessionType === "online" ? "text-primary" : "text-muted-foreground"}`} />
                    <span className={`text-sm font-semibold ${sessionType === "online" ? "text-primary" : "text-muted-foreground"}`}>أونلاين</span>
                    <span className="text-xs text-muted-foreground">عبر الإنترنت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionType("in_person")}
                    className={`flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all ${sessionType === "in_person" ? "border-orange-500 bg-orange-50" : "border-border hover:border-orange-300"}`}
                  >
                    <Home className={`w-5 h-5 ${sessionType === "in_person" ? "text-orange-600" : "text-muted-foreground"}`} />
                    <span className={`text-sm font-semibold ${sessionType === "in_person" ? "text-orange-600" : "text-muted-foreground"}`}>منزلي / حضوري</span>
                    <span className="text-xs text-muted-foreground">في منزلك</span>
                  </button>
                </div>
              </div>

              {/* Location field for in-person */}
              {sessionType === "in_person" && (
                <div className="mb-5 p-4 bg-orange-50 border border-orange-200 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-orange-700">
                      <MapPin className="w-4 h-4" />
                      عنوان منزلك (للدرس المنزلي)
                    </label>
                    <button
                      type="button"
                      onClick={detectLocation}
                      disabled={locating}
                      className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 active:scale-95 text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                    >
                      {locating
                        ? <><Loader2 className="w-3 h-3 animate-spin" />جاري التحديد...</>
                        : <><Navigation className="w-3 h-3" />تحديد موقعي</>}
                    </button>
                  </div>
                  <Input
                    value={location}
                    onChange={(e) => setLocation2(e.target.value)}
                    placeholder="مثال: الكويت، الجابرية، شارع حمد المبارك، بناية 12"
                    className="bg-white border-orange-200 focus:border-orange-400"
                    data-testid="session-location"
                  />
                  {locationError && (
                    <p className="text-xs text-red-600 mt-1.5 font-medium" data-testid="location-error">{locationError}</p>
                  )}
                  <p className="text-xs text-orange-600 mt-1.5">اضغط "تحديد موقعي" لتعبئة عنوانك تلقائياً أو أدخله يدوياً</p>
                </div>
              )}

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">سعر الجلسة</span>
                  <span className="font-medium">{price} {currencySymbol}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">رسوم الخدمة</span>
                  <span className="font-medium">0 {currencySymbol}</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between font-bold">
                  <span>المجموع</span>
                  <span className="text-primary">{price} {currencySymbol}</span>
                </div>
              </div>

              <div className="flex gap-3">
                {!isAuthenticated && (
                  <Button variant="outline" onClick={() => setStep(STEPS.AUTH)} className="flex-1">السابق</Button>
                )}
                <Button
                  onClick={() => {
                    if (sessionType === "in_person" && !location.trim()) {
                      setLocationError("يرجى إدخال عنوان منزلك للدرس المنزلي");
                      return;
                    }
                    setLocationError("");
                    setStep(STEPS.PAYMENT);
                  }}
                  className="flex-1 bg-primary text-white"
                  data-testid="proceed-to-payment"
                >
                  المتابعة للدفع
                </Button>
              </div>
            </div>
          )}

          {step === STEPS.PAYMENT && (
            <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
              <div className="flex items-center gap-2 mb-6">
                <CreditCard className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold text-foreground">طريقة الدفع</h2>
                <div className="mr-auto flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="w-3 h-3" />
                  <span>مشفر بـ SSL</span>
                </div>
              </div>

              {/* Payment method selector */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => { setPaymentMethod("card"); setCardError(""); }}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${paymentMethod === "card" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}
                  data-testid="pay-card"
                >
                  <CreditCard className={`w-6 h-6 ${paymentMethod === "card" ? "text-primary" : "text-muted-foreground"}`} />
                  <span className={`text-sm font-bold ${paymentMethod === "card" ? "text-primary" : "text-muted-foreground"}`}>بطاقة ائتمانية</span>
                  <span className="text-xs text-muted-foreground">Visa / Mastercard / KNET</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setPaymentMethod("wamid"); setCardError(""); }}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${paymentMethod === "wamid" ? "border-emerald-500 bg-emerald-50" : "border-border hover:border-emerald-300"}`}
                  data-testid="pay-wamid"
                >
                  <Banknote className={`w-6 h-6 ${paymentMethod === "wamid" ? "text-emerald-600" : "text-muted-foreground"}`} />
                  <span className={`text-sm font-bold ${paymentMethod === "wamid" ? "text-emerald-600" : "text-muted-foreground"}`}>تحويل ومض</span>
                  <span className="text-xs text-muted-foreground">تحويل بنكي فوري</span>
                </button>
              </div>

              {/* Card form */}
              {paymentMethod === "card" && (
                <>
                  <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 text-blue-700 font-semibold text-sm">
                        <Zap className="w-4 h-4" />
                        بيانات تجريبية للاختبار
                      </div>
                      <button
                        type="button"
                        onClick={() => { setCardNumber("4242 4242 4242 4242"); setCardExpiry("12/26"); setCardCvv("123"); setCardName("محمد العمري"); setCardError(""); }}
                        className="text-xs bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                        data-testid="fill-demo-card"
                      >
                        ملء تلقائي
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-blue-800 font-mono">
                      <div><span className="text-blue-500 font-sans font-medium">رقم البطاقة: </span>4242 4242 4242 4242</div>
                      <div><span className="text-blue-500 font-sans font-medium">الانتهاء: </span>12/26</div>
                      <div><span className="text-blue-500 font-sans font-medium">CVV: </span>123</div>
                      <div><span className="text-blue-500 font-sans font-medium">الاسم: </span>محمد العمري</div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label>رقم البطاقة</Label>
                      <Input value={cardNumber} onChange={(e) => setCardNumber(formatCardNumber(e.target.value))} placeholder="4242 4242 4242 4242" className="mt-1 font-mono" maxLength={19} data-testid="card-number" dir="ltr" />
                    </div>
                    <div>
                      <Label>اسم حامل البطاقة</Label>
                      <Input value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="الاسم كما هو على البطاقة" className="mt-1" data-testid="card-name" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>تاريخ الانتهاء</Label>
                        <Input value={cardExpiry} onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 4); setCardExpiry(v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v); }} placeholder="MM/YY" className="mt-1 font-mono" maxLength={5} data-testid="card-expiry" dir="ltr" />
                      </div>
                      <div>
                        <Label>رمز CVV</Label>
                        <Input value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="123" className="mt-1 font-mono" maxLength={4} data-testid="card-cvv" type="password" />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Wamid transfer info */}
              {paymentMethod === "wamid" && (
                <div className="space-y-4">
                  <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-5">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold mb-4">
                      <Banknote className="w-5 h-5" />
                      تعليمات التحويل عبر ومض
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between bg-white rounded-lg px-4 py-3 border border-emerald-100">
                        <span className="text-gray-500">رقم الهاتف / الحساب</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 font-mono text-base" dir="ltr">96662785</span>
                          <button
                            type="button"
                            onClick={() => { navigator.clipboard.writeText("96662785"); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                            className="text-emerald-600 hover:text-emerald-700 transition-colors"
                            title="نسخ"
                          >
                            {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between bg-white rounded-lg px-4 py-3 border border-emerald-100">
                        <span className="text-gray-500">المبلغ المطلوب</span>
                        <span className="font-bold text-primary text-base">{price} {currencySymbol}</span>
                      </div>
                    </div>
                    <div className="mt-4 text-xs text-emerald-700 bg-emerald-100 rounded-lg p-3 leading-relaxed">
                      <strong>ملاحظة:</strong> بعد إتمام التحويل، اضغط "تأكيد الحجز" ثم ارفع صورة الإيصال من حسابك لتأكيد الحجز.
                    </div>
                  </div>
                </div>
              )}

              {cardError && (
                <div className="mt-4 bg-destructive/10 text-destructive rounded-lg px-4 py-2 text-sm" data-testid="card-error">
                  {cardError}
                </div>
              )}

              <div className="mt-5 mb-5 p-3 bg-muted/50 rounded-xl flex justify-between text-sm">
                <span className="text-muted-foreground">المبلغ الإجمالي</span>
                <span className="font-bold text-primary">{price} {currencySymbol}</span>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(STEPS.REVIEW)} className="flex-1">السابق</Button>
                <Button
                  onClick={handlePayment}
                  className={`flex-1 text-white ${paymentMethod === "wamid" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-primary"}`}
                  disabled={checkoutPending}
                  data-testid="confirm-payment"
                >
                  {checkoutPending ? <><Loader2 className="w-4 h-4 animate-spin ml-2" />جاري المعالجة...</> : paymentMethod === "wamid" ? "تأكيد الحجز ورفع الإيصال" : `ادفع ${price} ${currencySymbol}`}
                </Button>
              </div>
            </div>
          )}

          {step === STEPS.SUCCESS && (
            <div className="bg-white rounded-2xl shadow-sm border border-border p-8">
              {paymentMethod === "wamid" && !receiptUploaded ? (
                <>
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                      <Banknote className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h2 className="text-xl font-bold text-foreground mb-1" data-testid="success-title">تم تسجيل الحجز</h2>
                    <p className="text-muted-foreground text-sm">أكمل التحويل ثم ارفع الإيصال لتأكيد الحجز</p>
                  </div>

                  <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-4 mb-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-semibold text-emerald-700">تفاصيل التحويل</span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-emerald-100">
                        <span className="text-gray-500">رقم الحساب ومض</span>
                        <div className="flex items-center gap-2">
                          <span className="font-bold font-mono" dir="ltr">96662785</span>
                          <button type="button" onClick={() => { navigator.clipboard.writeText("96662785"); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="text-emerald-600">
                            {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-emerald-100">
                        <span className="text-gray-500">المبلغ</span>
                        <span className="font-bold text-primary">{price} {currencySymbol}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mb-5">
                    <label className="text-sm font-semibold text-gray-700 block mb-2 flex items-center gap-1.5">
                      <Upload className="w-4 h-4" />
                      رفع إيصال التحويل
                    </label>
                    <div
                      className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors"
                      onClick={() => document.getElementById("receipt-upload")?.click()}
                    >
                      {receiptFile ? (
                        <div className="flex items-center justify-center gap-2 text-emerald-700">
                          <CheckCircle2 className="w-5 h-5" />
                          <span className="text-sm font-medium">{receiptFile.name}</span>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                          <p className="text-sm text-gray-500">اضغط لاختيار صورة أو PDF للإيصال</p>
                          <p className="text-xs text-gray-400 mt-1">JPG, PNG, PDF — حجم أقصى 5MB</p>
                        </>
                      )}
                    </div>
                    <input
                      id="receipt-upload"
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                      data-testid="receipt-input"
                    />
                  </div>

                  <div className="flex flex-col gap-3">
                    <Button
                      onClick={handleReceiptUpload}
                      disabled={!receiptFile || receiptUploading}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                      data-testid="upload-receipt-btn"
                    >
                      {receiptUploading ? <><Loader2 className="w-4 h-4 animate-spin" />جاري الرفع...</> : <><Upload className="w-4 h-4" />رفع الإيصال وتأكيد الحجز</>}
                    </Button>
                    <Button variant="outline" onClick={() => setLocation("/dashboard/bookings")} data-testid="view-bookings-btn">
                      عرض حجوزاتي (سأرفع الإيصال لاحقاً)
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center">
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${receiptUploaded ? "bg-emerald-100" : "bg-green-100"}`}>
                    <CheckCircle className={`w-10 h-10 ${receiptUploaded ? "text-emerald-500" : "text-green-500"}`} />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="success-title">
                    {receiptUploaded ? "تم رفع الإيصال!" : "تم الحجز بنجاح!"}
                  </h2>
                  <p className="text-muted-foreground mb-8">
                    {receiptUploaded
                      ? "سيتحقق فريقنا من التحويل ويُؤكد الحجز خلال ساعات."
                      : `تم تأكيد حجزك مع ${tutor?.name ?? "المدرس"}.${slot ? ` الموعد: ${slot}.` : ""} ستتلقى رسالة تأكيد قريباً.`}
                  </p>
                  <div className="flex flex-col gap-3">
                    <Button onClick={() => setLocation("/dashboard/bookings")} className="bg-primary text-white" data-testid="view-bookings-btn">
                      عرض حجوزاتي
                    </Button>
                    <Button variant="outline" onClick={() => setLocation("/tutors")} data-testid="back-to-tutors-btn">
                      تصفح مدرسين آخرين
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
