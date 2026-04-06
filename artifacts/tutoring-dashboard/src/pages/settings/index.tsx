import { useState, useEffect, useRef } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useSettings, PlatformSettings } from "@/contexts/SettingsContext";
import { Settings, Palette, CreditCard, Globe, Save, Eye, EyeOff, Camera, User, Plug, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";

const CURRENCIES = [
  { value: "SAR", label: "ريال سعودي (ر.س)" },
  { value: "AED", label: "درهم إماراتي (د.إ)" },
  { value: "USD", label: "دولار أمريكي ($)" },
  { value: "EUR", label: "يورو (€)" },
  { value: "GBP", label: "جنيه إسترليني (£)" },
  { value: "KWD", label: "دينار كويتي (د.ك)" },
  { value: "QAR", label: "ريال قطري (ر.ق)" },
  { value: "BHD", label: "دينار بحريني (د.ب)" },
];

const PRIMARY_COLORS = [
  { value: "262 83% 58%", label: "بنفسجي (افتراضي)", preview: "hsl(262, 83%, 58%)" },
  { value: "220 90% 56%", label: "أزرق", preview: "hsl(220, 90%, 56%)" },
  { value: "142 71% 45%", label: "أخضر", preview: "hsl(142, 71%, 45%)" },
  { value: "0 84% 60%", label: "أحمر", preview: "hsl(0, 84%, 60%)" },
  { value: "38 92% 50%", label: "برتقالي", preview: "hsl(38, 92%, 50%)" },
  { value: "330 81% 60%", label: "وردي", preview: "hsl(330, 81%, 60%)" },
  { value: "199 89% 48%", label: "سماوي", preview: "hsl(199, 89%, 48%)" },
  { value: "240 5% 26%", label: "رمادي غامق", preview: "hsl(240, 5%, 26%)" },
];

export default function SettingsPage() {
  const { settings, refetch } = useSettings();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<PlatformSettings>({ ...settings });

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  const handleChange = (key: keyof PlatformSettings, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === "primaryColor") {
      document.documentElement.style.setProperty("--primary", value);
    }
  };

  const handleSave = async (keys: (keyof PlatformSettings)[]) => {
    setSaving(true);
    try {
      const partial: Record<string, string> = {};
      for (const k of keys) {
        partial[k] = form[k];
      }
      const baseUrl = (import.meta.env.BASE_URL || "").replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial),
      });
      if (!res.ok) throw new Error("Failed");
      await refetch();
      toast({ title: "تم الحفظ", description: "تم تحديث الإعدادات بنجاح" });
    } catch {
      toast({ title: "خطأ", description: "فشل حفظ الإعدادات", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const baseUrl = (import.meta.env.BASE_URL || "").replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/api/settings/avatar`, { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      await refetch();
      toast({ title: "تم رفع الصورة", description: "تم تحديث صورة الإدارة بنجاح" });
    } catch {
      toast({ title: "خطأ", description: "فشل رفع الصورة", variant: "destructive" });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const selectedColor = PRIMARY_COLORS.find((c) => c.value === form.primaryColor) || PRIMARY_COLORS[0];

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">الإعدادات</h2>
          <p className="text-muted-foreground">إدارة إعدادات منصة التدريس</p>
        </div>

        {/* Admin Avatar Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> صورة الإدارة</CardTitle>
            <CardDescription>تظهر صورة الإدارة في الدردشة ولوحة التحكم</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="relative">
                {settings.adminAvatar ? (
                  <img src={settings.adminAvatar} alt="صورة الإدارة" className="w-20 h-20 rounded-full object-cover border-4 border-border shadow-sm" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center border-4 border-border shadow-sm">
                    <User className="w-8 h-8 text-muted-foreground" />
                  </div>
                )}
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary text-white rounded-full flex items-center justify-center shadow-md hover:bg-primary/90 transition-all disabled:opacity-50"
                  title="تغيير الصورة"
                >
                  {uploadingAvatar ? (
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium mb-1">إدارة المنصة</p>
                <p className="text-xs text-muted-foreground mb-3">تظهر هذه الصورة في الدردشة عند الرد على الطلاب والمدرسين</p>
                <Button variant="outline" size="sm" onClick={() => avatarInputRef.current?.click()} disabled={uploadingAvatar}>
                  <Camera className="h-4 w-4 ml-2" />
                  {settings.adminAvatar ? "تغيير الصورة" : "رفع صورة"}
                </Button>
              </div>
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleAvatarUpload(f); e.target.value = ""; }}
            />
          </CardContent>
        </Card>

        <Tabs defaultValue="currency" dir="rtl">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="currency" className="gap-2 text-xs sm:text-sm">
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">العملة</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="gap-2 text-xs sm:text-sm">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">المظهر</span>
            </TabsTrigger>
            <TabsTrigger value="payment" className="gap-2 text-xs sm:text-sm">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">الدفع</span>
            </TabsTrigger>
            <TabsTrigger value="general" className="gap-2 text-xs sm:text-sm">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">عام</span>
            </TabsTrigger>
            <TabsTrigger value="integrations" className="gap-2 text-xs sm:text-sm">
              <Plug className="h-4 w-4" />
              <span className="hidden sm:inline">التكاملات</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="currency">
            <Card>
              <CardHeader>
                <CardTitle>إعدادات العملة</CardTitle>
                <CardDescription>
                  اختر العملة التي تظهر في جميع أنحاء لوحة التحكم
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>العملة الافتراضية</Label>
                  <Select
                    value={form.currency}
                    onValueChange={(v) => handleChange("currency", v)}
                  >
                    <SelectTrigger className="w-full max-w-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    ستظهر هذه العملة بجانب جميع الأرقام في لوحة التحكم
                  </p>
                </div>

                <div className="rounded-lg border p-4 bg-muted/30">
                  <p className="text-sm text-muted-foreground mb-2">معاينة</p>
                  <div className="flex gap-6 flex-wrap">
                    <div>
                      <p className="text-xs text-muted-foreground">إيرادات المنصة</p>
                      <p className="text-lg font-bold">
                        {(12500).toFixed(2)} {CURRENCIES.find((c) => c.value === form.currency)?.label.split("(")[1]?.replace(")", "") || form.currency}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">أرباح المدرسين</p>
                      <p className="text-lg font-bold">
                        {(10000).toFixed(2)} {CURRENCIES.find((c) => c.value === form.currency)?.label.split("(")[1]?.replace(")", "") || form.currency}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => handleSave(["currency"])}
                  disabled={saving}
                  className="gap-2"
                >
                  <Save className="h-4 w-4" />
                  حفظ العملة
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>المظهر والتخصيص</CardTitle>
                <CardDescription>
                  خصّص ألوان ومعلومات المنصة
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="platform-name">اسم المنصة</Label>
                  <Input
                    id="platform-name"
                    value={form.platformName}
                    onChange={(e) => handleChange("platformName", e.target.value)}
                    className="max-w-xs"
                    placeholder="منصة التدريس"
                  />
                </div>

                <div className="space-y-3">
                  <Label>اللون الرئيسي</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {PRIMARY_COLORS.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => handleChange("primaryColor", color.value)}
                        className={`flex items-center gap-2 rounded-lg border-2 p-2.5 transition-all text-sm ${
                          form.primaryColor === color.value
                            ? "border-primary shadow-md"
                            : "border-border hover:border-muted-foreground"
                        }`}
                      >
                        <div
                          className="h-5 w-5 rounded-full shrink-0"
                          style={{ backgroundColor: color.preview }}
                        />
                        <span className="text-xs leading-tight">{color.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border p-4 bg-muted/30">
                  <p className="text-sm text-muted-foreground mb-3">معاينة فورية</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div
                      className="h-9 px-4 rounded-md flex items-center text-sm font-medium text-white"
                      style={{ backgroundColor: selectedColor.preview }}
                    >
                      زر رئيسي
                    </div>
                    <div
                      className="h-9 px-4 rounded-md flex items-center text-sm font-medium border-2"
                      style={{ borderColor: selectedColor.preview, color: selectedColor.preview }}
                    >
                      زر ثانوي
                    </div>
                    <div
                      className="w-full h-2 rounded-full"
                      style={{ backgroundColor: selectedColor.preview, opacity: 0.2 }}
                    />
                    <div
                      className="h-2 rounded-full"
                      style={{ width: "60%", backgroundColor: selectedColor.preview }}
                    />
                  </div>
                </div>

                <Button
                  onClick={() => handleSave(["platformName", "primaryColor"])}
                  disabled={saving}
                  className="gap-2"
                >
                  <Save className="h-4 w-4" />
                  حفظ المظهر
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payment">
            <Card>
              <CardHeader>
                <CardTitle>بوابة الدفع</CardTitle>
                <CardDescription>
                  إعداد مزود الدفع وبيانات الاعتماد
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>مزود الدفع</Label>
                  <Select
                    value={form.paymentProvider}
                    onValueChange={(v) => handleChange("paymentProvider", v)}
                  >
                    <SelectTrigger className="max-w-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stripe">Stripe</SelectItem>
                      <SelectItem value="paypal">PayPal</SelectItem>
                      <SelectItem value="moyasar">Moyasar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stripe-public">المفتاح العام (Public Key)</Label>
                  <Input
                    id="stripe-public"
                    value={form.stripePublicKey}
                    onChange={(e) => handleChange("stripePublicKey", e.target.value)}
                    placeholder="pk_test_..."
                    dir="ltr"
                    className="font-mono text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stripe-secret">المفتاح الخاص (Secret Key)</Label>
                  <div className="relative max-w-full">
                    <Input
                      id="stripe-secret"
                      type={showSecretKey ? "text" : "password"}
                      value={form.stripeSecretKey}
                      onChange={(e) => handleChange("stripeSecretKey", e.target.value)}
                      placeholder="sk_test_..."
                      dir="ltr"
                      className="font-mono text-sm pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecretKey((prev) => !prev)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showSecretKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Switch
                    id="test-mode"
                    checked={form.stripeTestMode === "true"}
                    onCheckedChange={(checked) => handleChange("stripeTestMode", String(checked))}
                  />
                  <Label htmlFor="test-mode" className="cursor-pointer">
                    وضع الاختبار (Test Mode)
                  </Label>
                </div>
                {form.stripeTestMode === "true" && (
                  <p className="text-sm text-amber-600 bg-amber-50 rounded-md px-3 py-2 border border-amber-200">
                    وضع الاختبار مفعّل — لن تتم معالجة المدفوعات الحقيقية
                  </p>
                )}

                <Button
                  onClick={() => handleSave(["paymentProvider", "stripePublicKey", "stripeSecretKey", "stripeTestMode"])}
                  disabled={saving}
                  className="gap-2"
                >
                  <Save className="h-4 w-4" />
                  حفظ إعدادات الدفع
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>الإعدادات العامة</CardTitle>
                <CardDescription>
                  إعدادات المنصة الأساسية والإشعارات
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="commission-rate">نسبة عمولة المنصة (%)</Label>
                  <Input
                    id="commission-rate"
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={form.commissionRate}
                    onChange={(e) => handleChange("commissionRate", e.target.value)}
                    className="w-32"
                  />
                  <p className="text-sm text-muted-foreground">
                    النسبة التي تحتجزها المنصة من كل معاملة
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="min-withdrawal">الحد الأدنى للسحب</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="min-withdrawal"
                      type="number"
                      min={0}
                      step={10}
                      value={form.minWithdrawal}
                      onChange={(e) => handleChange("minWithdrawal", e.target.value)}
                      className="w-32"
                    />
                    <span className="text-sm text-muted-foreground">{CURRENCIES.find((c) => c.value === settings.currency)?.label.split("(")[1]?.replace(")", "") || settings.currency}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>الإشعارات</Label>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Switch
                        id="email-notifications"
                        checked={form.emailNotifications === "true"}
                        onCheckedChange={(checked) => handleChange("emailNotifications", String(checked))}
                      />
                      <Label htmlFor="email-notifications" className="cursor-pointer">
                        إشعارات البريد الإلكتروني
                      </Label>
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch
                        id="push-notifications"
                        checked={form.pushNotifications === "true"}
                        onCheckedChange={(checked) => handleChange("pushNotifications", String(checked))}
                      />
                      <Label htmlFor="push-notifications" className="cursor-pointer">
                        الإشعارات الفورية (Push)
                      </Label>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => handleSave(["commissionRate", "minWithdrawal", "emailNotifications", "pushNotifications"])}
                  disabled={saving}
                  className="gap-2"
                >
                  <Save className="h-4 w-4" />
                  حفظ الإعدادات العامة
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="integrations">
            <div className="space-y-4">
              {/* Odoo Card */}
              <Card className="border-2 border-dashed border-slate-200 hover:border-slate-300 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#714B67] to-[#017E84] flex items-center justify-center shadow-md shrink-0">
                        <span className="text-white font-bold text-lg">O</span>
                      </div>
                      <div>
                        <CardTitle className="text-base flex items-center gap-2">
                          Odoo ERP
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">
                            <AlertCircle className="w-3 h-3" />
                            غير مربوط
                          </span>
                        </CardTitle>
                        <CardDescription className="text-xs mt-0.5">
                          نظام تخطيط موارد المؤسسة — إدارة متكاملة للأعمال
                        </CardDescription>
                      </div>
                    </div>
                    <a
                      href="https://www.odoo.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { label: "المحاسبة",       desc: "مزامنة الفواتير والمدفوعات" },
                      { label: "إدارة العملاء",  desc: "مزامنة بيانات الطلاب والمدرسين" },
                      { label: "التقارير",        desc: "تقارير موحدة مع أودو" },
                    ].map(({ label, desc }) => (
                      <div key={label} className="flex items-start gap-2 p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="w-2 h-2 rounded-full bg-slate-400" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-700">{label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="odoo-url" className="text-sm">رابط خادم أودو (URL)</Label>
                      <Input
                        id="odoo-url"
                        placeholder="https://mycompany.odoo.com"
                        dir="ltr"
                        className="font-mono text-sm"
                        disabled
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="odoo-db" className="text-sm">اسم قاعدة البيانات</Label>
                      <Input
                        id="odoo-db"
                        placeholder="mycompany-db"
                        dir="ltr"
                        className="font-mono text-sm"
                        disabled
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="odoo-key" className="text-sm">مفتاح API</Label>
                      <Input
                        id="odoo-key"
                        type="password"
                        placeholder="••••••••••••••••"
                        dir="ltr"
                        className="font-mono text-sm"
                        disabled
                      />
                    </div>
                  </div>

                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-800">قيد التطوير</p>
                      <p className="text-xs text-amber-600 mt-1 leading-relaxed">
                        ميزة الربط مع أودو قيد التطوير حالياً وستكون متاحة في الإصدار القادم.
                        تواصل معنا للحصول على الوصول المبكر.
                      </p>
                    </div>
                  </div>

                  <Button disabled className="gap-2 w-full sm:w-auto opacity-60 cursor-not-allowed">
                    <Plug className="h-4 w-4" />
                    ربط مع أودو
                  </Button>
                </CardContent>
              </Card>

              {/* More integrations placeholder */}
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                  <Plug className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-600">المزيد من التكاملات قريباً</p>
                <p className="text-xs text-slate-400 mt-1">Zapier · Google Workspace · WhatsApp Business · وأكثر</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
