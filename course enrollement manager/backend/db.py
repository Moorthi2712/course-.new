"""LearnSpace — SQLite Database Layer, Crypto Auth & Streak Helpers."""

from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "learnspace.db"
IST = timezone(timedelta(hours=5, minutes=30))
PBKDF2_ITERATIONS = 200_000
SESSION_DAYS = 7


def now_utc_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def today_ist() -> str:
    return datetime.now(IST).date().isoformat()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    actual_salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        actual_salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    )
    return actual_salt, dk.hex()


def verify_password(password: str, salt: str, expected_hex: str) -> bool:
    _, candidate = hash_password(password, salt)
    return hmac.compare_digest(candidate, expected_hex)


def create_session(conn: sqlite3.Connection, user_id: int) -> tuple[str, str]:
    token = secrets.token_urlsafe(32)
    expires_at = (datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)).replace(microsecond=0).isoformat()
    conn.execute(
        "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (token, user_id, now_utc_iso(), expires_at),
    )
    return token, expires_at


def get_user_by_token(conn: sqlite3.Connection, token: str | None) -> dict[str, Any] | None:
    if not token:
        return None
    row = conn.execute(
        """
        SELECT u.id, u.full_name, u.email, u.phone, u.role, u.created_at, s.expires_at
        FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
        """,
        (token,),
    ).fetchone()
    if not row:
        return None
    if row["expires_at"] < now_utc_iso():
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()
        return None
    return {
        "id": row["id"],
        "fullName": row["full_name"],
        "email": row["email"],
        "phone": row["phone"] or "",
        "role": row["role"],
        "createdAt": row["created_at"],
    }


