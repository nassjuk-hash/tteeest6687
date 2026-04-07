import { useState, useEffect } from "react";
import { Crown, Calendar, AlertCircle, CheckCircle, Clock, Shield, ChevronRight, Loader2, Star, XCircle, RefreshCcw, Zap, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface StudentPackage {
  id: number;
  packageId: number;
  packageName: string;
  remainingSessions: number;
  totalSessions: number;
  purchasedAt: string;
  expiresAt: string | null;
  isActive: boolean;
  packageDetails: {
    name: string;
    price: number;
    originalPrice: number | null;
    validityDays: number;
    sessions: number;
    features: { text: string; included: boolean }[];
    permissions: string[];
    description: string | null;
  } | null;
}

const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_AR[d.getMonth()]} ${d.getFullYear()}`;
}

function daysLeft(iso: string | null) {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function SessionRing({ remaining, total }: { remaining: number; total: number }) {
  const pct = total > 0 ? (remaining / total) * 100 : 0;
  const r = 42;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return (
    <div className="relative w-28 h-28 mx-auto">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r={r} stroke="#1e3a5f" strokeWidth="10" fill="none" />
        <circle
          cx="50" cy="50" r={r}
          stroke="url(#grad2)" strokeWidth="10" fill="none"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
        <defs>
          <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#19A7CE" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-white">{remaining}</span>
        <span className="text-[10px] text-white/50 font-medium">من {total}</span>
      </div>
    </div>
  );
}

export default function MembershipPage() {
  const { token } = useAuth();
  const [packages, setPackages] = useState<StudentPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/student/my-packages", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => { setPackages(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => { setError("فشل جلب بيانات الاشتراك"); setLoading(false); });
  }, [token]);

  const handleCancelRenewal = async () => {
    setCancelLoading(true);
    try {
      const r = await fetch("/api/auth/student/request-cancel-renewal", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) {
        setCancelSuccess(true);
        setShowCancelConfirm(false);
      }
    } finally {
      setCancelLoading(false);
    }
  };

  const active = packages.filter(p => p.isActive);
  const history = packages.filter(p => !p.isActive);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
          <p className="text-sm text-gray-400">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg shadow-[#F5A623]/30" style={{ background: "linear-gradient(135deg, #F5A623, #e8960e)" }}>
          <Crown className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">عضويتي</h1>
          <p className="text-sm text-gray-400">إدارة اشتراكاتك وخطط العضوية</p>
        </div>
      </div>

      {cancelSuccess && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">تم إرسال طلب إلغاء التجديد التلقائي. سيتواصل معك فريقنا خلال 24 ساعة.</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* No subscription */}
      {active.length === 0 && !loading && (
        <div className="text-center py-16 rounded-2xl shadow-sm" style={{ background: "white", border: "1px solid #f1f5f9" }}>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "linear-gradient(135deg, rgba(245,166,35,0.08), rgba(245,166,35,0.05))", border: "1px solid rgba(245,166,35,0.12)" }}>
            <Crown className="w-8 h-8 text-[#F5A623]/40" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">لا يوجد اشتراك نشط</h3>
          <p className="text-sm text-gray-400 mb-6">اشترك الآن للوصول إلى جميع الخدمات</p>
          <a
            href="/packages"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-bold shadow-lg shadow-[#0B2447]/20 hover:opacity-90 transition"
            style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
          >
            <Star className="w-4 h-4" />
            عرض خطط العضوية
          </a>
        </div>
      )}

      {/* Active Subscriptions */}
      {active.map(pkg => {
        const days = daysLeft(pkg.expiresAt);
        const isExpiringSoon = days !== null && days <= 14;
        const usedPct = pkg.totalSessions > 0 ? Math.round(((pkg.totalSessions - pkg.remainingSessions) / pkg.totalSessions) * 100) : 0;
        return (
          <div key={pkg.id} className="rounded-2xl overflow-hidden shadow-xl shadow-[#0B2447]/15">
            {/* Premium banner */}
            <div className="relative overflow-hidden p-6 text-white" style={{ background: "linear-gradient(135deg, #0B2447 0%, #0d3057 50%, #19A7CE 100%)" }}>
              <div className="absolute -top-8 -left-8 w-32 h-32 rounded-full opacity-10 bg-white" />
              <div className="absolute -bottom-6 right-12 w-24 h-24 rounded-full opacity-8" style={{ background: "rgba(245,166,35,0.2)" }} />
              <div className="absolute top-4 left-4 opacity-5">
                <Sparkles className="w-20 h-20" />
              </div>

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)" }}>
                      ✓ نشط
                    </span>
                    {isExpiringSoon && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(245,166,35,0.85)", color: "#7a3f00" }}>
                        ينتهي قريباً
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-black">{pkg.packageName}</h2>
                  {pkg.packageDetails?.description && (
                    <p className="text-white/60 text-xs mt-1">{pkg.packageDetails.description}</p>
                  )}
                </div>
                {pkg.packageDetails && (
                  <div className="text-left flex-shrink-0">
                    {pkg.packageDetails.originalPrice && (
                      <div className="text-white/40 text-xs line-through">
                        {pkg.packageDetails.originalPrice.toLocaleString()} ر.س
                      </div>
                    )}
                    <div className="text-2xl font-black">
                      {pkg.packageDetails.price.toLocaleString()} <span className="text-sm font-normal opacity-70">ر.س</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Sessions ring inside banner */}
              <div className="relative mt-5 flex items-center gap-5">
                <SessionRing remaining={pkg.remainingSessions} total={pkg.totalSessions} />
                <div className="flex-1 space-y-2">
                  <div>
                    <span className="text-white/50 text-xs">استخدام الجلسات</span>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.15)" }}>
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${usedPct}%`, background: "linear-gradient(90deg, #19A7CE, white)" }}
                        />
                      </div>
                      <span className="text-xs font-bold text-white">{pkg.totalSessions - pkg.remainingSessions}/{pkg.totalSessions}</span>
                    </div>
                  </div>
                  <div className="text-xs text-white/50">
                    <div>اشتراك: <span className="text-white font-medium">{formatDate(pkg.purchasedAt)}</span></div>
                    {pkg.expiresAt && (
                      <div className={isExpiringSoon ? "text-[#F5A623] font-medium" : ""}>
                        انتهاء: <span className="font-medium">{formatDate(pkg.expiresAt)}{days !== null ? ` (${days} يوم)` : ""}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Details section */}
            <div className="p-5 space-y-5" style={{ background: "white" }}>
              {/* Features */}
              {pkg.packageDetails?.features && pkg.packageDetails.features.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">مزايا الخطة</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {pkg.packageDetails.features.map((f, i) => (
                      <div key={i} className={`flex items-center gap-2.5 text-sm py-2 px-3 rounded-xl ${f.included ? "text-gray-700" : "text-gray-300 line-through"}`} style={{ background: f.included ? "#f8fafc" : "transparent" }}>
                        {f.included
                          ? <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0"><CheckCircle className="w-3 h-3 text-green-500" /></div>
                          : <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0"><XCircle className="w-3 h-3 text-gray-300" /></div>
                        }
                        {f.text}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Permissions */}
              {pkg.packageDetails?.permissions && pkg.packageDetails.permissions.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">الصلاحيات</h4>
                  <div className="flex flex-wrap gap-2">
                    {pkg.packageDetails.permissions.map((p, i) => (
                      <span key={i} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium" style={{ background: "rgba(25,167,206,0.08)", color: "#0B2447", border: "1px solid rgba(25,167,206,0.15)" }}>
                        <Shield className="w-3 h-3 text-[#19A7CE]" />
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Cancel renewal */}
              <div style={{ borderTop: "1px solid #f1f5f9" }} className="pt-4">
                {!showCancelConfirm ? (
                  <button
                    onClick={() => setShowCancelConfirm(true)}
                    className="flex items-center gap-2 text-sm text-red-400 hover:text-red-500 font-medium transition-colors"
                  >
                    <RefreshCcw className="w-4 h-4" />
                    إلغاء التجديد التلقائي
                  </button>
                ) : (
                  <div className="rounded-xl p-4" style={{ background: "#fef2f2", border: "1px solid #fecaca" }}>
                    <p className="text-sm text-red-700 font-medium mb-3">هل أنت متأكد من إلغاء التجديد التلقائي؟ سيتواصل معك فريقنا لتأكيد الطلب.</p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleCancelRenewal}
                        disabled={cancelLoading}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 text-white rounded-xl text-sm font-bold transition disabled:opacity-60"
                        style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)" }}
                      >
                        {cancelLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، إلغاء التجديد"}
                      </button>
                      <button
                        onClick={() => setShowCancelConfirm(false)}
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold transition"
                        style={{ background: "#f1f5f9", color: "#374151" }}
                      >
                        تراجع
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Upgrade CTA */}
      {active.length > 0 && (
        <div className="flex items-center justify-between p-5 rounded-2xl shadow-sm" style={{ background: "linear-gradient(135deg, rgba(245,166,35,0.06), rgba(25,167,206,0.06))", border: "1px solid rgba(245,166,35,0.20)" }}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-[#F5A623]" />
              <p className="text-sm font-black text-[#0B2447]">هل تريد ترقية عضويتك؟</p>
            </div>
            <p className="text-xs text-gray-400">احصل على المزيد من الجلسات والمزايا المتقدمة</p>
          </div>
          <a
            href="/packages"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold transition shadow-md"
            style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
          >
            ترقية
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div>
          <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">سجل الاشتراكات السابقة</h3>
          <div className="space-y-2">
            {history.map(pkg => (
              <div key={pkg.id} className="flex items-center justify-between p-4 rounded-xl opacity-50" style={{ background: "white", border: "1px solid #f1f5f9" }}>
                <div>
                  <div className="font-semibold text-sm text-gray-700">{pkg.packageName}</div>
                  <div className="text-xs text-gray-400">{formatDate(pkg.purchasedAt)}</div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: "#f1f5f9", color: "#64748b" }}>منتهي</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
