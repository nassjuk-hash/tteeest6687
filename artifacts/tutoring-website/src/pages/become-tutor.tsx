import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Navbar } from "@/components/Navbar";
import { useTutorAuth } from "@/contexts/TutorAuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2, Upload, Star, Clock, Users, DollarSign,
  Shield, TrendingUp, ChevronRight, BookOpen, Lightbulb,
  Award, Globe, Heart, ArrowLeft, FileText, Phone, Mail, User, Lock, Eye, EyeOff
} from "lucide-react";

const BENEFITS = [
  { icon: DollarSign, title: "عائد مهني مجزٍ", desc: "قدم استشاراتك وخبرتك الطبية واحصل على مكافآت مجزية وفق جدولك المرن." },
  { icon: Users, title: "وصول لمجتمع طبي واسع", desc: "منصتنا تضم مئات المهنيين الطبيين والمؤسسات الصحية من غرب آسيا." },
  { icon: Globe, title: "استشارات عن بُعد", desc: "قدم خدماتك ومحتواك التعليمي الطبي من أي مكان في العالم بدون قيود." },
  { icon: Shield, title: "اعتراف مهني معتمد", desc: "احصل على شهادات معتمدة وساعات CME تُعزز مسيرتك المهنية الطبية." },
  { icon: TrendingUp, title: "بناء سمعتك الطبية", desc: "أنشئ ملفاً شخصياً احترافياً يُبرز خبرتك وتخصصك أمام المؤسسات والمرضى." },
  { icon: Heart, title: "دعم متواصل", desc: "فريق WACML يدعمك في كل خطوة ويوفر لك الموارد والأدوات المتخصصة." },
];

const STEPS = [
  { num: "01", title: "أرسل طلبك", desc: "أكمل النموذج أدناه بمعلوماتك الشخصية ومؤهلاتك وتخصصك الطبي." },
  { num: "02", title: "مراجعة الفريق", desc: "يراجع فريق WACML طلبك خلال 48 ساعة ويتواصل معك للتحقق من البيانات." },
  { num: "03", title: "ابدأ كخبير", desc: "بعد القبول تحصل على وصول كامل لبوابة الخبراء وتبدأ تلقي الجلسات الاستشارية." },
];

const STATS = [
  { value: "+900", label: "ساعة CME معتمدة" },
  { value: "+3", label: "خبير طبي معتمد" },
  { value: "4.9/5", label: "متوسط التقييم" },
  { value: "+37", label: "برنامج تدريبي" },
];

/* Fallback data while API loads */
const SUBJECTS_FALLBACK = ["الرياضيات", "الفيزياء", "الكيمياء", "الأحياء", "اللغة العربية", "اللغة الإنجليزية", "التاريخ", "الجغرافيا", "الحاسوب", "الدراسات الإسلامية", "الاقتصاد", "العلوم"];

interface ApiCurriculum { id: number; name: string; icon: string; grades: Array<{ id: number; name: string; sortOrder?: number; isActive?: boolean }> | null; }
interface ApiSubject    { id: number; name: string; icon: string; }

