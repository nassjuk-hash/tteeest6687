import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import {
  BookOpen, Lock, Download, Search, FileText, File,
  FileImage, Shield, Crown, Star, Filter, Loader2,
  X, ChevronRight, Award, CheckCircle, Users,
  GraduationCap, Microscope, Scale, HeartPulse, Globe,
  FlaskConical, Stethoscope, BarChart2,
} from "lucide-react";

const NAVY = "#0B2447";
const TEAL = "#19A7CE";
const GOLD = "#F5A623";
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/* ── Types ────────────────────────────────────────────────────────────────── */
interface LibraryItem {
  id: number;
  title: string;
  description: string | null;
  file_type: string | null;
  category: string;
  required_membership: "free" | "member" | "professional" | "premium";
  author: string | null;
  tags: string[];
  download_count: number;
  created_at: string;
}

type MemberTier = "free" | "member" | "professional" | "premium";

/* ── Package → tier mapping ─────────────────────────────────────────────── */
const PKG_TIER: Record<number, MemberTier> = {
  17: "member",
  18: "professional",
  19: "premium",
  20: "premium",
};
const TIER_RANK: Record<MemberTier, number> = {
  free: 0, member: 1, professional: 2, premium: 3,
};

/* ── Tier config ─────────────────────────────────────────────────────────── */
const TIER_CFG: Record<MemberTier, {
  label: string; labelEn: string; icon: React.ElementType;
  bg: string; text: string; border: string; badgeBg: string;
  lockGradient: string;
}> = {
  free: {
    label: "مجاني", labelEn: "Free",
    icon: BookOpen,
    bg: "from-emerald-500 to-teal-500", text: "text-emerald-700",
    border: "border-emerald-200", badgeBg: "#f0fdf4",
    lockGradient: "from-emerald-400 to-teal-500",
  },
  member: {
    label: "طبيب فردي", labelEn: "Physician",
    icon: GraduationCap,
    bg: "from-blue-500 to-[#19A7CE]", text: "text-blue-700",
    border: "border-blue-200", badgeBg: "#eff6ff",
    lockGradient: "from-blue-500 to-[#19A7CE]",
  },
  professional: {
    label: "عيادة", labelEn: "Clinic",
    icon: Shield,
    bg: "from-violet-500 to-purple-600", text: "text-violet-700",
    border: "border-violet-200", badgeBg: "#f5f3ff",
    lockGradient: "from-violet-500 to-purple-600",
  },
  premium: {
    label: "مستشفى", labelEn: "Hospital",
    icon: Crown,
    bg: "from-amber-400 to-orange-500", text: "text-amber-700",
    border: "border-amber-200", badgeBg: "#fffbeb",
    lockGradient: "from-amber-400 to-orange-500",
  },
};

