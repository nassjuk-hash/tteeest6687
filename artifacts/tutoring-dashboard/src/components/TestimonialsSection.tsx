import { useState, useEffect, useRef } from "react";
import {
  MessageSquareQuote, Volume2, Video, Plus, Edit2, Trash2,
  ChevronLeft, ChevronRight, Star, Eye, EyeOff, X, Check,
  Play, Pause, UploadCloud,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Types ─────────────────────────────────────────────────────────────────── */
interface Testimonial {
  id: number;
  type: "text" | "audio" | "video";
  reviewerName: string;
  reviewerTitle?: string;
  content: string;
  mediaUrl?: string;
  rating: number;
  isVisible: boolean;
  createdAt: string;
}

/* ── Star rating helper ─────────────────────────────────────────────────────── */
function Stars({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn("w-4 h-4", i < count ? "fill-yellow-400 text-yellow-400" : "fill-white/10 text-white/20")} />
      ))}
    </div>
  );
}

/* ── Avatar circle ────────────────────────────────────────────────────────── */
function Avatar({ name }: { name: string }) {
  return (
    <div className="w-10 h-10 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-white font-bold text-sm shrink-0">
      {name.trim().charAt(0)}
    </div>
  );
}

/* ── Card: Text testimonial ──────────────────────────────────────────────── */
function TextCard({ t }: { t: Testimonial }) {
  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <span className="text-5xl font-serif text-yellow-400 leading-none block mb-4">"</span>
        <Stars count={t.rating} />
        <p className="text-white/90 text-sm leading-relaxed mt-4 line-clamp-6">{t.content}</p>
      </div>
      <div className="flex items-center gap-3 mt-6 pt-5 border-t border-white/10">
        <Avatar name={t.reviewerName} />
        <div>
          <p className="text-white font-semibold text-sm">{t.reviewerName}</p>
          {t.reviewerTitle && <p className="text-white/50 text-xs">{t.reviewerTitle}</p>}
        </div>
      </div>
    </div>
  );
}

/* ── Card: Audio testimonial ─────────────────────────────────────────────── */
function AudioCard({ t }: { t: Testimonial }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!t.mediaUrl) return;
    audioRef.current = new Audio(t.mediaUrl);
    audioRef.current.ontimeupdate = () => {
      if (!audioRef.current) return;
      const { currentTime, duration } = audioRef.current;
      setProgress(duration ? (currentTime / duration) * 100 : 0);
    };
    audioRef.current.onended = () => setPlaying(false);
    return () => { audioRef.current?.pause(); };
  }, [t.mediaUrl]);

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };

  const bars = Array.from({ length: 28 });
  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <p className="text-white/70 text-xs mb-6">مقطع صوتي</p>
        {t.mediaUrl ? (
          <div className="bg-white/10 rounded-2xl p-4 flex items-center gap-3">
            <button onClick={toggle} className="w-10 h-10 rounded-full bg-[#2563eb] flex items-center justify-center shrink-0 hover:bg-blue-500 transition-colors">
              {playing ? <Pause className="w-4 h-4 text-white" /> : <Play className="w-4 h-4 text-white ml-0.5" />}
            </button>
            <div className="flex-1 flex items-end gap-[2px] h-8">
              {bars.map((_, i) => {
                const h = 20 + Math.sin(i * 0.7) * 14 + Math.cos(i * 1.3) * 8;
                const filled = progress > 0 && (i / bars.length) * 100 < progress;
                return (
                  <div key={i} style={{ height: `${h}px` }}
                    className={cn("w-[2px] rounded-full transition-colors", filled ? "bg-blue-400" : "bg-white/30")} />
                );
              })}
            </div>
            <span className="text-white/50 text-xs tabular-nums">0:58</span>
          </div>
        ) : (
          <div className="bg-white/10 rounded-2xl p-4 flex items-center justify-center text-white/40 text-sm h-16">
            لا يوجد ملف صوتي
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 mt-6 pt-5 border-t border-white/10">
        <Avatar name={t.reviewerName} />
        <div>
          <p className="text-white font-semibold text-sm">{t.reviewerName}</p>
          {t.reviewerTitle && <p className="text-white/50 text-xs">{t.reviewerTitle}</p>}
        </div>
      </div>
    </div>
  );
}