export default function BecomeTutor() {
  const { login } = useTutorAuth();
  const [, setLocation] = useLocation();
  const [form, setForm] = useState({ name: "", phone: "", email: "", description: "", password: "", confirmPassword: "" });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedCurriculum, setSelectedCurriculum] = useState("");
  const [selectedGrades, setSelectedGrades] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  /* ── Fetch curricula + subjects from API ── */
  const [apiCurricula, setApiCurricula] = useState<ApiCurriculum[]>([]);
  const [apiSubjects,  setApiSubjects]  = useState<ApiSubject[]>([]);

  useEffect(() => {
    fetch("/api/curricula")
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d.curricula) && d.curricula.length > 0) {
          setApiCurricula(d.curricula);
          setSelectedCurriculum(prev => prev || d.curricula[0].name);
        }
      })
      .catch(() => {});
    fetch("/api/subjects")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d.subjects)) setApiSubjects(d.subjects); })
      .catch(() => {});
  }, []);

  const SUBJECTS = apiSubjects.length > 0 ? apiSubjects.map(s => s.name) : SUBJECTS_FALLBACK;
  const currentGrades = (apiCurricula.find(c => c.name === selectedCurriculum)?.grades ?? [])
    .filter(g => g.isActive !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map(g => g.name);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.phone || !form.email || !form.description || !form.password) {
      setError("يرجى تعبئة جميع الحقول المطلوبة");
      return;
    }
    if (form.password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("كلمة المرور وتأكيدها غير متطابقتين");
      return;
    }
    if (!selectedSubject) {
      setError("يرجى اختيار المادة التي تدرّسها");
      return;
    }
    if (selectedGrades.size === 0) {
      setError("يرجى اختيار صف واحد على الأقل");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("phone", form.phone);
      fd.append("email", form.email);
      fd.append("description", form.description);
      fd.append("password", form.password);
      fd.append("subject", selectedSubject);
      fd.append("teachingGrades", Array.from(selectedGrades).join("، "));
      if (cvFile) fd.append("cv", cvFile);

      const res = await fetch(`/api/public/tutor-application`, {
        method: "POST",
        body: fd,
      });
      const text = await res.text();
      let data: any = {};
      try { data = JSON.parse(text); } catch {}
      if (!res.ok) {
        throw new Error(data.error || "حدث خطأ أثناء الإرسال");
      }
      // Auto-login and redirect to pending dashboard
      if (data.token && data.tutor) {
        login(data.tutor, data.token);
        setLocation("/tutor/dashboard");
        return;
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء الإرسال");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-bl from-blue-950 via-blue-900 to-indigo-900 text-white pt-20 pb-32">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djZoNnYtNmgtNnptNiA2djZoNnYtNmgtNnptLTEyIDBoNnY2aC02di02em0xMiAwaDZ2Nmgt Nnz Tz iPi8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        <div className="relative max-w-6xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/20 rounded-full px-4 py-1.5 text-sm mb-6">
            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            <span>انضم لشبكة خبراء المسؤولية الطبية في غرب آسيا</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black leading-tight mb-6">
            شارك خبرتك الطبية<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-yellow-300 to-amber-400">مع WACML</span>
          </h1>
          <p className="text-blue-200 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            انضم كخبير طبي معتمد على منصة WACML وساهم في رفع معايير المسؤولية الطبية وتطوير المهنيين الصحيين في المنطقة.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={scrollToForm}
              className="inline-flex items-center gap-2 bg-white text-blue-900 font-bold px-8 py-4 rounded-2xl shadow-2xl shadow-blue-950/40 hover:scale-105 transition-transform text-lg"
            >
              <BookOpen className="w-5 h-5" />
              سجل كخبير
            </button>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 border border-white/30 text-white font-semibold px-8 py-4 rounded-2xl hover:bg-white/10 transition-colors text-lg"
            >
              كيف تعمل المنصة؟
              <ChevronRight className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative max-w-5xl mx-auto px-4 mt-16">
          <div className="bg-white/10 backdrop-blur border border-white/20 rounded-3xl p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
            {STATS.map(s => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-black text-white">{s.value}</div>
                <div className="text-blue-300 text-sm mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefits ── */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-semibold mb-4">
              <Lightbulb className="w-4 h-4" />
              لماذا WACML؟
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">
              كل ما تحتاجه لتنجح كخبير طبي
            </h2>
            <p className="text-slate-600 text-lg max-w-xl mx-auto">
              نوفر لك الأدوات والمجتمع الطبي والدعم اللازم لتبني مسيرة مهنية طبية متميزة
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map(b => (
              <div key={b.title} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                  <b.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">{b.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 rounded-full px-4 py-1.5 text-sm font-semibold mb-4">
              <CheckCircle2 className="w-4 h-4" />
              خطوات بسيطة
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4">كيف تبدأ؟</h2>
            <p className="text-slate-600 text-lg">ثلاث خطوات بسيطة وتبدأ تدريسك</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {STEPS.map((step, i) => (
              <div key={step.num} className="relative text-center">
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-0 w-full h-0.5 bg-gradient-to-l from-primary/20 to-primary/20 z-0" style={{ width: "50%", left: "-25%" }} />
                )}
                <div className="relative z-10 w-20 h-20 bg-gradient-to-br from-primary to-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary/30">
                  <span className="text-white font-black text-2xl">{step.num}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-xl mb-3">{step.title}</h3>
                <p className="text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tutor testimonials ── */}
      <section className="py-24 bg-gradient-to-bl from-blue-50 to-indigo-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-slate-900 mb-3">خبراؤنا يشاركون تجربتهم</h2>
            <p className="text-slate-600">انضم لشبكة الخبراء الطبيين المعتمدين في WACML</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "د. أحمد الشمري", subject: "أمراض القلب والأوعية الدموية", income: "خبير معتمد", quote: "WACML منحتني منصة احترافية لمشاركة خبرتي في المسؤولية الطبية مع زملائي في المنطقة. التجربة ممتازة.", avatar: "أ" },
              { name: "د. سارة القحطاني", subject: "الطب الشرعي والمسؤولية المهنية", income: "خبيرة معتمدة", quote: "منذ انضمامي لـ WACML وأنا أساهم في برامج CME المعتمدة. المنصة منظمة ومحترفة بامتياز.", avatar: "س" },
              { name: "أ. خالد العتيبي", subject: "إدارة المخاطر الصحية", income: "خبير معتمد", quote: "أفضل قرار اتخذته مهنياً. البوابة الإلكترونية سهلة وفريق الدعم متعاون في كل خطوة.", avatar: "خ" },
            ].map(t => (
              <div key={t.name} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <div className="flex items-center gap-1 mb-4">
                  {[1,2,3,4,5].map(i => <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />)}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed mb-5 italic">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white font-bold">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{t.name}</div>
                    <div className="text-slate-500 text-xs">{t.subject}</div>
                  </div>
                  <div className="mr-auto text-left">
                    <div className="text-emerald-600 font-bold text-sm">{t.income}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Application Form ── */}
      <section ref={formRef} id="apply-form" className="py-24 bg-white">
        <div className="max-w-2xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-semibold mb-4">
              <Award className="w-4 h-4" />
              طلب الانضمام
            </div>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">
              ابدأ رحلتك معنا
            </h2>
            <p className="text-slate-600">
              أكمل النموذج وسيتواصل معك فريقنا خلال 48 ساعة
            </p>
          </div>

          {submitted ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-12 text-center">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-3">تم إرسال طلبك بنجاح!</h3>
              <p className="text-slate-600 mb-6 leading-relaxed">
                شكراً لاهتمامك بالانضمام إلى شبكة خبراء WACML. سيتواصل معك فريقنا على بريدك الإلكتروني خلال 48 ساعة عمل لإتمام التحقق من مؤهلاتك.
              </p>
              <Link href="/">
                <Button className="rounded-xl">
                  <ArrowLeft className="w-4 h-4 ml-2" />
                  العودة للرئيسية
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xl shadow-slate-100">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-6 text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <User className="w-4 h-4" /> الاسم الكامل <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="أدخل اسمك الكامل"
                    className="rounded-xl h-12"
                    required
                  />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Phone className="w-4 h-4" /> رقم الهاتف <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="05XXXXXXXX"
                    className="rounded-xl h-12"
                    type="tel"
                    required
                  />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Mail className="w-4 h-4" /> البريد الإلكتروني <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    className="rounded-xl h-12"
                    type="email"
                    required
                  />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Lock className="w-4 h-4" /> كلمة المرور <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="أدخل كلمة مرور قوية (6 أحرف على الأقل)"
                      className="rounded-xl h-12 pl-10"
                      type={showPass ? "text" : "password"}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(p => !p)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Lock className="w-4 h-4" /> تأكيد كلمة المرور <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      placeholder="أعد إدخال كلمة المرور"
                      className="rounded-xl h-12 pl-10"
                      type={showConfirm ? "text" : "password"}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(p => !p)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Subject Picker */}
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" /> المادة التي تدرّسها <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {SUBJECTS.map(subj => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setSelectedSubject(subj === selectedSubject ? "" : subj)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium border-2 transition-all ${
                          selectedSubject === subj
                            ? "border-primary bg-primary text-white shadow-md shadow-primary/20"
                            : "border-slate-200 bg-white text-slate-700 hover:border-primary/40 hover:bg-primary/5"
                        }`}
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                  {selectedSubject && (
                    <p className="text-xs text-primary mt-2 font-medium">✓ اخترت: {selectedSubject}</p>
                  )}
                </div>

                {/* Curriculum & Grades Picker */}
                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
                    <Globe className="w-4 h-4" /> الصفوف التي تدرّسها <span className="text-red-500">*</span>
                  </Label>
                  {/* Curriculum Tabs */}
                  <div className="flex flex-wrap gap-1 bg-slate-100 rounded-xl p-1 mb-4">
                    {apiCurricula.map(cur => (
                      <button
                        key={cur.name}
                        type="button"
                        onClick={() => setSelectedCurriculum(cur.name)}
                        className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                          selectedCurriculum === cur.name
                            ? "bg-white text-primary shadow-sm"
                            : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        {cur.icon} {cur.name.replace("المنهج ", "")}
                      </button>
                    ))}
                  </div>
                  {/* Grades Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {currentGrades.map(grade => {
                      const key = `${selectedCurriculum} — ${grade}`;
                      const checked = selectedGrades.has(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setSelectedGrades(prev => {
                              const next = new Set(prev);
                              if (next.has(key)) next.delete(key); else next.add(key);
                              return next;
                            });
                          }}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm border-2 transition-all text-right ${
                            checked
                              ? "border-primary bg-primary/5 text-primary font-semibold"
                              : "border-slate-200 bg-white text-slate-600 hover:border-primary/30 hover:bg-slate-50"
                          }`}
                        >
                          <div className={`w-4 h-4 rounded flex-shrink-0 border-2 flex items-center justify-center transition-all ${
                            checked ? "bg-primary border-primary" : "border-slate-300"
                          }`}>
                            {checked && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12"><path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                          </div>
                          <span className="truncate">{grade}</span>
                        </button>
                      );
                    })}
                  </div>
                  {selectedGrades.size > 0 && (
                    <div className="mt-3 p-3 bg-primary/5 rounded-xl border border-primary/20">
                      <p className="text-xs font-semibold text-primary mb-1.5">الصفوف المختارة ({selectedGrades.size}):</p>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from(selectedGrades).map(g => (
                          <span key={g} className="inline-flex items-center gap-1 bg-white text-primary text-xs px-2 py-1 rounded-lg border border-primary/20 font-medium">
                            {g}
                            <button type="button" onClick={() => setSelectedGrades(prev => { const n = new Set(prev); n.delete(g); return n; })} className="text-primary/60 hover:text-red-500">×</button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <FileText className="w-4 h-4" /> السيرة الذاتية (CV)
                  </Label>
                  <div
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                  >
                    {cvFile ? (
                      <div className="flex items-center justify-center gap-2 text-primary">
                        <FileText className="w-5 h-5" />
                        <span className="font-medium text-sm">{cvFile.name}</span>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-slate-600 text-sm">اضغط لرفع ملف السيرة الذاتية</p>
                        <p className="text-slate-400 text-xs mt-1">PDF, DOC, DOCX — حتى 10MB</p>
                      </>
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx"
                    onChange={e => setCvFile(e.target.files?.[0] || null)}
                  />
                </div>

                <div>
                  <Label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" /> نبذة عن خبراتك ومؤهلاتك <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="أخبرنا عن خبرتك التدريسية، مؤهلاتك الأكاديمية، المواد التي تدرّسها، وأسلوبك في التعليم..."
                    rows={5}
                    className="rounded-xl resize-none"
                    required
                  />
                </div>
              </div>

              <div className="mt-8">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-14 text-lg font-bold rounded-2xl bg-gradient-to-l from-primary to-indigo-600 shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-shadow"
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      جاري الإرسال...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5" />
                      إرسال طلب الانضمام
                    </span>
                  )}
                </Button>
                <p className="text-slate-500 text-xs text-center mt-4">
                  بإرسال هذا النموذج توافق على{" "}
                  <span className="text-primary underline cursor-pointer">شروط الاستخدام</span>
                  {" "}و{" "}
                  <span className="text-primary underline cursor-pointer">سياسة الخصوصية</span>
                </p>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-black text-slate-900 text-center mb-12">أسئلة شائعة</h2>
          <div className="space-y-4">
            {[
              { q: "ما المؤهلات المطلوبة للتدريس على المنصة؟", a: "نرحب بجميع المدرسين الكفوءين. المطلوب خبرة تدريسية أو أكاديمية في المادة، ومهارات تواصل جيدة. سيراجع فريقنا طلبك ويتواصل معك." },
              { q: "كم يمكنني أن أكسب شهرياً؟", a: "يتفاوت الدخل حسب عدد الساعات والمادة والمرحلة. يكسب مدرسونا في المتوسط بين 3,000 و15,000 ريال شهرياً." },
              { q: "هل يمكنني تحديد أسعاري بنفسي؟", a: "نعم، أنت تحدد سعر الجلسة والساعة بنفسك. فريقنا يقدم توصيات بناءً على السوق لمساعدتك في تحديد السعر الأمثل." },
              { q: "كيف تتم عمليات الدفع؟", a: "يتم تحصيل رسوم الجلسات مسبقاً من الطلاب. بعد إتمام الجلسة تُحسب أرباحك ويمكن طلب السحب في أي وقت." },
              { q: "هل يجب أن أكون متفرغاً للتدريس؟", a: "لا، يمكنك التدريس جزئياً أو في أوقات فراغك. أنت من يحدد جدول توافره بالكامل." },
            ].map((faq, i) => (
              <details key={i} className="bg-white rounded-2xl border border-slate-100 group">
                <summary className="flex items-center justify-between p-5 cursor-pointer font-semibold text-slate-900 list-none">
                  {faq.q}
                  <ChevronRight className="w-5 h-5 text-slate-400 group-open:rotate-90 transition-transform" />
                </summary>
                <div className="px-5 pb-5 text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-4">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-24 bg-gradient-to-bl from-blue-900 to-indigo-900 text-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-4xl font-black mb-4">جاهز تبدأ؟</h2>
          <p className="text-blue-200 text-lg mb-8">
            آلاف المدرسين يكسبون دخلاً إضافياً كل يوم. انضم إليهم الآن.
          </p>
          <button
            onClick={scrollToForm}
            className="inline-flex items-center gap-2 bg-white text-blue-900 font-bold px-10 py-5 rounded-2xl shadow-2xl shadow-blue-950/40 hover:scale-105 transition-transform text-lg"
          >
            <BookOpen className="w-5 h-5" />
            سجل كمدرس الآن
          </button>
        </div>
      </section>
    </div>
  );
}
