import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User, Mail, Phone, Calendar, BookOpen, DollarSign, Camera, Loader2 } from "lucide-react";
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
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground mb-1">ملفي الشخصي</h1>
        <p className="text-muted-foreground">إدارة معلوماتك الشخصية</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-48 bg-muted animate-pulse rounded-2xl" />
          <div className="h-64 bg-muted animate-pulse rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6 max-w-2xl">
          <div className="bg-card border border-card-border rounded-2xl p-6">
            <div className="flex items-center gap-5 mb-6">
              <div className="relative flex-shrink-0">
                <div className="w-20 h-20 rounded-full overflow-hidden ring-4 ring-primary/10">
                  {profile?.avatarUrl ? (
                    <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center text-white text-2xl font-bold">
                      {initials}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="absolute -bottom-1 -left-1 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md hover:bg-primary/90 transition-colors border-2 border-white"
                  title="تغيير الصورة"
                  data-testid="change-avatar-btn"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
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
              <div>
                <h2 className="text-xl font-bold text-foreground">{profile?.name}</h2>
                <p className="text-muted-foreground text-sm">{profile?.email}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  عضو منذ {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("ar-SA", { month: "long", year: "numeric" }) : ""}
                </p>
                <p className="text-[10px] text-muted-foreground/70 mt-1">اضغط على أيقونة الكاميرا لتغيير الصورة</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-primary">{profile?.totalBookings ?? 0}</div>
                <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  جلسة محجوزة
                </div>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-primary">{profile?.totalPaid ?? 0}</div>
                <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mt-1">
                  <DollarSign className="w-3.5 h-3.5" />
                  {currencySymbol} إجمالي
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-foreground">المعلومات الشخصية</h3>
              {!isEditing && (
                <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} data-testid="edit-profile-btn">
                  تعديل
                </Button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label>الاسم الكامل</Label>
                  <Input {...register("name")} className="mt-1" data-testid="profile-name" />
                  {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
                </div>
                <div>
                  <Label>رقم الهاتف</Label>
                  <Input {...register("phone")} type="tel" className="mt-1" data-testid="profile-phone" />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="outline" type="button" onClick={() => setIsEditing(false)}>إلغاء</Button>
                  <Button type="submit" disabled={saving} className="bg-primary text-white" data-testid="save-profile-btn">
                    {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3 py-2.5 px-3 bg-muted/30 rounded-xl">
                  <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground">الاسم</div>
                    <div className="font-medium text-foreground" data-testid="display-name">{profile?.name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 py-2.5 px-3 bg-muted/30 rounded-xl">
                  <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground">البريد الإلكتروني</div>
                    <div className="font-medium text-foreground">{profile?.email}</div>
                  </div>
                </div>
                {profile?.phone && (
                  <div className="flex items-center gap-3 py-2.5 px-3 bg-muted/30 rounded-xl">
                    <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">رقم الهاتف</div>
                      <div className="font-medium text-foreground">{profile.phone}</div>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3 py-2.5 px-3 bg-muted/30 rounded-xl">
                  <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <div className="text-xs text-muted-foreground">تاريخ التسجيل</div>
                    <div className="font-medium text-foreground">
                      {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("ar-SA", { year: "numeric", month: "long", day: "numeric" }) : ""}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
