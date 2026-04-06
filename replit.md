# مستر جاهز — منصة دروس خصوصية

## نظرة عامة

منصة تعليمية كويتية كاملة تربط الطلاب بمدرسين خصوصيين. تتكون من ثلاثة مكونات رئيسية.

## المكونات

### 1. الموقع العام (`artifacts/tutoring-website`)
- عنوان الوصول: `/`
- صفحات: الرئيسية، المدرسون، الملف الشخصي، الدفع، الدروس التجريبية، الباقات، المواد، انضم كمدرس، لوحة الطالب، بوابة المدرس

### 2. لوحة التحكم الإدارية (`artifacts/tutoring-dashboard`)
- عنوان الوصول: `/admin/`
- صفحات: الإحصاءات، المدرسون، الطلاب، الحجوزات، المالية، الرسائل، الإشعارات، الإعدادات، الشهادات، المناهج، الأعضاء، الأدوار، الطلبات، الدروس التجريبية، التقارير، الدعم، المراجعات

### 3. خادم الـ API (`artifacts/api-server`)
- عنوان الوصول: `localhost:8080`
- مسارات: `/api/*`

## بيانات الدخول

### الأدمن
- البريد: `admin@mr-jahebz.com`
- كلمة المرور: `Admin@2025`

### المدرسون (للاختبار)
- ahmed@example.com / 123456
- noura.tutor@test.com / 123456
- fatima@example.com / 123456
- saad@example.com / 123456

### الطلاب (للاختبار)
- sara.student@test.com / 123456
- student@thiqaedu.com / 123456

## قاعدة البيانات

PostgreSQL عبر `DATABASE_URL`. جداول رئيسية:
- `tutors` — المدرسون
- `students` — الطلاب
- `bookings` — الحجوزات
- `packages` — الباقات التعليمية (4 باقات)
- `curricula` / `grades` / `subjects` — المناهج
- `admin_users` / `roles` — الإدارة
- `transactions` / `withdrawals` / `payments` — المالية
- `conversations` / `messages` — الرسائل
- `support_tickets` — الدعم
- `tutor_applications` — طلبات المدرسين
- `trial_bookings` — الحصص التجريبية
- `platform_settings` — إعدادات المنصة (العملة: KWD)
- `testimonials` / `reviews` / `badges` — التقييمات

## Stack التقني

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **API**: Express 5 + TypeScript
- **DB ORM**: Drizzle ORM + PostgreSQL
- **Frontend**: React + Vite + Tailwind + shadcn/ui
- **Auth**: JWT (admin) + bcrypt (passwords)
- **Validation**: Zod + drizzle-zod
- **API Client**: Orval codegen (OpenAPI)

## أوامر مهمة

```bash
pnpm run typecheck                          # فحص TypeScript
pnpm --filter @workspace/api-server run dev # تشغيل الـ API
pnpm --filter @workspace/db run push        # مزامنة schema قاعدة البيانات
pnpm --filter @workspace/api-spec run codegen # إعادة توليد API client
```

## ملاحظات

- `JWT_SECRET` مضبوط كـ environment variable
- بيانات seed تستخدم ON CONFLICT DO NOTHING لتجنب التكرار عند إعادة التشغيل
- الباقات: تحقق من count قبل الإدراج لتجنب التكرار
- العملة الافتراضية: دينار كويتي (KWD = د.ك)
