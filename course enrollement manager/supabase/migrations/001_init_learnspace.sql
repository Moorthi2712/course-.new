-- LearnSpace Cloud Database Migration (Supabase / PostgreSQL)
-- Version: 001_init_learnspace.sql
-- Preserves all 17 relational entities, constraints, indexes, and strict RLS policies.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper: check if the current Supabase Auth user is an admin
CREATE OR REPLACE FUNCTION public.is_learnspace_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 1. PROFILES (links 1:1 with auth.users for Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

-- 3. INSTRUCTORS
CREATE TABLE IF NOT EXISTS public.instructors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  expertise TEXT NOT NULL,
  experience TEXT NOT NULL,
  bio TEXT NOT NULL,
  initials TEXT NOT NULL,
  accent_theme TEXT NOT NULL DEFAULT 'yellow'
);

-- 4. COURSES (preserves all 50 courses & INR ₹ pricing)
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('free', 'paid')),
  original_price INTEGER NOT NULL DEFAULT 0 CHECK (original_price >= 0),
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  duration TEXT NOT NULL,
  level TEXT NOT NULL,
  seed_rating NUMERIC(2,1) NOT NULL DEFAULT 4.8,
  instructor_id TEXT NOT NULL REFERENCES public.instructors(id) ON DELETE RESTRICT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL,
  artwork TEXT NOT NULL DEFAULT 'web',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LESSONS (sequential order per course)
CREATE TABLE IF NOT EXISTS public.lessons (
  id BIGSERIAL PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  title TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 20,
  content_type TEXT NOT NULL DEFAULT 'reading' CHECK (content_type IN ('reading', 'video')),
  summary TEXT NOT NULL,
  material_body TEXT NOT NULL,
  video_label TEXT NOT NULL DEFAULT '',
  UNIQUE (course_id, position)
);

-- 6. QUIZ QUESTIONS
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id BIGSERIAL PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  question TEXT NOT NULL,
  options_json JSONB NOT NULL,
  correct_index INTEGER NOT NULL CHECK (correct_index >= 0),
  explanation TEXT NOT NULL DEFAULT '',
  UNIQUE (course_id, position)
);

-- 7. ENROLLMENTS
CREATE TABLE IF NOT EXISTS public.enrollments (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  price_paid INTEGER NOT NULL DEFAULT 0,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  last_lesson_id BIGINT REFERENCES public.lessons(id) ON DELETE SET NULL,
  UNIQUE (user_id, course_id)
);

-- 8. LESSON PROGRESS
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id BIGINT NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, lesson_id)
);

-- 9. QUIZ ATTEMPTS
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  score_pct INTEGER NOT NULL CHECK (score_pct BETWEEN 0 AND 100),
  correct_count INTEGER NOT NULL,
  total_count INTEGER NOT NULL,
  passed BOOLEAN NOT NULL,
  answers_json JSONB NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CERTIFICATES (Automatic ONLY — no manual approval)
CREATE TABLE IF NOT EXISTS public.certificates (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  instructor_name TEXT NOT NULL,
  quiz_score INTEGER NOT NULL CHECK (quiz_score >= 70),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_id)
);

-- 11. WISHLISTS
CREATE TABLE IF NOT EXISTS public.wishlists (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_id)
);

-- 12. REVIEWS & RATINGS
CREATE TABLE IF NOT EXISTS public.reviews (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  reported BOOLEAN NOT NULL DEFAULT FALSE,
  report_reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_id)
);

-- 13. DAILY LEARNING STREAKS (1 row per student per IST date)
CREATE TABLE IF NOT EXISTS public.streak_activity (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, activity_date)
);

