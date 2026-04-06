import { useState } from "react";
import { useLocation } from "wouter";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import {
  CheckCircle, GraduationCap, Video, MapPin, Clock,
  Star, Shield, Calendar, MessageCircle, ChevronLeft, LogIn,
} from "lucide-react";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
const API = "/api";

const GRADES = [
  { value: "KG1", label: "KG1 – تمهيدي أول" },
  { value: "KG2", label: "KG2 – تمهيدي ثاني" },
  { value: "G1",  label: "الصف الأول" },
  { value: "G2",  label: "الصف الثاني" },
  { value: "G3",  label: "الصف الثالث" },
  { value: "G4",  label: "الصف الرابع" },
  { value: "G5",  label: "الصف الخامس" },
  { value: "G6",  label: "الصف السادس" },
  { value: "G7",  label: "الصف السابع" },
  { value: "G8",  label: "الصف الثامن" },
  { value: "G9",  label: "الصف التاسع" },
  { value: "G10", label: "الصف العاشر" },
  { value: "G11", label: "الصف الحادي عشر" },
  { value: "G12", label: "الصف الثاني عشر" },
];

const SUBJECTS = [
  "الرياضيات", "الفيزياء", "الكيمياء", "الأحياء",
  "اللغة الإنجليزية", "اللغة العربية", "التاريخ", "الجغرافيا",
  "الحاسب الآلي", "العلوم", "أخرى",
];

const PERKS = [
  { icon: <Clock className="w-5 h-5 text-blue-500" />, title: "مجانية 100%", desc: "الحصة التجريبية لا تكلفك شيئاً" },
  { icon: <Star className="w-5 h-5 text-amber-500" />, title: "مدرسون مُعتمدون", desc: "كل مدرس يمر بمرحلة تدقيق صارمة" },
  { icon: <Shield className="w-5 h-5 text-green-500" />, title: "ضمان الجودة", desc: "إذا لم تعجبك الجلسة، نجد لك بديلاً" },
];

/* Tomorrow's date for min attribute */
function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