/* ── Card: Video testimonial ─────────────────────────────────────────────── */
function VideoCard({ t }: { t: Testimonial }) {
  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <p className="text-white/70 text-xs mb-4">مقطع فيديو</p>
        {t.mediaUrl ? (
          <div className="relative rounded-2xl overflow-hidden aspect-video bg-black/40">
            <video src={t.mediaUrl} className="w-full h-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 text-[#1e3a5f] ml-0.5" />
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl aspect-video bg-white/10 flex flex-col items-center justify-center gap-2 text-white/40">
            <Video className="w-8 h-8" />
            <span className="text-xs">لا يوجد فيديو</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/10">
        <Avatar name={t.reviewerName} />
        <div>
          <p className="text-white font-semibold text-sm">{t.reviewerName}</p>
          {t.reviewerTitle && <p className="text-white/50 text-xs">{t.reviewerTitle}</p>}
        </div>
      </div>
    </div>
  );
}

/* ── Modal for add/edit ──────────────────────────────────────────────────── */
function TestimonialModal({
  initial, onSave, onClose,
}: {
  initial?: Testimonial;
  onSave: (data: Partial<Testimonial>) => Promise<void>;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Partial<Testimonial>>(
    initial ?? { type: "text", rating: 5, isVisible: true, content: "", reviewerName: "" }
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.reviewerName?.trim() || !form.content?.trim()) return;
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onClose();
  };

  const tabDef = [
    { key: "text", label: "نص", icon: MessageSquareQuote },
    { key: "audio", label: "صوت", icon: Volume2 },
    { key: "video", label: "فيديو", icon: Video },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-card border border-border/60 rounded-2xl shadow-2xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/40">
          <h3 className="font-bold text-base">{initial ? "تعديل الرأي" : "إضافة رأي جديد"}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted/60 text-muted-foreground"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-6 space-y-4">
          {/* Type tabs */}
          <div className="flex gap-2 bg-muted/40 rounded-xl p-1">
            {tabDef.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setForm(f => ({ ...f, type: key }))}
                className={cn("flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-medium transition-all",
                  form.type === key ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="w-3.5 h-3.5" />{label}
              </button>
            ))}
          </div>

          {/* Reviewer name */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">اسم المراجع</label>
            <input value={form.reviewerName ?? ""} onChange={e => setForm(f => ({ ...f, reviewerName: e.target.value }))}
              className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="مثال: أم منصور" />
          </div>

          {/* Reviewer title */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">الصفة (اختياري)</label>
            <input value={form.reviewerTitle ?? ""} onChange={e => setForm(f => ({ ...f, reviewerTitle: e.target.value }))}
              className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="مثال: ولي أمر" />
          </div>

          {/* Content */}
          {form.type === "text" && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">نص الرأي</label>
                <textarea value={form.content ?? ""} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={4}
                  className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                  placeholder="اكتب رأي العميل هنا..." />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">صورة الشخص (رابط URL — اختياري)</label>
                <input value={form.mediaUrl ?? ""} onChange={e => setForm(f => ({ ...f, mediaUrl: e.target.value }))}
                  className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="https://example.com/photo.jpg" />
                {form.mediaUrl && form.mediaUrl.startsWith("http") && (
                  <img src={form.mediaUrl} alt="معاينة" className="w-12 h-12 rounded-full object-cover border border-border/40 mt-1" />
                )}
              </div>
            </>
          )}

          {/* Media URL for audio/video */}
          {(form.type === "audio" || form.type === "video") && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">وصف قصير</label>
                <input value={form.content ?? ""} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  className="w-full rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  placeholder="وصف المقطع..." />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">رابط الملف ({form.type === "audio" ? "MP3 / M4A" : "MP4"})</label>
                <div className="flex gap-2">
                  <input value={form.mediaUrl ?? ""} onChange={e => setForm(f => ({ ...f, mediaUrl: e.target.value }))}
                    className="flex-1 rounded-xl bg-muted/40 border border-border/50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    placeholder="https://..." />
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-muted/40 border border-border/50 text-muted-foreground">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Rating (text only) */}
          {form.type === "text" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">التقييم</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setForm(f => ({ ...f, rating: n }))}
                    className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                      (form.rating ?? 5) >= n ? "bg-yellow-400/20 text-yellow-500" : "bg-muted/40 text-muted-foreground")}>
                    <Star className={cn("w-4 h-4", (form.rating ?? 5) >= n ? "fill-yellow-400" : "")} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Visibility */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <div onClick={() => setForm(f => ({ ...f, isVisible: !f.isVisible }))}
              className={cn("w-10 h-5.5 rounded-full transition-colors relative", form.isVisible ? "bg-primary" : "bg-muted/60")}>
              <span className={cn("absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform",
                form.isVisible ? "translate-x-0.5" : "translate-x-5")} />
            </div>
            <span className="text-sm text-muted-foreground">ظاهر للزوار</span>
          </label>
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 rounded-xl border border-border/60 py-2.5 text-sm font-medium hover:bg-muted/40 transition-colors">إلغاء</button>
          <button onClick={handleSave} disabled={saving || !form.reviewerName?.trim() || !form.content?.trim()}
            className="flex-1 rounded-xl bg-primary text-primary-foreground py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
            {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
            حفظ
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Section ────────────────────────────────────────────────────────── */
export default function TestimonialsSection() {
  const [all, setAll] = useState<Testimonial[]>([]);
  const [activeTab, setActiveTab] = useState<"text" | "audio" | "video">("text");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [modal, setModal] = useState<{ open: boolean; item?: Testimonial }>({ open: false });
  const [loading, setLoading] = useState(true);

  const filtered = all.filter((t) => t.type === activeTab);
  const current = filtered[currentIdx];

  useEffect(() => { setCurrentIdx(0); }, [activeTab]);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/testimonials");
      const data = await r.json();
      setAll(data.testimonials ?? []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async (form: Partial<Testimonial>) => {
    if (modal.item) {
      await fetch(`/api/testimonials/${modal.item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } else {
      await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    }
    await load();
  };

  const remove = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا الرأي؟")) return;
    await fetch(`/api/testimonials/${id}`, { method: "DELETE" });
    setAll(prev => prev.filter(t => t.id !== id));
  };

  const toggleVisible = async (t: Testimonial) => {
    await fetch(`/api/testimonials/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...t, isVisible: !t.isVisible }),
    });
    setAll(prev => prev.map(x => x.id === t.id ? { ...x, isVisible: !x.isVisible } : x));
  };

  const tabs = [
    { key: "text" as const, label: "الرسائل", icon: MessageSquareQuote },
    { key: "audio" as const, label: "مقاطع صوتية", icon: Volume2 },
    { key: "video" as const, label: "الفيديوهات", icon: Video },
  ];

  const desc: Record<string, string> = {
    text: "آراء الأهالي تؤكد الفرق. دعونا نعرض لكم بعض الرسائل التي تعكس التغيير الحقيقي في تجربة أبنائكم التعليمية.",
    audio: "آراء الأهالي والمدرسين — مقاطع صوتية تعكس التجربة الحقيقية على أرض الواقع.",
    video: "التقدم الأكاديمي ما يحتاج شرح طويل.. تعالوا شوفوا بعض مقاطع حقيقية توثق رحلة تطور أبنائكم.",
  };

  return (
    <div className="mt-8">
      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold">آراء العملاء</h2>
          <p className="text-xs text-muted-foreground mt-0.5">إدارة شهادات الأهالي والطلاب المعروضة على الموقع</p>
        </div>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-2 bg-primary text-primary-foreground rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm">
          <Plus className="w-4 h-4" />
          إضافة رأي
        </button>
      </div>

      {/* The showcase section — exact reference design */}
      <div className="rounded-2xl bg-[#f3f4f6] dark:bg-[#1a1d23] overflow-hidden border border-border/40">
        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[360px]">

          {/* LEFT — marketing text */}
          <div className="p-8 lg:p-10 flex flex-col justify-between">
            <div>
              {/* Tabs */}
              <div className="flex gap-2 mb-8 flex-wrap">
                {tabs.map(({ key, label, icon: Icon }) => {
                  const count = all.filter(t => t.type === key).length;
                  return (
                    <button key={key} onClick={() => setActiveTab(key)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-all border",
                        activeTab === key
                          ? "bg-[#f59e0b] text-white border-transparent shadow-sm"
                          : "bg-white dark:bg-white/5 text-muted-foreground border-border/40 hover:border-border"
                      )}>
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                      <span className={cn("text-xs rounded-full px-1.5 py-0.5",
                        activeTab === key ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <h3 className="text-2xl lg:text-3xl font-extrabold leading-tight mb-4">
                التدريس الخصوصي<br />في المنزل
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
                {desc[activeTab]}
              </p>
            </div>

            {/* Navigation arrows */}
            <div className="flex items-center gap-3 mt-8">
              <button onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="w-9 h-9 rounded-full border border-border/60 bg-white dark:bg-white/5 flex items-center justify-center text-muted-foreground hover:bg-muted/40 disabled:opacity-30 transition-all">
                <ChevronRight className="w-4 h-4" />
              </button>
              <button onClick={() => setCurrentIdx(i => Math.min(filtered.length - 1, i + 1))}
                disabled={currentIdx >= filtered.length - 1}
                className="w-9 h-9 rounded-full border border-border/60 bg-white dark:bg-white/5 flex items-center justify-center text-muted-foreground hover:bg-muted/40 disabled:opacity-30 transition-all">
                <ChevronLeft className="w-4 h-4" />
              </button>
              {filtered.length > 0 && (
                <span className="text-xs text-muted-foreground">{currentIdx + 1} / {filtered.length}</span>
              )}
            </div>
          </div>

          {/* RIGHT — blue card */}
          <div className="relative p-6 lg:p-8 flex items-stretch">
            <div className="w-full rounded-2xl bg-[#1e3a5f] p-6 flex flex-col relative overflow-hidden shadow-xl min-h-[280px]">
              {/* decorative blob */}
              <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/5" />
              <div className="absolute bottom-0 right-0 w-32 h-32 rounded-full bg-white/[0.03]" />

              {loading ? (
                <div className="flex-1 flex items-center justify-center">
                  <span className="w-6 h-6 border-2 border-white/20 border-t-white/70 rounded-full animate-spin" />
                </div>
              ) : !current ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                    {activeTab === "text" && <MessageSquareQuote className="w-5 h-5 text-white/50" />}
                    {activeTab === "audio" && <Volume2 className="w-5 h-5 text-white/50" />}
                    {activeTab === "video" && <Video className="w-5 h-5 text-white/50" />}
                  </div>
                  <p className="text-white/40 text-sm">لا توجد آراء من هذا النوع بعد</p>
                  <button onClick={() => setModal({ open: true })}
                    className="text-xs text-blue-300 hover:text-blue-200 underline underline-offset-2">أضف أول رأي</button>
                </div>
              ) : (
                <div className="relative z-10 flex-1 flex flex-col">
                  {/* Visibility badge */}
                  {!current.isVisible && (
                    <span className="absolute top-0 left-0 text-[10px] bg-red-500/20 text-red-300 rounded-full px-2 py-0.5 border border-red-400/20">
                      مخفي
                    </span>
                  )}
                  {activeTab === "text" && <TextCard t={current} />}
                  {activeTab === "audio" && <AudioCard t={current} />}
                  {activeTab === "video" && <VideoCard t={current} />}
                </div>
              )}

              {/* Card actions */}
              {current && (
                <div className="relative z-10 flex gap-2 mt-4 pt-3 border-t border-white/10">
                  <button onClick={() => setModal({ open: true, item: current })}
                    className="flex items-center gap-1 text-xs text-white/50 hover:text-white transition-colors">
                    <Edit2 className="w-3 h-3" /> تعديل
                  </button>
                  <button onClick={() => toggleVisible(current)}
                    className="flex items-center gap-1 text-xs text-white/50 hover:text-white transition-colors">
                    {current.isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {current.isVisible ? "إخفاء" : "إظهار"}
                  </button>
                  <button onClick={() => remove(current.id)}
                    className="flex items-center gap-1 text-xs text-red-400/70 hover:text-red-400 transition-colors mr-auto">
                    <Trash2 className="w-3 h-3" /> حذف
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* All testimonials list */}
        {all.length > 0 && (
          <div className="border-t border-border/40 p-6">
            <h4 className="text-sm font-semibold mb-4 text-muted-foreground">جميع الآراء ({all.length})</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {all.map((t) => {
                const Icon = t.type === "text" ? MessageSquareQuote : t.type === "audio" ? Volume2 : Video;
                return (
                  <div key={t.id} className={cn(
                    "rounded-xl border p-4 flex gap-3 bg-white dark:bg-white/[0.02] transition-all group",
                    t.isVisible ? "border-border/40" : "border-border/20 opacity-60"
                  )}>
                    <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                      t.type === "text" ? "bg-blue-50 dark:bg-blue-500/10 text-blue-500" :
                        t.type === "audio" ? "bg-purple-50 dark:bg-purple-500/10 text-purple-500" :
                          "bg-orange-50 dark:bg-orange-500/10 text-orange-500"
                    )}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold truncate">{t.reviewerName}</span>
                        {!t.isVisible && <EyeOff className="w-3 h-3 text-muted-foreground/50 shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{t.content}</p>
                      {t.type === "text" && <Stars count={t.rating} />}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { setActiveTab(t.type); setCurrentIdx(all.filter(x => x.type === t.type).indexOf(t)); setModal({ open: true, item: t }); }}
                        className="w-7 h-7 rounded-lg hover:bg-muted/60 flex items-center justify-center text-muted-foreground">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => remove(t.id)}
                        className="w-7 h-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center justify-center text-muted-foreground hover:text-red-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal.open && (
        <TestimonialModal
          initial={modal.item}
          onSave={save}
          onClose={() => setModal({ open: false })}
        />
      )}
    </div>
  );
}
