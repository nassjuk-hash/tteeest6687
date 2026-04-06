import { useState, useEffect, useRef } from "react";
import { Search, X, GraduationCap, LayoutGrid, Map, Star, ChevronDown, Navigation, Users } from "lucide-react";
import { useListTutors } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TutorCard } from "@/components/TutorCard";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

/* ── Leaflet icon fix ────────────────────────────────────────────────────── */
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* ── Constants ─────────────────────────────────────────────────────────── */
const KUWAIT_CENTER: [number, number] = [29.3759, 47.9774];

/* Fallback values while API data loads */
const CURRICULA_FALLBACK = ["الكل", "المنهج الكويتي", "المنهج البريطاني", "المنهج الأمريكي", "المنهج المصري"];
const SUBJECTS_FALLBACK  = ["الرياضيات", "الفيزياء", "الكيمياء", "اللغة العربية", "اللغة الإنجليزية", "الأحياء", "التاريخ", "الحاسوب"];

interface ApiCurriculum { id: number; name: string; icon: string; color: string; is_active?: boolean; isActive?: boolean; grades: Array<{ id: number; name: string; sortOrder: number; isActive?: boolean }> | null; }
interface ApiSubject    { id: number; name: string; icon: string; color: string; is_active?: boolean; isActive?: boolean; }

// Kuwait district coordinates for demo
const KUWAIT_COORDS: [number, number][] = [
  [29.3417, 48.0761], // Salmiya
  [29.3325, 48.0239], // Hawalli
  [29.3072, 48.0461], // Jabriya
  [29.3761, 47.9817], // Faiha
  [29.3680, 47.9762], // Sharq
  [29.2789, 48.0422], // Mishref
  [29.2950, 48.0550], // Rumaithiya
  [29.3100, 47.9900], // Shuwaikh
];

/* ── Custom marker ── */
function createTutorIcon(name: string, avatarUrl?: string | null) {
  const inner = avatarUrl
    ? `<img src="${avatarUrl}" alt="${name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;" />`
    : `<span style="transform:rotate(45deg);font-size:14px;font-weight:900;line-height:1;">${name.charAt(0)}</span>`;

  const bg = avatarUrl
    ? "background:#fff;"
    : "background:linear-gradient(135deg,#e11d48,#be123c);color:white;";

  return L.divIcon({
    className: "",
    html: `
      <div style="position:relative;width:42px;height:50px;">
        <div style="
          ${bg}
          width:42px;height:42px;border-radius:50%;
          border:3px solid #e11d48;
          box-shadow:0 4px 14px rgba(225,29,72,0.45);
          display:flex;align-items:center;justify-content:center;
          overflow:hidden;
        ">${inner}</div>
        <div style="
          position:absolute;bottom:0;left:50%;transform:translateX(-50%);
          width:0;height:0;
          border-left:7px solid transparent;
          border-right:7px solid transparent;
          border-top:10px solid #e11d48;
        "></div>
      </div>`,
    iconSize: [42, 50],
    iconAnchor: [21, 50],
    popupAnchor: [0, -52],
  });
}

/* ── Fly to user location ── */
function LocateControl({ userPos }: { userPos: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (userPos) map.flyTo(userPos, 14, { duration: 1.5 });
  }, [userPos, map]);
  return null;
}

