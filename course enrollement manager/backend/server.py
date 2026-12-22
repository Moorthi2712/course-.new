"""LearnSpace — Production-Structured HTTP & REST API Server (Python stdlib + SQLite).

Run:
    py backend/server.py
Serves frontend/ and REST API at http://127.0.0.1:5500
"""

from __future__ import annotations

import json
import mimetypes
import os
import re
import sqlite3
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

from db import (
    SESSION_DAYS,
    compute_streak,
    create_notification,
    create_session,
    evaluate_course_progress,
    get_conn,
    get_user_by_token,
    hash_password,
    init_schema,
    maybe_issue_certificate,
    now_utc_iso,
    record_streak_activity,
    validate_coupon_for_course,
    verify_password,
)
from seed_data import seed_database, slugify
from ai_service import (
    ALLOWED_LANGUAGES,
    ALLOWED_LEVELS,
    ALLOWED_MODELS,
    build_grounded_system_instruction,
    call_gemini_interactions,
    create_conversation,
    get_admin_ai_stats,
    get_ai_settings,
    get_student_usage_counts,
    is_provider_configured,
    update_ai_settings,
)

ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT / "frontend"
ENV_FILE = ROOT / ".env"


def load_dotenv_file(path: Path = ENV_FILE) -> None:
    """Minimal stdlib .env loader. Never overrides existing env vars or logs values."""
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if not key:
            continue
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        if key not in os.environ:
            os.environ[key] = value
SESSION_COOKIE = "learnspace_session"
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
PHONE_RE = re.compile(r"^(?:\+91[\s-]?)?[6-9]\d{9}$")
PASS_MARK = 70

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")


def bootstrap() -> None:
    conn = get_conn()
    try:
        init_schema(conn)
        seed_database(conn)
    finally:
        conn.close()


def format_course_row(conn: sqlite3.Connection, row: sqlite3.Row, user: dict | None = None) -> dict[str, Any]:
    cid = row["id"]
    lesson_count = conn.execute("SELECT COUNT(*) FROM lessons WHERE course_id = ?", (cid,)).fetchone()[0]
    rev_stats = conn.execute(
        "SELECT COUNT(*) AS cnt, AVG(rating) AS avg_r FROM reviews WHERE course_id = ?", (cid,)
    ).fetchone()
    review_count = int(rev_stats["cnt"]) if rev_stats else 0
    avg_rating = round(float(rev_stats["avg_r"]), 1) if review_count > 0 and rev_stats["avg_r"] is not None else None
    display_rating = f"{avg_rating:.1f}" if avg_rating is not None else f"{float(row['seed_rating']):.1f}"

    is_wishlisted = False
    enrollment = None
    if user and user["role"] == "student":
        w = conn.execute(
            "SELECT 1 FROM wishlists WHERE user_id = ? AND course_id = ?", (user["id"], cid)
        ).fetchone()
        is_wishlisted = bool(w)
        e = conn.execute(
            "SELECT enrolled_at, completed_at, last_lesson_id, price_paid FROM enrollments WHERE user_id = ? AND course_id = ?",
            (user["id"], cid),
        ).fetchone()
        if e:
            prog = evaluate_course_progress(conn, user["id"], cid)
            enrollment = {
                "enrolledAt": e["enrolled_at"],
                "completedAt": e["completed_at"],
                "lastLessonId": e["last_lesson_id"],
                "pricePaid": int(e["price_paid"]),
                **prog,
            }

    return {
        "id": cid,
        "code": row["code"],
        "title": row["title"],
        "category": row["category"],
        "tier": row["tier"],
        "originalPrice": int(row["original_price"]),
        "price": int(row["price"]),
        "duration": row["duration"],
        "lessons": int(lesson_count),
        "level": row["level"],
        "rating": display_rating,
        "avgRating": avg_rating,
        "reviewCount": review_count,
        "instructorId": row["instructor_id"],
        "instructor": row["instructor_name"],
        "featured": bool(row["featured"]),
        "isNew": bool(row["is_new"]),
        "description": row["description"],
        "artwork": row["artwork"],
        "isWishlisted": is_wishlisted,
        "enrollment": enrollment,
    }


def fetch_course_row(conn: sqlite3.Connection, course_id: str) -> sqlite3.Row | None:
    return conn.execute(
        """
        SELECT c.*, i.name AS instructor_name
        FROM courses c
        JOIN instructors i ON i.id = c.instructor_id
        WHERE c.id = ?
        """,
        (course_id,),
    ).fetchone()


