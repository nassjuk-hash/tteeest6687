import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Globe, MapPin, Camera, Loader2 } from "lucide-react";
import { useTutorAuth } from "@/contexts/TutorAuthContext";
import { tutorFetch } from "@/lib/tutorApi";
import { useToast } from "@/hooks/use-toast";
import { usePlatformSettings } from "@/contexts/SettingsContext";

export default function TutorProfile() {
  const { tutor, login, token } = useTutorAuth();
  const { toast } = useToast();
  const { currencySymbol } = usePlatformSettings();
  const qc = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [form, setForm] = useState({
    name: tutor?.name ?? "",
    phone: tutor?.phone ?? "",
    bio: tutor?.bio ?? "",
    qualifications: tutor?.qualifications ?? "",
    experience: tutor?.experience?.toString() ?? "",
    hourlyRate: tutor?.hourlyRate?.toString() ?? "",
    sessionPrice: tutor?.sessionPrice?.toString() ?? "",
    availableOnline: tutor?.availableOnline ?? true,
    availableInPerson: tutor?.availableInPerson ?? false,
  });

  const updateMut = useMutation({
    mutationFn: () => tutorFetch("/tutor/me", {
      method: "PATCH",
      body: JSON.stringify({
        ...form,
        experience: form.experience ? Number(form.experience) : undefined,
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : undefined,
        sessionPrice: form.sessionPrice ? Number(form.sessionPrice) : undefined,
      }),
    }),
    onSuccess: (updatedTutor: any) => {
      if (token) login(updatedTutor, token);
      toast({ title: "تم حفظ الملف الشخصي ✓" });
    },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const tutorToken = localStorage.getItem("tutor_token");
      const res = await fetch("/api/tutor/avatar", {
        method: "POST",
        headers: tutorToken ? { Authorization: `Bearer ${tutorToken}` } : {},
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const { avatarUrl } = await res.json();
      if (token && tutor) login({ ...tutor, avatarUrl }, token);
      qc.invalidateQueries({ queryKey: ["tutor-profile"] });
      toast({ title: "تم تحديث الصورة ✓" });
    } catch {
      toast({ title: "خطأ", description: "فشل رفع الصورة. يرجى المحاولة مرة أخرى", variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const initials = tutor?.name.split(" ").map(n => n[0]).join("").slice(0, 2) ?? "";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-black text-white mb-1">ملفي الشخصي</h1>
        <p className="text-slate-400">حدّث معلوماتك المهنية</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info card */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6 flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="w-24 h-24 rounded-2xl overflow-hidden ring-2 ring-primary/30 shadow-xl">
              {tutor?.avatarUrl ? (
                <img src={tutor.avatarUrl} alt={tutor.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center text-white text-3xl font-black">
                  {initials}
                </div>
              )}
            </div>
            <button
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              className="absolute -bottom-2 -left-2 w-8 h-8 bg-primary text-white rounded-xl flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors border-2 border-slate-900"
              title="تغيير الصورة"
              data-testid="tutor-change-avatar-btn"
            >
              {uploadingAvatar ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>

          <div className="text-white font-black text-lg leading-tight">{tutor?.name}</div>
          <div className="text-primary font-semibold text-sm mb-1">{tutor?.subject}</div>
          <div className="text-slate-400 text-xs mb-1">{tutor?.email}</div>
          <div className="text-[10px] text-slate-500 mb-4">اضغط على الكاميرا لتغيير الصورة</div>

          <div className="grid grid-cols-2 gap-3 w-full">
            <div className="bg-slate-700/50 rounded-xl p-3">
              <div className="text-white font-black">{tutor?.totalBookings}</div>
              <div className="text-slate-400 text-xs">حجز</div>
            </div>
            <div className="bg-slate-700/50 rounded-xl p-3">
              <div className="text-amber-400 font-black">{tutor?.rating.toFixed(1)} ⭐</div>
              <div className="text-slate-400 text-xs">تقييم</div>
            </div>
          </div>
          <div className={`mt-3 px-4 py-1.5 rounded-full text-xs font-bold ${tutor?.status === "active" ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"}`}>
            {tutor?.status === "active" ? "نشط ✓" : tutor?.status === "pending" ? "قيد المراجعة" : tutor?.status}
          </div>
        </div>

        {/* Edit form */}
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-2xl p-6">
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">الاسم الكامل</label>
                <input value={form.name} onChange={set("name")} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60" />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">رقم الهاتف</label>
                <input value={form.phone} onChange={set("phone")} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60" placeholder="05xxxxxxxx" />
              </div>
            </div>

            <div>
              <label className="text-slate-400 text-xs font-semibold mb-1.5 block">نبذة عنك</label>
              <textarea value={form.bio} onChange={set("bio")} rows={3} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60 resize-none" placeholder="اكتب نبذة مختصرة عن خبرتك وأسلوبك في التدريس..." />
            </div>

            <div>
              <label className="text-slate-400 text-xs font-semibold mb-1.5 block">المؤهلات والشهادات</label>
              <textarea value={form.qualifications} onChange={set("qualifications")} rows={2} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60 resize-none" placeholder="بكالوريوس رياضيات، ماجستير تعليم..." />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">سنوات الخبرة</label>
                <input type="number" value={form.experience} onChange={set("experience")} min={0} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60" />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">السعر بالساعة ({currencySymbol})</label>
                <input type="number" value={form.hourlyRate} onChange={set("hourlyRate")} min={0} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60" />
              </div>
              <div>
                <label className="text-slate-400 text-xs font-semibold mb-1.5 block">سعر الجلسة ({currencySymbol})</label>
                <input type="number" value={form.sessionPrice} onChange={set("sessionPrice")} min={0} className="w-full bg-slate-700/50 border border-slate-600 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/60" />
              </div>
            </div>

            <div>
              <label className="text-slate-400 text-xs font-semibold mb-3 block">طرق التدريس المتاحة</label>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, availableOnline: !f.availableOnline }))}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all ${form.availableOnline ? "bg-blue-500/20 text-blue-400 border-blue-500/30" : "bg-slate-700/50 text-slate-400 border-slate-600"}`}
                >
                  <Globe className="w-4 h-4" />
                  أونلاين
                </button>
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, availableInPerson: !f.availableInPerson }))}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all ${form.availableInPerson ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-slate-700/50 text-slate-400 border-slate-600"}`}
                >
                  <MapPin className="w-4 h-4" />
                  حضوري
                </button>
              </div>
            </div>

            <button
              onClick={() => updateMut.mutate()}
              disabled={updateMut.isPending}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/30 disabled:opacity-60"
              data-testid="save-profile-btn"
            >
              {updateMut.isPending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              حفظ التغييرات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
