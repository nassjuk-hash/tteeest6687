import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  Phone, Mail, MapPin, Send, Clock, MessageSquare,
  CheckCircle, ChevronLeft, Users, HeadphonesIcon
} from "lucide-react";

const CONTACT_INFO = [
  {
    icon: Phone,
    title: "اتصل بنا مباشرةً",
    value: "+965 9666 2785",
    sub: "متاح من الأحد إلى الخميس، ٨ص – ١٠م",
    href: "https://wa.me/96596662785",
    badge: "واتساب",
    badgeColor: "bg-emerald-100 text-emerald-700",
    grad: "from-emerald-500 to-teal-600",
    shadow: "shadow-emerald-100",
  },
  {
    icon: Mail,
    title: "البريد العام",
    value: "info@mr-jahebz.com",
    sub: "نرد على جميع الاستفسارات خلال ٢٤ ساعة",
    href: "mailto:info@mr-jahebz.com",
    badge: "استفسارات",
    badgeColor: "bg-blue-100 text-blue-700",
    grad: "from-blue-500 to-indigo-600",
    shadow: "shadow-blue-100",
  },
  {
    icon: HeadphonesIcon,
    title: "التوظيف والشراكات",
    value: "hr@mr-jahebz.com",
    sub: "للانضمام كمدرس أو لاستفسارات التعاون",
    href: "mailto:hr@mr-jahebz.com",
    badge: "توظيف",
    badgeColor: "bg-violet-100 text-violet-700",
    grad: "from-violet-500 to-purple-600",
    shadow: "shadow-violet-100",
  },
  {
    icon: MapPin,
    title: "موقعنا",
    value: "الكويت",
    sub: "نخدم الكويت والمنطقة العربية بالكامل",
    href: "https://maps.google.com/?q=Kuwait+City",
    badge: "الكويت",
    badgeColor: "bg-amber-100 text-amber-700",
    grad: "from-amber-500 to-orange-500",
    shadow: "shadow-amber-100",
  },
];

const FAQS = [
  { q: "كيف أحجز حصة مع مدرس؟", a: "اختر مادتك من صفحة التصفح حسب المنهج، ثم اختر مدرسك المناسب، وحدد الموعد المناسب لك. يمكنك البدء بحصة تجريبية مجانية." },
  { q: "هل يمكنني تغيير موعد الحصة؟", a: "نعم، يمكنك إعادة جدولة الحصة أو إلغاؤها قبل ٢٤ ساعة على الأقل من موعدها بدون أي رسوم." },
  { q: "ما هي طرق الدفع المتاحة؟", a: "نقبل البطاقات الائتمانية وبطاقات مدى وكيونت والتحويل البنكي. جميع المدفوعات بالدينار الكويتي (KWD)." },
  { q: "كيف أنضم كمدرس على المنصة؟", a: "تواصل معنا على hr@mr-jahebz.com أو أكمل نموذج التسجيل من صفحة 'انضم كمدرس'. سيراجع فريقنا طلبك خلال ٤٨ ساعة." },
  { q: "هل الحصة التجريبية مجانية تماماً؟", a: "نعم، أول حصة تجريبية مجانية بالكامل مع أي مدرس على المنصة." },
  { q: "كيف يتم اختيار المدرسين؟", a: "كل مدرس يمر بعملية تحقق صارمة من المؤهلات والخبرة وإجراء مقابلة تقييمية قبل الانضمام للمنصة." },
];

interface FormState {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  type: string;
}

