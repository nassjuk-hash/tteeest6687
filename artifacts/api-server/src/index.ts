import app from "./app";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function runMigrations() {
  /* ── Curricula, Grades, Subjects ─────────────────────────────────────────── */
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS curricula (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '📚',
      color TEXT NOT NULL DEFAULT '#3b82f6',
      country TEXT NOT NULL DEFAULT 'kw',
      description TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS grades (
      id SERIAL PRIMARY KEY,
      curriculum_id INTEGER NOT NULL REFERENCES curricula(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      level INTEGER NOT NULL DEFAULT 1,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS subjects (
      id SERIAL PRIMARY KEY,
      curriculum_id INTEGER REFERENCES curricula(id) ON DELETE SET NULL,
      grade_id INTEGER REFERENCES grades(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '📖',
      color TEXT NOT NULL DEFAULT '#6366f1',
      description TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);
  /* ── Roles & Admin users ─────────────────────────────────────────────────── */
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS roles (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT NOT NULL DEFAULT '#6b7280',
      permissions JSONB NOT NULL DEFAULT '{}',
      is_system BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS admin_users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role_id INTEGER REFERENCES roles(id),
      status TEXT NOT NULL DEFAULT 'active',
      avatar_url TEXT,
      password_hash TEXT,
      last_login_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
  /* ── Other tables ────────────────────────────────────────────────────────── */
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS trial_bookings (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      grade TEXT NOT NULL,
      booking_type TEXT NOT NULL,
      subject TEXT,
      location TEXT,
      notes TEXT,
      preferred_at TIMESTAMP WITH TIME ZONE,
      student_id INTEGER,
      status TEXT NOT NULL DEFAULT 'pending',
      tutor_id INTEGER,
      tutor_name TEXT,
      scheduled_at TIMESTAMP WITH TIME ZONE,
      meeting_link TEXT,
      tutor_status TEXT,
      tutor_rejection_note TEXT,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS trial_chat_messages (
      id SERIAL PRIMARY KEY,
      booking_id INTEGER NOT NULL,
      sender TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    ALTER TABLE conversations ADD COLUMN IF NOT EXISTS student_unread_count INTEGER NOT NULL DEFAULT 0
  `);
  await db.execute(sql`
    ALTER TABLE conversations ADD COLUMN IF NOT EXISTS tutor_unread_count INTEGER NOT NULL DEFAULT 0
  `);
  logger.info("Migrations complete");
}

async function seedData() {
  // Roles
  await db.execute(sql`
    INSERT INTO roles (id, name, description, color, permissions, is_system) VALUES
      (1, 'مدير النظام', 'صلاحيات كاملة على جميع أقسام المنصة', '#ef4444', '{"all": true}', true),
      (2, 'مشرف', 'إدارة المدرسين والطلاب والحجوزات', '#f59e0b', '{"tutors": true, "reviews": true, "bookings": true, "students": true}', false),
      (3, 'محرر المحتوى', 'إدارة المناهج والمواد والمحتوى التعليمي', '#10b981', '{"packages": true, "subjects": true, "curricula": true}', false),
      (4, 'دعم العملاء', 'الرد على الرسائل وحل مشاكل المستخدمين', '#3b82f6', '{"bookings": false, "messages": true, "students": true}', false)
    ON CONFLICT (id) DO NOTHING
  `);

  // Admin users
  await db.execute(sql`
    INSERT INTO admin_users (id, name, email, role_id, status, avatar_url, password_hash) VALUES
      (1, 'مدير النظام', 'admin@mr-jahebz.com', 1, 'active', '/api/uploads/avatars/admin-manager.png', '$2b$10$.9SOkAxz.RWty9gkmUj3DOuYnvCBabbX5VNRoxDXeqLoimEfdvNpy')
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Curricula (4 main Kuwait-relevant)
  await db.execute(sql`
    INSERT INTO curricula (id, name, icon, color, country, description, is_active, sort_order) VALUES
      (1, 'المنهج الكويتي',   '🇰🇼', '#1B2B5E', 'kw', 'المنهج الرسمي لوزارة التربية في دولة الكويت', true, 1),
      (2, 'المنهج البريطاني', '🇬🇧', '#e11d48', 'gb', 'المنهج البريطاني المعتمد في المدارس الخاصة بالكويت', true, 2),
      (3, 'المنهج الأمريكي',  '🇺🇸', '#2563eb', 'us', 'المنهج الأمريكي المعتمد في المدارس الدولية بالكويت', true, 3),
      (4, 'المنهج المصري',   '🇪🇬', '#16a34a', 'eg', 'المنهج المصري المعتمد في المدارس المصرية بالكويت',  true, 4)
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Grades — المنهج الكويتي
  await db.execute(sql`
    INSERT INTO grades (id, curriculum_id, name, level, sort_order) VALUES
      (1,  1, 'روضة أولى',              1,  1),
      (2,  1, 'روضة ثانية',             2,  2),
      (3,  1, 'الصف الأول الابتدائي',   3,  3),
      (4,  1, 'الصف الثاني الابتدائي',  4,  4),
      (5,  1, 'الصف الثالث الابتدائي',  5,  5),
      (6,  1, 'الصف الرابع الابتدائي',  6,  6),
      (7,  1, 'الصف الخامس الابتدائي',  7,  7),
      (8,  1, 'الصف السادس الابتدائي',  8,  8),
      (9,  1, 'الصف الأول المتوسط',     9,  9),
      (10, 1, 'الصف الثاني المتوسط',   10, 10),
      (11, 1, 'الصف الثالث المتوسط',   11, 11),
      (12, 1, 'الصف الأول الثانوي',    12, 12),
      (13, 1, 'الصف الثاني الثانوي',   13, 13),
      (14, 1, 'الصف الثالث الثانوي',   14, 14)
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Grades — المنهج البريطاني
  await db.execute(sql`
    INSERT INTO grades (id, curriculum_id, name, level, sort_order) VALUES
      (15, 2, 'Reception',  1,  1),
      (16, 2, 'Year 1',     2,  2),
      (17, 2, 'Year 2',     3,  3),
      (18, 2, 'Year 3',     4,  4),
      (19, 2, 'Year 4',     5,  5),
      (20, 2, 'Year 5',     6,  6),
      (21, 2, 'Year 6',     7,  7),
      (22, 2, 'Year 7',     8,  8),
      (23, 2, 'Year 8',     9,  9),
      (24, 2, 'Year 9',    10, 10),
      (25, 2, 'Year 10',   11, 11),
      (26, 2, 'Year 11',   12, 12),
      (27, 2, 'Year 12',   13, 13),
      (28, 2, 'Year 13',   14, 14),
      (29, 2, 'IGCSE',     12, 15),
      (30, 2, 'AS Level',  13, 16),
      (31, 2, 'A Level',   14, 17)
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Grades — المنهج الأمريكي
  await db.execute(sql`
    INSERT INTO grades (id, curriculum_id, name, level, sort_order) VALUES
      (32, 3, 'Kindergarten', 1,  1),
      (33, 3, 'Grade 1',      2,  2),
      (34, 3, 'Grade 2',      3,  3),
      (35, 3, 'Grade 3',      4,  4),
      (36, 3, 'Grade 4',      5,  5),
      (37, 3, 'Grade 5',      6,  6),
      (38, 3, 'Grade 6',      7,  7),
      (39, 3, 'Grade 7',      8,  8),
      (40, 3, 'Grade 8',      9,  9),
      (41, 3, 'Grade 9',     10, 10),
      (42, 3, 'Grade 10',    11, 11),
      (43, 3, 'Grade 11',    12, 12),
      (44, 3, 'Grade 12',    13, 13)
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Grades — المنهج المصري
  await db.execute(sql`
    INSERT INTO grades (id, curriculum_id, name, level, sort_order) VALUES
      (45, 4, 'KG1',                    1,  1),
      (46, 4, 'KG2',                    2,  2),
      (47, 4, 'الأول الابتدائي',        3,  3),
      (48, 4, 'الثاني الابتدائي',       4,  4),
      (49, 4, 'الثالث الابتدائي',       5,  5),
      (50, 4, 'الرابع الابتدائي',       6,  6),
      (51, 4, 'الخامس الابتدائي',       7,  7),
      (52, 4, 'السادس الابتدائي',       8,  8),
      (53, 4, 'الأول الإعدادي',         9,  9),
      (54, 4, 'الثاني الإعدادي',       10, 10),
      (55, 4, 'الثالث الإعدادي',       11, 11),
      (56, 4, 'الأول الثانوي',         12, 12),
      (57, 4, 'الثاني الثانوي',        13, 13),
      (58, 4, 'الثالث الثانوي',        14, 14)
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Subjects (global — not curriculum-specific)
  await db.execute(sql`
    INSERT INTO subjects (id, name, icon, color, is_active, sort_order) VALUES
      (1,  'الرياضيات',        '📐', '#2563eb', true,  1),
      (2,  'الفيزياء',         '⚛️', '#7c3aed', true,  2),
      (3,  'الكيمياء',         '🧪', '#16a34a', true,  3),
      (4,  'الأحياء',          '🌱', '#15803d', true,  4),
      (5,  'اللغة العربية',    '📝', '#dc2626', true,  5),
      (6,  'اللغة الإنجليزية','🌐', '#0891b2', true,  6),
      (7,  'اللغة الفرنسية',  '🇫🇷', '#db2777', true,  7),
      (8,  'التاريخ',          '📜', '#d97706', true,  8),
      (9,  'الجغرافيا',        '🌍', '#ca8a04', true,  9),
      (10, 'التربية الإسلامية','☪️', '#9333ea', true, 10),
      (11, 'الحاسب الآلي',    '💻', '#0f766e', true, 11),
      (12, 'الاقتصاد',         '📊', '#b45309', true, 12),
      (13, 'العلوم',           '🔬', '#0284c7', true, 13),
      (14, 'الإحصاء',          '📈', '#7e22ce', true, 14)
    ON CONFLICT (id) DO NOTHING
  `);

  // Tutors (password: 123456 bcrypt)
  await db.execute(sql`
    INSERT INTO tutors (id, name, email, phone, subject, bio, status, hourly_rate, session_price, commission_rate, avatar_url, available_online, available_in_person, password_hash) VALUES
      (1, 'أحمد محمد الشمري', 'ahmed@example.com', '0501234567', 'الرياضيات', 'مدرس رياضيات معتمد مع خبرة 10 سنوات في تدريس المرحلة الثانوية والجامعية', 'active', 150.00, 120.00, 20.00, '/api/uploads/avatars/tutor-ahmed.png', true, true, '$2b$10$ToEW8e1idccZUD9iDAnP0eBk1Hbb.c8TRiVzhTwh4k6wDPgVMwW4u'),
      (2, 'نورة الزهراني', 'noura.tutor@test.com', '0551234567', 'اللغة الإنجليزية', 'متخصصة في تعليم اللغة الإنجليزية للمراحل الابتدائية والمتوسطة، شهادة TEFL معتمدة', 'active', 120.00, 100.00, 20.00, '/api/uploads/avatars/tutor-noura.png', true, false, '$2b$10$ToEW8e1idccZUD9iDAnP0eBk1Hbb.c8TRiVzhTwh4k6wDPgVMwW4u'),
      (3, 'فاطمة عبدالله', 'fatima@example.com', '0561234567', 'العلوم', 'متخصصة في تدريس العلوم للمراحل المتوسطة والثانوية مع خبرة 8 سنوات', 'active', 130.00, 110.00, 20.00, '/api/uploads/avatars/tutor-fatima.png', true, true, '$2b$10$ToEW8e1idccZUD9iDAnP0eBk1Hbb.c8TRiVzhTwh4k6wDPgVMwW4u'),
      (4, 'سعد المطيري', 'saad@example.com', '0571234567', 'الفيزياء', 'مدرس فيزياء متخصص للمرحلة الثانوية والجامعية مع خبرة واسعة في التأهيل للاختبارات', 'active', 160.00, 140.00, 20.00, '/api/uploads/avatars/tutor-saad.png', true, false, '$2b$10$ToEW8e1idccZUD9iDAnP0eBk1Hbb.c8TRiVzhTwh4k6wDPgVMwW4u')
    ON CONFLICT (id) DO NOTHING
  `);

  // Students (password: 123456 sha256+salt)
  await db.execute(sql`
    INSERT INTO students (id, name, email, phone, password_hash, total_bookings, total_paid, status, avatar_url) VALUES
      (1, 'سارة العتيبي', 'sara.student@test.com', '0509876543', 'd0195fad073801c544cd0348b8bebb2fefa3905cbf42fc3dea5b4eb2c60990c6', 0, 0.00, 'active', '/api/uploads/avatars/student-sara.png'),
      (2, 'طالب تجريبي', 'student@thiqaedu.com', NULL, '176418a1dc5974c6649e77bbe9267e1156c8adb93c6e6964cdfab91d2c859e79', 0, 0.00, 'active', '/api/uploads/avatars/student-default-male.png')
    ON CONFLICT (id) DO NOTHING
  `);

  // Packages — only seed if the table is empty to prevent duplicates
  const pkgCount = await db.execute(sql`SELECT COUNT(*) as cnt FROM packages WHERE package_type = 'platform' AND tutor_id IS NULL`);
  if (Number((pkgCount.rows[0] as any).cnt) === 0) {
    await db.execute(sql`
      INSERT INTO packages (name, sessions, price, original_price, session_duration, validity_days, package_type, is_active, features, sort_order) VALUES
        ('جلسة فردية', 1, 300, 350, '30-45 دقيقة', 30, 'platform', true, '[{"text":"جلسة واحدة","included":true},{"text":"مدة الجلسة 30-45 دقيقة","included":true},{"text":"خطة تنفذ بشكل فردي وبإشراف مستشارينا، مرفقة بنصائح وإرشادات","included":true},{"text":"روابط مساعدة أو ملفات إثرائية داعمة","included":true},{"text":"تقارير تقييم مرفقة بتوصيات","included":true},{"text":"جلسة في نهاية الباقة","included":false}]', 1),
        ('الباقة الأولى', 2, 500, 600, '30-45 دقيقة', 60, 'platform', true, '[{"text":"جلستان","included":true},{"text":"مدة الجلسة 30-45 دقيقة","included":true},{"text":"خطة شاملة تتضمن حلولاً محددة لمواجهة التحديات التي تم طرحها","included":true},{"text":"روابط مساعدة","included":true},{"text":"تقارير مرفقة بتوصيات","included":true},{"text":"جلسة في نهاية الباقة","included":false}]', 2),
        ('الباقة الثانية', 4, 900, 1200, '30-45 دقيقة', 90, 'platform', true, '[{"text":"4 جلسات","included":true},{"text":"مدة الجلسة 30-45 دقيقة","included":true},{"text":"خطة تنفذ تحت إشراف مستشارينا بالإضافة إلى تقديم النصائح والإرشادات","included":true},{"text":"ملفات إثرائية داعمة","included":true},{"text":"تقرير نهائي يتضمن توصيات قابلة للتنفيذ","included":false},{"text":"جلسة في نهاية الباقة","included":false}]', 3),
        ('الباقة الثالثة', 8, 1800, 2400, '30-45 دقيقة', 120, 'platform', true, '[{"text":"8 جلسات","included":true},{"text":"مدة الجلسة 30-45 دقيقة","included":true},{"text":"برنامج متخصص بإشراف مستشارينا مع نصائح وإرشادات عملية","included":true},{"text":"روابط مساعدة وملفات إثرائية داعمة","included":true},{"text":"تقارير لتقييم مدى التقدم","included":true},{"text":"جلسة للمتابعة إن لزم الأمر في نهاية الباقة","included":true}]', 4)
    `);
  }

  // Platform settings
  await db.execute(sql`
    INSERT INTO platform_settings (key, value) VALUES
      ('platformName', 'مستر جاهز'),
      ('currency', 'KWD'),
      ('primaryColor', '220 83% 53%')
    ON CONFLICT (key) DO NOTHING
  `);

  // Bookings (13 total)
  await db.execute(sql`
    INSERT INTO bookings (id, student_id, tutor_id, student_name, tutor_name, subject, date, price, status, session_type, duration) VALUES
      (1,  1, 1, 'سارة العتيبي',  'أحمد محمد الشمري',  'الرياضيات',         '2026-04-10T10:00:00.000Z', 120.00, 'confirmed', 'online',    60),
      (2,  1, 2, 'سارة العتيبي',  'نورة الزهراني',      'اللغة الإنجليزية',  '2026-04-12T14:00:00.000Z', 100.00, 'confirmed', 'online',    90),
      (3,  1, 3, 'سارة العتيبي',  'فاطمة عبدالله',      'العلوم',             '2026-04-17T11:00:00.000Z', 110.00, 'confirmed', 'online',    60),
      (4,  2, 4, 'طالب تجريبي',   'سعد المطيري',        'الفيزياء',           '2026-04-20T16:00:00.000Z', 140.00, 'confirmed', 'online',    120),
      (5,  2, 2, 'طالب تجريبي',   'نورة الزهراني',      'اللغة الإنجليزية',  '2026-04-22T10:00:00.000Z', 100.00, 'confirmed', 'online',    60),
      (6,  1, 4, 'سارة العتيبي',  'سعد المطيري',        'الفيزياء',           '2026-04-25T09:00:00.000Z', 140.00, 'confirmed', 'online',    60),
      (7,  1, 1, 'سارة العتيبي',  'أحمد محمد الشمري',  'الرياضيات',         '2026-04-28T11:00:00.000Z', 120.00, 'pending',   'online',    90),
      (8,  2, 3, 'طالب تجريبي',   'فاطمة عبدالله',      'العلوم',             '2026-04-26T14:00:00.000Z', 110.00, 'confirmed', 'online',    60),
      (9,  2, 1, 'طالب تجريبي',   'أحمد محمد الشمري',  'الرياضيات',         '2026-04-30T10:00:00.000Z', 120.00, 'confirmed', 'in_person', 60),
      (10, 1, 2, 'سارة العتيبي',  'نورة الزهراني',      'اللغة الإنجليزية',  '2026-05-01T16:00:00.000Z', 100.00, 'confirmed', 'online',    60),
      (11, 2, 4, 'طالب تجريبي',   'سعد المطيري',        'الفيزياء',           '2026-05-03T09:00:00.000Z', 140.00, 'completed', 'online',    120),
      (12, 1, 3, 'سارة العتيبي',  'فاطمة عبدالله',      'الكيمياء',           '2026-05-05T11:00:00.000Z', 110.00, 'completed', 'in_person', 90),
      (13, 2, 2, 'طالب تجريبي',   'نورة الزهراني',      'اللغة الإنجليزية',  '2026-05-07T14:00:00.000Z', 100.00, 'cancelled', 'online',    60)
    ON CONFLICT (id) DO NOTHING
  `);

  // Student totals
  await db.execute(sql`UPDATE students SET total_bookings = 7, total_paid = 800.00 WHERE id = 1`);
  await db.execute(sql`UPDATE students SET total_bookings = 6, total_paid = 750.00 WHERE id = 2`);

  // Tutor booking counts
  await db.execute(sql`UPDATE tutors SET total_bookings = 3 WHERE id = 1`);
  await db.execute(sql`UPDATE tutors SET total_bookings = 4 WHERE id = 2`);
  await db.execute(sql`UPDATE tutors SET total_bookings = 3 WHERE id = 3`);
  await db.execute(sql`UPDATE tutors SET total_bookings = 3 WHERE id = 4`);

  // Tutor applications
  await db.execute(sql`
    INSERT INTO tutor_applications (id, name, phone, email, description, status) VALUES
      (1, 'محمد علي الكندي',  '+971501234567', 'mohammed.ali@example.com', 'مدرس لغة عربية وإسلامية معتمد مع خبرة 5 سنوات في التدريس للمراحل الابتدائية والمتوسطة. حاصل على بكالوريوس في اللغة العربية.', 'pending'),
      (2, 'هند الرشيدي',      '+971509876543', 'hind.rashidi@example.com',  'متخصصة في تدريس الرياضيات للمرحلة الثانوية، خبرة 7 سنوات في مدارس دبي. حاصلة على ماجستير في الرياضيات التطبيقية.', 'pending'),
      (3, 'عبدالله الهاجري',  '+971551112233', 'abdulla.h@example.com',     'مدرس كيمياء وأحياء مع خبرة 4 سنوات في التدريس الخصوصي وإعداد الطلاب للامتحانات الوطنية والدولية.', 'reviewing')
    ON CONFLICT (id) DO NOTHING
  `);

  // Conversations
  await db.execute(sql`
    INSERT INTO conversations (id, student_id, tutor_id, student_name, tutor_name, last_message, last_message_at, unread_count, student_unread_count, tutor_unread_count) VALUES
      (1, 1, 1, 'سارة العتيبي', 'أحمد محمد الشمري', 'شكراً استاذ أحمد، سأراجع الدرس وأرسل لك الحل', NOW() - INTERVAL '2 hours',  0, 0, 1),
      (2, 1, 2, 'سارة العتيبي', 'نورة الزهراني',     'موعد حصتنا القادمة الأربعاء الساعة 3 مساءً؟',   NOW() - INTERVAL '5 hours',  1, 1, 0),
      (3, 2, 4, 'طالب تجريبي',  'سعد المطيري',       'حصلت على 95 في الاختبار! شكراً جزيلاً أستاذ',   NOW() - INTERVAL '1 day',    0, 0, 0),
      (4, 2, 3, 'طالب تجريبي',  'فاطمة عبدالله',     'هل يمكن تأجيل حصة الغد للمساء؟',               NOW() - INTERVAL '3 hours',  1, 1, 0)
    ON CONFLICT (id) DO NOTHING
  `);

  // Messages
  await db.execute(sql`
    INSERT INTO messages (id, conversation_id, sender_id, sender_type, content, sent_at, is_read) VALUES
      (1,  1, 1, 'student', 'السلام عليكم استاذ أحمد، عندي سؤال في الحسابات التفاضلية',               NOW() - INTERVAL '180 minutes', 1),
      (2,  1, 1, 'tutor',   'وعليكم السلام سارة، تفضلي اسأليني',                                       NOW() - INTERVAL '174 minutes', 1),
      (3,  1, 1, 'student', 'كيف أحل المعادلة التفاضلية من الدرجة الثانية؟',                          NOW() - INTERVAL '150 minutes', 1),
      (4,  1, 1, 'tutor',   'سأشرح لك الطريقة خطوة بخطوة في الحصة القادمة. ابدأي بمراجعة المعادلات الأساسية أولاً', NOW() - INTERVAL '132 minutes', 1),
      (5,  1, 1, 'student', 'شكراً استاذ أحمد، سأراجع الدرس وأرسل لك الحل',                          NOW() - INTERVAL '120 minutes', 0),
      (6,  2, 1, 'student', 'أهلاً أستاذة نورة، متى موعدنا القادم؟',                                  NOW() - INTERVAL '360 minutes', 1),
      (7,  2, 2, 'tutor',   'أهلاً سارة! الحصة القادمة الثلاثاء إن شاء الله',                        NOW() - INTERVAL '330 minutes', 1),
      (8,  2, 1, 'student', 'موعد حصتنا القادمة الأربعاء الساعة 3 مساءً؟',                           NOW() - INTERVAL '300 minutes', 0),
      (9,  3, 2, 'student', 'السلام عليكم أستاذ سعد',                                                  NOW() - INTERVAL '1560 minutes', 1),
      (10, 3, 4, 'tutor',   'وعليكم السلام! كيف حال الدراسة؟',                                         NOW() - INTERVAL '1500 minutes', 1),
      (11, 3, 2, 'student', 'حصلت على 95 في الاختبار! شكراً جزيلاً أستاذ',                            NOW() - INTERVAL '1440 minutes', 1),
      (12, 3, 4, 'tutor',   'ممتاز! هذا نتيجة اجتهادك وتعبك. بالتوفيق دائماً',                       NOW() - INTERVAL '1410 minutes', 1),
      (13, 4, 2, 'student', 'أستاذة فاطمة، هل يمكن تأجيل حصة الغد للمساء؟',                         NOW() - INTERVAL '180 minutes', 0),
      (14, 4, 3, 'tutor',   'نعم يمكن، الساعة 8 مساءً يناسبني',                                       NOW() - INTERVAL '168 minutes', 1)
    ON CONFLICT (id) DO NOTHING
  `);

  // Transactions (payment records linked to bookings)
  await db.execute(sql`
    INSERT INTO transactions (id, type, amount, description, related_entity_id, related_entity_type, created_at) VALUES
      (1,  'payment', 120.00, 'دفع حجز - الرياضيات - أحمد محمد الشمري',    1,  'booking', NOW() - INTERVAL '3 days'),
      (2,  'payment', 100.00, 'دفع حجز - اللغة الإنجليزية - نورة الزهراني', 2,  'booking', NOW() - INTERVAL '3 days'),
      (3,  'payment', 110.00, 'دفع حجز - العلوم - فاطمة عبدالله',            3,  'booking', NOW() - INTERVAL '2 days'),
      (4,  'payment', 140.00, 'دفع حجز - الفيزياء - سعد المطيري',            4,  'booking', NOW() - INTERVAL '2 days'),
      (5,  'payment', 100.00, 'دفع حجز - اللغة الإنجليزية - نورة الزهراني', 5,  'booking', NOW() - INTERVAL '1 day'),
      (6,  'payment', 140.00, 'دفع حجز - الفيزياء - سعد المطيري',            6,  'booking', NOW() - INTERVAL '1 day'),
      (7,  'payment', 110.00, 'دفع حجز - العلوم - فاطمة عبدالله',            8,  'booking', NOW() - INTERVAL '12 hours'),
      (8,  'payment', 120.00, 'دفع حجز - الرياضيات - أحمد محمد الشمري',    9,  'booking', NOW() - INTERVAL '6 hours'),
      (9,  'payment', 100.00, 'دفع حجز - اللغة الإنجليزية - نورة الزهراني', 10, 'booking', NOW() - INTERVAL '5 hours'),
      (10, 'payment', 140.00, 'دفع حجز - الفيزياء - سعد المطيري',            11, 'booking', NOW() - INTERVAL '4 hours'),
      (11, 'payment', 110.00, 'دفع حجز - الكيمياء - فاطمة عبدالله',          12, 'booking', NOW() - INTERVAL '3 hours'),
      (12, 'commission', 24.00, 'عمولة المنصة - حجز #1',                     1,  'booking', NOW() - INTERVAL '3 days'),
      (13, 'commission', 20.00, 'عمولة المنصة - حجز #2',                     2,  'booking', NOW() - INTERVAL '3 days'),
      (14, 'commission', 22.00, 'عمولة المنصة - حجز #3',                     3,  'booking', NOW() - INTERVAL '2 days'),
      (15, 'withdrawal', 80.00, 'سحب أرباح - أحمد محمد الشمري',             1,  'tutor',   NOW() - INTERVAL '1 day')
    ON CONFLICT (id) DO NOTHING
  `);

  // Fix transactions sequence
  await db.execute(sql`SELECT setval('transactions_id_seq', (SELECT COALESCE(MAX(id), 1) FROM transactions))`);

  // Trial bookings
  await db.execute(sql`
    INSERT INTO trial_bookings (id, name, phone, grade, booking_type, subject, location, notes, preferred_at, student_id, status, tutor_id, tutor_name) VALUES
      (1, 'ريم الفارسي',   '+971504433221', 'الصف العاشر',    'free_trial', 'الرياضيات',        'online',    'أحتاج مساعدة في الجبر والمعادلات',    NOW() + INTERVAL '2 days', NULL, 'pending',  NULL, NULL),
      (2, 'عمر السالمي',   '+971556677889', 'الصف الثاني عشر','free_trial', 'الفيزياء',          'online',    'استعداد لامتحانات النهائية',            NOW() + INTERVAL '3 days', NULL, 'pending',  NULL, NULL),
      (3, 'لينا المنصوري', '+971521122334', 'الصف الثامن',    'free_trial', 'اللغة الإنجليزية', 'in_person', 'تحسين مهارات التحدث والكتابة',         NOW() + INTERVAL '1 day',  NULL, 'assigned', 2, 'نورة الزهراني'),
      (4, 'يوسف الدوسري',  '+971509988776', 'الصف التاسع',    'free_trial', 'العلوم',            'online',    'صعوبة في فهم الكيمياء والأحياء',       NOW() + INTERVAL '4 days', 1,    'pending',  NULL, NULL),
      (5, 'مريم الظاهري',  '+971503344556', 'الصف الحادي عشر','free_trial', 'الرياضيات',        'online',    'أريد تقوية أساسياتي في التفاضل',       NOW() + INTERVAL '5 days', NULL, 'pending',  NULL, NULL)
    ON CONFLICT (id) DO NOTHING
  `);

  // Fix sequences to avoid ID conflicts on future inserts
  await db.execute(sql`SELECT setval('roles_id_seq', (SELECT MAX(id) FROM roles))`);
  await db.execute(sql`SELECT setval('admin_users_id_seq', (SELECT MAX(id) FROM admin_users))`);
  await db.execute(sql`SELECT setval('curricula_id_seq', (SELECT MAX(id) FROM curricula))`);
  await db.execute(sql`SELECT setval('subjects_id_seq', (SELECT MAX(id) FROM subjects))`);
  await db.execute(sql`SELECT setval('grades_id_seq', (SELECT MAX(id) FROM grades))`);
  await db.execute(sql`SELECT setval('tutors_id_seq', (SELECT MAX(id) FROM tutors))`);
  await db.execute(sql`SELECT setval('students_id_seq', (SELECT MAX(id) FROM students))`);
  await db.execute(sql`SELECT setval('bookings_id_seq', (SELECT MAX(id) FROM bookings))`);
  await db.execute(sql`SELECT setval('tutor_applications_id_seq', (SELECT MAX(id) FROM tutor_applications))`);
  await db.execute(sql`SELECT setval('conversations_id_seq', (SELECT MAX(id) FROM conversations))`);
  await db.execute(sql`SELECT setval('messages_id_seq', (SELECT MAX(id) FROM messages))`);
  await db.execute(sql`SELECT setval('trial_bookings_id_seq', (SELECT MAX(id) FROM trial_bookings))`);

  logger.info("Seed data complete");
}

runMigrations().then(() => seedData()).then(() => {
  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }
    logger.info({ port }, "Server listening");
  });
}).catch((err) => {
  logger.error({ err }, "Migration/seed failed");
  process.exit(1);
});
