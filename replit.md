# WACML — West Asia Center for Medical Liability

## نظرة عامة

منصة رقمية طبية متكاملة لإدارة المسؤولية الطبية والتعليم الطبي المستمر (CME) وورش إدارة المخاطر والتطوير المهني في قطاع الصحة بغرب آسيا. تستهدف المهنيين الطبيين، المستشفيات، وشركات التأمين.

## المكونات

### 1. الموقع العام (`artifacts/tutoring-website`)
- عنوان الوصول: `/`
- صفحات: الرئيسية، الخبراء الطبيون، الملف الشخصي، الدفع، الجلسات الاستشارية، خطط العضوية، التخصصات الطبية، انضم كخبير، لوحة العضو، بوابة الخبير
- هوية: WACML (navy #0B2447 + teal #19A7CE + gold #F5A623)

### 2. لوحة التحكم الإدارية (`artifacts/tutoring-dashboard`)
- عنوان الوصول: `/admin/`
- صفحات: الإحصاءات، الخبراء الطبيون، الأعضاء، الجلسات والبرامج، المالية، الرسائل، الإشعارات، الإعدادات، الشهادات، الأكاديمية الطبية، خطط العضوية، الأدوار، الطلبات، الجلسات التجريبية، التقارير، الدعم، المراجعات، **التقرير السنوي** (`/reports/annual`)

### 3. خادم الـ API (`artifacts/api-server`)
- عنوان الوصول: `localhost:8080`
- مسارات: `/api/*`

## بيانات الدخول

### الأدمن
- البريد: `admin@mr-jahebz.com`
- كلمة المرور: `Admin@2025`

### الخبراء الطبيون (للاختبار)
- ahmed@example.com / 123456
- noura.tutor@test.com / 123456
- fatima@example.com / 123456
- saad@example.com / 123456

### الأعضاء (للاختبار)
- sara.student@test.com / 123456
- student@thiqaedu.com / 123456

## قاعدة البيانات

PostgreSQL عبر `DATABASE_URL`. جداول رئيسية:
- `tutors` — الخبراء الطبيون
- `students` — الأعضاء
- `bookings` — الجلسات الاستشارية
- `packages` — خطط العضوية
- `curricula` / `grades` / `subjects` — الأكاديمية الطبية (البرامج/المستويات/التخصصات)
- `admin_users` / `roles` — الإدارة
- `transactions` / `withdrawals` / `payments` — المالية
- `conversations` / `messages` — الرسائل
- `support_tickets` — الدعم
- `tutor_applications` — طلبات الانضمام كخبير
- `trial_bookings` — الجلسات التجريبية
- `platform_settings` — إعدادات المنصة (platformName=WACML، العملة: KWD)
- `testimonials` / `reviews` / `badges` — التقييمات

## إعدادات المنصة (platform_settings)
- `platformName` = WACML
- `primaryColor` = `43 87% 25%` (navy HSL)
- `currency` = KWD (د.ك)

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
- مسارات المدرس/الطالب في الـ API لم تتغير، تم إعادة تسميتها في الواجهة فقط
- `db.$client.query(sql, vals)` يُستخدم للاستعلامات المعلمة في PATCH routes