export default function ContactPage() {
  const [form, setForm] = useState<FormState>({
    name: "", phone: "", email: "", subject: "", message: "", type: "general"
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.message) return;
    setSending(true);
    await new Promise(r => setTimeout(r, 1200));
    setSending(false);
    setSent(true);
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <Navbar />

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1B2B5E] via-[#1557B0] to-[#0e9488] pt-36 pb-32">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-white/5 translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] rounded-full bg-rose-500/10 -translate-x-1/3 translate-y-1/3 pointer-events-none" />

        <div className="relative max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 text-white text-sm font-bold px-4 py-2 rounded-full mb-8">
            <MessageSquare className="w-4 h-4" />
            نحن هنا لمساعدتك دائماً
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-4">
            تواصل معنا
          </h1>
          <p className="text-blue-100 text-lg max-w-xl mx-auto leading-relaxed">
            فريقنا جاهز للإجابة على جميع استفساراتك — نرد خلال ٢٤ ساعة عمل
          </p>
        </div>

        {/* Wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 70" fill="none" className="w-full">
            <path d="M0 70L60 62C120 54 240 38 360 32C480 26 600 38 720 42C840 46 960 46 1080 38C1200 30 1320 16 1380 9L1440 2V70H0Z" fill="#f9fafb"/>
          </svg>
        </div>
      </div>

      {/* ── Contact Cards ────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CONTACT_INFO.map((c) => {
            const Icon = c.icon;
            return (
              <a
                key={c.value}
                href={c.href}
                target={c.href.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                className={`group bg-white rounded-2xl p-6 flex flex-col border border-gray-100 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl ${c.shadow} shadow-md`}
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${c.grad} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full w-fit mb-3 ${c.badgeColor}`}>
                  {c.badge}
                </span>
                <h3 className="text-sm font-bold text-gray-500 mb-1">{c.title}</h3>
                <p className="text-base font-black text-gray-900 mb-2 break-all">{c.value}</p>
                <p className="text-xs text-gray-400 mt-auto leading-relaxed">{c.sub}</p>
              </a>
            );
          })}
        </div>
      </div>

      {/* ── Main: Form + Info ─────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">

          {/* ── Contact Form (3 cols) ────────────────────────────────────── */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-1 h-8 rounded-full bg-gradient-to-b from-rose-500 to-red-600" />
                <div>
                  <h2 className="text-xl font-black text-gray-900">أرسل لنا رسالة</h2>
                  <p className="text-sm text-gray-400 mt-0.5">سنرد عليك خلال ٢٤ ساعة</p>
                </div>
              </div>

              {sent ? (
                <div className="text-center py-16">
                  <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 mb-3">تم إرسال رسالتك!</h3>
                  <p className="text-gray-500 mb-8 max-w-xs mx-auto">
                    شكراً على تواصلك، سيرد فريقنا عليك خلال ٢٤ ساعة عمل على البريد الإلكتروني
                  </p>
                  <button
                    onClick={() => { setSent(false); setForm({ name:"",phone:"",email:"",subject:"",message:"",type:"general" }); }}
                    className="px-6 py-3 rounded-xl bg-gradient-to-l from-rose-500 to-red-600 text-white font-bold hover:opacity-90 transition-opacity"
                  >
                    إرسال رسالة أخرى
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Row 1 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">الاسم الكامل <span className="text-red-500">*</span></label>
                      <input
                        name="name" value={form.name} onChange={handleChange} required
                        placeholder="اسمك الكامل"
                        className="w-full border-2 border-gray-100 focus:border-blue-400 rounded-xl px-4 py-3 text-sm outline-none transition-colors bg-gray-50 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">رقم الهاتف</label>
                      <div className="relative">
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400 select-none">🇰🇼 +965</span>
                        <input
                          name="phone" value={form.phone} onChange={handleChange}
                          placeholder="XXXX XXXX"
                          className="w-full border-2 border-gray-100 focus:border-blue-400 rounded-xl px-4 py-3 pr-20 text-sm outline-none transition-colors bg-gray-50 focus:bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2 */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">البريد الإلكتروني</label>
                    <input
                      name="email" value={form.email} onChange={handleChange} type="email"
                      placeholder="example@email.com"
                      className="w-full border-2 border-gray-100 focus:border-blue-400 rounded-xl px-4 py-3 text-sm outline-none transition-colors bg-gray-50 focus:bg-white"
                    />
                  </div>

                  {/* Row 3 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">نوع الاستفسار</label>
                      <select
                        name="type" value={form.type} onChange={handleChange}
                        className="w-full border-2 border-gray-100 focus:border-blue-400 rounded-xl px-4 py-3 text-sm outline-none transition-colors bg-gray-50 focus:bg-white appearance-none cursor-pointer"
                      >
                        <option value="general">استفسار عام</option>
                        <option value="booking">حجز حصة</option>
                        <option value="tutor">الانضمام كمدرس</option>
                        <option value="technical">مشكلة تقنية</option>
                        <option value="payment">مدفوعات</option>
                        <option value="complaint">شكوى</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5">موضوع الرسالة</label>
                      <input
                        name="subject" value={form.subject} onChange={handleChange}
                        placeholder="موضوع رسالتك"
                        className="w-full border-2 border-gray-100 focus:border-blue-400 rounded-xl px-4 py-3 text-sm outline-none transition-colors bg-gray-50 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Row 4 */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1.5">رسالتك <span className="text-red-500">*</span></label>
                    <textarea
                      name="message" value={form.message} onChange={handleChange} required rows={5}
                      placeholder="اكتب رسالتك بالتفصيل وسنحرص على الرد عليك في أقرب وقت..."
                      className="w-full border-2 border-gray-100 focus:border-blue-400 rounded-xl px-4 py-3 text-sm outline-none transition-colors bg-gray-50 focus:bg-white resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sending || !form.name || !form.message}
                    className="w-full flex items-center justify-center gap-2.5 py-4 rounded-xl bg-gradient-to-l from-rose-500 to-red-600 text-white font-black text-base hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-200"
                  >
                    {sending ? (
                      <>
                        <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                        جاري الإرسال...
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        إرسال الرسالة
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* ── Side Info (2 cols) ───────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Working Hours */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-black text-gray-900">ساعات العمل</h3>
              </div>
              <div className="space-y-3">
                {[
                  { day: "الأحد – الخميس", time: "٨:٠٠ص – ١٠:٠٠م", active: true },
                  { day: "الجمعة",          time: "٢:٠٠م – ٨:٠٠م",  active: true },
                  { day: "السبت",           time: "مغلق",            active: false },
                ].map(({ day, time, active }) => (
                  <div key={day} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                    <span className="text-sm font-bold text-gray-900">{day}</span>
                    <span className={`text-sm font-bold ${active ? "text-emerald-600" : "text-red-400"}`}>{time}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* WhatsApp CTA */}
            <a
              href="https://wa.me/96596662785"
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-4 bg-gradient-to-l from-emerald-500 to-teal-600 rounded-3xl p-6 text-white hover:opacity-95 transition-all hover:shadow-xl hover:shadow-emerald-200 hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </div>
              <div>
                <p className="font-black text-base">تحدث معنا على واتساب</p>
                <p className="text-emerald-100 text-sm mt-0.5">+965 9666 2785</p>
              </div>
              <ChevronLeft className="w-5 h-5 mr-auto group-hover:-translate-x-1 transition-transform" />
            </a>

            {/* HR / Tutors */}
            <a
              href="mailto:hr@mr-jahebz.com"
              className="group flex items-center gap-4 bg-gradient-to-l from-violet-500 to-purple-600 rounded-3xl p-6 text-white hover:opacity-95 transition-all hover:shadow-xl hover:shadow-violet-200 hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                <Users className="w-7 h-7" />
              </div>
              <div>
                <p className="font-black text-base">انضم كمدرس</p>
                <p className="text-violet-100 text-sm mt-0.5">hr@mr-jahebz.com</p>
              </div>
              <ChevronLeft className="w-5 h-5 mr-auto group-hover:-translate-x-1 transition-transform" />
            </a>

          </div>
        </div>
      </div>

      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-black text-gray-900 mb-2">أسئلة شائعة</h2>
          <p className="text-gray-500 text-sm">إجابات على أكثر الأسئلة شيوعاً</p>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-right hover:bg-gray-50 transition-colors"
              >
                <span className="font-bold text-gray-900 text-sm">{faq.q}</span>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mr-4 transition-all duration-300 ${openFaq === i ? "bg-gradient-to-br from-rose-500 to-red-600 text-white rotate-90" : "bg-gray-100 text-gray-500"}`}>
                  <ChevronLeft className="w-4 h-4" />
                </div>
              </button>
              {openFaq === i && (
                <div className="px-5 pb-5 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-4">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}
