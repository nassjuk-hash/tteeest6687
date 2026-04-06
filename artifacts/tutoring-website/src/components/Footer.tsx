import { Phone, Mail, MapPin, ArrowLeft, Send, BookOpen, Users, Star, Calendar } from "lucide-react";
import { Link } from "wouter";

export function Footer() {
  const quickLinks = [
    { label: "تصفح المدرسين", href: "/tutors", icon: Users },
    { label: "احجز حصة تجريبية", href: "/checkout", icon: Calendar },
    { label: "المواد الدراسية", href: "/#subjects", icon: BookOpen },
    { label: "آراء الطلاب", href: "/#testimonials", icon: Star },
    { label: "انضم كمدرس", href: "/apply-tutor", icon: ArrowLeft },
    { label: "باقاتنا التعليمية", href: "/curricula", icon: BookOpen },
  ];

  const socialLinks = [
    {
      label: "Instagram",
      href: "#",
      color: "from-pink-500 to-orange-400",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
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
      label: "YouTube",
      href: "#",
      color: "from-red-500 to-red-600",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      ),
    },
  ];

  return (
    <footer className="relative overflow-hidden" dir="rtl">
      {/* ── Background layers ── */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, #0a0f2c 0%, #0f1b3d 35%, #0d1540 60%, #080d24 100%)" }} />

      {/* Floating orbs */}
      <div className="absolute top-0 right-1/4 w-80 h-80 rounded-full opacity-[0.07]"
        style={{ background: "radial-gradient(circle, #3B82F6 0%, transparent 70%)", transform: "translate(30%, -40%)" }} />
      <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full opacity-[0.06]"
        style={{ background: "radial-gradient(circle, #F5A623 0%, transparent 70%)", transform: "translate(-30%, 40%)" }} />
      <div className="absolute top-1/2 left-0 w-64 h-64 rounded-full opacity-[0.05]"
        style={{ background: "radial-gradient(circle, #8B5CF6 0%, transparent 70%)", transform: "translate(-50%, -50%)" }} />

      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{ backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)", backgroundSize: "32px 32px" }} />

      {/* ── Top newsletter strip ── */}
      <div className="relative border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-right">
              <p className="text-white/90 font-bold text-lg">ابق على اطلاع دائم بآخر مستجداتنا</p>
              <p className="text-white/50 text-sm mt-0.5">اشترك في نشرتنا البريدية ولا تفوّت أي جديد</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all hover:opacity-90 active:scale-95 whitespace-nowrap"
                style={{ background: "linear-gradient(135deg, #1557B0, #1BB5C1)" }}
              >
                <Send className="w-4 h-4" />
                اشتراك
              </button>
              <input
                type="email"
                placeholder="بريدك الإلكتروني..."
                className="flex-1 sm:w-64 bg-white/[0.07] border border-white/[0.12] rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 outline-none focus:border-blue-400/60 focus:bg-white/10 transition-all text-right"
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
            <div className="mb-5">
              <img
                src={`${import.meta.env.BASE_URL}logo.png`}
                alt="مستر جاهز"
                className="h-16 w-auto object-contain brightness-0 invert"
              />
            </div>

            <p className="text-white/55 text-sm leading-relaxed mb-6">
              منصة التعليم الخصوصي الأولى في المنطقة. نربط الطلاب بأفضل المدرسين المتخصصين لتحقيق النجاح الأكاديمي وبناء مستقبل مشرق.
            </p>

            {/* Stats pills */}
            <div className="flex gap-3 mb-8 flex-wrap">
              {[["7+", "مدرسين"], ["3+", "طلاب"], ["5+", "مواد"]].map(([num, label]) => (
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
                  className={`w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br ${s.color} text-white transition-all duration-200 hover:scale-110 hover:shadow-lg hover:shadow-current/30`}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Col 2 — Quick links (3 cols) */}
          <div className="md:col-span-3">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-1 h-5 rounded-full" style={{ background: "linear-gradient(to bottom, #1557B0, #1BB5C1)" }} />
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
                        <Icon className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-blue-400 transition-all flex-shrink-0" />
                        <span className="group-hover:translate-x-[-2px] transition-transform duration-200">{link.label}</span>
                        <ArrowLeft className="w-3 h-3 opacity-0 group-hover:opacity-60 mr-auto transition-all duration-200 flex-shrink-0" />
                      </a>
                    ) : (
                      <Link href={link.href}>
                        <span className="group flex items-center gap-3 py-2 px-3 rounded-lg text-white/55 text-sm transition-all duration-200 hover:text-white hover:bg-white/[0.06] cursor-pointer">
                          <Icon className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-blue-400 transition-all flex-shrink-0" />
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

          {/* Col 3 — Contact (5 cols) */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-1 h-5 rounded-full" style={{ background: "linear-gradient(to bottom, #F5A623, #f97316)" }} />
              <h3 className="font-bold text-white text-base">تواصل معنا</h3>
            </div>

            <div className="space-y-3 mb-8">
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
                  label: "info@mr-jahebz.com",
                  sub: "نرد خلال 24 ساعة",
                  color: "from-blue-500 to-blue-600",
                  href: "mailto:info@mr-jahebz.com",
                },
                {
                  icon: MapPin,
                  label: "الكويت",
                  sub: "نخدم الكويت والمنطقة العربية",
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

            {/* App badges */}
            <div>
              <p className="text-white/40 text-xs mb-3">حمّل التطبيق على:</p>
              <div className="flex gap-3 flex-wrap">
                {[
                  { store: "App Store", sub: "Download on the", color: "#1c1c1e" },
                  { store: "Google Play", sub: "GET IT ON", color: "#1c1c1e" },
                ].map(({ store, sub, color }) => (
                  <a
                    key={store}
                    href="#"
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all hover:scale-105 hover:opacity-90"
                    style={{ background: color, border: "1px solid rgba(255,255,255,0.15)", minWidth: "130px" }}
                  >
                    {store === "App Store" ? (
                      <svg width="18" height="18" viewBox="0 0 22 22" fill="white">
                        <path d="M16.2 11.6c0-3.2 2.6-4.7 2.7-4.8C17.2 4.4 15 4.1 14.1 4c-2-.2-3.8 1.2-4.8 1.2C8.2 5.2 6.7 4 5 4.1 3.1 4.2 1.4 5.3.6 7c-1.7 3.5-.4 8.7 1.2 11.5.8 1.4 1.8 2.9 3.1 2.8 1.2-.1 1.7-.8 3.2-.8s2 .8 3.2.7c1.3 0 2.2-1.4 3-2.8.9-1.6 1.3-3.1 1.3-3.2-.1 0-2.6-1-2.6-4.1l.1-.5zM13.1 2.6c.7-.8 1.1-1.9 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.1 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 22 22" fill="none">
                        <path d="M3.2 1.4A1.5 1.5 0 001 2.7v16.6a1.5 1.5 0 002.2 1.3L18.4 12 3.2 1.4z" fill="#4CAF50"/>
                        <path d="M18.4 12L3.2 20.6a1.5 1.5 0 002.4.5l11.5-6.6L18.4 12z" fill="#1565C0"/>
                        <path d="M18.4 12l-1.3-.7L5.6 4.9a1.5 1.5 0 00-2.4.5L18.4 12z" fill="#FF3D00"/>
                        <path d="M3.2 1.4l14.9 8.6 1.3-.8L5.6 4.9a1.5 1.5 0 00-2.4-.8L3 1.5l.2-.1z" fill="#FFD600"/>
                      </svg>
                    )}
                    <div>
                      <div className="text-[8px] text-white/60 leading-none">{sub}</div>
                      <div className="text-xs font-bold text-white leading-tight">{store}</div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="relative border-t border-white/[0.06]">
        {/* Gradient separator line */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-3/4"
          style={{ background: "linear-gradient(to right, transparent, rgba(21,87,176,0.6), rgba(27,181,193,0.6), transparent)" }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-white/35 text-xs">
              جميع الحقوق محفوظة © {new Date().getFullYear()} مستر جاهز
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
