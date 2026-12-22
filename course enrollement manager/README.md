# LearnSpace — Course Enrollment Manager (Full-Stack Edition)

Bold Editorial EdTech platform built with **HTML5 / CSS3 / ES6+ JavaScript** frontend and a **Python 3 + SQLite** REST backend (`backend/server.py`, zero external dependencies).

## Quick Start
```powershell
py backend/server.py
```
Then open:
- Home: `http://localhost:5500/`
- All 50 Courses: `http://localhost:5500/courses.html`
- Student Login / Sign Up: `http://localhost:5500/login.html` / `http://localhost:5500/register.html`
- Student Dashboard: `http://localhost:5500/dashboard.html`
- Admin Portal: `http://localhost:5500/admin-login.html`

## Default Development Credentials (Seeded into SQLite as PBKDF2-HMAC-SHA256)
- **Admin email:** `admin@learnspace.edu`
- **Admin password:** `Admin@LearnSpace2026` (override with `LEARNSPACE_ADMIN_PASSWORD` env var before first run)
- **Sample Coupons:** `WELCOME10` (10% off ≥ ₹4,999), `SAVE1500` (₹1,500 off ≥ ₹8,000), `EXPIRED20` (expired sample for rejection testing)

## Architecture
- `backend/db.py` — SQLite schema (17 relational tables with foreign keys & UNIQUE constraints), PBKDF2 hashing, HttpOnly session management, IST daily streak calculator, automatic certificate engine, coupon validator
- `backend/seed_data.py` — Idempotent seeder reading all **50 unique courses** directly from `frontend/js/data.js`, generating instructors, 200 sequential lessons, 250 MCQ quiz questions, starter coupons, and admin user
- `backend/server.py` — Concurrent `ThreadingHTTPServer` serving static `frontend/` assets and full JSON REST API (`/api/*`)
- `frontend/` — Bold Editorial UI across 12 pages (`index`, `courses`, `course`, `learn`, `quiz`, `certificate`, `instructor`, `login`, `register`, `dashboard`, `admin-login`, `admin`)

## Key Security Properties
- Passwords hashed with `PBKDF2-HMAC-SHA256` (200,000 iterations + per-user random salt) and verified with constant-time `hmac.compare_digest`
- Random opaque session tokens stored in SQLite `sessions` table with `HttpOnly; SameSite=Lax` cookies
- Parameterized SQL queries throughout
- Strict server-side role separation (`student` vs `admin`) and per-student data isolation
- Zero plaintext passwords ever returned in API responses
- Automatic certificate generation ONLY when all required lessons are completed AND quiz score ≥ 70% (no manual admin approval)