/* ── Dummy items for demo ────────────────────────────────────────────────── */
const DUMMY_ITEMS: LibraryItem[] = [
  { id: 1001, title: "دليل المسؤولية الطبية في القانون الأردني", description: "مرجع شامل يغطي أحكام المسؤولية الطبية وفق التشريع الأردني الحديث وأحدث الاجتهادات القضائية.", file_type: "application/pdf", category: "قانون طبي", required_membership: "free", author: "د. أحمد الشريف", tags: ["قانون", "مسؤولية", "الأردن"], download_count: 342, created_at: "2025-11-01" },
  { id: 1002, title: "معايير الرعاية الطبية الدولية ISO 9001", description: "توثيق معايير الجودة والرعاية الصحية المعتمدة دولياً وكيفية تطبيقها في المؤسسات الطبية.", file_type: "application/pdf", category: "معايير الجودة", required_membership: "free", author: "فريق WACML", tags: ["ISO", "جودة", "رعاية"], download_count: 218, created_at: "2025-10-15" },
  { id: 1003, title: "تحليل أكثر ٢٠٠ قضية مطالبة طبية في غرب آسيا", description: "دراسة إحصائية وتحليلية لأبرز قضايا الأخطاء الطبية في المنطقة خلال الفترة 2020–2024.", file_type: "application/pdf", category: "إحصاء وتحليل", required_membership: "member", author: "مركز WACML للبحث", tags: ["إحصاء", "مطالبات", "تحليل"], download_count: 187, created_at: "2025-09-20" },
  { id: 1004, title: "بروتوكول إدارة المخاطر السريرية", description: "الدليل العملي لبناء نظام فعّال لإدارة المخاطر داخل المؤسسات الصحية وآليات التوثيق.", file_type: "application/pdf", category: "إدارة المخاطر", required_membership: "member", author: "د. سامر العمري", tags: ["مخاطر", "سريري", "بروتوكول"], download_count: 154, created_at: "2025-08-10" },
  { id: 1005, title: "الوثائق الطبية وقيمتها القانونية في المحاكم", description: "كيف تُستخدم السجلات الطبية الإلكترونية دليلاً قانونياً وما المتطلبات التي يجب استيفاؤها.", file_type: "application/pdf", category: "قانون طبي", required_membership: "member", author: "المستشار سليمان حداد", tags: ["توثيق", "قانوني", "سجلات"], download_count: 131, created_at: "2025-07-28" },
  { id: 1006, title: "تقرير التأمين الطبي الاكتواري 2025", description: "التقرير الاكتواري السنوي لتقييم المخاطر وقسط التأمين الطبي لمختلف التخصصات في المنطقة.", file_type: "application/pdf", category: "تأمين طبي", required_membership: "professional", author: "هيئة التأمين الطبي", tags: ["اكتواري", "تأمين", "2025"], download_count: 98, created_at: "2025-06-15" },
  { id: 1007, title: "أطلس الأخطاء الطبية: الجراحة والتخدير", description: "مرجع تصنيفي شامل لحوادث الأخطاء الجراحية والتخديرية مع التحليل الفني لكل حالة.", file_type: "application/pdf", category: "إحصاء وتحليل", required_membership: "professional", author: "د. يوسف أبو علي", tags: ["جراحة", "تخدير", "أخطاء"], download_count: 76, created_at: "2025-05-01" },
  { id: 1008, title: "نماذج عقود الخدمات الطبية المعيارية", description: "مجموعة نماذج العقود القانونية المعتمدة بين مقدمي الخدمة الطبية والمرضى والمستشفيات.", file_type: "application/pdf", category: "نماذج قانونية", required_membership: "professional", author: "الإدارة القانونية WACML", tags: ["عقود", "نماذج", "قانون"], download_count: 210, created_at: "2025-04-18" },
  { id: 1009, title: "نظام الذكاء الاصطناعي في تقييم المطالبات: تقرير بحثي", description: "بحث أكاديمي محكّم حول تطبيق نماذج AI لتحليل وتصنيف مطالبات التأمين الطبي آلياً.", file_type: "application/pdf", category: "ذكاء اصطناعي", required_membership: "premium", author: "د. رنا الحسيني", tags: ["ذكاء اصطناعي", "مطالبات", "بحث"], download_count: 43, created_at: "2025-03-05" },
  { id: 1010, title: "قاعدة بيانات الحالات المرجعية المحكّمة (2024)", description: "قاعدة بيانات حصرية تضم أحكاماً قضائية مرجعية في قضايا المسؤولية الطبية الصادرة في 2024.", file_type: "application/pdf", category: "قانون طبي", required_membership: "premium", author: "الفريق القانوني WACML", tags: ["أحكام", "قضاء", "2024"], download_count: 29, created_at: "2025-02-10" },
];

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "قانون طبي": Scale,
  "إدارة المخاطر": Shield,
  "إحصاء وتحليل": BarChart2,
  "معايير الجودة": Award,
  "تأمين طبي": Stethoscope,
  "ذكاء اصطناعي": FlaskConical,
  "نماذج قانونية": FileText,
};

