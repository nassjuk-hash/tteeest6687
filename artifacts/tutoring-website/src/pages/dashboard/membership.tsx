import { useState, useEffect } from "react";
import { Crown, Calendar, AlertCircle, CheckCircle, Clock, Shield, ChevronRight, Loader2, Star, XCircle, RefreshCcw, Zap } from "lucide-react";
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
        <circle cx="50" cy="50" r={r} stroke="#E2E8F0" strokeWidth="10" fill="none" />
        <circle
          cx="50" cy="50" r={r}
          stroke="url(#grad)" strokeWidth="10" fill="none"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#19A7CE" />
            <stop offset="100%" stopColor="#0B2447" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-[#0B2447]">{remaining}</span>
        <span className="text-[10px] text-gray-400 font-medium">من {total}</span>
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
        <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B2447] to-[#19A7CE] flex items-center justify-center shadow">
          <Crown className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">عضويتي</h1>
          <p className="text-sm text-gray-500">إدارة اشتراكاتك وخطط العضوية</p>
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

      {active.length === 0 && !loading && (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <Crown className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">لا يوجد اشتراك نشط</h3>
          <p className="text-sm text-gray-400 mb-6">اشترك الآن للوصول إلى جميع الخدمات الطبية</p>
          <a
            href="/packages"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0B2447] to-[#19A7CE] text-white text-sm font-bold shadow hover:opacity-90 transition"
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
        const pct = pkg.totalSessions > 0 ? Math.round((pkg.remainingSessions / pkg.totalSessions) * 100) : 0;
        return (
          <div key={pkg.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Top banner */}
            <div className="bg-gradient-to-r from-[#0B2447] via-[#19A7CE]/80 to-[#19A7CE] p-5 text-white">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">نشط</span>
                    {isExpiringSoon && (
                      <span className="text-xs bg-amber-400/90 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                        ينتهي قريباً
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-black">{pkg.packageName}</h2>
                  {pkg.packageDetails?.description && (
                    <p className="text-white/70 text-xs mt-1">{pkg.packageDetails.description}</p>
                  )}
                </div>
                <div className="text-left flex-shrink-0">
                  {pkg.packageDetails && (
                    <div>
                      {pkg.packageDetails.originalPrice && (
                        <div className="text-white/50 text-xs line-through">
                          {pkg.packageDetails.originalPrice.toLocaleString()} ر.س
                        </div>
                      )}
                      <div className="text-2xl font-black">
                        {pkg.packageDetails.price.toLocaleString()} <span className="text-base font-normal">ر.س</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3">
                {/* Sessions ring */}
                <div className="col-span-1 flex flex-col items-center gap-2">
                  <SessionRing remaining={pkg.remainingSessions} total={pkg.totalSessions} />
                  <span className="text-xs text-gray-500 text-center">الجلسات المتبقية</span>
                </div>

                {/* Info cards */}
                <div className="col-span-2 grid grid-cols-1 gap-2">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <Calendar className="w-4 h-4 text-[#19A7CE] flex-shrink-0" />
                    <div>
                      <div className="text-[10px] text-gray-400">تاريخ الاشتراك</div>
                      <div className="text-sm font-bold text-gray-800">{formatDate(pkg.purchasedAt)}</div>
                    </div>
                  </div>
                  <div className={`flex items-center gap-3 p-3 rounded-xl ${isExpiringSoon ? "bg-amber-50" : "bg-gray-50"}`}>
                    <Clock className={`w-4 h-4 flex-shrink-0 ${isExpiringSoon ? "text-amber-500" : "text-[#19A7CE]"}`} />
                    <div>
                      <div className="text-[10px] text-gray-400">تاريخ الانتهاء</div>
                      <div className={`text-sm font-bold ${isExpiringSoon ? "text-amber-600" : "text-gray-800"}`}>
                        {pkg.expiresAt ? formatDate(pkg.expiresAt) : "غير محدد"}
                        {days !== null && (
                          <span className="text-xs font-normal text-gray-400 mr-1">({days} يوم)</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <Zap className="w-4 h-4 text-[#19A7CE] flex-shrink-0" />
                    <div>
                      <div className="text-[10px] text-gray-400">استخدام الجلسات</div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#19A7CE] to-[#0B2447] rounded-full transition-all"
                            style={{ width: `${100 - pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-gray-700">{pkg.totalSessions - pkg.remainingSessions}/{pkg.totalSessions}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Features */}
              {pkg.packageDetails?.features && pkg.packageDetails.features.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">مزايا الخطة</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {pkg.packageDetails.features.map((f, i) => (
                      <div key={i} className={`flex items-center gap-2 text-sm ${f.included ? "text-gray-700" : "text-gray-300 line-through"}`}>
                        {f.included
                          ? <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                          : <XCircle className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />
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
                  <h4 className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">الصلاحيات</h4>
                  <div className="flex flex-wrap gap-2">
                    {pkg.packageDetails.permissions.map((p, i) => (
                      <span key={i} className="flex items-center gap-1 text-xs bg-[#19A7CE]/10 text-[#0B2447] px-2.5 py-1 rounded-full font-medium">
                        <Shield className="w-3 h-3" />
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Cancel renewal */}
              <div className="border-t border-gray-100 pt-4">
                {!showCancelConfirm ? (
                  <button
                    onClick={() => setShowCancelConfirm(true)}
                    className="flex items-center gap-2 text-sm text-red-500 hover:text-red-600 font-medium transition-colors"
                  >
                    <RefreshCcw className="w-4 h-4" />
                    إلغاء التجديد التلقائي
                  </button>
                ) : (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <p className="text-sm text-red-700 font-medium mb-3">هل أنت متأكد من إلغاء التجديد التلقائي؟ سيتواصل معك فريقنا لتأكيد الطلب.</p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleCancelRenewal}
                        disabled={cancelLoading}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 transition disabled:opacity-60"
                      >
                        {cancelLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "نعم، إلغاء التجديد"}
                      </button>
                      <button
                        onClick={() => setShowCancelConfirm(false)}
                        className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-200 transition"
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
        <div className="flex items-center justify-between p-4 bg-gradient-to-r from-[#F5A623]/10 to-[#19A7CE]/10 border border-[#F5A623]/30 rounded-2xl">
          <div>
            <p className="text-sm font-bold text-[#0B2447]">هل تريد ترقية عضويتك؟</p>
            <p className="text-xs text-gray-500">احصل على المزيد من الجلسات والمزايا المتقدمة</p>
          </div>
          <a
            href="/packages"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2447] text-white text-xs font-bold hover:bg-[#19A7CE] transition"
          >
            ترقية
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-gray-500 mb-3">سجل الاشتراكات السابقة</h3>
          <div className="space-y-2">
            {history.map(pkg => (
              <div key={pkg.id} className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-100 opacity-60">
                <div>
                  <div className="font-semibold text-sm text-gray-700">{pkg.packageName}</div>
                  <div className="text-xs text-gray-400">{formatDate(pkg.purchasedAt)}</div>
                </div>
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">منتهي</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
