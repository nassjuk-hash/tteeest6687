import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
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
      <div className="text-center pt-14 pb-10 px-4">
        <h1 className="text-4xl sm:text-5xl font-black text-[#1B2B5E] mb-4">
          باقاتنا التعليمية
        </h1>
        <p className="text-slate-500 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          نقدم باقات استشارية شاملة لدعم رحلة أبنائكم التعليمية، تشمل جلسات فردية، خطط مرشدة، تقارير تقييم، وبرامج إرشادية بإشراف عملي، تقارير مرحلية بالإضافة إلى روابط مساعدة وملفات إثرائية لضمان نجاح أبنائكم الأكاديمي والتربوي.
        </p>
      </div>

      {/* ── Cards ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        {loading ? (
          <div className="flex justify-center items-center py-24">
            <Loader2 className="w-10 h-10 text-[#1557B0] animate-spin" />
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-24 text-slate-400 text-lg">لا توجد باقات متاحة حالياً</div>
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
      </div>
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
        <button className="w-full bg-[#1557B0] hover:bg-[#1248a0] text-white font-bold py-3 rounded-xl transition-colors text-base shadow-sm shadow-blue-900/20">
          احجز استشارتك الآن
        </button>
      </div>
    </div>
  );
}