function getFileIcon(type: string | null) {
  if (!type) return File;
  if (type === "application/pdf") return FileText;
  if (type.startsWith("image/")) return FileImage;
  return File;
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function canAccess(tier: MemberTier, required: MemberTier) {
  return TIER_RANK[tier] >= TIER_RANK[required];
}

/* ── Main page ───────────────────────────────────────────────────────────── */
export default function LibraryPage() {
  const { isAuthenticated, token } = useAuth();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [userTier, setUserTier] = useState<MemberTier>("free");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [requiredTier, setRequiredTier] = useState<MemberTier>("member");
  const [downloading, setDownloading] = useState<number | null>(null);

  /* Fetch library items — supplement with demo data when DB is sparse */
  useEffect(() => {
    fetch(`${BASE}/api/public/research-library`)
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        const real: LibraryItem[] = Array.isArray(data) ? data : [];
        // Always show demo items alongside real items for a rich view
        const combined = [
          ...real,
          ...DUMMY_ITEMS.filter(d => !real.some(r => r.title === d.title)),
        ];
        setItems(combined);
      })
      .catch(() => setItems(DUMMY_ITEMS))
      .finally(() => setLoading(false));
  }, []);

  /* Fetch user's active membership tier */
  useEffect(() => {
    if (!isAuthenticated || !token) { setUserTier("free"); return; }
    fetch(`${BASE}/api/auth/student/my-packages`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : [])
      .then((pkgs: any[]) => {
        const active = pkgs.filter(p => p.isActive);
        if (!active.length) { setUserTier("free"); return; }
        let best: MemberTier = "free";
        for (const p of active) {
          const t = PKG_TIER[p.packageId] ?? "free";
          if (TIER_RANK[t] > TIER_RANK[best]) best = t;
        }
        setUserTier(best);
      })
      .catch(() => setUserTier("free"));
  }, [isAuthenticated, token]);

  const handleDownload = async (item: LibraryItem) => {
    if (!canAccess(userTier, item.required_membership)) {
      setRequiredTier(item.required_membership);
      setShowUpgradeModal(true);
      return;
    }
    setDownloading(item.id);
    try {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, download_count: i.download_count + 1 } : i));
      window.open(`${BASE}/api/public/research-library/${item.id}/download`, "_blank");
    } catch { /* silent */ }
    finally { setDownloading(null); }
  };

  const categories = ["الكل", ...Array.from(new Set(items.map(i => i.category)))];

  const filtered = items.filter(item => {
    if (activeCategory !== "الكل" && item.category !== activeCategory) return false;
    if (search && !item.title.includes(search) && !(item.description ?? "").includes(search)) return false;
    return true;
  });

  const stats = {
    total: items.length,
    free: items.filter(i => i.required_membership === "free").length,
    downloads: items.reduce((s, i) => s + i.download_count, 0),
    accessible: items.filter(i => canAccess(userTier, i.required_membership)).length,
  };

  return (
    <div className="min-h-screen bg-[#f0f4fa]" dir="rtl">
      <Navbar />

      {/* ── Hero ── */}
      <div className="relative overflow-hidden py-20 px-4"
        style={{ background: `linear-gradient(145deg, #060e24 0%, ${NAVY} 60%, #0e2a5a 100%)` }}>
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none" style={{ background: `${TEAL}15` }} />
        <div className="absolute bottom-0 right-1/4 w-72 h-72 rounded-full blur-3xl pointer-events-none" style={{ background: `${GOLD}10` }} />

        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
            style={{ background: `${TEAL}20`, color: "#67e8f9", border: `1px solid ${TEAL}35` }}>
            <BookOpen className="w-4 h-4" />
            مكتبة الأبحاث والدراسات
          </div>

          <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
            مكتبة المسؤولية الطبية
            <span className="block text-3xl md:text-4xl mt-1" style={{ color: TEAL }}>WACML Research Hub</span>
          </h1>
          <p className="text-white/55 text-lg max-w-2xl mx-auto mb-10">
            مرجع متخصص من الأبحاث القانونية والطبية والمستندات المحكّمة لدعم قرارات أعضاء WACML
          </p>

          {/* Stats */}
          <div className="flex items-center justify-center gap-8 flex-wrap">
            {[
              { val: stats.total, label: "مرجع ومستند", icon: FileText },
              { val: stats.free, label: "محتوى مجاني", icon: BookOpen },
              { val: stats.downloads, label: "إجمالي التحميل", icon: Download },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl font-black text-white">{s.val.toLocaleString("ar")}</p>
                <p className="text-white/45 text-sm mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Membership status bar ── */}
      <MembershipBar isAuthenticated={isAuthenticated} userTier={userTier} stats={stats} />

      {/* ── Tier explanation cards ── */}
      <TierInfo userTier={userTier} />

      {/* ── Main content ── */}
      <div className="max-w-6xl mx-auto px-4 pb-16">

        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ابحث في المكتبة..."
              className="w-full bg-white rounded-2xl border border-slate-200 pr-10 pl-4 py-3 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent"
              style={{ "--tw-ring-color": `${TEAL}50` } as any}
            />
          </div>
          {search && (
            <button onClick={() => setSearch("")} className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-slate-500 hover:text-slate-700 flex items-center gap-2 text-sm">
              <X className="w-4 h-4" /> مسح
            </button>
          )}
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 flex-wrap mb-8">
          {categories.map(cat => {
            const CatIcon = cat !== "الكل" ? (CATEGORY_ICONS[cat] ?? FileText) : Filter;
            const count = cat === "الكل" ? items.length : items.filter(i => i.category === cat).length;
            const active = activeCategory === cat;
            return (
              <button key={cat} onClick={() => setActiveCategory(cat)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                style={active
                  ? { background: `linear-gradient(135deg,${NAVY},${TEAL})`, color: "white", boxShadow: `0 4px 12px ${TEAL}30` }
                  : { background: "white", border: "1px solid #e2e8f0", color: "#475569" }}>
                <CatIcon className="w-3.5 h-3.5" />
                {cat}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-10 h-10 animate-spin" style={{ color: TEAL }} />
              <p className="text-slate-500 text-sm">جاري تحميل المكتبة...</p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24">
            <BookOpen className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 font-semibold text-lg">لا توجد نتائج</p>
            <button onClick={() => { setSearch(""); setActiveCategory("الكل"); }}
              className="mt-4 text-sm font-semibold hover:underline" style={{ color: TEAL }}>
              إعادة تعيين الفلتر
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(item => (
              <LibraryCard
                key={item.id}
                item={item}
                userTier={userTier}
                isAuthenticated={isAuthenticated}
                onDownload={handleDownload}
                downloading={downloading === item.id}
                onLocked={(t) => { setRequiredTier(t); setShowUpgradeModal(true); }}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Upgrade modal ── */}
      {showUpgradeModal && (
        <UpgradeModal
          requiredTier={requiredTier}
          currentTier={userTier}
          isAuthenticated={isAuthenticated}
          onClose={() => setShowUpgradeModal(false)}
        />
      )}

      <Footer />
    </div>
  );
}

/* ── Membership status bar ──────────────────────────────────────────────── */
function MembershipBar({ isAuthenticated, userTier, stats }: {
  isAuthenticated: boolean; userTier: MemberTier;
  stats: { accessible: number; total: number };
}) {
  const cfg = TIER_CFG[userTier];
  const TierIcon = cfg.icon;
  return (
    <div style={{ background: `linear-gradient(135deg, ${NAVY}, #0d3060)` }} className="py-4 px-4">
      <div className="max-w-5xl mx-auto flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `linear-gradient(135deg, ${TEAL}, ${NAVY})` }}>
            <TierIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white text-sm font-bold">
              {isAuthenticated
                ? `عضويتك: ${cfg.label}`
                : "غير مسجّل — تصفّح المحتوى المجاني"}
            </p>
            <p className="text-white/50 text-xs">
              يمكنك الوصول لـ <span className="text-white font-bold">{stats.accessible}</span> من أصل {stats.total} مستند
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {!isAuthenticated && (
            <Link href="/login">
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-all cursor-pointer border border-white/15">
                تسجيل الدخول
              </span>
            </Link>
          )}
          <Link href="/packages">
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[#0B2447] text-sm font-bold transition-all cursor-pointer hover:opacity-90"
              style={{ background: GOLD }}>
              <Crown className="w-3.5 h-3.5" /> ترقية العضوية
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ── Tier info section ──────────────────────────────────────────────────── */
function TierInfo({ userTier }: { userTier: MemberTier }) {
  const tiers: { key: MemberTier; desc: string }[] = [
    { key: "free",         desc: "المراجع العامة ودليل المسؤولية الطبية"      },
    { key: "member",       desc: "+ التحليلات والدراسات والبروتوكولات"          },
    { key: "professional", desc: "+ تقارير التأمين والأطالس والنماذج القانونية" },
    { key: "premium",      desc: "+ قاعدة البيانات الحصرية وأبحاث الذكاء الاصطناعي" },
  ];
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {tiers.map(t => {
          const cfg = TIER_CFG[t.key];
          const active = t.key === userTier || TIER_RANK[userTier] > TIER_RANK[t.key];
          const Icon = cfg.icon;
          return (
            <div key={t.key}
              className="rounded-2xl p-4 border-2 transition-all"
              style={{
                borderColor: active ? (t.key === "free" ? "#10b981" : t.key === "member" ? TEAL : t.key === "professional" ? "#8b5cf6" : GOLD) : "#e2e8f0",
                background: active ? cfg.badgeBg : "white",
              }}>
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br ${cfg.bg}`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <span className={`text-sm font-bold ${cfg.text}`}>{cfg.label}</span>
                {active && <CheckCircle className="w-4 h-4 mr-auto" style={{ color: t.key === "free" ? "#10b981" : t.key === "member" ? TEAL : t.key === "professional" ? "#8b5cf6" : GOLD }} />}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{t.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Library card ───────────────────────────────────────────────────────── */
function LibraryCard({ item, userTier, isAuthenticated, onDownload, downloading, onLocked }: {
  item: LibraryItem; userTier: MemberTier; isAuthenticated: boolean;
  onDownload: (i: LibraryItem) => void; downloading: boolean;
  onLocked: (t: MemberTier) => void;
}) {
  const accessible = canAccess(userTier, item.required_membership);
  const tierCfg = TIER_CFG[item.required_membership];
  const TierIcon = tierCfg.icon;
  const FileIcon = getFileIcon(item.file_type);

  return (
    <div className={`bg-white rounded-2xl border-2 overflow-hidden flex flex-col transition-all group relative
      ${accessible ? "hover:border-[#19A7CE]/40 hover:shadow-xl hover:shadow-[#19A7CE]/5 border-slate-100" : "border-slate-100 hover:border-slate-200"}`}>

      {/* Top accent bar */}
      <div className="h-1.5" style={{
        background: accessible
          ? `linear-gradient(90deg, ${NAVY}, ${TEAL})`
          : "#e2e8f0"
      }} />

      {/* Lock overlay on image-like header */}
      {!accessible && (
        <div className="relative">
          <div className="h-16 opacity-[0.07]"
            style={{ background: `linear-gradient(135deg, ${NAVY}, ${TEAL})` }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white bg-gradient-to-r ${tierCfg.bg}`}>
              <Lock className="w-3.5 h-3.5" />
              يتطلب عضوية {tierCfg.label}
            </div>
          </div>
        </div>
      )}

      <div className="p-5 flex-1 flex flex-col gap-3">
        {/* Icon + Title */}
        <div className="flex items-start gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-all
            ${accessible ? "bg-gradient-to-br from-[#0B2447] to-[#19A7CE] shadow-lg shadow-[#19A7CE]/20" : "bg-slate-100"}`}>
            {accessible
              ? <FileIcon className="w-5 h-5 text-white" />
              : <Lock className="w-5 h-5 text-slate-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`font-bold text-sm leading-snug line-clamp-2 transition-colors
              ${accessible ? "text-slate-900 group-hover:text-[#0B2447]" : "text-slate-400"}`}>
              {item.title}
            </h3>
            {item.author && (
              <p className="text-slate-400 text-xs mt-0.5 truncate">{item.author}</p>
            )}
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border ${tierCfg.text} ${tierCfg.border}`}
            style={{ background: tierCfg.badgeBg }}>
            <TierIcon className="w-3 h-3" />
            {tierCfg.label}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
            {item.category}
          </span>
        </div>

        {/* Description */}
        {item.description && (
          <p className={`text-xs leading-relaxed line-clamp-2 flex-1 ${accessible ? "text-slate-500" : "text-slate-300"}`}>
            {accessible ? item.description : "••••••• ••• •••••• ••••• ••••••••••"}
          </p>
        )}

        {/* Tags */}
        {accessible && item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.tags.slice(0, 3).map((t, i) => (
              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded-md font-medium"
                style={{ background: `${NAVY}08`, color: NAVY }}>
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* Downloads */}
        <div className="text-xs text-slate-400 flex items-center gap-1">
          <Download className="w-3.5 h-3.5" />
          {item.download_count.toLocaleString("ar")} تحميل
        </div>
      </div>

      {/* CTA */}
      <div className="border-t border-slate-100 p-4">
        {accessible ? (
          <button
            onClick={() => onDownload(item)}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all hover:opacity-90 active:scale-95 text-white shadow-md"
            style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})`, boxShadow: `0 4px 12px ${TEAL}25` }}>
            {downloading
              ? <><Loader2 className="w-4 h-4 animate-spin" /> جاري التحميل...</>
              : <><Download className="w-4 h-4" /> تحميل المستند</>}
          </button>
        ) : (
          <button
            onClick={() => onLocked(item.required_membership)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all border-2 border-dashed border-slate-200 hover:border-[#0B2447]/25 text-slate-400 hover:text-[#0B2447] hover:bg-[#0B2447]/3 group/btn">
            <Lock className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
            {isAuthenticated ? `يتطلب عضوية ${tierCfg.label}` : "سجّل دخولك للوصول"}
            <ChevronRight className="w-3.5 h-3.5 mr-auto" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Upgrade modal ──────────────────────────────────────────────────────── */
function UpgradeModal({ requiredTier, currentTier, isAuthenticated, onClose }: {
  requiredTier: MemberTier; currentTier: MemberTier;
  isAuthenticated: boolean; onClose: () => void;
}) {
  const cfg = TIER_CFG[requiredTier];
  const Icon = cfg.icon;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(11,36,71,0.65)", backdropFilter: "blur(8px)" }}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center relative" dir="rtl">
        <button onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-xl hover:bg-slate-100 text-slate-400 transition-colors">
          <X className="w-4 h-4" />
        </button>

        {/* Icon */}
        <div className={`w-20 h-20 rounded-2xl mx-auto mb-5 flex items-center justify-center bg-gradient-to-br ${cfg.bg} shadow-lg`}>
          <Lock className="w-9 h-9 text-white" />
        </div>

        <h2 className="text-xl font-black mb-1" style={{ color: NAVY }}>محتوى حصري للأعضاء</h2>
        <p className="text-slate-500 text-sm mb-2">
          هذا المستند متاح لأعضاء
          <span className={`font-bold ${cfg.text} mx-1`}>{cfg.label}</span>
          فأعلى
        </p>

        {/* Tier progress */}
        <div className="flex items-center justify-center gap-1.5 mb-6">
          {(["free","member","professional","premium"] as MemberTier[]).map((t, i) => {
            const reached = TIER_RANK[t] <= TIER_RANK[requiredTier];
            const isCurrent = t === requiredTier;
            const c = TIER_CFG[t];
            return (
              <div key={t} className="flex items-center gap-1.5">
                {i > 0 && <div className={`w-4 h-0.5 rounded-full ${reached ? "opacity-60" : "bg-slate-200"}`}
                  style={reached ? { background: `linear-gradient(90deg,${NAVY},${TEAL})` } : {}} />}
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold bg-gradient-to-br ${c.bg} ${isCurrent ? "ring-2 ring-offset-1" : ""}`}
                  style={isCurrent ? { ringColor: GOLD } : {}}>
                  <c.icon className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-3">
          {!isAuthenticated ? (
            <>
              <Link href="/login">
                <span onClick={onClose}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-white font-bold cursor-pointer transition-all hover:opacity-90 text-sm"
                  style={{ background: `linear-gradient(135deg,${NAVY},${TEAL})` }}>
                  تسجيل الدخول
                </span>
              </Link>
              <Link href="/register">
                <span onClick={onClose}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl font-bold cursor-pointer border-2 text-sm transition-all hover:bg-slate-50"
                  style={{ borderColor: NAVY, color: NAVY }}>
                  إنشاء حساب جديد
                </span>
              </Link>
            </>
          ) : (
            <Link href="/packages">
              <span onClick={onClose}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl font-bold cursor-pointer text-[#0B2447] text-sm hover:opacity-90 transition-all"
                style={{ background: GOLD }}>
                <Crown className="w-4 h-4" /> ترقية العضوية الآن
              </span>
            </Link>
          )}
          <button onClick={onClose} className="text-sm text-slate-400 hover:text-slate-600 py-1">
            ربما لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
}
