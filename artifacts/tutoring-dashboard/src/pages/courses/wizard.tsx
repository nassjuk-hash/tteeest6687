import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowRight, ArrowLeft, Check, Plus, Trash2, ChevronDown, ChevronUp,
  Video, HelpCircle, FileText, Link2, Save, Globe, BookOpen,
  GripVertical, X, Loader2, Image, DollarSign, User, Clock,
  PlayCircle, Youtube, Video as VideoIcon, Calendar, Lock, ExternalLink,
  AlertCircle, CheckCircle2, Wifi, UploadCloud,
} from "lucide-react";

const BASE = "/api";

interface Category { id: number; name: string; color: string; }
interface Package { id: number; name: string; }

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

interface ZoomMeetingData {
  meetingId?: string;
  joinUrl?: string;
  startUrl?: string;
  password?: string;
  scheduledAt?: string;
  durationMinutes?: number;
}

interface Lesson {
  _tempId: string;
  id?: number;
  title: string;
  type: "video" | "quiz" | "document" | "text" | "zoom";
  videoUrl: string;
  videoType: "link" | "vimeo" | "youtube" | "zoom";
  zoomData?: ZoomMeetingData;
  fileUrl: string;
  quizData: { questions: QuizQuestion[] };
  durationMinutes: number;
  isPreview: boolean;
  isLocked: boolean;
  sortOrder: number;
  saved: boolean;
}

interface Chapter {
  _tempId: string;
  id?: number;
  title: string;
  description: string;
  sortOrder: number;
  expanded: boolean;
  lessons: Lesson[];
  saved: boolean;
}

/* ── Helpers ── */
let _tempCounter = 0;
function tempId() { return `tmp_${++_tempCounter}_${Date.now()}`; }

function detectVideoType(url: string): "vimeo" | "youtube" | "link" {
  if (url.includes("vimeo.com")) return "vimeo";
  if (url.includes("youtube.com") || url.includes("youtu.be")) return "youtube";
  return "link";
}

function emptyLesson(sortOrder: number): Lesson {
  return {
    _tempId: tempId(), title: "", type: "video",
    videoUrl: "", videoType: "link", fileUrl: "",
    quizData: { questions: [] },
    durationMinutes: 0, isPreview: false, isLocked: false,
    sortOrder, saved: false,
  };
}

function emptyChapter(sortOrder: number): Chapter {
  return {
    _tempId: tempId(), title: "", description: "",
    sortOrder, expanded: true, lessons: [], saved: false,
  };
}

function emptyQuestion(): QuizQuestion {
  return { question: "", options: ["", "", "", ""], correctAnswer: 0, explanation: "" };
}

