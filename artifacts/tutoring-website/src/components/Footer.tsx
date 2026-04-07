import { Phone, Mail, MapPin, ArrowLeft, Send, Users, Star, HeartPulse, BookOpen, Shield, Globe } from "lucide-react";
import { Link } from "wouter";

export function Footer() {
  const quickLinks = [
    { label: "الخبراء الطبيون", href: "/tutors", icon: Users },
    { label: "دورات التعليم الطبي المستمر", href: "/trial-booking", icon: HeartPulse },
    { label: "التخصصات الطبية", href: "/subjects", icon: BookOpen },
    { label: "آراء الأعضاء", href: "/#testimonials", icon: Star },
    { label: "انضم كخبير طبي", href: "/become-tutor", icon: ArrowLeft },
    { label: "خطط العضوية", href: "/packages", icon: Shield },
  ];

  const serviceLinks = [
    { label: "ورش إدارة المخاطر", href: "/trial-booking" },
    { label: "ندوات المسؤولية الطبية", href: "/trial-booking" },
    { label: "الوحدات التعليمية الإلكترونية", href: "/subjects" },
    { label: "إدارة المطالبات الذكية", href: "/insurance" },
    { label: "شركات التأمين الطبي", href: "/insurance" },
    { label: "مكتبة الأبحاث", href: "/library" },
  ];

  const socialLinks = [
    {
      label: "LinkedIn",
      href: "https://www.westasiaml.com",
      color: "from-blue-600 to-blue-700",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
      ),
    },
    {
      label: "Twitter",
      href: "#",
      color: "from-sky-500 to-blue-600",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      ),
    },
    {
      label: "Facebook",
      href: "#",
      color: "from-blue-600 to-blue-700",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      ),
    },
    {
      label: "Website",
      href: "https://www.westasiaml.com",
      color: "from-teal-500 to-cyan-600",
      icon: <Globe className="w-4 h-4" />,
    },
  ];

  return (
    <footer className="relative overflow-hidden" dir="rtl">
      {/* ── Background ── */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, #060e24 0%, #0B2447 40%, #0a1e3d 70%, #050c1e 100%)" }} />

      {/* Floating orbs */}
      <div className="absolute top-0 right-1/4 w-80 h-80 rounded-full opacity-[0.08]"
        style={{ background: "radial-gradient(circle, #19A7CE 0%, transparent 70%)", transform: "translate(30%, -40%)" }} />
      <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full opacity-[0.05]"
        style={{ background: "radial-gradient(circle, #F5A623 0%, transparent 70%)", transform: "translate(-30%, 40%)" }} />

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)", backgroundSize: "32px 32px" }} />

      {/* ── Top newsletter strip ── */}
      <div className="relative border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-right">
              <p className="text-white/90 font-bold text-lg">ابق على اطلاع بأحدث المستجدات الطبية</p>
              <p className="text-white/50 text-sm mt-0.5">اشترك في النشرة البريدية للحصول على أحدث الأبحاث والبرامج</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:opacity-90 active:scale-95 whitespace-nowrap"
                style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)" }}
              >
                <Send className="w-4 h-4" />
                اشتراك
              </button>
              <input
                type="email"
                placeholder="بريدك الإلكتروني..."
                className="flex-1 sm:w-64 bg-white/[0.07] border border-white/[0.12] rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-cyan-400/60 focus:bg-white/10 transition-all text-right"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">

          {/* Col 1 — Brand (4 cols) */}
          <div className="md:col-span-4">
            {/* Logo */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #19A7CE, #0B2447)" }}>
                <HeartPulse className="w-7 h-7 text-white" />
              </div>
              <div>
                <div className="text-xl font-black text-white tracking-tight">WACML</div>
                <div className="text-[11px] text-white/50">West Asia Medical Liability</div>
              </div>
            </div>

            <p className="text-white/55 text-sm leading-relaxed mb-6">
              منصة إقليمية متخصصة في إدارة المسؤولية الطبية، تجمع بين التعليم الطبي المستمر، وورش إدارة المخاطر، وتحليل البيانات بالذكاء الاصطناعي لتطوير القطاع الصحي في غرب آسيا.
            </p>

            {/* Stats pills */}
            <div className="flex gap-3 mb-8 flex-wrap">
              {[["500+", "عضو"], ["CME+", "ساعات معتمدة"], ["50+", "برنامج"]].map(([num, label]) => (
                <div key={label} className="px-3 py-1.5 rounded-lg text-center"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <div className="text-base font-bold text-white">{num}</div>
                  <div className="text-[10px] text-white/45">{label}</div>
                </div>
              ))}
            </div>

            {/* Social icons */}
            <div className="flex gap-2.5">
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br ${s.color} text-white transition-all duration-200 hover:scale-110 hover:shadow-lg`}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Col 2 — Quick links (3 cols) */}
          <div className="md:col-span-3">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-1 h-5 rounded-full" style={{ background: "linear-gradient(to bottom, #19A7CE, #0B2447)" }} />
              <h3 className="font-bold text-white text-base">روابط سريعة</h3>
            </div>
            <ul className="space-y-1">
              {quickLinks.map((link) => {
                const Icon = link.icon;
                const isExternal = link.href.startsWith("/#");
                return (
                  <li key={link.label}>
                    {isExternal ? (
                      <a
                        href={link.href}
                        className="group flex items-center gap-3 py-2 px-3 rounded-lg text-white/55 text-sm transition-all duration-200 hover:text-white hover:bg-white/[0.06]"
                      >
                        <Icon className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-cyan-400 transition-all flex-shrink-0" />
                        <span className="group-hover:translate-x-[-2px] transition-transform duration-200">{link.label}</span>
                        <ArrowLeft className="w-3 h-3 opacity-0 group-hover:opacity-60 mr-auto transition-all duration-200 flex-shrink-0" />
                      </a>
                    ) : (
                      <Link href={link.href}>
                        <span className="group flex items-center gap-3 py-2 px-3 rounded-lg text-white/55 text-sm transition-all duration-200 hover:text-white hover:bg-white/[0.06] cursor-pointer">
                          <Icon className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-cyan-400 transition-all flex-shrink-0" />
                          <span className="group-hover:translate-x-[-2px] transition-transform duration-200">{link.label}</span>
                          <ArrowLeft className="w-3 h-3 opacity-0 group-hover:opacity-60 mr-auto transition-all duration-200 flex-shrink-0" />
                        </span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Col 3 — Services + Contact (5 cols) */}
          <div className="md:col-span-5">
            {/* Services */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-5 rounded-full" style={{ background: "linear-gradient(to bottom, #F5A623, #f97316)" }} />
                <h3 className="font-bold text-white text-base">خدماتنا</h3>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {serviceLinks.map((link) => (
                  <Link href={link.href} key={link.label}>
                    <span className="block py-2 px-3 rounded-lg text-white/50 text-xs transition-all duration-200 hover:text-white hover:bg-white/[0.06] cursor-pointer">
                      {link.label}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Contact */}
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-5 rounded-full" style={{ background: "linear-gradient(to bottom, #19A7CE, #0B2447)" }} />
              <h3 className="font-bold text-white text-base">تواصل معنا</h3>
            </div>
            <div className="space-y-3">
              {[
                {
                  icon: Phone,
                  label: "+965 9666 2785",
                  sub: "واتساب - متاح من 8 ص - 10 م",
                  color: "from-green-500 to-emerald-600",
                  href: "https://wa.me/96596662785",
                },
                {
                  icon: Mail,
                  label: "info@westasiaml.com",
                  sub: "نرد خلال 24 ساعة عمل",
                  color: "from-cyan-500 to-blue-600",
                  href: "mailto:info@westasiaml.com",
                },
                {
                  icon: MapPin,
                  label: "الكويت – غرب آسيا",
                  sub: "نخدم دول غرب آسيا والمنطقة العربية",
                  color: "from-orange-400 to-orange-500",
                  href: "https://maps.google.com/?q=Kuwait+City",
                },
              ].map(({ icon: Icon, label, sub, color, href }) => (
                <a
                  key={label}
                  href={href}
                  className="group flex items-center gap-4 p-3.5 rounded-xl transition-all duration-200 hover:bg-white/[0.05]"
                  style={{ border: "1px solid rgba(255,255,255,0.06)" }}
                >
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-right flex-1 min-w-0">
                    <div className="text-white/85 text-sm font-medium truncate">{label}</div>
                    <div className="text-white/40 text-xs mt-0.5">{sub}</div>
                  </div>
                </a>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="relative border-t border-white/[0.06]">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-3/4"
          style={{ background: "linear-gradient(to right, transparent, rgba(25,167,206,0.6), rgba(11,36,71,0.6), transparent)" }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-white/35 text-xs">
              جميع الحقوق محفوظة © {new Date().getFullYear()} WACML – West Asia Center for Medical Liability
            </p>
            <div className="flex gap-5">
              {[
                { label: "سياسة الخصوصية", href: "#" },
                { label: "شروط الاستخدام", href: "#" },
                { label: "اتصل بنا", href: "/contact" },
              ].map(({ label, href }) => (
                <a key={label} href={href} className="text-white/35 text-xs hover:text-white/70 transition-colors">
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