/* ── Main Component ──────────────────────────────────────────────────────── */
export default function TutorsPage() {
  const [search, setSearch] = useState("");
  const [curriculum, setCurriculum] = useState("الكل");
  const [grade, setGrade] = useState("");
  const [subject, setSubject] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [view, setView] = useState<"grid" | "map">(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("view") === "map" ? "map" : "grid";
  });
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [showGrades, setShowGrades] = useState(false);
  const [showMobileList, setShowMobileList] = useState(false);
  const gradeRef = useRef<HTMLDivElement>(null);

  /* ── Fetch curricula + subjects from API ── */
  const [apiCurricula, setApiCurricula] = useState<ApiCurriculum[]>([]);
  const [apiSubjects, setApiSubjects]   = useState<ApiSubject[]>([]);

  useEffect(() => {
    fetch("/api/curricula")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d.curricula)) setApiCurricula(d.curricula); })
      .catch(() => {});
    fetch("/api/subjects")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d.subjects)) setApiSubjects(d.subjects); })
      .catch(() => {});
  }, []);

  /* ── Derived filter lists ── */
  const CURRICULA = apiCurricula.length > 0
    ? ["الكل", ...apiCurricula.filter(c => c.isActive !== false && c.is_active !== false).map(c => c.name)]
    : CURRICULA_FALLBACK;

  const GRADES: Record<string, string[]> = { "الكل": [] };
  apiCurricula.forEach(c => {
    GRADES[c.name] = (c.grades ?? [])
      .filter(g => g.isActive !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map(g => g.name);
  });

  const SUBJECTS = apiSubjects.length > 0
    ? apiSubjects.filter(s => s.isActive !== false && s.is_active !== false).map(s => s.name)
    : SUBJECTS_FALLBACK;

  const { data, isLoading } = useListTutors({ status: "active", search: search || undefined, subject: subject || undefined, limit: 50 });
  const tutors = data?.tutors ?? [];
  const filtered = tutors.filter(t => t.rating >= minRating);

  // Close grade dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (gradeRef.current && !gradeRef.current.contains(e.target as Node)) setShowGrades(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function locateUser() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => { setUserPos([pos.coords.latitude, pos.coords.longitude]); setLocating(false); setView("map"); },
      () => setLocating(false),
    );
  }

  const activeCount = [subject, grade, curriculum !== "الكل" ? curriculum : "", minRating > 0 ? "1" : ""].filter(Boolean).length;

  const gradeOptions = GRADES[curriculum] ?? [];

  return (
    <div className="min-h-screen bg-[#f5f7fb]" dir="rtl">
      <Navbar />

      {view === "map" ? (
        /* ══ MAP MODE: compact sticky control bar ═══════════════════════ */
        <div className="sticky top-[84px] z-30 bg-white border-b border-slate-100 shadow-md">
          {/* Row 1: search + locate + toggle */}
          <div className="max-w-full px-4 py-2.5 flex items-center gap-2.5 border-b border-slate-50">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute top-1/2 right-3 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                placeholder="ابحث بالاسم أو المادة..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-400/40 focus:border-rose-300"
                data-testid="tutors-search"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={locateUser}
              disabled={locating}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold shadow transition-all disabled:opacity-60 shrink-0"
            >
              <Navigation className={`w-4 h-4 ${locating ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline text-xs">{locating ? "..." : "قريب مني"}</span>
            </button>

            <div className="flex bg-slate-100 rounded-xl p-0.5 gap-0.5 shrink-0">
              <button
                onClick={() => setView("grid")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:bg-white hover:text-[#1B2B5E] transition-all"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">قائمة</span>
              </button>
              <button
                onClick={() => setView("map")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-[#1B2B5E] shadow-sm"
              >
                <Map className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">خريطة</span>
              </button>
            </div>

            <span className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {filtered.length} مدرس
            </span>
          </div>

          {/* Row 2: curriculum + subject filters */}
          <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {CURRICULA.map(c => (
              <button
                key={c}
                onClick={() => { setCurriculum(c); setGrade(""); }}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  curriculum === c
                    ? "bg-[#1B2B5E] text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {c}
              </button>
            ))}
            <div className="w-px h-5 bg-slate-200 shrink-0" />
            {SUBJECTS.map(s => (
              <button
                key={s}
                onClick={() => setSubject(sf => sf === s ? "" : s)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  subject === s
                    ? "bg-rose-500 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* ══ GRID MODE: full gradient hero ══════════════════════════════ */
        <>
          <div className="bg-gradient-to-b from-[#1B2B5E] to-[#1a3a6b] pt-10 pb-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mb-6 text-center">
                <h1 className="text-3xl font-black text-white mb-1">تصفح المدرسين</h1>
                <p className="text-blue-200 text-sm">{filtered.length} مدرس متاح في الكويت</p>
              </div>

              {/* Search + actions row */}
              <div className="flex gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute top-1/2 right-4 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    placeholder="ابحث بالاسم أو المادة..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pr-11 pl-4 py-3 rounded-2xl bg-white border-0 shadow-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-400/50"
                    data-testid="tutors-search"
                  />
                  {search && (
                    <button onClick={() => setSearch("")} className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* View toggle */}
                <div className="flex bg-white/15 rounded-2xl p-1 gap-1">
                  <button
                    onClick={() => setView("grid")}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all ${view === "grid" ? "bg-white text-[#1B2B5E] shadow-sm" : "text-white/80 hover:text-white"}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span className="hidden sm:inline">قائمة</span>
                  </button>
                  <button
                    onClick={() => setView("map")}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all ${view === "map" ? "bg-white text-[#1B2B5E] shadow-sm" : "text-white/80 hover:text-white"}`}
                  >
                    <Map className="w-4 h-4" />
                    <span className="hidden sm:inline">خريطة</span>
                  </button>
                </div>

                {/* Locate me */}
                <button
                  onClick={locateUser}
                  disabled={locating}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold shadow-lg transition-all disabled:opacity-60"
                >
                  <Navigation className={`w-4 h-4 ${locating ? "animate-spin" : ""}`} />
                  <span className="hidden sm:inline">{locating ? "..." : "قريب مني"}</span>
                </button>
              </div>

              {/* Curriculum tabs */}
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {CURRICULA.map(c => (
                  <button
                    key={c}
                    onClick={() => { setCurriculum(c); setGrade(""); }}
                    className={`shrink-0 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                      curriculum === c
                        ? "bg-white text-[#1B2B5E] shadow-md"
                        : "bg-white/15 text-white/80 hover:bg-white/25 hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Secondary filters (grid mode) ─────────────────────────── */}
          <div className="bg-white border-b border-slate-100 shadow-sm sticky top-[84px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-3 flex-wrap">

            {/* Grade dropdown */}
            {gradeOptions.length > 0 && (
              <div ref={gradeRef} className="relative">
                <button
                  onClick={() => setShowGrades(!showGrades)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${grade ? "border-rose-400 bg-rose-50 text-rose-700" : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"}`}
                >
                  <GraduationCap className="w-4 h-4" />
                  {grade || "الصف الدراسي"}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showGrades ? "rotate-180" : ""}`} />
                </button>
                {showGrades && (
                  <div className="absolute top-full mt-2 right-0 bg-white border border-slate-100 rounded-2xl shadow-xl p-2 z-50 min-w-[200px] max-h-64 overflow-y-auto">
                    <button onClick={() => { setGrade(""); setShowGrades(false); }} className={`w-full text-right px-3 py-2 rounded-xl text-sm hover:bg-slate-50 transition-colors ${!grade ? "text-rose-600 font-bold" : "text-slate-700"}`}>
                      كل الصفوف
                    </button>
                    {gradeOptions.map(g => (
                      <button key={g} onClick={() => { setGrade(g); setShowGrades(false); }} className={`w-full text-right px-3 py-2 rounded-xl text-sm hover:bg-slate-50 transition-colors ${grade === g ? "text-rose-600 font-bold bg-rose-50" : "text-slate-700"}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Subject chips */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar flex-1">
              <button
                onClick={() => setSubject("")}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${!subject ? "bg-slate-800 text-white border-slate-800" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}
              >
                كل المواد
              </button>
              {SUBJECTS.map(s => (
                <button
                  key={s}
                  onClick={() => setSubject(s === subject ? "" : s)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${subject === s ? "bg-rose-500 text-white border-rose-500 shadow-sm" : "border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-600"}`}
                  data-testid={`subject-filter-${s}`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Rating + advanced */}
            <div className="flex items-center gap-2 shrink-0">
              {[0, 3, 4, 5].map(r => (
                <button
                  key={r}
                  onClick={() => setMinRating(r)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${minRating === r ? "bg-amber-400 text-white border-amber-400 shadow-sm" : "border-slate-200 text-slate-500 hover:border-amber-300"}`}
                >
                  {r === 0 ? "أي تقييم" : <><Star className="w-3 h-3 fill-current" />{r}+</>}
                </button>
              ))}

              {activeCount > 0 && (
                <button
                  onClick={() => { setSubject(""); setGrade(""); setCurriculum("الكل"); setMinRating(0); }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-50 text-red-500 border border-red-200 hover:bg-red-100 transition-colors"
                >
                  <X className="w-3 h-3" />
                  مسح ({activeCount})
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
        </>
      )}

      {/* ── Content ────────────────────────────────────────────────────────── */}
      {view === "map" ? (
        /* ── Map View — full width ── */
        <div className="relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 flex mx-2 sm:mx-4 mb-4" style={{ height: "calc(100vh - 84px - 90px)" }}>

            {/* ── Right sidebar: tutor list (desktop only) ── */}
            <div className="hidden md:flex w-80 shrink-0 bg-white flex-col border-l border-slate-100 z-10 shadow-lg">
              {/* Sidebar header */}
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                <p className="text-xs text-slate-500 font-medium">المدرسون المتاحون</p>
                <p className="text-xl font-black text-slate-800">{filtered.length} مدرس</p>
              </div>

              {/* Tutor mini-cards */}
              <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
                {filtered.map((tutor, i) => (
                  <a
                    key={tutor.id}
                    href={`/tutors/${tutor.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-rose-50 transition-colors group"
                  >
                    {/* Avatar */}
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-rose-400 to-red-600 flex items-center justify-center text-white font-black text-base shrink-0 shadow-sm">
                      {tutor.avatarUrl
                        ? <img src={tutor.avatarUrl} alt={tutor.name} className="w-full h-full object-cover rounded-full" />
                        : tutor.name.charAt(0)
                      }
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate group-hover:text-rose-700 transition-colors">{tutor.name}</p>
                      <p className="text-xs text-rose-600 font-semibold">{tutor.subject}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          <Star className="w-3 h-3 fill-current" />
                          <span className="text-xs font-bold text-slate-600">{tutor.rating.toFixed(1)}</span>
                        </div>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500">{tutor.sessionPrice} د.ك</span>
                      </div>
                    </div>
                    {/* Location badge */}
                    <div className="shrink-0">
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
                        #{i + 1}
                      </span>
                    </div>
                  </a>
                ))}
              </div>

              {/* Sidebar footer */}
              <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
                <button
                  onClick={() => setView("grid")}
                  className="w-full py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:border-rose-300 hover:text-rose-600 transition-all"
                >
                  عرض كبطاقات →
                </button>
              </div>
            </div>

            {/* ── Map ── */}
            <div className="flex-1 relative">
              <MapContainer center={KUWAIT_CENTER} zoom={12} style={{ height: "100%", width: "100%" }} zoomControl={false}>
                {/* Clean CartoDB light tiles */}
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                <LocateControl userPos={userPos} />

                {/* User location marker */}
                {userPos && (
                  <Marker
                    position={userPos}
                    icon={L.divIcon({
                      className: "",
                      html: `<div style="width:18px;height:18px;background:#3b82f6;border:3px solid white;border-radius:50%;box-shadow:0 0 0 8px rgba(59,130,246,0.2)"></div>`,
                      iconSize: [18, 18],
                      iconAnchor: [9, 9],
                    })}
                  >
                    <Popup><div dir="rtl" style="font-family:inherit;font-size:12px;font-weight:700">📍 موقعك الحالي</div></Popup>
                  </Marker>
                )}

                {/* Tutor markers */}
                {filtered.map((tutor, i) => {
                  const pos = KUWAIT_COORDS[i % KUWAIT_COORDS.length];
                  const offset: [number, number] = [pos[0] + (i * 0.003) % 0.02 - 0.01, pos[1] + (i * 0.005) % 0.03 - 0.015];
                  return (
                    <Marker key={tutor.id} position={offset} icon={createTutorIcon(tutor.name, tutor.avatarUrl)}>
                      <Popup minWidth={220} maxWidth={240}>
                        <div dir="rtl" style={{ fontFamily: "inherit", padding: "4px 2px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"10px" }}>
                            <div style={{ width:"44px", height:"44px", borderRadius:"50%", background:"linear-gradient(135deg,#f43f5e,#be123c)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontWeight:900, fontSize:"16px", flexShrink:0, boxShadow:"0 2px 8px rgba(225,29,72,0.35)", overflow:"hidden" }}>
                              {tutor.avatarUrl
                                ? <img src={tutor.avatarUrl} alt={tutor.name} style={{ width:"100%", height:"100%", objectFit:"cover", borderRadius:"50%" }} />
                                : tutor.name.charAt(0)
                              }
                            </div>
                            <div>
                              <div style={{ fontWeight:800, fontSize:"14px", color:"#0f172a", lineHeight:"1.2" }}>{tutor.name}</div>
                              <div style={{ fontSize:"12px", color:"#e11d48", fontWeight:700, marginTop:"2px" }}>{tutor.subject}</div>
                            </div>
                          </div>
                          <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"8px", padding:"6px 8px", background:"#fafafa", borderRadius:"8px" }}>
                            <span style={{ color:"#f59e0b", fontSize:"12px" }}>★</span>
                            <span style={{ fontWeight:700, fontSize:"12px", color:"#374151" }}>{tutor.rating.toFixed(1)}</span>
                            <span style={{ color:"#9ca3af", fontSize:"11px" }}>({tutor.totalBookings} حجز)</span>
                            <span style={{ marginRight:"auto", fontWeight:700, fontSize:"12px", color:"#059669" }}>{tutor.sessionPrice} د.ك</span>
                          </div>
                          <p style={{ fontSize:"11px", color:"#6b7280", lineHeight:"1.5", marginBottom:"10px", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{tutor.bio}</p>
                          <a href={`/tutors/${tutor.id}`} style={{ display:"block", textAlign:"center", padding:"8px", borderRadius:"10px", fontSize:"12px", fontWeight:800, color:"white", background:"linear-gradient(to left,#e11d48,#be123c)", textDecoration:"none", boxShadow:"0 2px 8px rgba(225,29,72,0.3)" }}>
                            عرض الملف الشخصي ←
                          </a>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>

              {/* Zoom controls overlay */}
              <div className="absolute bottom-6 left-4 z-[1000] flex flex-col gap-1">
                <button
                  onClick={() => document.querySelector<any>('.leaflet-control-zoom-in')?.click()}
                  className="w-9 h-9 bg-white rounded-xl shadow-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-rose-50 hover:border-rose-300 transition-all text-lg font-bold"
                >+</button>
                <button
                  onClick={() => document.querySelector<any>('.leaflet-control-zoom-out')?.click()}
                  className="w-9 h-9 bg-white rounded-xl shadow-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-rose-50 hover:border-rose-300 transition-all text-lg font-bold"
                >−</button>
              </div>

              {/* Mobile: floating list toggle button */}
              <button
                onClick={() => setShowMobileList(v => !v)}
                className="md:hidden absolute bottom-6 right-4 z-[1000] flex items-center gap-2 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold rounded-2xl shadow-lg shadow-rose-300/40 transition-all active:scale-95"
              >
                <Users className="w-4 h-4" />
                {filtered.length} مدرس
                <ChevronDown className={`w-4 h-4 transition-transform ${showMobileList ? "rotate-180" : ""}`} />
              </button>

              {/* Map attribution badge */}
              <div className="absolute bottom-2 right-36 md:right-2 z-[1000] text-[10px] text-slate-400 bg-white/80 px-2 py-0.5 rounded-full backdrop-blur-sm">
                © OpenStreetMap · CARTO
              </div>
            </div>

            {/* Mobile: bottom sheet tutor list */}
            {showMobileList && (
              <div className="md:hidden absolute inset-0 z-[2000] flex flex-col" onClick={() => setShowMobileList(false)}>
                <div className="flex-1" />
                <div className="bg-white rounded-t-3xl shadow-2xl max-h-[70%] flex flex-col" onClick={e => e.stopPropagation()}>
                  {/* Handle */}
                  <div className="flex justify-center pt-3 pb-1">
                    <div className="w-10 h-1 bg-slate-200 rounded-full" />
                  </div>
                  {/* Header */}
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-500">المدرسون المتاحون</p>
                      <p className="text-lg font-black text-slate-800">{filtered.length} مدرس</p>
                    </div>
                    <button onClick={() => setShowMobileList(false)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                      <X className="w-5 h-5 text-slate-400" />
                    </button>
                  </div>
                  {/* List */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-50 pb-6">
                    {filtered.map((tutor, i) => (
                      <a key={tutor.id} href={`/tutors/${tutor.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-rose-50 transition-colors">
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-rose-400 to-red-600 flex items-center justify-center text-white font-black text-base shrink-0 shadow-sm overflow-hidden">
                          {tutor.avatarUrl ? <img src={tutor.avatarUrl} alt={tutor.name} className="w-full h-full object-cover" /> : tutor.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">{tutor.name}</p>
                          <p className="text-xs text-rose-600 font-semibold">{tutor.subject}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span className="text-xs font-bold text-slate-600">{tutor.rating.toFixed(1)}</span>
                            <span className="text-xs text-slate-400">· {tutor.sessionPrice} د.ك</span>
                          </div>
                        </div>
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium shrink-0">#{i+1}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
        </div>
      ) : (
        /* ── Grid View — constrained width ── */
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {isLoading ? (
            /* ── Loading ── */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1,2,3,4,5,6].map(i => <div key={i} className="h-72 bg-white animate-pulse rounded-2xl shadow-sm" />)}
            </div>
          ) : filtered.length === 0 ? (
            /* ── Empty ── */
            <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-slate-100">
              <GraduationCap className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-700 mb-2">لا يوجد مدرسين</h3>
              <p className="text-slate-400 mb-5 text-sm">جرب تغيير الفلاتر أو البحث بكلمة مختلفة</p>
              <button
                onClick={() => { setSearch(""); setSubject(""); setCurriculum("الكل"); setGrade(""); setMinRating(0); }}
                className="px-6 py-2.5 rounded-xl text-white font-bold text-sm shadow-md"
                style={{ background: "linear-gradient(to left,#e11d48,#be123c)" }}
                data-testid="reset-filters"
              >
                إعادة ضبط الفلاتر
              </button>
            </div>
          ) : (
            /* ── Grid ── */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map(tutor => (
                <TutorCard
                  key={tutor.id}
                  id={tutor.id}
                  name={tutor.name}
                  subject={tutor.subject}
                  bio={tutor.bio}
                  rating={tutor.rating}
                  totalBookings={tutor.totalBookings}
                  hourlyRate={tutor.hourlyRate}
                  sessionPrice={tutor.sessionPrice}
                  status={tutor.status}
                  avatarUrl={tutor.avatarUrl}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Footer />
    </div>
  );
}
