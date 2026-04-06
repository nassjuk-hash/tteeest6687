import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import {
  BookOpen, Lock, Download, Search, Tag, FileText, File,
  FileImage, Shield, Crown, Star, ChevronLeft, Filter,
  Loader2, ExternalLink, AlertCircle, UserCheck, X,
} from "lucide-react";

interface LibraryItem {
  id: number;
  title: string;
  description: string | null;
  file_type: string | null;
  category: string;
  required_membership: string;
  author: string | null;
  tags: string[];
  download_count: number;
  created_at: string;
}

const MEMBERSHIP_CONFIG: Record<string, {
  label: string; icon: React.ElementType;
  gradient: string; textColor: string; border: string;
}> = {
  free: {
    label: "مجاني",
    icon: BookOpen,
    gradient: "from-emerald-500 to-teal-500",
    textColor: "text-emerald-700",
    border: "border-emerald-200",
  },
  member: {
    label: "بعضوية",
    icon: UserCheck,
    gradient: "from-blue-500 to-indigo-500",
    textColor: "text-blue-700",
    border: "border-blue-200",
  },
  professional: {
    label: "عضو مهني",
    icon: Shield,
    gradient: "from-violet-500 to-purple-600",
    textColor: "text-violet-700",
    border: "border-violet-200",
  },
  premium: {
    label: "بريميوم",
    icon: Crown,
    gradient: "from-amber-500 to-orange-500",
    textColor: "text-amber-700",
    border: "border-amber-200",
  },
};

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function getFileIcon(type: string | null) {
  if (!type) return File;
  if (type === "application/pdf") return FileText;
  if (type.startsWith("image/")) return FileImage;
  return File;
}

function isAccessible(item: LibraryItem, isAuthenticated: boolean): boolean {
  if (item.required_membership === "free") return true;
  return isAuthenticated;
}

const MEMBERSHIP_RANK: Record<string, number> = {
  free: 0, member: 1, professional: 2, premium: 3,
};

