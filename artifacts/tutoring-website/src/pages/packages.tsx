import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CheckCircle, XCircle, Loader2, Shield, Award, HeartPulse } from "lucide-react";
import { usePlatformSettings } from "@/contexts/SettingsContext";

interface PackageFeature {
  text: string;
  included: boolean;
}

interface PublicPackage {
  id: number;
  name: string;
  sessions: number;
  price: number;
  originalPrice: number | null;
  sessionDuration: string;
  validityDays: number;
  description: string | null;
  features: PackageFeature[];
  sortOrder: number;
}

export default function PackagesPage() {
  const [packages, setPackages] = useState<PublicPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public/packages")
      .then(r => r.json())
      .then((data: PublicPackage[]) => {
        setPackages(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F0F4FA]" dir="rtl">
      <Navbar />

      {/* ── Header ── */}
      <div className="relative overflow-hidden py-20 px-4 text-center" style={{ background: "linear-gradient(155deg, #060e24 0%, #0B2447 60%, #0e2a5a 100%)" }}>
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
            style={{ background: "rgba(25,167,206,0.15)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.3)" }}>
            <Shield className="w-4 h-4" />
            خطط العضوية
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white mb-4">
            اختر خطة عضويتك
          </h1>
          <p className="text-white/60 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            خطط عضوية مرنة مصممة لتلبية احتياجات المهنيين الطبيين والمستشفيات وشركات التأمين. احصل على وصول لبرامج CME المعتمدة وورش العمل والمحتوى الطبي المتخصص.
          </p>
        </div>
      </div>

      {/* ── Cards ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {loading ? (
          <div className="flex justify-center items-center py-24">
            <Loader2 className="w-10 h-10 animate-spin" style={{ color: "#19A7CE" }} />
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-24 text-slate-400 text-lg">لا توجد خطط عضوية متاحة حالياً</div>
        ) : (
          <div className={`grid gap-6 ${
            packages.length === 1 ? "grid-cols-1 max-w-sm mx-auto" :
            packages.length === 2 ? "grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto" :
            packages.length === 3 ? "grid-cols-1 sm:grid-cols-3" :
            "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          }`}>
            {packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}

        {/* Benefits strip */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: Award, title: "ساعات CME معتمدة", desc: "احصل على ساعات تعليم طبي مستمر معتمدة دولياً" },
            { icon: Shield, title: "شهادات إلكترونية", desc: "شهادات رقمية موثقة تُضاف لملفك المهني" },
            { icon: HeartPulse, title: "دعم متواصل", desc: "فريق متخصص يدعمك طوال فترة عضويتك" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4 bg-white rounded-2xl p-5 border border-slate-100">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(11,36,71,0.08)" }}>
                <Icon className="w-5 h-5" style={{ color: "#0B2447" }} />
              </div>
              <div>
                <h4 className="font-bold text-sm mb-1" style={{ color: "#0B2447" }}>{title}</h4>
                <p className="text-slate-500 text-xs leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}

function PackageCard({ pkg }: { pkg: PublicPackage }) {
  const { currencySymbol } = usePlatformSettings();
  const sessionsLabel =
    pkg.sessions === 1 ? "جلسة واحدة" :
    pkg.sessions === 2 ? "جلستان" :
    `${pkg.sessions} جلسات`;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col overflow-hidden hover:shadow-md transition-shadow">
      {/* Card Header */}
      <div className="pt-7 pb-5 px-6 text-center border-b border-slate-100">
        <h3 className="text-xl font-bold text-[#1557B0] mb-4">{pkg.name}</h3>

        {/* Original price */}
        {pkg.originalPrice && (
          <p className="text-slate-400 text-sm line-through mb-1">
            {pkg.originalPrice.toLocaleString("ar-SA")} {currencySymbol}
          </p>
        )}

        {/* Current price */}
        <div className="flex items-end justify-center gap-1">
          <span className="text-5xl font-black text-[#1B2B5E]">
            {pkg.price.toLocaleString("ar-SA")}
          </span>
          <span className="text-slate-500 text-base mb-2">{currencySymbol}</span>
        </div>
      </div>

      {/* Sessions + Duration */}
      <div className="flex items-center justify-center gap-6 py-4 px-6 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-1.5 text-slate-600 text-sm font-medium">
          <CheckCircle className="w-4 h-4 text-[#1557B0]" />
          {sessionsLabel}
        </div>
        <div className="flex items-center gap-1.5 text-slate-600 text-sm font-medium">
          <CheckCircle className="w-4 h-4 text-[#1557B0]" />
          دقيقة {pkg.sessionDuration}
        </div>
      </div>

      {/* Features */}
      <div className="flex-1 px-6 py-5 space-y-3">
        {pkg.features.length === 0 && (
          <p className="text-slate-400 text-sm text-center">لا توجد ميزات محددة</p>
        )}
        {pkg.features.map((f, i) => (
          <div key={i} className="flex items-start gap-2.5">
            {f.included ? (
              <CheckCircle className="w-4.5 h-4.5 text-[#1557B0] flex-shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4.5 h-4.5 text-slate-300 flex-shrink-0 mt-0.5" />
            )}
            <span className={`text-sm leading-relaxed ${f.included ? "text-slate-700" : "text-slate-400"}`}>
              {f.text}
            </span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="px-6 pb-6">
        <button
          className="w-full text-white font-bold py-3 rounded-xl transition-all text-base hover:opacity-90 active:scale-[.98]"
          style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
        >
          اشترك الآن
        </button>
      </div>
    </div>
  );
}
