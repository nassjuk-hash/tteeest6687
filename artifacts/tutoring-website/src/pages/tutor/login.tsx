import { useState } from "react";
import { useLocation } from "wouter";
import { GraduationCap, Mail, Lock, Eye, EyeOff, LogIn } from "lucide-react";
import { useTutorAuth } from "@/contexts/TutorAuthContext";
import { tutorFetch } from "@/lib/tutorApi";
import { useToast } from "@/hooks/use-toast";

export default function TutorLoginPage() {
  const [, setLocation] = useLocation();
  const { login } = useTutorAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({ title: "خطأ", description: "يرجى إدخال البريد الإلكتروني وكلمة المرور", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const data = await tutorFetch<{ token: string; tutor: any }>("/tutor/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      login(data.tutor, data.token);
      setLocation("/tutor/dashboard");
    } catch (err: any) {
      toast({ title: "تعذر الدخول", description: err.message || "بيانات غير صحيحة", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-primary/30">
            <GraduationCap className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white mb-1">بوابة المدرسين</h1>
          <p className="text-blue-300 text-sm">سجّل دخولك لإدارة حصصك وأرباحك</p>
        </div>

        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-blue-100 mb-2">البريد الإلكتروني</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full bg-white/10 border border-white/20 text-white placeholder-blue-300/50 rounded-xl px-4 py-3 pr-11 focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
                  data-testid="tutor-email-input"
                />
                <Mail className="absolute right-3.5 top-3.5 w-4 h-4 text-blue-300" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-blue-100 mb-2">كلمة المرور</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور"
                  className="w-full bg-white/10 border border-white/20 text-white placeholder-blue-300/50 rounded-xl px-4 py-3 pr-11 pl-11 focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all"
                  data-testid="tutor-password-input"
                />
                <Lock className="absolute right-3.5 top-3.5 w-4 h-4 text-blue-300" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute left-3.5 top-3.5 text-blue-300 hover:text-white transition-colors">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-l from-primary to-blue-600 hover:from-primary/90 hover:to-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5 disabled:opacity-60 disabled:translate-y-0"
              data-testid="tutor-login-btn"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  تسجيل الدخول
                </>
              )}
            </button>
          </form>

        </div>

        <p className="text-center text-blue-400 text-xs mt-6">
          <a href="/" className="hover:text-white transition-colors">← العودة للموقع الرئيسي</a>
        </p>
      </div>
    </div>
  );
}