-- 14. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. COUPONS
CREATE TABLE IF NOT EXISTS public.coupons (
  id BIGSERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  min_purchase INTEGER NOT NULL DEFAULT 0,
  usage_limit INTEGER NOT NULL DEFAULT 100,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at DATE NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. COUPON USAGES
CREATE TABLE IF NOT EXISTS public.coupon_usages (
  id BIGSERIAL PRIMARY KEY,
  coupon_id BIGINT NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  discount_amount INTEGER NOT NULL,
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (coupon_id, user_id, course_id)
);

-- 17. ANNOUNCEMENTS
CREATE TABLE IF NOT EXISTS public.announcements (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_lessons_course ON public.lessons(course_id, position);
CREATE INDEX IF NOT EXISTS idx_enrollments_user ON public.enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_user_course ON public.lesson_progress(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read, id DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_course ON public.reviews(course_id);

-- =====================================================================
-- ROW LEVEL SECURITY (Strict student privacy & admin-only management)
-- =====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streak_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Public catalog reads
CREATE POLICY "public_read_categories" ON public.categories FOR SELECT USING (true);
CREATE POLICY "public_read_instructors" ON public.instructors FOR SELECT USING (true);
CREATE POLICY "public_read_courses" ON public.courses FOR SELECT USING (true);
CREATE POLICY "public_read_reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "public_read_announcements" ON public.announcements FOR SELECT USING (true);

-- Lessons readable by enrolled students or admins
CREATE POLICY "enrolled_read_lessons" ON public.lessons FOR SELECT USING (
  public.is_learnspace_admin()
  OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.user_id = auth.uid() AND e.course_id = lessons.course_id)
);

-- Quiz questions readable only by admin (served via trusted API to omit correct_index!)
CREATE POLICY "admin_manage_quiz_questions" ON public.quiz_questions FOR ALL USING (public.is_learnspace_admin());

-- Profiles: own read/update, admin read all
CREATE POLICY "profiles_own_read" ON public.profiles FOR SELECT USING (id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "profiles_own_update" ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND role = 'student');

-- Student-private tables (strict isolation: user_id = auth.uid() OR admin)
CREATE POLICY "enrollments_own" ON public.enrollments FOR ALL USING (user_id = auth.uid() OR public.is_learnspace_admin()) WITH CHECK (user_id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "progress_own" ON public.lesson_progress FOR ALL USING (user_id = auth.uid() OR public.is_learnspace_admin()) WITH CHECK (user_id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "quiz_attempts_own_read" ON public.quiz_attempts FOR SELECT USING (user_id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "certificates_own_read" ON public.certificates FOR SELECT USING (user_id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "wishlists_own" ON public.wishlists FOR ALL USING (user_id = auth.uid() OR public.is_learnspace_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "streak_own_read" ON public.streak_activity FOR SELECT USING (user_id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "notifications_own" ON public.notifications FOR ALL USING (user_id = auth.uid() OR public.is_learnspace_admin()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "coupon_usages_own_read" ON public.coupon_usages FOR SELECT USING (user_id = auth.uid() OR public.is_learnspace_admin());

-- Reviews: enrolled students insert/update/delete own; admin moderates all
CREATE POLICY "reviews_enrolled_insert" ON public.reviews FOR INSERT WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.user_id = auth.uid() AND e.course_id = reviews.course_id)
);
CREATE POLICY "reviews_own_update" ON public.reviews FOR UPDATE USING (user_id = auth.uid() OR public.is_learnspace_admin());
CREATE POLICY "reviews_own_delete" ON public.reviews FOR DELETE USING (user_id = auth.uid() OR public.is_learnspace_admin());

-- Admin-only catalog/coupon/announcement management
CREATE POLICY "admin_manage_categories" ON public.categories FOR ALL USING (public.is_learnspace_admin());
CREATE POLICY "admin_manage_instructors" ON public.instructors FOR ALL USING (public.is_learnspace_admin());
CREATE POLICY "admin_manage_courses" ON public.courses FOR ALL USING (public.is_learnspace_admin());
CREATE POLICY "admin_manage_lessons" ON public.lessons FOR ALL USING (public.is_learnspace_admin());
CREATE POLICY "admin_manage_coupons" ON public.coupons FOR ALL USING (public.is_learnspace_admin());
CREATE POLICY "admin_manage_announcements" ON public.announcements FOR ALL USING (public.is_learnspace_admin());