export default function LibraryPage() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [categories, setCategories] = useState<{ category: string; count: number }[]>([]);
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`${BASE}/api/public/research-library`).then(r => r.json()),
      fetch(`${BASE}/api/public/research-library/categories`).then(r => r.json()),
    ])
      .then(([itemsData, catsData]) => {
        setItems(Array.isArray(itemsData) ? itemsData : []);
        setCategories(Array.isArray(catsData) ? catsData : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = async (item: LibraryItem) => {
    if (!isAccessible(item, isAuthenticated)) {
      setShowLoginAlert(true);
      return;
    }
    setDownloading(item.id);
    try {
      // Increment count locally
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, download_count: i.download_count + 1 } : i));
      // Open the download redirect endpoint
      window.open(`${BASE}/api/public/research-library/${item.id}/download`, "_blank");
    } catch { /* silent */ }
    finally { setDownloading(null); }
  };

  const filtered = items.filter(item => {
    if (activeCategory !== "الكل" && item.category !== activeCategory) return false;
    if (search && !item.title.includes(search) && !(item.description ?? "").includes(search)) return false;
    return true;
  });

  const grouped = filtered.reduce<Record<string, LibraryItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const allCategories = ["الكل", ...categories.map(c => c.category)];

  const stats = {
    total: items.length,
    free: items.filter(i => i.required_membership === "free").length,
    downloads: items.reduce((s, i) => s + i.download_count, 0),
  };

  return (
    <div className="min-h-screen bg-[#F0F4FA]" dir="rtl">
      <Navbar />

      {/* Hero */}
      <div className="relative overflow-hidden py-20 px-4 text-center"
        style={{ background: "linear-gradient(155deg, #060e24 0%, #0B2447 60%, #0e2a5a 100%)" }}>
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        <div className="absolute top-0 left-1/4 w-64 h-64 rounded-full bg-[#19A7CE]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-48 h-48 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
            style={{ background: "rgba(25,167,206,0.15)", color: "#67e8f9", border: "1px solid rgba(25,167,206,0.3)" }}>
            <BookOpen className="w-4 h-4" />
            مكتبة الأبحاث الطبية
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
            مكتبة أبحاث المسؤولية الطبية
          </h1>
          <p className="text-white/55 text-lg max-w-2xl mx-auto mb-8">
            مرجع شامل من الأبحاث والمستندات القانونية الطبية المتخصصة لدعم قرارات أعضاء WACML
          </p>

          {/* Quick stats */}
          <div className="flex items-center justify-center gap-6 flex-wrap">
            {[
              { val: stats.total, label: "مرجع ومستند" },
              { val: stats.free, label: "محتوى مجاني" },
              { val: stats.downloads, label: "إجمالي التحميل" },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-2xl font-black text-white">{s.val}</p>
                <p className="text-white/45 text-sm">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Membership banner (if not authenticated) */}
      {!isAuthenticated && (
        <div className="bg-gradient-to-l from-[#0B2447] to-[#1a4a8a] py-4 px-4">
          <div className="max-w-5xl mx-auto flex items-center gap-3 flex-wrap justify-between">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#19A7CE]" />
              <p className="text-white text-sm font-semibold">بعض المحتوى يتطلب عضوية</p>
              <p className="text-white/50 text-sm hidden sm:block">— سجّل الدخول أو اشترك للوصول إلى المكتبة الكاملة</p>
            </div>
            <div className="flex gap-2">
              <Link href="/login">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-all cursor-pointer border border-white/15">
                  تسجيل الدخول
                </span>
              </Link>
              <Link href="/packages">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[#0B2447] text-sm font-bold transition-all cursor-pointer"
                  style={{ background: "#F5A623" }}>
                  <Crown className="w-3.5 h-3.5" /> عضويتنا
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-4 py-10">

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ابحث في المكتبة..."
              className="w-full bg-white rounded-2xl border border-slate-200 pr-10 pl-4 py-3 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]/60" />
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 flex-wrap mb-8">
          {allCategories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeCategory === cat
                  ? "text-white shadow-lg"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-[#19A7CE]/40 hover:text-[#0B2447]"
              }`}
              style={activeCategory === cat ? { background: "linear-gradient(135deg,#0B2447,#19A7CE)" } : {}}>
              {cat}
              {cat !== "الكل" && (
                <span className={`mr-1.5 text-[11px] ${activeCategory === cat ? "text-white/70" : "text-slate-400"}`}>
                  ({categories.find(c => c.category === cat)?.count ?? 0})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-[#19A7CE]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24">
            <BookOpen className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 font-semibold text-lg">لا توجد نتائج</p>
            <p className="text-slate-400 text-sm mt-1">جرّب تغيير الفلتر أو كلمة البحث</p>
          </div>
        ) : activeCategory === "الكل" ? (
          // Grouped by category
          <div className="space-y-10">
            {Object.entries(grouped).map(([cat, catItems]) => (
              <div key={cat}>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-6 rounded-full bg-gradient-to-b from-[#0B2447] to-[#19A7CE]" />
                  <h2 className="font-black text-slate-800 text-lg">{cat}</h2>
                  <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{catItems.length}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catItems.map(item => (
                    <LibraryItemCard key={item.id} item={item} isAuthenticated={isAuthenticated}
                      onDownload={handleDownload} downloading={downloading === item.id}
                      onShowLogin={() => setShowLoginAlert(true)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Filtered by category
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(item => (
              <LibraryItemCard key={item.id} item={item} isAuthenticated={isAuthenticated}
                onDownload={handleDownload} downloading={downloading === item.id}
                onShowLogin={() => setShowLoginAlert(true)} />
            ))}
          </div>
        )}
      </div>

      {/* Login alert overlay */}
      {showLoginAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 text-center" dir="rtl">
            <button onClick={() => setShowLoginAlert(false)}
              className="absolute top-4 left-4 p-2 rounded-xl hover:bg-slate-100 text-slate-400">
              <X className="w-4 h-4" />
            </button>
            <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
              <Lock className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-black text-slate-900 mb-2">محتوى حصري للأعضاء</h2>
            <p className="text-slate-500 text-sm mb-6">
              هذا المحتوى متاح حصرياً لأعضاء WACML. سجّل الدخول أو اشترك في إحدى خطط العضوية للوصول الكامل.
            </p>
            <div className="flex flex-col gap-3">
              <Link href="/login">
                <span onClick={() => setShowLoginAlert(false)}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-white font-bold cursor-pointer transition-all hover:opacity-90"
                  style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)" }}>
                  تسجيل الدخول
                </span>
              </Link>
              <Link href="/register">
                <span onClick={() => setShowLoginAlert(false)}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl font-bold cursor-pointer border-2 border-[#0B2447] text-[#0B2447] hover:bg-[#0B2447]/5 transition-all">
                  إنشاء حساب جديد
                </span>
              </Link>
              <Link href="/packages">
                <span onClick={() => setShowLoginAlert(false)}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl font-bold cursor-pointer text-[#0B2447] hover:underline transition-all">
                  <Crown className="w-4 h-4 text-[#F5A623]" /> عرض خطط العضوية
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

function LibraryItemCard({ item, isAuthenticated, onDownload, downloading, onShowLogin }: {
  item: LibraryItem;
  isAuthenticated: boolean;
  onDownload: (i: LibraryItem) => void;
  downloading: boolean;
  onShowLogin: () => void;
}) {
  const accessible = isAccessible(item, isAuthenticated);
  const membership = MEMBERSHIP_CONFIG[item.required_membership] ?? MEMBERSHIP_CONFIG.member;
  const MembershipIcon = membership.icon;
  const FileIcon = getFileIcon(item.file_type);

  return (
    <div className={`bg-white rounded-2xl border shadow-sm hover:shadow-lg transition-all group overflow-hidden flex flex-col ${
      !accessible ? "border-slate-100" : "border-slate-100 hover:border-[#19A7CE]/30"
    }`}>
      {/* Top stripe */}
      <div className="h-1.5 transition-all duration-300"
        style={{ background: accessible ? "linear-gradient(90deg,#0B2447,#19A7CE)" : "#e2e8f0" }} />

      <div className="p-5 flex-1 flex flex-col gap-3">
        {/* File type + title */}
        <div className="flex items-start gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all ${
            accessible ? "bg-gradient-to-br from-[#0B2447] to-[#19A7CE]" : "bg-slate-100"
          }`}>
            {accessible
              ? <FileIcon className="w-5 h-5 text-white" />
              : <Lock className="w-5 h-5 text-slate-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-[#0B2447]">
              {item.title}
            </h3>
            {item.author && (
              <p className="text-slate-400 text-xs mt-0.5 truncate">{item.author}</p>
            )}
          </div>
        </div>

        {/* Membership badge */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border ${membership.textColor} ${membership.border}`}
            style={{ background: `${membership.textColor.includes("emerald") ? "#f0fdf4" : membership.textColor.includes("blue") ? "#eff6ff" : membership.textColor.includes("violet") ? "#f5f3ff" : "#fffbeb"}` }}>
            <MembershipIcon className="w-3 h-3" />
            {membership.label}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
            {item.category}
          </span>
        </div>

        {/* Description */}
        {item.description && (
          <p className="text-xs text-slate-500 line-clamp-2 flex-1">{item.description}</p>
        )}

        {/* Tags */}
        {item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.tags.slice(0, 3).map((t, i) => (
              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-[#0B2447]/6 text-[#0B2447] font-medium">
                {t}
              </span>
            ))}
          </div>
        )}

        {/* Downloads count */}
        <div className="text-xs text-slate-400 flex items-center gap-1">
          <Download className="w-3.5 h-3.5" />
          {item.download_count} تحميل
        </div>
      </div>

      {/* CTA */}
      <div className="border-t border-slate-100 p-4">
        {accessible ? (
          <button
            onClick={() => onDownload(item)}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm transition-all hover:opacity-90 active:scale-95"
            style={{ background: "linear-gradient(135deg,#0B2447,#19A7CE)", color: "white" }}>
            {downloading
              ? <><Loader2 className="w-4 h-4 animate-spin" /> جاري التحميل...</>
              : <><Download className="w-4 h-4" /> تحميل</>}
          </button>
        ) : (
          <button
            onClick={onShowLogin}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm bg-slate-50 hover:bg-[#0B2447]/5 border-2 border-dashed border-slate-200 hover:border-[#0B2447]/20 text-slate-500 hover:text-[#0B2447] transition-all">
            <Lock className="w-4 h-4" />
            {isAuthenticated ? "يتطلب ترقية العضوية" : "سجّل دخولك للوصول"}
          </button>
        )}
      </div>
    </div>
  );
}