/* ── Step indicator ── */
function StepBar({ step }: { step: number }) {
  const steps = ["معلومات الكورس", "المحتوى والدروس", "المراجعة والنشر"];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const num = i + 1;
        const done = step > num;
        const active = step === num;
        return (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black transition-all ${
                done ? "bg-green-500 text-white" : active ? "bg-[#0B2447] text-white" : "bg-gray-100 text-gray-400"
              }`}>
                {done ? <Check className="w-4 h-4" /> : num}
              </div>
              <span className={`text-sm font-semibold hidden sm:block ${active ? "text-[#0B2447]" : done ? "text-green-600" : "text-gray-400"}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-3 ${done ? "bg-green-400" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════
   STEP 1 — Basic Info
═══════════════════════════════════════════ */
interface Step1Props {
  form: Step1Form;
  setForm: (f: Step1Form) => void;
  categories: Category[];
  packages: Package[];
  onNext: () => void;
  saving: boolean;
}

interface Step1Form {
  title: string;
  description: string;
  categoryId: string;
  type: string;
  status: string;
  thumbnailUrl: string;
  instructorName: string;
  price: string;
  tags: string[];
  allowedPackages: string[];
  sortOrder: number;
}

function Step1({ form, setForm, categories, packages, onNext, saving }: Step1Props) {
  const [tagInput, setTagInput] = useState("");
  const [thumbUploading, setThumbUploading] = useState(false);
  const [thumbDragOver, setThumbDragOver] = useState(false);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const uploadThumbnail = async (file: File) => {
    if (!file) return;
    setThumbUploading(true);
    try {
      const fd = new FormData();
      fd.append("thumbnail", file);
      const r = await fetch(`${BASE}/courses/upload-thumbnail`, { method: "POST", body: fd });
      if (!r.ok) throw new Error("فشل الرفع");
      const data = await r.json();
      setForm({ ...form, thumbnailUrl: data.url });
    } catch {
      alert("فشل رفع الصورة، تأكد من نوع الملف وحجمه (الحد الأقصى 5MB)");
    } finally {
      setThumbUploading(false);
    }
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) setForm({ ...form, tags: [...form.tags, t] });
    setTagInput("");
  };

  const removeTag = (tag: string) => setForm({ ...form, tags: form.tags.filter(t => t !== tag) });

  const togglePackage = (pkgName: string) => {
    const current = form.allowedPackages;
    if (current.includes(pkgName)) setForm({ ...form, allowedPackages: current.filter(p => p !== pkgName) });
    else setForm({ ...form, allowedPackages: [...current, pkgName] });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Title */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-gray-700 mb-1.5">اسم الكورس <span className="text-red-500">*</span></label>
          <input
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]"
            placeholder="مثال: إدارة المخاطر الطبية في المستشفيات"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
          />
        </div>

        {/* Description */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-gray-700 mb-1.5">وصف الكورس</label>
          <textarea
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] resize-none"
            placeholder="وصف شامل للكورس، أهدافه، والفئة المستهدفة..."
            rows={4}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">التصنيف</label>
          <select
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 bg-white"
            value={form.categoryId}
            onChange={e => setForm({ ...form, categoryId: e.target.value })}
          >
            <option value="">-- بدون تصنيف --</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">السعر (ر.س)</label>
          <div className="relative">
            <DollarSign className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="number" min="0" step="0.01"
              className="w-full border border-gray-200 rounded-xl pl-4 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]"
              placeholder="0"
              value={form.price}
              onChange={e => setForm({ ...form, price: e.target.value })}
            />
          </div>
        </div>

        {/* Instructor */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">اسم المحاضر</label>
          <div className="relative">
            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="w-full border border-gray-200 rounded-xl pl-4 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]"
              placeholder="اسم المحاضر أو المدرب"
              value={form.instructorName}
              onChange={e => setForm({ ...form, instructorName: e.target.value })}
            />
          </div>
        </div>

        {/* Thumbnail */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-gray-700 mb-2">صورة الغلاف</label>

          {/* Upload zone */}
          <input
            ref={thumbInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) uploadThumbnail(f); e.target.value = ""; }}
          />

          {form.thumbnailUrl ? (
            /* Preview */
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 group h-48">
              <img src={form.thumbnailUrl} alt="غلاف الكورس" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => thumbInputRef.current?.click()}
                  className="bg-white text-gray-800 text-xs font-bold px-4 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5" /> تغيير الصورة
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, thumbnailUrl: "" })}
                  className="bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-red-600 flex items-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" /> حذف
                </button>
              </div>
            </div>
          ) : (
            /* Drop zone */
            <div
              onClick={() => thumbInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setThumbDragOver(true); }}
              onDragLeave={() => setThumbDragOver(false)}
              onDrop={e => {
                e.preventDefault(); setThumbDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f && f.type.startsWith("image/")) uploadThumbnail(f);
              }}
              className={`border-2 border-dashed rounded-2xl h-44 flex flex-col items-center justify-center cursor-pointer transition-all ${
                thumbDragOver ? "border-[#19A7CE] bg-[#19A7CE]/5" : "border-gray-200 hover:border-[#19A7CE]/50 hover:bg-gray-50"
              }`}
            >
              {thumbUploading ? (
                <><Loader2 className="w-8 h-8 text-[#19A7CE] animate-spin mb-2" /><p className="text-sm text-gray-500">جارٍ الرفع...</p></>
              ) : (
                <>
                  <UploadCloud className={`w-10 h-10 mb-3 ${thumbDragOver ? "text-[#19A7CE]" : "text-gray-300"}`} />
                  <p className="text-sm font-semibold text-gray-600">اسحب الصورة هنا أو انقر للرفع</p>
                  <p className="text-xs text-gray-400 mt-1">PNG، JPG، WebP — الحد الأقصى 5MB</p>
                </>
              )}
            </div>
          )}

          {/* URL fallback */}
          <div className="mt-2 relative">
            <Link2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="w-full border border-gray-200 rounded-xl pl-4 pr-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE] text-gray-500"
              placeholder="أو أدخل رابط الصورة مباشرة..."
              value={form.thumbnailUrl.startsWith("/api/uploads/") ? "" : form.thumbnailUrl}
              onChange={e => setForm({ ...form, thumbnailUrl: e.target.value })}
            />
          </div>
        </div>

        {/* Type */}
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-gray-700 mb-2">نوع الكورس</label>
          <div className="flex gap-2 flex-wrap">
            {[
              { value: "recorded", label: "مسجّل", icon: Video, color: "border-blue-400 bg-blue-50 text-blue-700" },
              { value: "interactive", label: "تفاعلي", icon: BookOpen, color: "border-green-400 bg-green-50 text-green-700" },
              { value: "quiz", label: "اختبار", icon: HelpCircle, color: "border-amber-400 bg-amber-50 text-amber-700" },
            ].map(({ value, label, icon: Icon, color }) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm({ ...form, type: value })}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-bold transition-all ${
                  form.type === value ? color : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">الحالة</label>
          <div className="flex gap-2">
            {[
              { value: "draft", label: "مسودة", cls: "border-gray-400 bg-gray-50 text-gray-700" },
              { value: "published", label: "منشور", cls: "border-green-400 bg-green-50 text-green-700" },
              { value: "archived", label: "مؤرشف", cls: "border-orange-400 bg-orange-50 text-orange-700" },
            ].map(({ value, label, cls }) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm({ ...form, status: value })}
                className={`flex-1 py-2 rounded-xl border-2 text-sm font-bold transition-all ${
                  form.status === value ? cls : "border-gray-200 text-gray-400 hover:border-gray-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-1.5">الكلمات المفتاحية</label>
          <div className="flex gap-2 mb-2 flex-wrap">
            {form.tags.map(tag => (
              <span key={tag} className="flex items-center gap-1 text-xs bg-[#19A7CE]/10 text-[#0B2447] px-2 py-1 rounded-full font-medium">
                {tag}
                <button onClick={() => removeTag(tag)}><X className="w-3 h-3" /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#19A7CE]/30"
              placeholder="أضف كلمة ثم Enter"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
            />
            <button
              type="button"
              onClick={addTag}
              className="px-3 py-2 bg-gray-100 rounded-xl text-sm hover:bg-gray-200 transition"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Allowed Packages */}
        {packages.length > 0 && (
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-gray-700 mb-2">خطط العضوية المسموح لها بالوصول</label>
            <div className="flex flex-wrap gap-2">
              {packages.map(pkg => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => togglePackage(pkg.name)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                    form.allowedPackages.includes(pkg.name)
                      ? "border-[#0B2447] bg-[#0B2447] text-white"
                      : "border-gray-200 text-gray-500 hover:border-gray-300"
                  }`}
                >
                  {form.allowedPackages.includes(pkg.name) && <Check className="w-3 h-3 inline ml-1" />}
                  {pkg.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end pt-4">
        <button
          onClick={onNext}
          disabled={!form.title.trim() || saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#0B2447] to-[#19A7CE] text-white rounded-xl font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <>التالي: المحتوى <ArrowLeft className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   ZOOM LESSON EDITOR
═══════════════════════════════════════════ */
function ZoomLessonEditor({
  lesson, onUpdate, courseTitle,
}: {
  lesson: Lesson;
  onUpdate: (patch: Partial<Lesson>) => void;
  courseTitle: string;
}) {
  const { toast } = useToast();
  const [zoomStatus, setZoomStatus] = useState<"unknown" | "configured" | "not_configured">("unknown");
  const [creating, setCreating] = useState(false);
  const zd = lesson.zoomData ?? {};

  useEffect(() => {
    fetch(`${BASE}/zoom/status`)
      .then(r => r.json())
      .then(d => setZoomStatus(d.configured ? "configured" : "not_configured"))
      .catch(() => setZoomStatus("not_configured"));
  }, []);

  const updateZoom = (patch: Partial<ZoomMeetingData>) => {
    onUpdate({ zoomData: { ...zd, ...patch }, saved: false } as any);
  };

  const createMeeting = async () => {
    if (!lesson.title.trim()) {
      toast({ title: "تحذير", description: "أدخل عنوان الدرس أولاً", variant: "destructive" });
      return;
    }
    if (!zd.scheduledAt) {
      toast({ title: "تحذير", description: "حدد موعد الجلسة أولاً", variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      const r = await fetch(`${BASE}/zoom/meetings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: lesson.title || courseTitle,
          scheduledAt: zd.scheduledAt,
          durationMinutes: zd.durationMinutes ?? lesson.durationMinutes ?? 60,
          agenda: `جلسة تفاعلية: ${lesson.title}`,
        }),
      });
      if (!r.ok) throw new Error("فشل إنشاء الاجتماع");
      const meeting = await r.json();
      onUpdate({
        videoUrl: meeting.joinUrl,
        zoomData: {
          meetingId: meeting.id,
          joinUrl: meeting.joinUrl,
          startUrl: meeting.startUrl,
          password: meeting.password,
          scheduledAt: meeting.scheduledAt,
          durationMinutes: meeting.durationMinutes,
        },
        saved: false,
      } as any);
      toast({ title: "تم", description: "تم إنشاء اجتماع Zoom بنجاح!" });
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="pr-7 space-y-3">
      {/* Zoom status */}
      {zoomStatus === "not_configured" && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
          <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold text-amber-700">Zoom غير مكوّن</p>
            <p className="text-amber-600">يمكنك إدخال رابط Zoom يدوياً، أو إضافة بيانات Zoom API من لوحة التحكم لإنشاء اجتماعات تلقائياً.</p>
          </div>
        </div>
      )}

      {/* Meeting time & duration */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] font-bold text-gray-500 block mb-1">موعد الجلسة</label>
          <div className="relative">
            <Calendar className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="datetime-local"
              className="w-full border border-gray-200 rounded-lg pl-2 pr-8 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]"
              value={zd.scheduledAt ? zd.scheduledAt.slice(0, 16) : ""}
              onChange={e => updateZoom({ scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
            />
          </div>
        </div>
        <div>
          <label className="text-[10px] font-bold text-gray-500 block mb-1">المدة (دقائق)</label>
          <input
            type="number" min="15" step="15"
            className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#19A7CE]/30"
            value={zd.durationMinutes ?? 60}
            onChange={e => updateZoom({ durationMinutes: parseInt(e.target.value) || 60 })}
          />
        </div>
      </div>

      {/* Create meeting button (if Zoom configured) */}
      {zoomStatus === "configured" && !zd.meetingId && (
        <button
          type="button"
          onClick={createMeeting}
          disabled={creating}
          className="w-full flex items-center justify-center gap-2 py-2 bg-[#2D8CFF] text-white rounded-xl text-xs font-bold hover:bg-[#2075E8] transition disabled:opacity-60"
        >
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wifi className="w-3.5 h-3.5" />}
          إنشاء اجتماع Zoom تلقائياً
        </button>
      )}

      {/* Existing meeting info */}
      {zd.meetingId && (
        <div className="bg-[#2D8CFF]/5 border border-[#2D8CFF]/20 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="w-4 h-4 text-[#2D8CFF]" />
            <span className="text-xs font-bold text-[#2D8CFF]">اجتماع Zoom مُنشأ</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-white rounded-lg p-2 border border-[#2D8CFF]/10">
              <p className="text-gray-400 text-[10px]">معرف الاجتماع</p>
              <p className="font-mono font-bold text-gray-700">{zd.meetingId}</p>
            </div>
            <div className="bg-white rounded-lg p-2 border border-[#2D8CFF]/10">
              <p className="text-gray-400 text-[10px] flex items-center gap-1"><Lock className="w-2.5 h-2.5" /> كلمة المرور</p>
              <p className="font-mono font-bold text-gray-700">{zd.password}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {zd.joinUrl && (
              <a href={zd.joinUrl} target="_blank" rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#2D8CFF] text-white rounded-lg text-[11px] font-bold hover:bg-[#2075E8] transition">
                <ExternalLink className="w-3 h-3" /> رابط الانضمام
              </a>
            )}
            <button
              type="button"
              onClick={() => onUpdate({ zoomData: undefined, videoUrl: "", saved: false } as any)}
              className="px-3 py-1.5 border border-red-200 text-red-500 rounded-lg text-[11px] hover:bg-red-50 transition"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* Manual link fallback */}
      <div>
        <label className="text-[10px] font-bold text-gray-500 block mb-1">أو أدخل رابط Zoom يدوياً</label>
        <div className="relative">
          <Link2 className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            className="w-full border border-gray-200 rounded-lg pl-3 pr-8 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]"
            placeholder="https://zoom.us/j/..."
            value={lesson.videoUrl}
            onChange={e => onUpdate({ videoUrl: e.target.value, saved: false } as any)}
          />
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   LESSON EDITOR
═══════════════════════════════════════════ */
function LessonEditor({
  lesson, onChange, onDelete, chapterSaving,
}: {
  lesson: Lesson;
  onChange: (l: Lesson) => void;
  onDelete: () => void;
  chapterSaving: boolean;
}) {
  const [quizEditing, setQuizEditing] = useState<number | null>(null);
  const [fileUploading, setFileUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateLesson = (patch: Partial<Lesson>) => onChange({ ...lesson, ...patch, saved: false });

  const uploadLessonFile = async (file: File) => {
    setFileUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch(`${BASE}/courses/lessons/upload-file`, { method: "POST", body: fd });
      if (!r.ok) throw new Error("فشل الرفع");
      const data = await r.json();
      updateLesson({ fileUrl: data.url });
    } catch {
      alert("فشل رفع الملف. تأكد من نوع الملف وأن حجمه لا يتجاوز 50MB");
    } finally {
      setFileUploading(false);
    }
  };

  const fileDisplayName = lesson.fileUrl
    ? decodeURIComponent(lesson.fileUrl.split("/").pop() ?? lesson.fileUrl).replace(/^lesson_file_\d+_/, "")
    : "";

  const addQuestion = () => {
    const newQ = emptyQuestion();
    updateLesson({ quizData: { questions: [...lesson.quizData.questions, newQ] } });
    setQuizEditing(lesson.quizData.questions.length);
  };

  const updateQuestion = (idx: number, patch: Partial<QuizQuestion>) => {
    const questions = lesson.quizData.questions.map((q, i) => i === idx ? { ...q, ...patch } : q);
    updateLesson({ quizData: { questions } });
  };

  const removeQuestion = (idx: number) => {
    const questions = lesson.quizData.questions.filter((_, i) => i !== idx);
    updateLesson({ quizData: { questions } });
    if (quizEditing === idx) setQuizEditing(null);
  };

  const typeIcon = { video: Video, quiz: HelpCircle, document: FileText, text: BookOpen, zoom: Wifi }[lesson.type];
  const TypeIcon = typeIcon ?? Video;

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3 hover:border-[#19A7CE]/30 transition-colors">
      {/* Header */}
      <div className="flex items-center gap-3">
        <GripVertical className="w-4 h-4 text-gray-300 flex-shrink-0" />
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
          lesson.type === "video" ? "bg-blue-100" : lesson.type === "quiz" ? "bg-amber-100" : "bg-purple-100"
        }`}>
          <TypeIcon className={`w-3.5 h-3.5 ${
            lesson.type === "video" ? "text-blue-600" : lesson.type === "quiz" ? "text-amber-600" : "text-purple-600"
          }`} />
        </div>
        <input
          className="flex-1 text-sm font-semibold border-0 border-b border-gray-200 focus:outline-none focus:border-[#19A7CE] py-0.5 bg-transparent"
          placeholder="اسم الدرس..."
          value={lesson.title}
          onChange={e => updateLesson({ title: e.target.value })}
        />
        <button onClick={onDelete} className="text-gray-300 hover:text-red-400 transition-colors">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Type selector */}
      <div className="flex gap-1.5 pr-7 flex-wrap">
        {[
          { value: "video" as const, label: "فيديو", icon: Video },
          { value: "zoom" as const, label: "Zoom", icon: Wifi },
          { value: "quiz" as const, label: "اختبار", icon: HelpCircle },
          { value: "document" as const, label: "ملف", icon: FileText },
          { value: "text" as const, label: "نص", icon: BookOpen },
        ].map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => updateLesson({ type: value })}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
              lesson.type === value
                ? "bg-[#0B2447] text-white"
                : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            <Icon className="w-3 h-3" /> {label}
          </button>
        ))}

        <div className="mr-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateLesson({ isLocked: !lesson.isLocked })}
            title={lesson.isLocked ? "الدرس مقفل — انقر للفتح" : "الدرس مفتوح — انقر للقفل"}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-all border ${
              lesson.isLocked
                ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
                : "bg-gray-50 border-gray-200 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            }`}
          >
            <Lock className={`w-3 h-3 ${lesson.isLocked ? "text-red-500" : "text-gray-400"}`} />
            {lesson.isLocked ? "مقفل" : "مفتوح"}
          </button>
          <label className="flex items-center gap-1 text-xs text-gray-400 cursor-pointer">
            <input
              type="checkbox"
              checked={lesson.isPreview}
              onChange={e => updateLesson({ isPreview: e.target.checked })}
              className="rounded"
            />
            معاينة مجانية
          </label>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-gray-300" />
            <input
              type="number" min="0"
              className="w-14 text-xs border border-gray-200 rounded px-1.5 py-0.5 focus:outline-none"
              placeholder="دقائق"
              value={lesson.durationMinutes || ""}
              onChange={e => updateLesson({ durationMinutes: parseInt(e.target.value) || 0 })}
            />
          </div>
        </div>
      </div>

      {/* Video inputs */}
      {lesson.type === "video" && (
        <div className="pr-7 space-y-2">
          <div className="flex gap-1.5 mb-2">
            {[
              { value: "link" as const, label: "رابط عام", icon: Link2 },
              { value: "vimeo" as const, label: "Vimeo", icon: PlayCircle },
              { value: "youtube" as const, label: "YouTube", icon: Youtube },
            ].map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => updateLesson({ videoType: value })}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border transition-all ${
                  lesson.videoType === value
                    ? "border-[#19A7CE] bg-[#19A7CE]/10 text-[#0B2447]"
                    : "border-gray-200 text-gray-400 hover:border-gray-300"
                }`}
              >
                <Icon className="w-3 h-3" /> {label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Link2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              className="w-full border border-gray-200 rounded-lg pl-3 pr-9 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#19A7CE]/30 focus:border-[#19A7CE]"
              placeholder={
                lesson.videoType === "vimeo" ? "https://vimeo.com/..." :
                lesson.videoType === "youtube" ? "https://youtube.com/watch?v=..." :
                "رابط الفيديو..."
              }
              value={lesson.videoUrl}
              onChange={e => {
                const url = e.target.value;
                const autoType = detectVideoType(url);
                updateLesson({ videoUrl: url, videoType: autoType });
              }}
            />
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,image/*,video/mp4,video/webm"
        onChange={e => { const f = e.target.files?.[0]; if (f) uploadLessonFile(f); e.target.value = ""; }}
      />

      {/* Document input / Attachment (for all lesson types) */}
      <div className="pr-7">
        <div className="flex items-center gap-1.5 mb-1.5">
          <FileText className="w-3.5 h-3.5 text-[#19A7CE]" />
          <span className="text-[11px] font-bold text-gray-600">
            {lesson.type === "document" ? "ملف الدرس" : "ملف مرفق (اختياري)"}
          </span>
        </div>

        {lesson.fileUrl ? (
          /* File preview row */
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
            <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <a
              href={lesson.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-xs text-blue-700 font-medium truncate hover:underline"
              title={fileDisplayName}
            >
              {fileDisplayName || lesson.fileUrl}
            </a>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold px-2 py-0.5 rounded hover:bg-blue-100"
            >
              تغيير
            </button>
            <button
              type="button"
              onClick={() => updateLesson({ fileUrl: "" })}
              className="text-gray-400 hover:text-red-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          /* Upload button */
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={fileUploading}
            className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-300 rounded-lg py-2.5 text-xs text-gray-500 hover:border-[#19A7CE]/60 hover:text-[#19A7CE] hover:bg-[#19A7CE]/5 transition-all disabled:opacity-50"
          >
            {fileUploading ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> جارٍ الرفع...</>
            ) : (
              <><UploadCloud className="w-3.5 h-3.5" /> ارفع ملفاً (PDF، Word، PPT، صور...) — الحد الأقصى 50MB</>
            )}
          </button>
        )}
      </div>

      {/* Text content */}
      {lesson.type === "text" && (
        <div className="pr-7">
          <textarea
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#19A7CE]/30 resize-none"
            rows={3}
            placeholder="نص محتوى الدرس..."
            value={lesson.videoUrl}
            onChange={e => updateLesson({ videoUrl: e.target.value })}
          />
        </div>
      )}

      {/* Zoom Meeting */}
      {lesson.type === "zoom" && (
        <ZoomLessonEditor
          lesson={lesson}
          onUpdate={updateLesson}
          courseTitle={lesson.title}
        />
      )}

      {/* Quiz builder */}
      {lesson.type === "quiz" && (
        <div className="pr-7 space-y-2">
          {lesson.quizData.questions.map((q, qi) => (
            <div key={qi} className="bg-gray-50 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-[#0B2447] bg-[#0B2447]/10 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0">
                  {qi + 1}
                </span>
                <input
                  className="flex-1 text-xs font-semibold border-0 border-b border-gray-200 focus:outline-none focus:border-[#19A7CE] bg-transparent py-0.5"
                  placeholder="نص السؤال..."
                  value={q.question}
                  onChange={e => updateQuestion(qi, { question: e.target.value })}
                />
                <button onClick={() => removeQuestion(qi)} className="text-gray-300 hover:text-red-400">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQuestion(qi, { correctAnswer: oi })}
                      className={`w-4 h-4 rounded-full border-2 flex-shrink-0 transition-all ${
                        q.correctAnswer === oi
                          ? "border-green-500 bg-green-500"
                          : "border-gray-300 hover:border-green-400"
                      }`}
                    />
                    <input
                      className="flex-1 text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:border-[#19A7CE]"
                      placeholder={`الخيار ${oi + 1}`}
                      value={opt}
                      onChange={e => {
                        const options = q.options.map((o, i) => i === oi ? e.target.value : o);
                        updateQuestion(qi, { options });
                      }}
                    />
                  </div>
                ))}
              </div>
              <input
                className="w-full text-xs border border-gray-100 rounded px-2 py-1 focus:outline-none focus:border-[#19A7CE] bg-white"
                placeholder="شرح الإجابة (اختياري)..."
                value={q.explanation ?? ""}
                onChange={e => updateQuestion(qi, { explanation: e.target.value })}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={addQuestion}
            className="flex items-center gap-1.5 text-xs font-bold text-[#19A7CE] hover:text-[#0B2447] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> أضف سؤالاً
          </button>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   STEP 2 — Curriculum Builder
═══════════════════════════════════════════ */
function Step2({
  chapters, setChapters, courseId, onBack, onNext, saving, setSaving,
}: {
  chapters: Chapter[];
  setChapters: (chs: Chapter[]) => void;
  courseId: number;
  onBack: () => void;
  onNext: () => void;
  saving: boolean;
  setSaving: (b: boolean) => void;
}) {
  const { toast } = useToast();

  const addChapter = () => {
    setChapters([...chapters, emptyChapter(chapters.length)]);
  };

  const updateChapter = (idx: number, patch: Partial<Chapter>) => {
    setChapters(chapters.map((ch, i) => i === idx ? { ...ch, ...patch, saved: false } : ch));
  };

  const removeChapter = async (idx: number) => {
    const ch = chapters[idx];
    if (ch.id) {
      try {
        await fetch(`${BASE}/course-chapters/${ch.id}`, { method: "DELETE" });
      } catch {}
    }
    setChapters(chapters.filter((_, i) => i !== idx));
  };

  const addLesson = (chIdx: number) => {
    const ch = chapters[chIdx];
    const newLesson = emptyLesson(ch.lessons.length);
    updateChapter(chIdx, { lessons: [...ch.lessons, newLesson] });
  };

  const updateLesson = (chIdx: number, lIdx: number, lesson: Lesson) => {
    const lessons = chapters[chIdx].lessons.map((l, i) => i === lIdx ? lesson : l);
    updateChapter(chIdx, { lessons });
  };

  const removeLesson = async (chIdx: number, lIdx: number) => {
    const lesson = chapters[chIdx].lessons[lIdx];
    if (lesson.id) {
      try {
        await fetch(`${BASE}/course-lessons/${lesson.id}`, { method: "DELETE" });
      } catch {}
    }
    const lessons = chapters[chIdx].lessons.filter((_, i) => i !== lIdx);
    updateChapter(chIdx, { lessons });
  };

  const saveCurriculum = async () => {
    setSaving(true);
    try {
      let updated = [...chapters];
      for (let ci = 0; ci < updated.length; ci++) {
        const ch = updated[ci];
        if (!ch.title.trim()) { toast({ title: "تحذير", description: "اسم الفصل مطلوب", variant: "destructive" }); setSaving(false); return; }
        let chId = ch.id;
        if (!chId) {
          const r = await fetch(`${BASE}/course-chapters`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ courseId, title: ch.title, description: ch.description, sortOrder: ci }),
          });
          const data = await r.json();
          chId = data.id;
          updated[ci] = { ...updated[ci], id: chId, saved: true };
        } else {
          await fetch(`${BASE}/course-chapters/${chId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: ch.title, description: ch.description, sortOrder: ci }),
          });
          updated[ci] = { ...updated[ci], saved: true };
        }

        for (let li = 0; li < ch.lessons.length; li++) {
          const lesson = ch.lessons[li];
          if (!lesson.title.trim()) continue;
          const lessonPayload = {
            chapterId: chId, courseId,
            title: lesson.title, type: lesson.type,
            videoUrl: lesson.videoUrl || null,
            videoType: lesson.type === "zoom" ? "zoom" : lesson.videoType,
            fileUrl: lesson.fileUrl || null,
            quizData: lesson.type === "zoom"
              ? { questions: [], zoomMeeting: lesson.zoomData ?? {} }
              : lesson.quizData,
            durationMinutes: lesson.type === "zoom" ? (lesson.zoomData?.durationMinutes ?? lesson.durationMinutes) : lesson.durationMinutes,
            isPreview: lesson.isPreview, isLocked: lesson.isLocked, sortOrder: li,
          };
          if (!lesson.id) {
            const r = await fetch(`${BASE}/course-lessons`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(lessonPayload),
            });
            const data = await r.json();
            updated[ci].lessons[li] = { ...lesson, id: data.id, saved: true };
          } else {
            await fetch(`${BASE}/course-lessons/${lesson.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(lessonPayload),
            });
            updated[ci].lessons[li] = { ...lesson, saved: true };
          }
        }
      }

      const totalLessons = updated.reduce((s, ch) => s + ch.lessons.length, 0);
      await fetch(`${BASE}/courses/${courseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ totalLessons }),
      });

      setChapters(updated);
      toast({ title: "تم الحفظ", description: "تم حفظ المحتوى بنجاح" });
    } catch (err) {
      toast({ title: "خطأ", description: "فشل حفظ المحتوى", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">أضف الفصول والدروس لهذا الكورس</p>
        <button
          onClick={saveCurriculum}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xl text-sm font-bold hover:bg-green-600 transition disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          حفظ المحتوى
        </button>
      </div>

      {chapters.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium mb-1">لا يوجد محتوى بعد</p>
          <p className="text-xs text-gray-400">أضف فصلاً لبدء بناء منهج الكورس</p>
        </div>
      )}

      {chapters.map((ch, ci) => (
        <div key={ch._tempId} className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${ch.saved ? "border-green-200" : "border-gray-200"}`}>
          {/* Chapter header */}
          <div className="flex items-center gap-3 p-4 bg-gradient-to-l from-[#0B2447]/5 to-transparent">
            <GripVertical className="w-4 h-4 text-gray-300 flex-shrink-0" />
            <div className="w-7 h-7 rounded-lg bg-[#0B2447]/10 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-black text-[#0B2447]">{ci + 1}</span>
            </div>
            <input
              className="flex-1 font-black text-[#0B2447] bg-transparent border-0 border-b border-transparent focus:outline-none focus:border-[#19A7CE] py-0.5 text-sm"
              placeholder="اسم الفصل / الوحدة..."
              value={ch.title}
              onChange={e => updateChapter(ci, { title: e.target.value })}
            />
            {ch.saved && <Check className="w-4 h-4 text-green-500 flex-shrink-0" />}
            <span className="text-xs text-gray-400">{ch.lessons.length} درس</span>
            <button
              onClick={() => updateChapter(ci, { expanded: !ch.expanded })}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              {ch.expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button onClick={() => removeChapter(ci)} className="text-gray-300 hover:text-red-400 transition">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {ch.expanded && (
            <div className="p-4 space-y-3">
              {/* Chapter description */}
              <input
                className="w-full text-xs border border-gray-100 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#19A7CE]/20 text-gray-500"
                placeholder="وصف الفصل (اختياري)..."
                value={ch.description}
                onChange={e => updateChapter(ci, { description: e.target.value })}
              />

              {/* Lessons */}
              <div className="space-y-2 pr-4">
                {ch.lessons.map((lesson, li) => (
                  <LessonEditor
                    key={lesson._tempId}
                    lesson={lesson}
                    onChange={l => updateLesson(ci, li, l)}
                    onDelete={() => removeLesson(ci, li)}
                    chapterSaving={saving}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => addLesson(ci)}
                className="flex items-center gap-2 text-sm font-bold text-[#19A7CE] hover:text-[#0B2447] transition-colors pr-4"
              >
                <Plus className="w-4 h-4" /> أضف درساً
              </button>
            </div>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={addChapter}
        className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-[#19A7CE]/40 rounded-2xl text-[#19A7CE] font-bold text-sm hover:border-[#19A7CE] hover:bg-[#19A7CE]/5 transition-all"
      >
        <Plus className="w-4 h-4" /> أضف فصلاً جديداً
      </button>

      <div className="flex justify-between pt-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-50 transition"
        >
          <ArrowRight className="w-4 h-4" /> السابق
        </button>
        <button
          onClick={async () => { await saveCurriculum(); onNext(); }}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#0B2447] to-[#19A7CE] text-white rounded-xl font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <>التالي: المراجعة <ArrowLeft className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   STEP 3 — Review & Publish
═══════════════════════════════════════════ */
function Step3({
  form, chapters, courseId, onBack, onPublish, saving,
}: {
  form: Step1Form;
  chapters: Chapter[];
  courseId: number;
  onBack: () => void;
  onPublish: (status: string) => void;
  saving: boolean;
}) {
  const totalLessons = chapters.reduce((s, ch) => s + ch.lessons.length, 0);
  const totalMinutes = chapters.reduce((s, ch) => s + ch.lessons.reduce((ls, l) => ls + l.durationMinutes, 0), 0);

  return (
    <div className="space-y-6">
      {/* Course preview card */}
      <div className="bg-gradient-to-br from-[#0B2447] to-[#19A7CE] rounded-2xl p-6 text-white">
        {form.thumbnailUrl && (
          <img src={form.thumbnailUrl} alt="thumbnail" className="w-full h-32 object-cover rounded-xl mb-4 opacity-80" />
        )}
        <h2 className="text-2xl font-black mb-2">{form.title || "بدون عنوان"}</h2>
        {form.description && <p className="text-white/70 text-sm mb-4">{form.description}</p>}
        <div className="flex flex-wrap gap-3 text-sm">
          {form.instructorName && (
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
              <User className="w-3.5 h-3.5" /> {form.instructorName}
            </span>
          )}
          {totalLessons > 0 && (
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
              <BookOpen className="w-3.5 h-3.5" /> {totalLessons} درس
            </span>
          )}
          {totalMinutes > 0 && (
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
              <Clock className="w-3.5 h-3.5" /> {totalMinutes} دقيقة
            </span>
          )}
          {parseFloat(form.price) > 0 && (
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full">
              <DollarSign className="w-3.5 h-3.5" /> {form.price} ر.س
            </span>
          )}
        </div>
      </div>

      {/* Curriculum summary */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4">
        <h3 className="font-black text-[#0B2447] mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> محتوى الكورس ({chapters.length} فصل)
        </h3>
        <div className="space-y-2">
          {chapters.map((ch, i) => (
            <div key={ch._tempId} className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-[#0B2447]/10 flex items-center justify-center text-xs font-black text-[#0B2447]">{i + 1}</div>
              <div className="flex-1">
                <div className="text-sm font-bold text-gray-800">{ch.title}</div>
                <div className="text-xs text-gray-400">{ch.lessons.length} درس</div>
              </div>
              {ch.id && <Check className="w-4 h-4 text-green-500" />}
            </div>
          ))}
          {chapters.length === 0 && <p className="text-xs text-gray-400">لا يوجد محتوى محدد</p>}
        </div>
      </div>

      {/* Tags & packages */}
      {(form.tags.length > 0 || form.allowedPackages.length > 0) && (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-3">
          {form.tags.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-500 mb-2">الكلمات المفتاحية</h4>
              <div className="flex flex-wrap gap-1.5">
                {form.tags.map(t => (
                  <span key={t} className="text-xs bg-[#19A7CE]/10 text-[#0B2447] px-2.5 py-1 rounded-full">{t}</span>
                ))}
              </div>
            </div>
          )}
          {form.allowedPackages.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-500 mb-2">خطط العضوية المسموح لها</h4>
              <div className="flex flex-wrap gap-1.5">
                {form.allowedPackages.map(p => (
                  <span key={p} className="text-xs bg-[#0B2447]/10 text-[#0B2447] px-2.5 py-1 rounded-full font-medium">{p}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 flex-wrap justify-between pt-2">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-50 transition"
        >
          <ArrowRight className="w-4 h-4" /> السابق
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => onPublish("draft")}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> حفظ مسودة
          </button>
          <button
            onClick={() => onPublish("published")}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-green-500 text-white rounded-xl font-bold text-sm hover:bg-green-600 transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Globe className="w-4 h-4" /> نشر الكورس</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN WIZARD
═══════════════════════════════════════════ */
export default function CourseWizard({ courseId: editId }: { courseId?: number }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [courseId, setCourseId] = useState<number | null>(editId ?? null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);

  const [form, setForm] = useState<Step1Form>({
    title: "", description: "", categoryId: "", type: "recorded",
    status: "draft", thumbnailUrl: "", instructorName: "",
    price: "0", tags: [], allowedPackages: [], sortOrder: 0,
  });

  const [chapters, setChapters] = useState<Chapter[]>([]);

  useEffect(() => {
    Promise.all([
      fetch(`${BASE}/course-categories`).then(r => r.json()),
      fetch(`${BASE}/packages`).then(r => r.json()),
    ]).then(([cats, pkgs]) => {
      setCategories(Array.isArray(cats) ? cats : []);
      setPackages(Array.isArray(pkgs) ? pkgs : []);
    });

    if (editId) {
      fetch(`${BASE}/courses/${editId}`).then(r => r.json()).then(c => {
        setForm({
          title: c.title ?? "", description: c.description ?? "",
          categoryId: c.categoryId ? String(c.categoryId) : "",
          type: c.type ?? "recorded", status: c.status ?? "draft",
          thumbnailUrl: c.thumbnailUrl ?? "", instructorName: c.instructorName ?? "",
          price: String(c.price ?? 0), tags: c.tags ?? [],
          allowedPackages: c.allowedPackages ?? [], sortOrder: c.sortOrder ?? 0,
        });
      });
      fetch(`${BASE}/courses/${editId}/curriculum`).then(r => r.json()).then(chs => {
        if (Array.isArray(chs)) {
          setChapters(chs.map(ch => ({
            _tempId: tempId(),
            id: ch.id, title: ch.title, description: ch.description ?? "",
            sortOrder: ch.sortOrder, expanded: true, saved: true,
            lessons: (ch.lessons ?? []).map((l: any) => {
              const qd = l.quizData ?? { questions: [] };
              const isZoom = l.type === "zoom";
              return {
                _tempId: tempId(),
                id: l.id, title: l.title, type: l.type,
                videoUrl: l.videoUrl ?? "", videoType: l.videoType ?? "link",
                fileUrl: l.fileUrl ?? "",
                quizData: isZoom ? { questions: [] } : qd,
                zoomData: isZoom ? (qd.zoomMeeting ?? {}) : undefined,
                durationMinutes: l.durationMinutes ?? 0,
                isPreview: l.isPreview ?? false, isLocked: (l as any).isLocked ?? false, sortOrder: l.sortOrder ?? 0,
                saved: true,
              };
            }),
          })));
        }
      });
    }
  }, [editId]);

  const saveStep1 = async () => {
    setSaving(true);
    try {
      const payload = {
        title: form.title, description: form.description || null,
        categoryId: form.categoryId ? parseInt(String(form.categoryId)) : null,
        type: form.type, status: form.status,
        thumbnailUrl: form.thumbnailUrl || null, instructorName: form.instructorName || null,
        price: parseFloat(form.price) || 0, tags: form.tags,
        allowedPackages: form.allowedPackages, sortOrder: form.sortOrder,
        totalLessons: 0, durationMinutes: 0,
      };

      const url = courseId ? `${BASE}/courses/${courseId}` : `${BASE}/courses`;
      const method = courseId ? "PUT" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) throw new Error("فشل الحفظ");
      const data = await r.json();
      if (!courseId) setCourseId(data.id);
      setStep(2);
    } catch {
      toast({ title: "خطأ", description: "فشل حفظ معلومات الكورس", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (status: string) => {
    if (!courseId) return;
    setSaving(true);
    try {
      await fetch(`${BASE}/courses/${courseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      toast({ title: "تم!", description: status === "published" ? "تم نشر الكورس بنجاح" : "تم حفظ المسودة" });
      setLocation("/courses");
    } catch {
      toast({ title: "خطأ", description: "فشل النشر", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 max-w-3xl mx-auto" dir="rtl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => setLocation("/courses")}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#0B2447] transition"
          >
            <ArrowRight className="w-4 h-4" /> الكورسات
          </button>
          <span className="text-gray-300">/</span>
          <span className="text-sm font-bold text-[#0B2447]">
            {editId ? "تعديل الكورس" : "كورس جديد"}
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <StepBar step={step} />

          {step === 1 && (
            <Step1
              form={form} setForm={setForm}
              categories={categories} packages={packages}
              onNext={saveStep1} saving={saving}
            />
          )}

          {step === 2 && courseId && (
            <Step2
              chapters={chapters} setChapters={setChapters}
              courseId={courseId}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
              saving={saving} setSaving={setSaving}
            />
          )}

          {step === 3 && courseId && (
            <Step3
              form={form} chapters={chapters} courseId={courseId}
              onBack={() => setStep(2)}
              onPublish={handlePublish}
              saving={saving}
            />
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