class LearnSpaceHandler(BaseHTTPRequestHandler):
    server_version = "LearnSpace/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        # Suppress verbose per-asset console noise while keeping server errors visible
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(format, *args)

    def _send_cors_headers(self) -> None:
        origin = self.headers.get("Origin", "")
        allowed_raw = os.environ.get("ALLOWED_ORIGINS", "")
        allowed = [o.strip().rstrip("/") for o in allowed_raw.split(",") if o.strip()]
        if origin and origin.rstrip("/") in allowed:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Credentials", "true")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
            self.send_header("Vary", "Origin")

    def _send_security_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
        self._send_cors_headers()

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_security_headers()
        self.end_headers()

    def send_json(self, status: int, payload: Any, extra_headers: list[tuple[str, str]] | None = None) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._send_security_headers()
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        if length > 2 * 1024 * 1024:
            raise ValueError("Request payload too large.")
        raw = self.rfile.read(length).decode("utf-8")
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("JSON object expected.")
        return data

    def get_session_token(self) -> str | None:
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            return auth[7:].strip() or None
        cookie_header = self.headers.get("Cookie", "")
        if not cookie_header:
            return None
        jar = cookies.SimpleCookie()
        try:
            jar.load(cookie_header)
        except cookies.CookieError:
            return None
        morsel = jar.get(SESSION_COOKIE)
        return morsel.value if morsel else None

    def make_cookie_header(self, token: str, clear: bool = False) -> tuple[str, str]:
        is_prod = os.environ.get("LEARNSPACE_ENV", "").lower() == "production"
        secure_flag = "; Secure" if (is_prod or os.environ.get("COOKIE_SECURE", "").lower() == "true") else ""
        cross_origin = os.environ.get("CROSS_ORIGIN_COOKIES", "").lower() == "true"
        samesite = "None; Secure" if cross_origin else f"Lax{secure_flag}"
        if clear:
            return ("Set-Cookie", f"{SESSION_COOKIE}=; Path=/; HttpOnly; SameSite={samesite}; Max-Age=0")
        max_age = SESSION_DAYS * 86400
        return ("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite={samesite}; Max-Age={max_age}")

    def current_user(self, conn: sqlite3.Connection) -> dict[str, Any] | None:
        return get_user_by_token(conn, self.get_session_token())

    def require_auth(self, conn: sqlite3.Connection, role: str | None = None) -> dict[str, Any] | None:
        user = self.current_user(conn)
        if not user:
            self.send_json(401, {"error": "Authentication required. Please sign in."})
            return None
        if role and user["role"] != role:
            self.send_json(403, {"error": f"{role.title()} access required."})
            return None
        return user

    def serve_static(self, raw_path: str) -> None:
        clean = unquote(raw_path).split("?", 1)[0].lstrip("/")
        if not clean:
            clean = "index.html"
        target = (FRONTEND_DIR / clean).resolve()
        if not str(target).startswith(str(FRONTEND_DIR.resolve())) or not target.is_file():
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self._send_security_headers()
            self.end_headers()
            self.wfile.write(b"404 Not Found")
            return
        mime, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self._send_security_headers()
        self.end_headers()
        self.wfile.write(data)

    # ===== HTTP VERB DISPATCH =====
    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if not path.startswith("/api/"):
            self.serve_static(path)
            return
        self.handle_api("GET", path, parse_qs(parsed.query))

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        self.handle_api("POST", parsed.path, parse_qs(parsed.query))

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)
        self.handle_api("PUT", parsed.path, parse_qs(parsed.query))

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        self.handle_api("DELETE", parsed.path, parse_qs(parsed.query))

    def handle_api(self, method: str, path: str, qs: dict[str, list[str]]) -> None:
        conn = get_conn()
        try:
            body: dict[str, Any] = {}
            if method in ("POST", "PUT"):
                try:
                    body = self.read_json_body()
                except (ValueError, json.JSONDecodeError) as exc:
                    self.send_json(400, {"error": f"Invalid JSON body: {exc}"})
                    return

            # ---------- AUTH ----------
            if method == "GET" and path == "/api/health":
                c_count = conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0]
                self.send_json(200, {"status": "ok", "database": "sqlite3", "courses": c_count})
                return

            if method == "GET" and path == "/api/auth/me":
                user = self.current_user(conn)
                if not user:
                    self.send_json(200, {"user": None})
                    return
                unread = 0
                if user["role"] == "student":
                    unread = conn.execute(
                        "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0",
                        (user["id"],),
                    ).fetchone()[0]
                self.send_json(200, {"user": {**user, "unreadNotifications": unread}})
                return

            if method == "POST" and path == "/api/auth/register":
                self._api_register(conn, body)
                return

            if method == "POST" and path == "/api/auth/login":
                self._api_login(conn, body, expected_role="student")
                return

            if method == "POST" and path == "/api/admin/login":
                self._api_login(conn, body, expected_role="admin")
                return

            if method == "POST" and path == "/api/auth/logout":
                tok = self.get_session_token()
                if tok:
                    conn.execute("DELETE FROM sessions WHERE token = ?", (tok,))
                    conn.commit()
                self.send_json(200, {"ok": True}, [self.make_cookie_header("", clear=True)])
                return

            if method == "PUT" and path == "/api/auth/profile":
                self._api_update_profile(conn, body)
                return

            # ---------- COURSES & INSTRUCTORS ----------
            if method == "GET" and path == "/api/courses":
                self._api_list_courses(conn, qs)
                return

            m = re.fullmatch(r"/api/courses/([a-z0-9-]+)", path)
            if method == "GET" and m:
                self._api_course_detail(conn, m.group(1))
                return

            if method == "GET" and path == "/api/instructors":
                self._api_list_instructors(conn)
                return

            m = re.fullmatch(r"/api/instructors/([a-z0-9-]+)", path)
            if method == "GET" and m:
                self._api_instructor_detail(conn, m.group(1))
                return

            # ---------- WISHLIST ----------
            if method == "GET" and path == "/api/wishlist":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                rows = conn.execute(
                    """
                    SELECT c.*, i.name AS instructor_name
                    FROM wishlists w
                    JOIN courses c ON c.id = w.course_id
                    JOIN instructors i ON i.id = c.instructor_id
                    WHERE w.user_id = ?
                    ORDER BY w.id DESC
                    """,
                    (user["id"],),
                ).fetchall()
                self.send_json(200, {"items": [format_course_row(conn, r, user) for r in rows]})
                return

            if method == "POST" and path == "/api/wishlist/toggle":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                course_id = str(body.get("courseId", "")).strip()
                if not conn.execute("SELECT 1 FROM courses WHERE id = ?", (course_id,)).fetchone():
                    self.send_json(404, {"error": "Course not found."})
                    return
                existing = conn.execute(
                    "SELECT id FROM wishlists WHERE user_id = ? AND course_id = ?",
                    (user["id"], course_id),
                ).fetchone()
                if existing:
                    conn.execute("DELETE FROM wishlists WHERE id = ?", (existing["id"],))
                    saved = False
                else:
                    conn.execute(
                        "INSERT INTO wishlists (user_id, course_id, created_at) VALUES (?, ?, ?)",
                        (user["id"], course_id, now_utc_iso()),
                    )
                    saved = True
                conn.commit()
                cnt = conn.execute(
                    "SELECT COUNT(*) FROM wishlists WHERE user_id = ?", (user["id"],)
                ).fetchone()[0]
                self.send_json(200, {"ok": True, "saved": saved, "count": cnt})
                return

            m = re.fullmatch(r"/api/wishlist/([a-z0-9-]+)", path)
            if method == "DELETE" and m:
                user = self.require_auth(conn, "student")
                if not user:
                    return
                conn.execute(
                    "DELETE FROM wishlists WHERE user_id = ? AND course_id = ?",
                    (user["id"], m.group(1)),
                )
                conn.commit()
                cnt = conn.execute(
                    "SELECT COUNT(*) FROM wishlists WHERE user_id = ?", (user["id"],)
                ).fetchone()[0]
                self.send_json(200, {"ok": True, "saved": False, "count": cnt})
                return

            # ---------- COUPONS & ENROLLMENTS ----------
            if method == "POST" and path == "/api/coupons/validate":
                user = self.current_user(conn)
                code = str(body.get("code", "")).strip()
                course_id = str(body.get("courseId", "")).strip()
                course = fetch_course_row(conn, course_id)
                if not course:
                    self.send_json(404, {"error": "Course not found."})
                    return
                ok, msg, details = validate_coupon_for_course(
                    conn, code, user["id"] if user else None, course
                )
                if not ok:
                    self.send_json(400, {"error": msg})
                    return
                self.send_json(200, {"ok": True, "message": msg, "discount": details})
                return

            if method == "POST" and path == "/api/enroll":
                self._api_enroll(conn, body)
                return

            if method == "GET" and path == "/api/enrollments":
                self._api_list_enrollments(conn)
                return

            # ---------- LEARNING & STREAK ----------
            m = re.fullmatch(r"/api/learn/([a-z0-9-]+)", path)
            if method == "GET" and m:
                self._api_get_learning(conn, m.group(1))
                return

            m = re.fullmatch(r"/api/learn/([a-z0-9-]+)/complete", path)
            if method == "POST" and m:
                self._api_complete_lesson(conn, m.group(1), body)
                return

            if method == "GET" and path == "/api/streak":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                self.send_json(200, {"streak": compute_streak(conn, user["id"])})
                return

            # ---------- QUIZZES ----------
            m = re.fullmatch(r"/api/quiz/([a-z0-9-]+)", path)
            if method == "GET" and m:
                self._api_get_quiz(conn, m.group(1))
                return

            m = re.fullmatch(r"/api/quiz/([a-z0-9-]+)/submit", path)
            if method == "POST" and m:
                self._api_submit_quiz(conn, m.group(1), body)
                return

            # ---------- CERTIFICATES (AUTOMATIC ONLY) ----------
            if method == "GET" and path == "/api/certificates":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                rows = conn.execute(
                    "SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC",
                    (user["id"],),
                ).fetchall()
                self.send_json(
                    200,
                    {
                        "certificates": [
                            {
                                "id": r["id"],
                                "courseId": r["course_id"],
                                "studentName": r["student_name"],
                                "courseTitle": r["course_title"],
                                "instructorName": r["instructor_name"],
                                "quizScore": int(r["quiz_score"]),
                                "issuedAt": r["issued_at"],
                            }
                            for r in rows
                        ]
                    },
                )
                return

            m = re.fullmatch(r"/api/certificates/([A-Za-z0-9-]+)", path)
            if method == "GET" and m:
                user = self.require_auth(conn)
                if not user:
                    return
                row = conn.execute(
                    "SELECT * FROM certificates WHERE id = ?", (m.group(1),)
                ).fetchone()
                if not row:
                    self.send_json(404, {"error": "Certificate not found."})
                    return
                if user["role"] != "admin" and row["user_id"] != user["id"]:
                    self.send_json(403, {"error": "You can only view your own certificate."})
                    return
                self.send_json(
                    200,
                    {
                        "certificate": {
                            "id": row["id"],
                            "courseId": row["course_id"],
                            "studentName": row["student_name"],
                            "courseTitle": row["course_title"],
                            "instructorName": row["instructor_name"],
                            "quizScore": int(row["quiz_score"]),
                            "issuedAt": row["issued_at"],
                        }
                    },
                )
                return

            # ---------- REVIEWS ----------
            if method == "GET" and path == "/api/reviews/mine":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                rows = conn.execute(
                    """
                    SELECT r.*, c.title AS course_title, c.code AS course_code
                    FROM reviews r
                    JOIN courses c ON c.id = r.course_id
                    WHERE r.user_id = ?
                    ORDER BY r.updated_at DESC
                    """,
                    (user["id"],),
                ).fetchall()
                self.send_json(
                    200,
                    {
                        "reviews": [
                            {
                                "id": r["id"],
                                "courseId": r["course_id"],
                                "courseTitle": r["course_title"],
                                "courseCode": r["course_code"],
                                "rating": int(r["rating"]),
                                "comment": r["comment"],
                                "reported": bool(r["reported"]),
                                "createdAt": r["created_at"],
                                "updatedAt": r["updated_at"],
                            }
                            for r in rows
                        ]
                    },
                )
                return

            m = re.fullmatch(r"/api/courses/([a-z0-9-]+)/reviews", path)
            if method == "POST" and m:
                self._api_create_review(conn, m.group(1), body)
                return

            m = re.fullmatch(r"/api/reviews/(\d+)", path)
            if method == "PUT" and m:
                self._api_update_review(conn, int(m.group(1)), body)
                return
            if method == "DELETE" and m:
                self._api_delete_review(conn, int(m.group(1)))
                return

            m = re.fullmatch(r"/api/reviews/(\d+)/report", path)
            if method == "POST" and m:
                user = self.require_auth(conn)
                if not user:
                    return
                rid = int(m.group(1))
                reason = str(body.get("reason", "Flagged by user")).strip()[:240]
                row = conn.execute("SELECT id FROM reviews WHERE id = ?", (rid,)).fetchone()
                if not row:
                    self.send_json(404, {"error": "Review not found."})
                    return
                conn.execute(
                    "UPDATE reviews SET reported = 1, report_reason = ? WHERE id = ?", (reason, rid)
                )
                conn.commit()
                self.send_json(200, {"ok": True, "message": "Review reported for admin review."})
                return

            # ---------- NOTIFICATIONS ----------
            if method == "GET" and path == "/api/notifications":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                rows = conn.execute(
                    "SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 60",
                    (user["id"],),
                ).fetchall()
                unread = sum(1 for r in rows if not r["is_read"])
                self.send_json(
                    200,
                    {
                        "unreadCount": unread,
                        "notifications": [
                            {
                                "id": r["id"],
                                "category": r["category"],
                                "title": r["title"],
                                "message": r["message"],
                                "link": r["link"],
                                "isRead": bool(r["is_read"]),
                                "createdAt": r["created_at"],
                            }
                            for r in rows
                        ],
                    },
                )
                return

            if method == "POST" and path == "/api/notifications/read-all":
                user = self.require_auth(conn, "student")
                if not user:
                    return
                conn.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (user["id"],))
                conn.commit()
                self.send_json(200, {"ok": True, "unreadCount": 0})
                return

            m = re.fullmatch(r"/api/notifications/(\d+)/read", path)
            if method == "POST" and m:
                user = self.require_auth(conn, "student")
                if not user:
                    return
                conn.execute(
                    "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
                    (int(m.group(1)), user["id"]),
                )
                conn.commit()
                unread = conn.execute(
                    "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0",
                    (user["id"],),
                ).fetchone()[0]
                self.send_json(200, {"ok": True, "unreadCount": unread})
                return

            # ---------- AI LEARNING ASSISTANT ----------
            if path.startswith("/api/ai/"):
                self._handle_ai(conn, method, path, body)
                return

            # ---------- ADMIN ROUTES ----------
            if path.startswith("/api/admin/"):
                self._handle_admin(conn, method, path, body)
                return

            self.send_json(404, {"error": f"Endpoint not found: {method} {path}"})
        except sqlite3.IntegrityError as exc:
            conn.rollback()
            self.send_json(409, {"error": f"Data conflict: {exc}"})
        except Exception as exc:  # pragma: no cover
            conn.rollback()
            self.send_json(500, {"error": f"Server error: {exc}"})
        finally:
            conn.close()

    # ===== AUTH HANDLERS =====
    def _api_register(self, conn: sqlite3.Connection, body: dict[str, Any]) -> None:
        full_name = str(body.get("fullName", "")).strip()
        email = str(body.get("email", "")).strip().lower()
        phone = str(body.get("phone", "")).strip()
        password = str(body.get("password", ""))
        remember = bool(body.get("remember", True))

        if len(full_name) < 2:
            self.send_json(400, {"error": "Full name must be at least 2 characters long."})
            return
        if not EMAIL_RE.match(email):
            self.send_json(400, {"error": "Please enter a valid email address."})
            return
        if phone and not PHONE_RE.match(phone):
            self.send_json(400, {"error": "Enter a valid 10-digit Indian mobile number (optional)."})
            return
        if len(password) < 8:
            self.send_json(400, {"error": "Password must be at least 8 characters long."})
            return
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            self.send_json(409, {"error": "An account with this email already exists."})
            return

        salt, pw_hash = hash_password(password)
        now = now_utc_iso()
        cur = conn.execute(
            """
            INSERT INTO users (full_name, email, phone, role, password_salt, password_hash, created_at)
            VALUES (?, ?, ?, 'student', ?, ?, ?)
            """,
            (full_name, email, phone, salt, pw_hash, now),
        )
        user_id = cur.lastrowid
        create_notification(
            conn,
            user_id,
            "reminder",
            "Welcome to LearnSpace!",
            "Explore 11 free courses and 39 premium tracks. Use code WELCOME10 for 10% off eligible paid courses.",
            "./courses.html",
        )
        token, _ = create_session(conn, user_id)
        conn.commit()
        user_obj = {
            "id": user_id,
            "fullName": full_name,
            "email": email,
            "phone": phone,
            "role": "student",
            "createdAt": now,
            "unreadNotifications": 1,
        }
        headers = [self.make_cookie_header(token)] if remember else [
            ("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax")
        ]
        self.send_json(201, {"user": user_obj, "token": token}, headers)

    def _api_login(self, conn: sqlite3.Connection, body: dict[str, Any], expected_role: str) -> None:
        email = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))
        remember = bool(body.get("remember", True))
        if not EMAIL_RE.match(email) or not password:
            self.send_json(400, {"error": "Enter a valid email and password."})
            return
        row = conn.execute(
            "SELECT * FROM users WHERE email = ? AND role = ?", (email, expected_role)
        ).fetchone()
        if not row or not verify_password(password, row["password_salt"], row["password_hash"]):
            self.send_json(401, {"error": "Invalid email or password."})
            return
        token, _ = create_session(conn, row["id"])
        conn.commit()
        unread = 0
        if expected_role == "student":
            unread = conn.execute(
                "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0",
                (row["id"],),
            ).fetchone()[0]
        user_obj = {
            "id": row["id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "phone": row["phone"] or "",
            "role": row["role"],
            "createdAt": row["created_at"],
            "unreadNotifications": unread,
        }
        headers = [self.make_cookie_header(token)] if remember else [
            ("Set-Cookie", f"{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Lax")
        ]
        self.send_json(200, {"user": user_obj, "token": token}, headers)

    def _api_update_profile(self, conn: sqlite3.Connection, body: dict[str, Any]) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        full_name = str(body.get("fullName", "")).strip()
        phone = str(body.get("phone", "")).strip()
        if len(full_name) < 2:
            self.send_json(400, {"error": "Full name must be at least 2 characters long."})
            return
        if phone and not PHONE_RE.match(phone):
            self.send_json(400, {"error": "Enter a valid 10-digit Indian mobile number."})
            return
        conn.execute(
            "UPDATE users SET full_name = ?, phone = ? WHERE id = ?", (full_name, phone, user["id"])
        )
        conn.commit()
        self.send_json(200, {"user": {**user, "fullName": full_name, "phone": phone}})

    # ===== CATALOG HANDLERS =====
    def _api_list_courses(self, conn: sqlite3.Connection, qs: dict[str, list[str]]) -> None:
        user = self.current_user(conn)
        rows = conn.execute(
            """
            SELECT c.*, i.name AS instructor_name
            FROM courses c
            JOIN instructors i ON i.id = c.instructor_id
            ORDER BY c.featured DESC, c.is_new ASC, c.rowid ASC
            """
        ).fetchall()
        items = [format_course_row(conn, r, user) for r in rows]

        q = (qs.get("q", [""])[0] or "").strip().lower()
        cat = (qs.get("category", ["all"])[0] or "all")
        tier = (qs.get("tier", ["all"])[0] or "all")
        level = (qs.get("level", ["all"])[0] or "all")
        featured_only = (qs.get("featured", [""])[0] == "true")

        if featured_only:
            items = [c for c in items if c["featured"]]
        if cat != "all":
            items = [c for c in items if c["category"] == cat]
        if tier in ("free", "paid"):
            items = [c for c in items if c["tier"] == tier]
        if level != "all":
            items = [c for c in items if c["level"] == level]
        if q:
            items = [
                c
                for c in items
                if q
                in f"{c['title']} {c['category']} {c['instructor']} {c['code']} {c['level']} {c['description']}".lower()
            ]
        self.send_json(200, {"courses": items, "total": len(items)})

    def _api_course_detail(self, conn: sqlite3.Connection, course_id: str) -> None:
        user = self.current_user(conn)
        row = fetch_course_row(conn, course_id)
        if not row:
            self.send_json(404, {"error": "Course not found."})
            return
        course = format_course_row(conn, row, user)

        inst_row = conn.execute(
            "SELECT * FROM instructors WHERE id = ?", (row["instructor_id"],)
        ).fetchone()
        instructor = (
            {
                "id": inst_row["id"],
                "name": inst_row["name"],
                "title": inst_row["title"],
                "expertise": inst_row["expertise"],
                "experience": inst_row["experience"],
                "bio": inst_row["bio"],
                "initials": inst_row["initials"],
                "accentTheme": inst_row["accent_theme"],
            }
            if inst_row
            else None
        )

        lessons_rows = conn.execute(
            "SELECT id, position, title, duration_minutes, content_type, summary FROM lessons WHERE course_id = ? ORDER BY position ASC",
            (course_id,),
        ).fetchall()
        lessons = [
            {
                "id": l["id"],
                "position": int(l["position"]),
                "title": l["title"],
                "durationMinutes": int(l["duration_minutes"]),
                "contentType": l["content_type"],
                "summary": l["summary"],
            }
            for l in lessons_rows
        ]

        rev_rows = conn.execute(
            """
            SELECT r.*, u.full_name AS student_name
            FROM reviews r
            JOIN users u ON u.id = r.user_id
            WHERE r.course_id = ?
            ORDER BY r.updated_at DESC
            """,
            (course_id,),
        ).fetchall()
        reviews = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "studentName": r["student_name"],
                "rating": int(r["rating"]),
                "comment": r["comment"],
                "reported": bool(r["reported"]),
                "isOwner": bool(user and user["id"] == r["user_id"]),
                "createdAt": r["created_at"],
                "updatedAt": r["updated_at"],
            }
            for r in rev_rows
        ]

        self.send_json(
            200,
            {
                "course": course,
                "instructor": instructor,
                "lessons": lessons,
                "reviews": reviews,
                "canReview": bool(course["enrollment"] is not None),
            },
        )

    def _api_list_instructors(self, conn: sqlite3.Connection) -> None:
        rows = conn.execute("SELECT * FROM instructors ORDER BY name ASC").fetchall()
        result = []
        for inst in rows:
            cnt = conn.execute(
                "SELECT COUNT(*) FROM courses WHERE instructor_id = ?", (inst["id"],)
            ).fetchone()[0]
            rstat = conn.execute(
                """
                SELECT COUNT(r.id) AS cnt, AVG(r.rating) AS avg_r
                FROM reviews r JOIN courses c ON c.id = r.course_id
                WHERE c.instructor_id = ?
                """,
                (inst["id"],),
            ).fetchone()
            result.append(
                {
                    "id": inst["id"],
                    "name": inst["name"],
                    "title": inst["title"],
                    "expertise": inst["expertise"],
                    "experience": inst["experience"],
                    "bio": inst["bio"],
                    "initials": inst["initials"],
                    "accentTheme": inst["accent_theme"],
                    "courseCount": int(cnt),
                    "reviewCount": int(rstat["cnt"]) if rstat else 0,
                    "avgRating": round(float(rstat["avg_r"]), 1) if rstat and rstat["avg_r"] is not None else None,
                }
            )
        self.send_json(200, {"instructors": result})

    def _api_instructor_detail(self, conn: sqlite3.Connection, inst_id: str) -> None:
        user = self.current_user(conn)
        inst = conn.execute("SELECT * FROM instructors WHERE id = ?", (inst_id,)).fetchone()
        if not inst:
            self.send_json(404, {"error": "Instructor not found."})
            return
        c_rows = conn.execute(
            """
            SELECT c.*, i.name AS instructor_name
            FROM courses c JOIN instructors i ON i.id = c.instructor_id
            WHERE c.instructor_id = ?
            ORDER BY c.title ASC
            """,
            (inst_id,),
        ).fetchall()
        courses = [format_course_row(conn, r, user) for r in c_rows]
        rstat = conn.execute(
            """
            SELECT COUNT(r.id) AS cnt, AVG(r.rating) AS avg_r
            FROM reviews r JOIN courses c ON c.id = r.course_id
            WHERE c.instructor_id = ?
            """,
            (inst_id,),
        ).fetchone()
        self.send_json(
            200,
            {
                "instructor": {
                    "id": inst["id"],
                    "name": inst["name"],
                    "title": inst["title"],
                    "expertise": inst["expertise"],
                    "experience": inst["experience"],
                    "bio": inst["bio"],
                    "initials": inst["initials"],
                    "accentTheme": inst["accent_theme"],
                    "reviewCount": int(rstat["cnt"]) if rstat else 0,
                    "avgRating": round(float(rstat["avg_r"]), 1) if rstat and rstat["avg_r"] is not None else None,
                },
                "courses": courses,
            },
        )

    # ===== ENROLLMENT & DEMO CHECKOUT =====
    def _api_enroll(self, conn: sqlite3.Connection, body: dict[str, Any]) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        course_id = str(body.get("courseId", "")).strip()
        coupon_code = str(body.get("couponCode", "")).strip()
        course = fetch_course_row(conn, course_id)
        if not course:
            self.send_json(404, {"error": "Course not found."})
            return
        existing = conn.execute(
            "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?",
            (user["id"], course_id),
        ).fetchone()
        if existing:
            self.send_json(409, {"error": "You are already enrolled in this course."})
            return

        base_price = int(course["price"]) if course["tier"] == "paid" else 0
        discount_amount = 0
        applied_code = None
        applied_coupon_id = None

        if coupon_code and base_price > 0:
            ok, msg, details = validate_coupon_for_course(conn, coupon_code, user["id"], course)
            if not ok:
                self.send_json(400, {"error": msg})
                return
            discount_amount = int(details["discountAmount"])
            applied_code = details["code"]
            applied_coupon_id = details["couponId"]

        final_price = max(0, base_price - discount_amount)
        now = now_utc_iso()

        conn.execute(
            """
            INSERT INTO enrollments (user_id, course_id, price_paid, discount_amount, coupon_code, enrolled_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user["id"], course_id, final_price, discount_amount, applied_code, now),
        )
        if applied_coupon_id is not None:
            conn.execute(
                """
                INSERT INTO coupon_usages (coupon_id, user_id, course_id, discount_amount, used_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (applied_coupon_id, user["id"], course_id, discount_amount, now),
            )
            conn.execute(
                "UPDATE coupons SET used_count = used_count + 1 WHERE id = ?",
                (applied_coupon_id,),
            )

        price_note = "Free enrollment" if final_price == 0 else f"Demo checkout ₹{final_price:,}"
        if applied_code:
            price_note += f" (saved ₹{discount_amount:,} with {applied_code})"
        create_notification(
            conn,
            user["id"],
            "enrollment",
            f"Enrolled in {course['title']}",
            f"You are now enrolled ({price_note}). Start Lesson 1 to unlock sequential progress.",
            f"./learn.html?course={course_id}",
        )
        conn.commit()
        self.send_json(
            201,
            {
                "ok": True,
                "enrollment": {
                    "courseId": course_id,
                    "basePrice": base_price,
                    "discountAmount": discount_amount,
                    "finalPrice": final_price,
                    "couponCode": applied_code,
                    "enrolledAt": now,
                },
            },
        )

    def _api_list_enrollments(self, conn: sqlite3.Connection) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        rows = conn.execute(
            """
            SELECT c.*, i.name AS instructor_name
            FROM enrollments e
            JOIN courses c ON c.id = e.course_id
            JOIN instructors i ON i.id = c.instructor_id
            WHERE e.user_id = ?
            ORDER BY e.enrolled_at DESC
            """,
            (user["id"],),
        ).fetchall()
        items = [format_course_row(conn, r, user) for r in rows]
        self.send_json(200, {"items": items})

    # ===== LEARNING & SEQUENTIAL UNLOCKING =====
    def _api_get_learning(self, conn: sqlite3.Connection, course_id: str) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        course = fetch_course_row(conn, course_id)
        if not course:
            self.send_json(404, {"error": "Course not found."})
            return
        enrollment = conn.execute(
            "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
            (user["id"], course_id),
        ).fetchone()
        if not enrollment:
            self.send_json(403, {"error": "Please enroll in this course first to access lessons."})
            return

        lesson_rows = conn.execute(
            "SELECT * FROM lessons WHERE course_id = ? ORDER BY position ASC", (course_id,)
        ).fetchall()
        done_rows = conn.execute(
            "SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND course_id = ?",
            (user["id"], course_id),
        ).fetchall()
        done_set = {r["lesson_id"] for r in done_rows}

        lessons = []
        prev_done = True
        continue_lesson_id = None
        for l in lesson_rows:
            completed = l["id"] in done_set
            unlocked = prev_done
            if unlocked and not completed and continue_lesson_id is None:
                continue_lesson_id = l["id"]
            lessons.append(
                {
                    "id": l["id"],
                    "position": int(l["position"]),
                    "title": l["title"],
                    "durationMinutes": int(l["duration_minutes"]),
                    "contentType": l["content_type"],
                    "videoLabel": l["video_label"],
                    "summary": l["summary"],
                    "materialBody": l["material_body"] if unlocked else "",
                    "completed": completed,
                    "unlocked": unlocked,
                }
            )
            prev_done = completed

        if continue_lesson_id is None and lessons:
            continue_lesson_id = enrollment["last_lesson_id"] or lessons[-1]["id"]

        prog = evaluate_course_progress(conn, user["id"], course_id)
        self.send_json(
            200,
            {
                "course": {"id": course["id"], "code": course["code"], "title": course["title"], "instructor": course["instructor_name"]},
                "lessons": lessons,
                "continueLessonId": continue_lesson_id,
                "progress": prog,
                "streak": compute_streak(conn, user["id"]),
            },
        )

    def _api_complete_lesson(self, conn: sqlite3.Connection, course_id: str, body: dict[str, Any]) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        enrollment = conn.execute(
            "SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?",
            (user["id"], course_id),
        ).fetchone()
        if not enrollment:
            self.send_json(403, {"error": "Enroll in this course to mark lessons completed."})
            return
        try:
            lesson_id = int(body.get("lessonId", 0))
        except (TypeError, ValueError):
            self.send_json(400, {"error": "Valid lessonId required."})
            return

        lesson_rows = conn.execute(
            "SELECT id, position, title FROM lessons WHERE course_id = ? ORDER BY position ASC",
            (course_id,),
        ).fetchall()
        target_idx = next((idx for idx, l in enumerate(lesson_rows) if l["id"] == lesson_id), -1)
        if target_idx == -1:
            self.send_json(404, {"error": "Lesson not found in this course."})
            return

        # Enforce sequential prerequisite completion server-side!
        if target_idx > 0:
            prev_id = lesson_rows[target_idx - 1]["id"]
            prev_done = conn.execute(
                "SELECT 1 FROM lesson_progress WHERE user_id = ? AND lesson_id = ?",
                (user["id"], prev_id),
            ).fetchone()
            if not prev_done:
                self.send_json(400, {"error": "Complete the previous lesson first to unlock this lesson."})
                return

        conn.execute(
            """
            INSERT OR IGNORE INTO lesson_progress (user_id, course_id, lesson_id, completed_at)
            VALUES (?, ?, ?, ?)
            """,
            (user["id"], course_id, lesson_id, now_utc_iso()),
        )
        conn.execute(
            "UPDATE enrollments SET last_lesson_id = ? WHERE user_id = ? AND course_id = ?",
            (lesson_id, user["id"], course_id),
        )
        streak = record_streak_activity(conn, user["id"], f"lesson:{course_id}:{lesson_id}")
        cert = maybe_issue_certificate(conn, user["id"], course_id)
        conn.commit()
        prog = evaluate_course_progress(conn, user["id"], course_id)
        self.send_json(
            200,
            {
                "ok": True,
                "progress": prog,
                "streak": streak,
                "certificateIssued": cert["id"] if cert else None,
            },
        )

    # ===== QUIZ SYSTEM =====
    def _api_get_quiz(self, conn: sqlite3.Connection, course_id: str) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        course = fetch_course_row(conn, course_id)
        if not course:
            self.send_json(404, {"error": "Course not found."})
            return
        if not conn.execute(
            "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?", (user["id"], course_id)
        ).fetchone():
            self.send_json(403, {"error": "Enroll in this course to take the quiz."})
            return

        q_rows = conn.execute(
            "SELECT id, position, question, options_json FROM quiz_questions WHERE course_id = ? ORDER BY position ASC",
            (course_id,),
        ).fetchall()
        questions = [
            {
                "id": q["id"],
                "position": int(q["position"]),
                "question": q["question"],
                "options": json.loads(q["options_json"]),
            }
            for q in q_rows
        ]
        attempts_rows = conn.execute(
            "SELECT id, score_pct, correct_count, total_count, passed, attempted_at FROM quiz_attempts WHERE user_id = ? AND course_id = ? ORDER BY id DESC LIMIT 10",
            (user["id"], course_id),
        ).fetchall()
        prog = evaluate_course_progress(conn, user["id"], course_id)
        self.send_json(
            200,
            {
                "course": {"id": course["id"], "code": course["code"], "title": course["title"]},
                "passMark": PASS_MARK,
                "questions": questions,
                "progress": prog,
                "attempts": [
                    {
                        "id": a["id"],
                        "scorePct": int(a["score_pct"]),
                        "correctCount": int(a["correct_count"]),
                        "totalCount": int(a["total_count"]),
                        "passed": bool(a["passed"]),
                        "attemptedAt": a["attempted_at"],
                    }
                    for a in attempts_rows
                ],
            },
        )

    def _api_submit_quiz(self, conn: sqlite3.Connection, course_id: str, body: dict[str, Any]) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        course = fetch_course_row(conn, course_id)
        if not course:
            self.send_json(404, {"error": "Course not found."})
            return
        if not conn.execute(
            "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?", (user["id"], course_id)
        ).fetchone():
            self.send_json(403, {"error": "Enroll in this course to submit the quiz."})
            return

        q_rows = conn.execute(
            "SELECT * FROM quiz_questions WHERE course_id = ? ORDER BY position ASC", (course_id,)
        ).fetchall()
        if not q_rows:
            self.send_json(400, {"error": "No quiz questions available for this course."})
            return

        submitted = body.get("answers", {})
        if not isinstance(submitted, dict):
            self.send_json(400, {"error": "Answers must be an object mapping question IDs to selected option index."})
            return

        correct_count = 0
        breakdown = []
        for q in q_rows:
            options = json.loads(q["options_json"])
            raw_choice = submitted.get(str(q["id"]))
            if raw_choice is None:
                self.send_json(400, {"error": "Please answer every question before submitting."})
                return
            try:
                selected_idx = int(raw_choice)
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid answer selection."})
                return
            is_correct = selected_idx == int(q["correct_index"])
            if is_correct:
                correct_count += 1
            breakdown.append(
                {
                    "questionId": q["id"],
                    "position": int(q["position"]),
                    "question": q["question"],
                    "options": options,
                    "selectedIndex": selected_idx,
                    "correctIndex": int(q["correct_index"]),
                    "isCorrect": is_correct,
                    "explanation": q["explanation"],
                }
            )

        total_count = len(q_rows)
        score_pct = round((correct_count / total_count) * 100)
        passed = score_pct >= PASS_MARK

        conn.execute(
            """
            INSERT INTO quiz_attempts (user_id, course_id, score_pct, correct_count, total_count, passed, answers_json, attempted_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user["id"],
                course_id,
                score_pct,
                correct_count,
                total_count,
                1 if passed else 0,
                json.dumps(submitted),
                now_utc_iso(),
            ),
        )
        streak = record_streak_activity(conn, user["id"], f"quiz:{course_id}")
        create_notification(
            conn,
            user["id"],
            "quiz",
            f"Quiz {'Passed' if passed else 'Needs Retake'}: {course['title']}",
            f"You scored {score_pct}% ({correct_count}/{total_count}). Minimum passing mark is {PASS_MARK}%.",
            f"./quiz.html?course={course_id}",
        )
        cert = maybe_issue_certificate(conn, user["id"], course_id) if passed else None
        conn.commit()
        prog = evaluate_course_progress(conn, user["id"], course_id)
        self.send_json(
            200,
            {
                "ok": True,
                "scorePct": score_pct,
                "correctCount": correct_count,
                "totalCount": total_count,
                "passMark": PASS_MARK,
                "passed": passed,
                "breakdown": breakdown,
                "progress": prog,
                "streak": streak,
                "certificateIssued": cert["id"] if cert else None,
            },
        )

    # ===== REVIEWS =====
    def _api_create_review(self, conn: sqlite3.Connection, course_id: str, body: dict[str, Any]) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        if not conn.execute(
            "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ?", (user["id"], course_id)
        ).fetchone():
            self.send_json(403, {"error": "Only enrolled students can review this course."})
            return
        if conn.execute(
            "SELECT 1 FROM reviews WHERE user_id = ? AND course_id = ?", (user["id"], course_id)
        ).fetchone():
            self.send_json(409, {"error": "You already reviewed this course. Edit your existing review instead."})
            return
        try:
            rating = int(body.get("rating", 0))
        except (TypeError, ValueError):
            rating = 0
        comment = str(body.get("comment", "")).strip()
        if rating < 1 or rating > 5:
            self.send_json(400, {"error": "Rating must be between 1 and 5 stars."})
            return
        if len(comment) < 6:
            self.send_json(400, {"error": "Please write a brief review (at least 6 characters)."})
            return
        now = now_utc_iso()
        cur = conn.execute(
            """
            INSERT INTO reviews (user_id, course_id, rating, comment, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (user["id"], course_id, rating, comment[:1000], now, now),
        )
        conn.commit()
        self.send_json(201, {"ok": True, "id": cur.lastrowid})

    def _api_update_review(self, conn: sqlite3.Connection, review_id: int, body: dict[str, Any]) -> None:
        user = self.require_auth(conn, "student")
        if not user:
            return
        row = conn.execute("SELECT * FROM reviews WHERE id = ?", (review_id,)).fetchone()
        if not row:
            self.send_json(404, {"error": "Review not found."})
            return
        if row["user_id"] != user["id"]:
            self.send_json(403, {"error": "You can only edit your own review."})
            return
        try:
            rating = int(body.get("rating", row["rating"]))
        except (TypeError, ValueError):
            rating = 0
        comment = str(body.get("comment", row["comment"])).strip()
        if rating < 1 or rating > 5:
            self.send_json(400, {"error": "Rating must be between 1 and 5 stars."})
            return
        if len(comment) < 6:
            self.send_json(400, {"error": "Review must be at least 6 characters."})
            return
        conn.execute(
            "UPDATE reviews SET rating = ?, comment = ?, updated_at = ? WHERE id = ?",
            (rating, comment[:1000], now_utc_iso(), review_id),
        )
        conn.commit()
        self.send_json(200, {"ok": True})

    def _api_delete_review(self, conn: sqlite3.Connection, review_id: int) -> None:
        user = self.require_auth(conn)
        if not user:
            return
        row = conn.execute("SELECT * FROM reviews WHERE id = ?", (review_id,)).fetchone()
        if not row:
            self.send_json(404, {"error": "Review not found."})
            return
        if user["role"] != "admin" and row["user_id"] != user["id"]:
            self.send_json(403, {"error": "You can only delete your own review."})
            return
        conn.execute("DELETE FROM reviews WHERE id = ?", (review_id,))
        conn.commit()
        self.send_json(200, {"ok": True})

    # ===== AI LEARNING ASSISTANT HANDLERS =====
    def _handle_ai(self, conn: sqlite3.Connection, method: str, path: str, body: dict[str, Any]) -> None:
        if method == "GET" and path == "/api/ai/status":
            settings = get_ai_settings(conn)
            user = self.current_user(conn)
            usage = (
                get_student_usage_counts(conn, user["id"])
                if user and user["role"] == "student"
                else {"usedToday": 0, "usedLastMinute": 0}
            )
            self.send_json(
                200,
                {
                    "enabled": settings["enabled"],
                    "providerConfigured": is_provider_configured(),
                    "model": settings["model"],
                    "dailyLimit": settings["dailyLimitPerStudent"],
                    "requestsPerMinute": settings["requestsPerMinute"],
                    "usedToday": usage["usedToday"],
                    "remainingToday": max(0, settings["dailyLimitPerStudent"] - usage["usedToday"]),
                },
            )
            return

        user = self.require_auth(conn, "student")
        if not user:
            return

        if method == "GET" and path == "/api/ai/conversations":
            rows = conn.execute(
                """
                SELECT id, title, language, level, course_id, created_at, updated_at
                FROM ai_conversations
                WHERE user_id = ?
                ORDER BY updated_at DESC
                LIMIT 40
                """,
                (user["id"],),
            ).fetchall()
            self.send_json(
                200,
                {
                    "conversations": [
                        {
                            "id": r["id"],
                            "title": r["title"],
                            "language": r["language"],
                            "level": r["level"],
                            "courseId": r["course_id"] or "",
                            "createdAt": r["created_at"],
                            "updatedAt": r["updated_at"],
                        }
                        for r in rows
                    ]
                },
            )
            return

        if method == "POST" and path == "/api/ai/conversations":
            conv = create_conversation(
                conn,
                user["id"],
                title="New Chat",
                language=str(body.get("language", "en")),
                level=str(body.get("level", "beginner")),
                course_id=str(body.get("courseId", "")).strip() or None,
            )
            self.send_json(201, {"conversation": conv})
            return

        if method == "DELETE" and path == "/api/ai/conversations":
            conn.execute("DELETE FROM ai_conversations WHERE user_id = ?", (user["id"],))
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        m = re.fullmatch(r"/api/ai/conversations/(ai_[a-f0-9]+)", path)
        if m:
            cid = m.group(1)
            conv = conn.execute("SELECT * FROM ai_conversations WHERE id = ?", (cid,)).fetchone()
            if not conv:
                self.send_json(404, {"error": "Conversation not found."})
                return
            if conv["user_id"] != user["id"]:
                self.send_json(403, {"error": "You can only access your own conversations."})
                return
            if method == "GET":
                msgs = conn.execute(
                    "SELECT id, role, content, tokens_used, created_at FROM ai_messages WHERE conversation_id = ? ORDER BY id ASC",
                    (cid,),
                ).fetchall()
                self.send_json(
                    200,
                    {
                        "conversation": {
                            "id": conv["id"],
                            "title": conv["title"],
                            "language": conv["language"],
                            "level": conv["level"],
                            "courseId": conv["course_id"] or "",
                            "createdAt": conv["created_at"],
                            "updatedAt": conv["updated_at"],
                        },
                        "messages": [
                            {
                                "id": msg["id"],
                                "role": msg["role"],
                                "content": msg["content"],
                                "tokensUsed": int(msg["tokens_used"]),
                                "createdAt": msg["created_at"],
                            }
                            for msg in msgs
                        ],
                    },
                )
                return
            if method == "DELETE":
                conn.execute("DELETE FROM ai_conversations WHERE id = ? AND user_id = ?", (cid, user["id"]))
                conn.commit()
                self.send_json(200, {"ok": True})
                return

        if method == "POST" and path == "/api/ai/chat":
            settings = get_ai_settings(conn)
            if not settings["enabled"]:
                self.send_json(503, {"error": "LearnSpace AI is currently disabled by the administrator."})
                return

            message = str(body.get("message", "")).strip()
            if not message:
                self.send_json(400, {"error": "Please enter a question or message."})
                return
            if len(message) > 2500:
                self.send_json(400, {"error": "Message is too long (maximum 2,500 characters)."})
                return

            language = str(body.get("language", "en")).strip()
            if language not in ALLOWED_LANGUAGES:
                language = "en"
            level = str(body.get("level", "beginner")).strip()
            if level not in ALLOWED_LEVELS:
                level = "beginner"
            course_id = str(body.get("courseId", "")).strip() or None
            conv_id = str(body.get("conversationId", "")).strip() or None

            # Check rate limits BEFORE hitting provider
            usage = get_student_usage_counts(conn, user["id"])
            if usage["usedLastMinute"] >= settings["requestsPerMinute"]:
                self.send_json(
                    429,
                    {"error": f"Rate limit reached ({settings['requestsPerMinute']} requests/minute). Please wait a moment and try again."},
                )
                return
            if usage["usedToday"] >= settings["dailyLimitPerStudent"]:
                self.send_json(
                    429,
                    {"error": f"Daily AI limit reached ({settings['dailyLimitPerStudent']} messages/24h). Try again tomorrow or ask an admin to raise the limit."},
                )
                return

            # Ensure provider key is configured (NO fake fallback!)
            if not is_provider_configured():
                conn.execute(
                    "INSERT INTO ai_usage_logs (user_id, conversation_id, model, status, tokens_used, error_message, created_at) VALUES (?, ?, ?, 'unconfigured', 0, 'GEMINI_API_KEY missing', ?)",
                    (user["id"], conv_id, settings["model"], now_utc_iso()),
                )
                conn.commit()
                self.send_json(
                    503,
                    {"error": "LearnSpace AI is not configured yet. Please set the GEMINI_API_KEY environment variable on the backend server and restart."},
                )
                return

            # Resolve or create conversation (strict owner check!)
            prev_interaction_id = None
            if conv_id:
                conv_row = conn.execute("SELECT * FROM ai_conversations WHERE id = ?", (conv_id,)).fetchone()
                if not conv_row:
                    self.send_json(404, {"error": "Conversation not found."})
                    return
                if conv_row["user_id"] != user["id"]:
                    self.send_json(403, {"error": "You can only continue your own conversation."})
                    return
                prev_interaction_id = conv_row["last_interaction_id"]
                if not course_id and conv_row["course_id"]:
                    course_id = conv_row["course_id"]
            else:
                auto_title = message[:48] + ("..." if len(message) > 48 else "")
                created = create_conversation(conn, user["id"], auto_title, language, level, course_id)
                conv_id = created["id"]

            system_instruction = build_grounded_system_instruction(conn, user, language, level, course_id)
            now = now_utc_iso()

            try:
                reply_text, new_interaction_id, tokens_used = call_gemini_interactions(
                    model=settings["model"],
                    system_instruction=system_instruction,
                    user_message=message,
                    previous_interaction_id=prev_interaction_id,
                )
            except RuntimeError as exc:
                conn.execute(
                    "INSERT INTO ai_usage_logs (user_id, conversation_id, model, status, tokens_used, error_message, created_at) VALUES (?, ?, ?, 'error', 0, ?, ?)",
                    (user["id"], conv_id, settings["model"], str(exc)[:240], now),
                )
                conn.commit()
                self.send_json(502, {"error": str(exc)})
                return

            # Persist messages & interaction chain
            conn.execute(
                "INSERT INTO ai_messages (conversation_id, user_id, role, content, tokens_used, created_at) VALUES (?, ?, 'user', ?, 0, ?)",
                (conv_id, user["id"], message, now),
            )
            conn.execute(
                "INSERT INTO ai_messages (conversation_id, user_id, role, content, tokens_used, created_at) VALUES (?, ?, 'assistant', ?, ?, ?)",
                (conv_id, user["id"], reply_text, tokens_used, now),
            )
            conn.execute(
                "UPDATE ai_conversations SET last_interaction_id = ?, language = ?, level = ?, updated_at = ? WHERE id = ?",
                (new_interaction_id, language, level, now, conv_id),
            )
            conn.execute(
                "INSERT INTO ai_usage_logs (user_id, conversation_id, model, status, tokens_used, error_message, created_at) VALUES (?, ?, ?, 'ok', ?, '', ?)",
                (user["id"], conv_id, settings["model"], tokens_used, now),
            )
            conn.commit()

            updated_usage = get_student_usage_counts(conn, user["id"])
            self.send_json(
                200,
                {
                    "ok": True,
                    "conversationId": conv_id,
                    "reply": reply_text,
                    "model": settings["model"],
                    "tokensUsed": tokens_used,
                    "remainingToday": max(0, settings["dailyLimitPerStudent"] - updated_usage["usedToday"]),
                },
            )
            return

        self.send_json(404, {"error": f"AI endpoint not found: {method} {path}"})

    # ===== ADMIN ROUTES =====
    def _handle_admin(self, conn: sqlite3.Connection, method: str, path: str, body: dict[str, Any]) -> None:
        admin = self.require_auth(conn, "admin")
        if not admin:
            return

        if method == "GET" and path == "/api/admin/overview":
            avg_prog_rows = conn.execute("SELECT user_id, course_id FROM enrollments").fetchall()
            if avg_prog_rows:
                avg_progress = round(
                    sum(evaluate_course_progress(conn, r["user_id"], r["course_id"])["progressPct"] for r in avg_prog_rows)
                    / len(avg_prog_rows)
                )
            else:
                avg_progress = 0
            self.send_json(
                200,
                {
                    "stats": {
                        "courses": conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0],
                        "lessons": conn.execute("SELECT COUNT(*) FROM lessons").fetchone()[0],
                        "students": conn.execute("SELECT COUNT(*) FROM users WHERE role = 'student'").fetchone()[0],
                        "enrollments": conn.execute("SELECT COUNT(*) FROM enrollments").fetchone()[0],
                        "certificates": conn.execute("SELECT COUNT(*) FROM certificates").fetchone()[0],
                        "coupons": conn.execute("SELECT COUNT(*) FROM coupons WHERE active = 1").fetchone()[0],
                        "reviews": conn.execute("SELECT COUNT(*) FROM reviews").fetchone()[0],
                        "reportedReviews": conn.execute("SELECT COUNT(*) FROM reviews WHERE reported = 1").fetchone()[0],
                        "avgProgress": avg_progress,
                    }
                },
            )
            return

        # Courses CRUD
        if method == "POST" and path == "/api/admin/courses":
            title = str(body.get("title", "")).strip()
            code = str(body.get("code", "")).strip().upper()
            category = str(body.get("category", "")).strip()
            tier = str(body.get("tier", "free")).strip().lower()
            duration = str(body.get("duration", "4 Weeks")).strip()
            level = str(body.get("level", "Beginner")).strip()
            instructor_id = str(body.get("instructorId", "")).strip()
            description = str(body.get("description", "")).strip()
            artwork = str(body.get("artwork", "code")).strip()
            price = int(body.get("price", 0) or 0) if tier == "paid" else 0
            orig_price = int(body.get("originalPrice", price) or price) if tier == "paid" else 0
            if not title or not code or not category or not description or not instructor_id:
                self.send_json(400, {"error": "Title, code, category, instructor, and description are required."})
                return
            if tier not in ("free", "paid"):
                self.send_json(400, {"error": "Tier must be free or paid."})
                return
            if not conn.execute("SELECT 1 FROM instructors WHERE id = ?", (instructor_id,)).fetchone():
                self.send_json(400, {"error": "Selected instructor does not exist."})
                return
            cid = slugify(title)
            if conn.execute("SELECT 1 FROM courses WHERE id = ? OR code = ?", (cid, code)).fetchone():
                self.send_json(409, {"error": "A course with that title or code already exists."})
                return
            conn.execute(
                """
                INSERT INTO courses (id, code, title, category, tier, original_price, price, duration, level, seed_rating, instructor_id, featured, is_new, description, artwork, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, ?, 0, 1, ?, ?, ?)
                """,
                (cid, code, title, category, tier, max(orig_price, price), price, duration, level, instructor_id, description, artwork, now_utc_iso()),
            )
            conn.commit()
            self.send_json(201, {"ok": True, "id": cid})
            return

        m = re.fullmatch(r"/api/admin/courses/([a-z0-9-]+)", path)
        if method == "PUT" and m:
            cid = m.group(1)
            row = conn.execute("SELECT * FROM courses WHERE id = ?", (cid,)).fetchone()
            if not row:
                self.send_json(404, {"error": "Course not found."})
                return
            tier = str(body.get("tier", row["tier"])).lower()
            price = int(body.get("price", row["price"]) or 0) if tier == "paid" else 0
            orig_price = int(body.get("originalPrice", row["original_price"]) or price) if tier == "paid" else 0
            conn.execute(
                """
                UPDATE courses
                SET title = ?, category = ?, tier = ?, price = ?, original_price = ?, duration = ?, level = ?, description = ?, instructor_id = ?
                WHERE id = ?
                """,
                (
                    str(body.get("title", row["title"])).strip(),
                    str(body.get("category", row["category"])).strip(),
                    tier,
                    price,
                    max(orig_price, price),
                    str(body.get("duration", row["duration"])).strip(),
                    str(body.get("level", row["level"])).strip(),
                    str(body.get("description", row["description"])).strip(),
                    str(body.get("instructorId", row["instructor_id"])).strip(),
                    cid,
                ),
            )
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        if method == "DELETE" and m:
            conn.execute("DELETE FROM courses WHERE id = ?", (m.group(1),))
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        # Lessons CRUD
        m = re.fullmatch(r"/api/admin/courses/([a-z0-9-]+)/lessons", path)
        if method == "GET" and m:
            rows = conn.execute(
                "SELECT * FROM lessons WHERE course_id = ? ORDER BY position ASC", (m.group(1),)
            ).fetchall()
            self.send_json(
                200,
                {
                    "lessons": [
                        {
                            "id": l["id"],
                            "courseId": l["course_id"],
                            "position": int(l["position"]),
                            "title": l["title"],
                            "durationMinutes": int(l["duration_minutes"]),
                            "contentType": l["content_type"],
                            "videoLabel": l["video_label"],
                            "summary": l["summary"],
                            "materialBody": l["material_body"],
                        }
                        for l in rows
                    ]
                },
            )
            return

        if method == "POST" and m:
            cid = m.group(1)
            if not conn.execute("SELECT 1 FROM courses WHERE id = ?", (cid,)).fetchone():
                self.send_json(404, {"error": "Course not found."})
                return
            next_pos = (
                conn.execute("SELECT COALESCE(MAX(position), 0) + 1 FROM lessons WHERE course_id = ?", (cid,)).fetchone()[0]
            )
            title = str(body.get("title", "")).strip()
            summary = str(body.get("summary", "")).strip()
            mat = str(body.get("materialBody", "")).strip()
            if not title or not summary or not mat:
                self.send_json(400, {"error": "Lesson title, summary, and learning material are required."})
                return
            cur = conn.execute(
                """
                INSERT INTO lessons (course_id, position, title, duration_minutes, content_type, summary, material_body, video_label)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    cid,
                    next_pos,
                    title,
                    int(body.get("durationMinutes", 20) or 20),
                    str(body.get("contentType", "reading")),
                    summary,
                    mat,
                    str(body.get("videoLabel", "")),
                ),
            )
            conn.commit()
            self.send_json(201, {"ok": True, "id": cur.lastrowid, "position": next_pos})
            return

        m = re.fullmatch(r"/api/admin/lessons/(\d+)", path)
        if method == "DELETE" and m:
            conn.execute("DELETE FROM lessons WHERE id = ?", (int(m.group(1)),))
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        # Students & Enrollment Monitoring (NO password fields!)
        if method == "GET" and path == "/api/admin/students":
            rows = conn.execute(
                "SELECT id, full_name, email, phone, created_at FROM users WHERE role = 'student' ORDER BY id DESC"
            ).fetchall()
            out = []
            for s in rows:
                e_cnt = conn.execute("SELECT COUNT(*) FROM enrollments WHERE user_id = ?", (s["id"],)).fetchone()[0]
                c_cnt = conn.execute("SELECT COUNT(*) FROM certificates WHERE user_id = ?", (s["id"],)).fetchone()[0]
                streak = compute_streak(conn, s["id"])
                out.append(
                    {
                        "id": s["id"],
                        "fullName": s["full_name"],
                        "email": s["email"],
                        "phone": s["phone"] or "—",
                        "createdAt": s["created_at"],
                        "enrolledCount": int(e_cnt),
                        "certificateCount": int(c_cnt),
                        "currentStreak": streak["currentStreak"],
                    }
                )
            self.send_json(200, {"students": out})
            return

        if method == "GET" and path == "/api/admin/enrollments":
            rows = conn.execute(
                """
                SELECT e.*, u.full_name AS student_name, u.email AS student_email, c.title AS course_title, c.code AS course_code
                FROM enrollments e
                JOIN users u ON u.id = e.user_id
                JOIN courses c ON c.id = e.course_id
                ORDER BY e.enrolled_at DESC
                """
            ).fetchall()
            out = []
            for e in rows:
                prog = evaluate_course_progress(conn, e["user_id"], e["course_id"])
                out.append(
                    {
                        "id": e["id"],
                        "studentName": e["student_name"],
                        "studentEmail": e["student_email"],
                        "courseTitle": e["course_title"],
                        "courseCode": e["course_code"],
                        "pricePaid": int(e["price_paid"]),
                        "discountAmount": int(e["discount_amount"]),
                        "couponCode": e["coupon_code"] or "—",
                        "enrolledAt": e["enrolled_at"],
                        **prog,
                    }
                )
            self.send_json(200, {"enrollments": out})
            return

        # Reviews Moderation
        if method == "GET" and path == "/api/admin/reviews":
            rows = conn.execute(
                """
                SELECT r.*, u.full_name AS student_name, c.title AS course_title
                FROM reviews r
                JOIN users u ON u.id = r.user_id
                JOIN courses c ON c.id = r.course_id
                ORDER BY r.reported DESC, r.updated_at DESC
                """
            ).fetchall()
            self.send_json(
                200,
                {
                    "reviews": [
                        {
                            "id": r["id"],
                            "studentName": r["student_name"],
                            "courseTitle": r["course_title"],
                            "rating": int(r["rating"]),
                            "comment": r["comment"],
                            "reported": bool(r["reported"]),
                            "reportReason": r["report_reason"],
                            "updatedAt": r["updated_at"],
                        }
                        for r in rows
                    ]
                },
            )
            return

        m = re.fullmatch(r"/api/admin/reviews/(\d+)/dismiss", path)
        if method == "POST" and m:
            conn.execute("UPDATE reviews SET reported = 0, report_reason = '' WHERE id = ?", (int(m.group(1)),))
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        # Coupons CRUD
        if method == "GET" and path == "/api/admin/coupons":
            rows = conn.execute("SELECT * FROM coupons ORDER BY id DESC").fetchall()
            self.send_json(
                200,
                {
                    "coupons": [
                        {
                            "id": c["id"],
                            "code": c["code"],
                            "discountType": c["discount_type"],
                            "discountValue": int(c["discount_value"]),
                            "minPurchase": int(c["min_purchase"]),
                            "usageLimit": int(c["usage_limit"]),
                            "usedCount": int(c["used_count"]),
                            "expiresAt": c["expires_at"],
                            "active": bool(c["active"]),
                            "description": c["description"],
                        }
                        for c in rows
                    ]
                },
            )
            return

        if method == "POST" and path == "/api/admin/coupons":
            code = str(body.get("code", "")).strip().upper()
            dtype = str(body.get("discountType", "percent"))
            dval = int(body.get("discountValue", 0) or 0)
            minp = int(body.get("minPurchase", 0) or 0)
            limit = int(body.get("usageLimit", 100) or 100)
            exp = str(body.get("expiresAt", "")).strip()
            desc = str(body.get("description", "")).strip()
            if not code or dtype not in ("percent", "fixed") or dval <= 0 or not exp:
                self.send_json(400, {"error": "Code, discount type, positive value, and expiry date are required."})
                return
            if dtype == "percent" and dval > 90:
                self.send_json(400, {"error": "Percentage discount cannot exceed 90%."})
                return
            conn.execute(
                """
                INSERT INTO coupons (code, discount_type, discount_value, min_purchase, usage_limit, used_count, expires_at, active, description, created_at)
                VALUES (?, ?, ?, ?, ?, 0, ?, 1, ?, ?)
                """,
                (code, dtype, dval, max(0, minp), max(1, limit), exp, desc, now_utc_iso()),
            )
            if body.get("notifyStudents"):
                label = f"{dval}% OFF" if dtype == "percent" else f"₹{dval:,} OFF"
                for stu in conn.execute("SELECT id FROM users WHERE role = 'student'").fetchall():
                    create_notification(
                        conn,
                        stu["id"],
                        "coupon",
                        f"New Coupon: {code} ({label})",
                        desc or f"Use code {code} before {exp} on eligible paid courses.",
                        "./courses.html?tier=paid",
                    )
            conn.commit()
            self.send_json(201, {"ok": True})
            return

        m = re.fullmatch(r"/api/admin/coupons/(\d+)", path)
        if method == "PUT" and m:
            cid = int(m.group(1))
            row = conn.execute("SELECT * FROM coupons WHERE id = ?", (cid,)).fetchone()
            if not row:
                self.send_json(404, {"error": "Coupon not found."})
                return
            conn.execute(
                "UPDATE coupons SET active = ?, usage_limit = ?, expires_at = ? WHERE id = ?",
                (
                    1 if body.get("active", row["active"]) else 0,
                    int(body.get("usageLimit", row["usage_limit"])),
                    str(body.get("expiresAt", row["expires_at"])),
                    cid,
                ),
            )
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        # Instructors CRUD
        if method == "POST" and path == "/api/admin/instructors":
            name = str(body.get("name", "")).strip()
            title = str(body.get("title", "")).strip()
            expertise = str(body.get("expertise", "")).strip()
            experience = str(body.get("experience", "")).strip()
            bio = str(body.get("bio", "")).strip()
            if not name or not title or not bio:
                self.send_json(400, {"error": "Name, title, and bio are required."})
                return
            iid = slugify(name)
            parts = [p for p in name.replace("Dr.", "").split() if p]
            initials = "".join(p[0].upper() for p in parts[:2]) or "IN"
            conn.execute(
                """
                INSERT INTO instructors (id, name, title, expertise, experience, bio, initials, accent_theme)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (iid, name, title, expertise, experience, bio, initials, str(body.get("accentTheme", "yellow"))),
            )
            conn.commit()
            self.send_json(201, {"ok": True, "id": iid})
            return

        m = re.fullmatch(r"/api/admin/instructors/([a-z0-9-]+)", path)
        if method == "PUT" and m:
            iid = m.group(1)
            row = conn.execute("SELECT * FROM instructors WHERE id = ?", (iid,)).fetchone()
            if not row:
                self.send_json(404, {"error": "Instructor not found."})
                return
            conn.execute(
                "UPDATE instructors SET name = ?, title = ?, expertise = ?, experience = ?, bio = ? WHERE id = ?",
                (
                    str(body.get("name", row["name"])).strip(),
                    str(body.get("title", row["title"])).strip(),
                    str(body.get("expertise", row["expertise"])).strip(),
                    str(body.get("experience", row["experience"])).strip(),
                    str(body.get("bio", row["bio"])).strip(),
                    iid,
                ),
            )
            conn.commit()
            self.send_json(200, {"ok": True})
            return

        # Announcements -> Notifications broadcast
        if method == "GET" and path == "/api/admin/announcements":
            rows = conn.execute("SELECT * FROM announcements ORDER BY id DESC LIMIT 30").fetchall()
            self.send_json(
                200,
                {
                    "announcements": [
                        {
                            "id": a["id"],
                            "title": a["title"],
                            "message": a["message"],
                            "courseId": a["course_id"] or "",
                            "createdAt": a["created_at"],
                        }
                        for a in rows
                    ]
                },
            )
            return

        if method == "POST" and path == "/api/admin/announcements":
            title = str(body.get("title", "")).strip()
            message = str(body.get("message", "")).strip()
            course_id = str(body.get("courseId", "")).strip() or None
            if not title or not message:
                self.send_json(400, {"error": "Announcement title and message are required."})
                return
            conn.execute(
                "INSERT INTO announcements (title, message, course_id, created_by, created_at) VALUES (?, ?, ?, ?, ?)",
                (title, message, course_id, admin["id"], now_utc_iso()),
            )
            link = f"./course.html?id={course_id}" if course_id else "./courses.html"
            students = conn.execute("SELECT id FROM users WHERE role = 'student'").fetchall()
            for stu in students:
                create_notification(conn, stu["id"], "announcement", title, message, link)
            conn.commit()
            self.send_json(201, {"ok": True, "notifiedStudents": len(students)})
            return

        # AI Configuration & Usage Statistics (Admin Only)
        if method == "GET" and path == "/api/admin/ai/settings":
            self.send_json(
                200,
                {
                    "settings": get_ai_settings(conn),
                    "models": sorted(ALLOWED_MODELS),
                    "providerConfigured": is_provider_configured(),
                },
            )
            return

        if method == "PUT" and path == "/api/admin/ai/settings":
            try:
                updated = update_ai_settings(conn, body)
                self.send_json(200, {"ok": True, "settings": updated})
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            return

        if method == "GET" and path == "/api/admin/ai/stats":
            self.send_json(200, {"stats": get_admin_ai_stats(conn)})
            return

        self.send_json(404, {"error": f"Admin endpoint not found: {method} {path}"})


def main() -> None:
    load_dotenv_file()
    bootstrap()
    cloud_port = os.environ.get("PORT")
    default_host = "0.0.0.0" if cloud_port else "127.0.0.1"
    host = os.environ.get("LEARNSPACE_HOST", default_host)
    port = int(cloud_port or os.environ.get("LEARNSPACE_PORT", "5500"))
    server = ThreadingHTTPServer((host, port), LearnSpaceHandler)
    print(f"LearnSpace server running at http://{host}:{port} (SQLite DB initialized with 50 courses)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
