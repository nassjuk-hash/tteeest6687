import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User, Mail, Phone, Calendar, BookOpen, DollarSign, Camera, Loader2, Edit3, Save, X } from "lucide-react";
import { useGetStudentProfile, useUpdateStudentProfile } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const profileSchema = z.object({
  name: z.string().min(2, "الاسم يجب أن يكون حرفين على الأقل"),
  phone: z.string().optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { student, token, login } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const { currencySymbol } = usePlatformSettings();
  const { data, isLoading } = useGetStudentProfile();
  const { mutateAsync: updateProfile, isPending: saving } = useUpdateStudentProfile();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: student?.name ?? "", phone: student?.phone ?? "" }
  });

  useEffect(() => {
    if (data) {
      reset({ name: data.name, phone: data.phone ?? "" });
    }
  }, [data]);

  const onSubmit = async (form: ProfileForm) => {
    try {
      const res = await updateProfile({
        data: { name: form.name, phone: form.phone || null, avatarUrl: profile?.avatarUrl ?? null }
      });
      if (token && student) login({ ...student, ...res }, token);
      queryClient.invalidateQueries({ queryKey: ["student-profile"] });
      toast({ title: "تم الحفظ", description: "تم تحديث ملفك الشخصي بنجاح" });
      setIsEditing(false);
    } catch {
      toast({ title: "خطأ", description: "تعذر تحديث الملف الشخصي", variant: "destructive" });
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const studentToken = localStorage.getItem("student_token");
      const res = await fetch("/api/portal/avatar", {
        method: "POST",
        headers: studentToken ? { Authorization: `Bearer ${studentToken}` } : {},
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const { avatarUrl } = await res.json();
      if (token && student) login({ ...student, avatarUrl }, token);
      queryClient.invalidateQueries({ queryKey: ["student-profile"] });
      toast({ title: "تم تحديث الصورة ✓" });
    } catch {
      toast({ title: "خطأ", description: "فشل رفع الصورة. يرجى المحاولة مرة أخرى", variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const profile = data ?? student;
  const initials = profile?.name?.split(" ").map(n => n[0]).join("").slice(0, 2) ?? "ط";

  return (
    <div dir="rtl">
      {/* Header */}
      <div className="mb-7 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
          <User className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#0B2447]">ملفي الشخصي</h1>
          <p className="text-sm text-gray-400">إدارة معلوماتك الشخصية</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-48 bg-gray-100 animate-pulse rounded-2xl" />
          <div className="h-64 bg-gray-100 animate-pulse rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-5 max-w-2xl">
          {/* Profile Card */}
          <div className="rounded-2xl overflow-hidden shadow-sm" style={{ background: "white", border: "1px solid #f1f5f9" }}>
            {/* Gradient banner */}
            <div className="h-24 relative" style={{ background: "linear-gradient(135deg, #0B2447 0%, #19A7CE 100%)" }}>
              <div className="absolute inset-0 opacity-5" style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 15px, rgba(255,255,255,0.1) 15px, rgba(255,255,255,0.1) 16px)" }} />
            </div>

            <div className="px-6 pb-6">
              {/* Avatar */}
              <div className="flex items-end justify-between -mt-10 mb-4">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden ring-4 ring-white shadow-xl">
                    {profile?.avatarUrl ? (
                      <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white text-2xl font-black" style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}>
                        {initials}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="absolute -bottom-1 -left-1 w-8 h-8 rounded-xl flex items-center justify-center shadow-lg border-2 border-white transition-opacity hover:opacity-90"
                    style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                    title="تغيير الصورة"
                    data-testid="change-avatar-btn"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5 text-white" />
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
              </div>

              <div className="mb-1">
                <h2 className="text-xl font-black text-[#0B2447]">{profile?.name}</h2>
                <p className="text-sm text-gray-400">{profile?.email}</p>
                <p className="text-xs text-gray-300 mt-0.5">
                  عضو منذ {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("ar-SA", { month: "long", year: "numeric" }) : ""}
                </p>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-3 mt-5">
                <div className="rounded-xl p-4 text-center" style={{ background: "linear-gradient(135deg, rgba(11,36,71,0.04), rgba(25,167,206,0.04))", border: "1px solid rgba(25,167,206,0.10)" }}>
                  <div className="text-2xl font-black text-[#19A7CE]">{profile?.totalBookings ?? 0}</div>
                  <div className="text-xs text-gray-400 flex items-center justify-center gap-1 mt-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    جلسة محجوزة
                  </div>
                </div>
                <div className="rounded-xl p-4 text-center" style={{ background: "linear-gradient(135deg, rgba(11,36,71,0.04), rgba(25,167,206,0.04))", border: "1px solid rgba(25,167,206,0.10)" }}>
                  <div className="text-2xl font-black text-[#0B2447]">{profile?.totalPaid ?? 0}</div>
                  <div className="text-xs text-gray-400 flex items-center justify-center gap-1 mt-1">
                    <DollarSign className="w-3.5 h-3.5" />
                    {currencySymbol} إجمالي
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Info Card */}
          <div className="rounded-2xl shadow-sm" style={{ background: "white", border: "1px solid #f1f5f9" }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid #f8fafc" }}>
              <h3 className="font-black text-[#0B2447] text-base">المعلومات الشخصية</h3>
              {!isEditing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="gap-1.5 rounded-lg text-[#19A7CE] border-[#19A7CE]/30 hover:bg-[#19A7CE]/5"
                  data-testid="edit-profile-btn"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  تعديل
                </Button>
              )}
            </div>

            <div className="p-6">
              {isEditing ? (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold text-gray-600 mb-1.5 block">الاسم الكامل</Label>
                    <Input
                      {...register("name")}
                      className="rounded-xl border-gray-200 focus:border-[#19A7CE] focus:ring-[#19A7CE]/20"
                      data-testid="profile-name"
                    />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
                  </div>
                  <div>
                    <Label className="text-sm font-semibold text-gray-600 mb-1.5 block">رقم الهاتف</Label>
                    <Input
                      {...register("phone")}
                      type="tel"
                      className="rounded-xl border-gray-200 focus:border-[#19A7CE] focus:ring-[#19A7CE]/20"
                      data-testid="profile-phone"
                    />
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="gap-1.5 rounded-lg"
                    >
                      <X className="w-3.5 h-3.5" />
                      إلغاء
                    </Button>
                    <Button
                      type="submit"
                      disabled={saving}
                      className="gap-1.5 text-white rounded-lg shadow-md"
                      style={{ background: "linear-gradient(135deg, #0B2447, #19A7CE)" }}
                      data-testid="save-profile-btn"
                    >
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  {[
                    { icon: User, label: "الاسم", value: profile?.name, testId: "display-name" },
                    { icon: Mail, label: "البريد الإلكتروني", value: profile?.email },
                    ...(profile?.phone ? [{ icon: Phone, label: "رقم الهاتف", value: profile.phone }] : []),
                    { icon: Calendar, label: "تاريخ التسجيل", value: profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" }) : "" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 py-3 px-4 rounded-xl transition-colors hover:bg-gray-50/60" style={{ border: "1px solid #f8fafc" }}>
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(25,167,206,0.08)" }}>
                        <item.icon className="w-4 h-4 text-[#19A7CE]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-gray-400 font-medium">{item.label}</div>
                        <div className="font-semibold text-gray-800 text-sm truncate" data-testid={item.testId}>{item.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