def init_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            phone TEXT NOT NULL DEFAULT '',
            role TEXT NOT NULL CHECK (role IN ('student', 'admin')),
            password_salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS instructors (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            title TEXT NOT NULL,
            expertise TEXT NOT NULL,
            experience TEXT NOT NULL,
            bio TEXT NOT NULL,
            initials TEXT NOT NULL,
            accent_theme TEXT NOT NULL DEFAULT 'yellow'
        );

        CREATE TABLE IF NOT EXISTS courses (
            id TEXT PRIMARY KEY,
            code TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            tier TEXT NOT NULL CHECK (tier IN ('free', 'paid')),
            original_price INTEGER NOT NULL DEFAULT 0,
            price INTEGER NOT NULL DEFAULT 0,
            duration TEXT NOT NULL,
            level TEXT NOT NULL,
            seed_rating REAL NOT NULL DEFAULT 4.8,
            instructor_id TEXT NOT NULL,
            featured INTEGER NOT NULL DEFAULT 0,
            is_new INTEGER NOT NULL DEFAULT 0,
            description TEXT NOT NULL,
            artwork TEXT NOT NULL DEFAULT 'web',
            created_at TEXT NOT NULL,
            FOREIGN KEY (instructor_id) REFERENCES instructors(id) ON DELETE RESTRICT
        );

        CREATE TABLE IF NOT EXISTS lessons (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course_id TEXT NOT NULL,
            position INTEGER NOT NULL,
            title TEXT NOT NULL,
            duration_minutes INTEGER NOT NULL DEFAULT 20,
            content_type TEXT NOT NULL DEFAULT 'reading',
            summary TEXT NOT NULL,
            material_body TEXT NOT NULL,
            video_label TEXT NOT NULL DEFAULT '',
            UNIQUE (course_id, position),
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS quiz_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            course_id TEXT NOT NULL,
            position INTEGER NOT NULL,
            question TEXT NOT NULL,
            options_json TEXT NOT NULL,
            correct_index INTEGER NOT NULL,
            explanation TEXT NOT NULL DEFAULT '',
            UNIQUE (course_id, position),
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS enrollments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            price_paid INTEGER NOT NULL DEFAULT 0,
            discount_amount INTEGER NOT NULL DEFAULT 0,
            coupon_code TEXT,
            enrolled_at TEXT NOT NULL,
            completed_at TEXT,
            last_lesson_id INTEGER,
            UNIQUE (user_id, course_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS lesson_progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            lesson_id INTEGER NOT NULL,
            completed_at TEXT NOT NULL,
            UNIQUE (user_id, lesson_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
            FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS quiz_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            score_pct INTEGER NOT NULL,
            correct_count INTEGER NOT NULL,
            total_count INTEGER NOT NULL,
            passed INTEGER NOT NULL,
            answers_json TEXT NOT NULL,
            attempted_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS certificates (
            id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            student_name TEXT NOT NULL,
            course_title TEXT NOT NULL,
            instructor_name TEXT NOT NULL,
            quiz_score INTEGER NOT NULL,
            issued_at TEXT NOT NULL,
            UNIQUE (user_id, course_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS wishlists (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE (user_id, course_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
            comment TEXT NOT NULL,
            reported INTEGER NOT NULL DEFAULT 0,
            report_reason TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            UNIQUE (user_id, course_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS streak_activity (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            activity_date TEXT NOT NULL,
            source TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE (user_id, activity_date),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            link TEXT NOT NULL DEFAULT '',
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS coupons (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL UNIQUE COLLATE NOCASE,
            discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
            discount_value INTEGER NOT NULL CHECK (discount_value > 0),
            min_purchase INTEGER NOT NULL DEFAULT 0,
            usage_limit INTEGER NOT NULL DEFAULT 100,
            used_count INTEGER NOT NULL DEFAULT 0,
            expires_at TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1,
            description TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS coupon_usages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            coupon_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            course_id TEXT NOT NULL,
            discount_amount INTEGER NOT NULL,
            used_at TEXT NOT NULL,
            UNIQUE (coupon_id, user_id, course_id),
            FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS announcements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            message TEXT NOT NULL,
            course_id TEXT,
            created_by INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS ai_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            enabled INTEGER NOT NULL DEFAULT 1,
            model TEXT NOT NULL DEFAULT 'gemini-4-hydrogen',
            daily_limit_per_student INTEGER NOT NULL DEFAULT 30,
            requests_per_minute INTEGER NOT NULL DEFAULT 8,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ai_conversations (
            id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            language TEXT NOT NULL DEFAULT 'en',
            level TEXT NOT NULL DEFAULT 'beginner',
            course_id TEXT,
            last_interaction_id TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS ai_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id TEXT NOT NULL,
            user_id INTEGER NOT NULL,
            role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
            content TEXT NOT NULL,
            tokens_used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS ai_usage_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            conversation_id TEXT,
            model TEXT NOT NULL,
            status TEXT NOT NULL,
            tokens_used INTEGER NOT NULL DEFAULT 0,
            error_message TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id, position);
        CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
        CREATE INDEX IF NOT EXISTS idx_progress_user_course ON lesson_progress(user_id, course_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, id DESC);
        CREATE INDEX IF NOT EXISTS idx_reviews_course ON reviews(course_id);
        CREATE INDEX IF NOT EXISTS idx_ai_conv_user ON ai_conversations(user_id, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_ai_msg_conv ON ai_messages(conversation_id, id ASC);
        CREATE INDEX IF NOT EXISTS idx_ai_usage_user_time ON ai_usage_logs(user_id, created_at DESC);
        """
    )
    conn.execute(
        """
        INSERT OR IGNORE INTO ai_settings (id, enabled, model, daily_limit_per_student, requests_per_minute, updated_at)
        VALUES (1, 1, 'gemini-4-hydrogen', 30, 8, ?)
        """,
        (now_utc_iso(),),
    )
    conn.commit()


def create_notification(
    conn: sqlite3.Connection,
    user_id: int,
    category: str,
    title: str,
    message: str,
    link: str = "",
) -> None:
    conn.execute(
        """
        INSERT INTO notifications (user_id, category, title, message, link, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, 0, ?)
        """,
        (user_id, category, title, message, link, now_utc_iso()),
    )


def record_streak_activity(conn: sqlite3.Connection, user_id: int, source: str) -> dict[str, Any]:
    """Counts at most ONE streak day per calendar day in IST (Asia/Kolkata)."""
    day_key = today_ist()
    conn.execute(
        """
        INSERT OR IGNORE INTO streak_activity (user_id, activity_date, source, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (user_id, day_key, source, now_utc_iso()),
    )
    return compute_streak(conn, user_id)


def compute_streak(conn: sqlite3.Connection, user_id: int) -> dict[str, Any]:
    rows = conn.execute(
        "SELECT activity_date FROM streak_activity WHERE user_id = ? ORDER BY activity_date ASC",
        (user_id,),
    ).fetchall()
    dates = sorted({r["activity_date"] for r in rows})
    today = datetime.now(IST).date()

    # Longest streak
    longest = 0
    run = 0
    prev = None
    for d_str in dates:
        d = datetime.fromisoformat(d_str).date()
        if prev is not None and (d - prev).days == 1:
            run += 1
        else:
            run = 1
        if run > longest:
            longest = run
        prev = d

    # Current streak (must include today or yesterday in IST)
    date_set = set(dates)
    current = 0
    cursor = today
    if cursor.isoformat() not in date_set:
        cursor = today - timedelta(days=1)
    while cursor.isoformat() in date_set:
        current += 1
        cursor -= timedelta(days=1)

    # Last 7 days calendar (Mon..Sun or rolling 7 days ending today)
    calendar = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        iso = d.isoformat()
        calendar.append(
            {
                "date": iso,
                "label": d.strftime("%a"),
                "dayNum": d.day,
                "active": iso in date_set,
                "isToday": offset == 0,
            }
        )

    return {
        "timezone": "Asia/Kolkata (IST)",
        "currentStreak": current,
        "longestStreak": longest,
        "totalActiveDays": len(dates),
        "activeToday": today.isoformat() in date_set,
        "weeklyCalendar": calendar,
    }


def evaluate_course_progress(conn: sqlite3.Connection, user_id: int, course_id: str) -> dict[str, Any]:
    total_lessons = conn.execute(
        "SELECT COUNT(*) FROM lessons WHERE course_id = ?", (course_id,)
    ).fetchone()[0]
    done_lessons = conn.execute(
        "SELECT COUNT(*) FROM lesson_progress WHERE user_id = ? AND course_id = ?",
        (user_id, course_id),
    ).fetchone()[0]
    best_quiz_row = conn.execute(
        "SELECT MAX(score_pct) AS best_score, MAX(passed) AS passed FROM quiz_attempts WHERE user_id = ? AND course_id = ?",
        (user_id, course_id),
    ).fetchone()
    best_score = int(best_quiz_row["best_score"]) if best_quiz_row and best_quiz_row["best_score"] is not None else None
    quiz_passed = bool(best_quiz_row and best_quiz_row["passed"])

    progress_pct = round((done_lessons / total_lessons) * 100) if total_lessons > 0 else 0
    all_lessons_done = total_lessons > 0 and done_lessons >= total_lessons

    cert_row = conn.execute(
        "SELECT id, issued_at, quiz_score FROM certificates WHERE user_id = ? AND course_id = ?",
        (user_id, course_id),
    ).fetchone()

    status = "completed" if (all_lessons_done and quiz_passed) else "ongoing"

    return {
        "totalLessons": total_lessons,
        "completedLessons": done_lessons,
        "progressPct": progress_pct,
        "allLessonsDone": all_lessons_done,
        "bestQuizScore": best_score,
        "quizPassed": quiz_passed,
        "certificateId": cert_row["id"] if cert_row else None,
        "status": status,
    }


def maybe_issue_certificate(conn: sqlite3.Connection, user_id: int, course_id: str) -> dict[str, Any] | None:
    """AUTOMATIC certificate generation ONLY when all lessons done AND quiz passed >= 70%."""
    existing = conn.execute(
        "SELECT * FROM certificates WHERE user_id = ? AND course_id = ?",
        (user_id, course_id),
    ).fetchone()
    if existing:
        return dict(existing)

    stats = evaluate_course_progress(conn, user_id, course_id)
    if not (stats["allLessonsDone"] and stats["quizPassed"]):
        return None

    user_row = conn.execute("SELECT full_name FROM users WHERE id = ?", (user_id,)).fetchone()
    course_row = conn.execute(
        """
        SELECT c.title, i.name AS instructor_name
        FROM courses c JOIN instructors i ON i.id = c.instructor_id
        WHERE c.id = ?
        """,
        (course_id,),
    ).fetchone()
    if not user_row or not course_row:
        return None

    cert_id = f"LS-{course_id[:6].upper()}-{secrets.token_hex(3).upper()}"
    issued_at = now_utc_iso()
    conn.execute(
        """
        INSERT INTO certificates (id, user_id, course_id, student_name, course_title, instructor_name, quiz_score, issued_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            cert_id,
            user_id,
            course_id,
            user_row["full_name"],
            course_row["title"],
            course_row["instructor_name"],
            int(stats["bestQuizScore"] or 70),
            issued_at,
        ),
    )
    conn.execute(
        "UPDATE enrollments SET completed_at = ? WHERE user_id = ? AND course_id = ? AND completed_at IS NULL",
        (issued_at, user_id, course_id),
    )
    create_notification(
        conn,
        user_id,
        "completion",
        "Certificate Issued Automatically!",
        f"Congratulations! You completed {course_row['title']} and passed the final quiz ({stats['bestQuizScore']}%). Your certificate {cert_id} is ready.",
        f"./certificate.html?id={cert_id}",
    )
    return {
        "id": cert_id,
        "user_id": user_id,
        "course_id": course_id,
        "student_name": user_row["full_name"],
        "course_title": course_row["title"],
        "instructor_name": course_row["instructor_name"],
        "quiz_score": int(stats["bestQuizScore"] or 70),
        "issued_at": issued_at,
    }


def validate_coupon_for_course(
    conn: sqlite3.Connection,
    code: str,
    user_id: int | None,
    course: sqlite3.Row,
) -> tuple[bool, str, dict[str, Any]]:
    clean = code.strip().upper()
    if not clean:
        return False, "Please enter a coupon code.", {}
    if course["tier"] == "free" or int(course["price"]) <= 0:
        return False, "Coupons apply only to paid courses.", {}

    coupon = conn.execute(
        "SELECT * FROM coupons WHERE UPPER(code) = ?", (clean,)
    ).fetchone()
    if not coupon:
        return False, "Invalid coupon code. Please check and try again.", {}
    if not coupon["active"]:
        return False, "This coupon is no longer active.", {}

    today = today_ist()
    if coupon["expires_at"] < today:
        return False, f"This coupon expired on {coupon['expires_at']}.", {}
    if int(coupon["used_count"]) >= int(coupon["usage_limit"]):
        return False, "This coupon has reached its maximum usage limit.", {}

    base_price = int(course["price"])
    if base_price < int(coupon["min_purchase"]):
        return (
            False,
            f"Minimum purchase of ₹{int(coupon['min_purchase']):,} required for {coupon['code']}.",
            {},
        )

    if user_id is not None:
        used_before = conn.execute(
            "SELECT 1 FROM coupon_usages WHERE coupon_id = ? AND user_id = ? AND course_id = ?",
            (coupon["id"], user_id, course["id"]),
        ).fetchone()
        if used_before:
            return False, "You have already used this coupon for this course.", {}

    if coupon["discount_type"] == "percent":
        discount = round(base_price * (int(coupon["discount_value"]) / 100))
    else:
        discount = int(coupon["discount_value"])
    discount = max(0, min(discount, base_price))
    final_price = base_price - discount

    return (
        True,
        f"Coupon {coupon['code']} applied! You save ₹{discount:,}.",
        {
            "couponId": coupon["id"],
            "code": coupon["code"],
            "discountType": coupon["discount_type"],
            "discountValue": int(coupon["discount_value"]),
            "basePrice": base_price,
            "discountAmount": discount,
            "finalPrice": final_price,
        },
    )
