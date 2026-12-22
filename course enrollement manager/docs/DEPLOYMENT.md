# LearnSpace Cloud Database & Deployment Guide

## 1. Supabase PostgreSQL Setup
1. Create a new Supabase project at https://supabase.com.
2. Open **SQL Editor** and run [`supabase/migrations/001_init_learnspace.sql`](../supabase/migrations/001_init_learnspace.sql) to create all 17 relational tables, constraints, indexes, and strict Row Level Security (RLS) policies.
3. Run [`supabase/seed_50_courses.sql`](../supabase/seed_50_courses.sql) to seed all **50 unique courses**, **42 instructors**, **200 sequential lessons**, **250 MCQ quiz questions**, and starter coupons.
4. Copy the connection string (`DATABASE_URL`), `SUPABASE_URL`, and `SUPABASE_ANON_KEY` into your hosting dashboard secrets (**never commit them to Git**).

## 2. Backend Deployment (Render — Single Service Option)
1. Push this repository to GitHub (`.gitignore` excludes `backend/*.db`, `backend/backups/`, and `.env`).
2. In Render, choose **New → Blueprint** and select `render.yaml`.
3. Set the secret environment variables:
   - `LEARNSPACE_ADMIN_PASSWORD` (strong production password)
   - `ALLOWED_ORIGINS` (your public Vercel URL if hosting frontend separately, e.g. `https://learnspace.vercel.app`)
   - `DATABASE_URL` (Supabase Postgres connection URI when connecting the Postgres adapter)
4. Deploy. Render serves both `frontend/` and `/api/*` from the same origin with health check `/api/health`.

## 3. Optional Separate Frontend Hosting (Vercel)
1. Import the repository into Vercel — `vercel.json` serves `frontend/` with security headers.
2. Set `window.LEARNSPACE_API_BASE = 'https://<your-render-service>.onrender.com'` before loading `api.js` (and set `CROSS_ORIGIN_COOKIES=true` + `ALLOWED_ORIGINS` on Render).

## 4. Post-Deployment Verification Checklist
- `GET /api/health` returns `200 OK` with `courses: 50`.
- Student signup, login, and logout work with `HttpOnly; Secure` cookies.
- Course enrollment with `WELCOME10` coupon persists across page refresh and logout.
- Completing all lessons sequentially + quiz ≥ `70%` issues an automatic certificate.
- Admin login (`admin@learnspace.edu`) works and students receive `403` on `/api/admin/*`.
- Desktop (`1280×800`) and mobile (`390×844`) layouts render cleanly with zero console errors.