export default function TrialBookingPage() {
  const { student, token } = useAuth();
  const [, navigate] = useLocation();

  const [form, setForm] = useState({
    name: student?.name ?? "",
    phone: student?.phone ?? "",
    grade: "",
    bookingType: "online",
    subject: "",
    location: "",
    notes: "",
    preferredDate: "",
    preferredTime: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.phone.trim() || !form.grade) {
      setError("يرجى تعبئة الاسم ورقم الجوال والصف الدراسي.");
      return;
    }
    if (form.bookingType === "in-person" && !form.location.trim()) {
      setError("يرجى كتابة موقعك أو عنوانك للحجز الحضوري.");
      return;
    }

    /* Build preferredAt ISO string if both date+time are set */
    let preferredAt: string | undefined;
    if (form.preferredDate && form.preferredTime) {
      preferredAt = new Date(`${form.preferredDate}T${form.preferredTime}:00`).toISOString();
    }

    if (!student || !token) {
      navigate("/login?redirect=/trial-booking");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/public/trial-booking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          grade: form.grade,
          bookingType: form.bookingType,
          subject: form.subject || undefined,
          location: form.location.trim() || undefined,
          notes: form.notes.trim() || undefined,
          preferredAt: preferredAt || undefined,
        }),
      });
      if (!res.ok) throw new Error("فشل الإرسال");
      const data = await res.json();
      setBookingId(data.bookingId ?? null);
      setSubmitted(true);
    } catch {
      setError("حدث خطأ، يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  /* ── Login gate ── */
  if (!student) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white" dir="rtl">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 py-24 text-center">
          <div className="mb-6 inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10">
            <LogIn className="w-9 h-9 text-primary" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-800 mb-3">يجب تسجيل الدخول أولاً</h2>
          <p className="text-slate-500 mb-8">
            لحجز حصة تجريبية والتواصل مع مدرسك، يُرجى تسجيل الدخول أو إنشاء حساب جديد.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate("/login?redirect=/trial-booking")}
              className="flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-primary/90 transition"
            >
              <LogIn className="w-4 h-4" />
              تسجيل الدخول
            </button>
            <button
              onClick={() => navigate("/register?redirect=/trial-booking")}
              className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-slate-50 transition"
            >
              إنشاء حساب جديد
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  /* ── Field style ── */
  const inp = "w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm transition-all bg-white";
  const lbl = "block text-sm font-semibold text-slate-700 mb-1.5";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white" dir="rtl">
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary via-blue-600 to-indigo-700 text-white py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-medium mb-5">
            <GraduationCap className="w-4 h-4" />
            احجز حصة تجريبية مجانية
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold mb-4 leading-tight">
            ابدأ رحلتك التعليمية<br />بجلسة مجانية مع مدرس متخصص
          </h1>
          <p className="text-blue-100 text-lg">
            اختر صفك الدراسي، حدد الوقت المناسب لك، وسنتواصل معك خلال 24 ساعة
          </p>
        </div>
      </section>

      {/* Perks */}
      <section className="max-w-4xl mx-auto px-4 -mt-6 mb-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {PERKS.map(p => (
          <div key={p.title} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex items-start gap-3">
            <div className="shrink-0 mt-0.5 p-2 bg-slate-50 rounded-xl">{p.icon}</div>
            <div>
              <p className="font-bold text-slate-800 text-sm">{p.title}</p>
              <p className="text-slate-500 text-xs mt-0.5">{p.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Form / Success */}
      <section className="max-w-2xl mx-auto px-4 pb-20">
        {submitted ? (
          /* ── Success screen ── */
          <div className="bg-white rounded-3xl border border-green-100 shadow-lg overflow-hidden">
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 px-8 py-10 text-center border-b border-green-100">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm">
                <CheckCircle className="w-9 h-9 text-green-600" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 mb-2">تم استلام طلبك!</h2>
              <p className="text-slate-600 text-base leading-relaxed">
                شكراً <span className="font-bold text-slate-800">{form.name}</span>،
                {form.preferredDate && form.preferredTime
                  ? ` وسنحرص على تأكيد الحصة بتاريخ ${new Date(`${form.preferredDate}T${form.preferredTime}`).toLocaleString("ar-SA", { weekday:"long", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit" })}.`
                  : " سيتواصل معك فريقنا قريباً لتأكيد الموعد."}
              </p>
              <p className="text-slate-400 text-sm mt-2">خلال 24 ساعة عمل على الأرجح</p>
            </div>

            <div className="p-6 space-y-3">
              {/* Chat CTA */}
              <a
                href={`${BASE_URL}/trial-status?phone=${encodeURIComponent(form.phone)}${bookingId ? `&bid=${bookingId}` : ""}`}
                className="flex items-center justify-between w-full bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl px-5 py-4 transition shadow-md shadow-primary/20"
              >
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5" />
                  <div className="text-right">
                    <p className="text-sm font-extrabold">تابع حجزك وتحدث معنا</p>
                    <p className="text-xs text-blue-100/80 font-normal">دردشة مباشرة مع فريق الدعم</p>
                  </div>
                </div>
                <ChevronLeft className="w-5 h-5 opacity-70" />
              </a>

              <button
                onClick={() => { setSubmitted(false); setForm({ name:"",phone:"",grade:"",bookingType:"online",subject:"",location:"",notes:"",preferredDate:"",preferredTime:"" }); }}
                className="w-full py-3 text-sm text-slate-500 hover:text-slate-700 border border-slate-200 rounded-2xl hover:border-slate-300 transition"
              >
                تقديم طلب جديد
              </button>
            </div>
          </div>
        ) : (
          /* ── Form ── */
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-100 shadow-lg p-8 space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 mb-1">بيانات الحجز</h2>
              <p className="text-slate-500 text-sm">جميع الحقول المُعلَّمة بنجمة مطلوبة</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm">{error}</div>
            )}

            {/* Name & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>الاسم الكامل <span className="text-red-500">*</span></label>
                <input name="name" value={form.name} onChange={handleChange} placeholder="محمد أحمد" className={inp} />
              </div>
              <div>
                <label className={lbl}>رقم الجوال <span className="text-red-500">*</span></label>
                <input name="phone" value={form.phone} onChange={handleChange} placeholder="05XXXXXXXX" dir="ltr" className={`${inp} text-right`} />
              </div>
            </div>

            {/* Grade */}
            <div>
              <label className={lbl}>الصف الدراسي <span className="text-red-500">*</span></label>
              <select name="grade" value={form.grade} onChange={handleChange} className={inp}>
                <option value="">اختر الصف الدراسي</option>
                {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>

            {/* Booking Type */}
            <div>
              <label className={lbl}>طريقة الحضور <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { val: "online", label: "أونلاين", sub: "عبر الإنترنت", icon: <Video className="w-5 h-5 text-blue-500 mb-0.5" /> },
                  { val: "in-person", label: "حضوري", sub: "في المنزل أو مركز", icon: <MapPin className="w-5 h-5 text-green-500 mb-0.5" /> },
                ].map(opt => (
                  <label key={opt.val} className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${form.bookingType === opt.val ? "border-primary bg-primary/5" : "border-slate-200 hover:border-slate-300"}`}>
                    <input type="radio" name="bookingType" value={opt.val} checked={form.bookingType === opt.val} onChange={handleChange} className="hidden" />
                    <div className={`w-4 h-4 shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${form.bookingType === opt.val ? "border-primary" : "border-slate-300"}`}>
                      {form.bookingType === opt.val && <div className="w-2 h-2 rounded-full bg-primary" />}
                    </div>
                    <div>{opt.icon}<p className="font-semibold text-slate-800 text-sm">{opt.label}</p><p className="text-slate-400 text-xs">{opt.sub}</p></div>
                  </label>
                ))}
              </div>
            </div>

            {/* Location — in-person only */}
            {form.bookingType === "in-person" && (
              <div>
                <label className={lbl}>الموقع / العنوان <span className="text-red-500">*</span></label>
                <input name="location" value={form.location} onChange={handleChange} placeholder="مثال: الرياض - حي الملقا" className={inp} />
                <p className="text-xs text-slate-400 mt-1.5">اكتب الحي أو المنطقة حتى نتمكن من إرسال مدرس قريب منك</p>
              </div>
            )}

            {/* Subject */}
            <div>
              <label className={lbl}>المادة المطلوبة <span className="text-slate-400 font-normal">(اختياري)</span></label>
              <select name="subject" value={form.subject} onChange={handleChange} className={inp}>
                <option value="">اختر المادة</option>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Preferred Date & Time */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="w-4 h-4 text-blue-600" />
                <p className="text-sm font-bold text-blue-800">الوقت المفضل للحصة <span className="text-slate-500 font-normal">(اختياري)</span></p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">التاريخ</label>
                  <input
                    type="date"
                    name="preferredDate"
                    value={form.preferredDate}
                    min={tomorrow()}
                    onChange={handleChange}
                    className={inp}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">الوقت</label>
                  <input
                    type="time"
                    name="preferredTime"
                    value={form.preferredTime}
                    onChange={handleChange}
                    className={inp}
                  />
                </div>
              </div>
              {form.preferredDate && form.preferredTime && (
                <div className="text-xs text-blue-700 bg-blue-100 rounded-xl px-3 py-2 font-semibold">
                  ✓ الوقت المختار: {new Date(`${form.preferredDate}T${form.preferredTime}`).toLocaleString("ar-SA", { weekday:"long", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit" })}
                </div>
              )}
            </div>

            {/* Notes */}
            <div>
              <label className={lbl}>ملاحظات إضافية <span className="text-slate-400 font-normal">(اختياري)</span></label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={3}
                placeholder="أي متطلبات أو معلومات إضافية تود مشاركتها..."
                className={`${inp} resize-none`}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl text-base transition-all shadow-md shadow-primary/25 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "جاري الإرسال..." : "احجز حصتك المجانية الآن →"}
            </button>

            <p className="text-center text-xs text-slate-400">
              بإرسال الطلب توافق على تواصل فريقنا معك لتأكيد الموعد
            </p>
          </form>
        )}
      </section>

      <Footer />
    </div>
  );
}
