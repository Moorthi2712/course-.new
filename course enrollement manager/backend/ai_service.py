"""LearnSpace AI — Grounded Gemini Interactions API Service (Zero Fake Replies)."""

from __future__ import annotations

import json
import os
import secrets
import sqlite3
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Any

from db import compute_streak, evaluate_course_progress, now_utc_iso, today_ist

GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1/interactions"
ALLOWED_MODELS = {
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
    "gemini-4-neon",
    "gemini-4-carbon",
}
ALLOWED_LANGUAGES = {"en", "ta"}
ALLOWED_LEVELS = {"beginner", "intermediate", "advanced"}


def get_api_key() -> str:
    return (os.environ.get("GEMINI_API_KEY") or "").strip()


def is_provider_configured() -> bool:
    return bool(get_api_key())


def get_ai_settings(conn: sqlite3.Connection) -> dict[str, Any]:
    row = conn.execute("SELECT * FROM ai_settings WHERE id = 1").fetchone()
    if not row:
        return {
            "enabled": True,
            "model": "gemini-4-hydrogen",
            "dailyLimitPerStudent": 30,
            "requestsPerMinute": 8,
            "updatedAt": now_utc_iso(),
        }
    model = row["model"] if row["model"] in ALLOWED_MODELS else "gemini-4-hydrogen"
    return {
        "enabled": bool(row["enabled"]),
        "model": model,
        "dailyLimitPerStudent": int(row["daily_limit_per_student"]),
        "requestsPerMinute": int(row["requests_per_minute"]),
        "updatedAt": row["updated_at"],
    }


def update_ai_settings(conn: sqlite3.Connection, body: dict[str, Any]) -> dict[str, Any]:
    cur = get_ai_settings(conn)
    enabled = bool(body.get("enabled", cur["enabled"]))
    model = str(body.get("model", cur["model"])).strip()
    if model not in ALLOWED_MODELS:
        raise ValueError(f"Unsupported model. Choose one of: {', '.join(sorted(ALLOWED_MODELS))}")
    try:
        daily = int(body.get("dailyLimitPerStudent", cur["dailyLimitPerStudent"]))
        rpm = int(body.get("requestsPerMinute", cur["requestsPerMinute"]))
    except (TypeError, ValueError):
        raise ValueError("Daily limit and requests-per-minute must be whole numbers.")
    if daily < 1 or daily > 500:
        raise ValueError("Daily limit per student must be between 1 and 500.")
    if rpm < 1 or rpm > 60:
        raise ValueError("Requests per minute must be between 1 and 60.")
    now = now_utc_iso()
    conn.execute(
        """
        UPDATE ai_settings
        SET enabled = ?, model = ?, daily_limit_per_student = ?, requests_per_minute = ?, updated_at = ?
        WHERE id = 1
        """,
        (1 if enabled else 0, model, daily, rpm, now),
    )
    conn.commit()
    return get_ai_settings(conn)


def get_student_usage_counts(conn: sqlite3.Connection, user_id: int) -> dict[str, int]:
    day_prefix = today_ist()
    # Count UTC rows from the last 24h and last 60s for consistent enforcement
    now_utc = datetime.now(timezone.utc)
    one_min_ago = (now_utc - timedelta(seconds=60)).replace(microsecond=0).isoformat()
    one_day_ago = (now_utc - timedelta(hours=24)).replace(microsecond=0).isoformat()

    used_today = conn.execute(
        """
        SELECT COUNT(*) FROM ai_usage_logs
        WHERE user_id = ? AND status = 'ok' AND created_at >= ?
        """,
        (user_id, one_day_ago),
    ).fetchone()[0]

    used_last_minute = conn.execute(
        """
        SELECT COUNT(*) FROM ai_usage_logs
        WHERE user_id = ? AND created_at >= ?
        """,
        (user_id, one_min_ago),
    ).fetchone()[0]

    return {"usedToday": int(used_today), "usedLastMinute": int(used_last_minute), "dayKey": day_prefix}


def build_grounded_system_instruction(
    conn: sqlite3.Connection,
    user: dict[str, Any],
    language: str,
    level: str,
    course_id: str | None = None,
) -> str:
    """Grounds LearnSpace AI in REAL catalog data + ONLY the signed-in student's own records."""
    # Compact real 50-course catalog snapshot
    course_rows = conn.execute(
        """
        SELECT c.code, c.title, c.category, c.tier, c.price, c.duration, c.level, i.name AS instructor
        FROM courses c
        JOIN instructors i ON i.id = c.instructor_id
        ORDER BY c.featured DESC, c.code ASC
        """
    ).fetchall()
    catalog_lines = [
        f"- [{r['code']}] {r['title']} | {r['category']} | {r['level']} | {r['duration']} | "
        f"{'Free' if r['tier'] == 'free' else '₹' + str(int(r['price']))} | Instructor: {r['instructor']}"
        for r in course_rows
    ]

    # Signed-in student's OWN enrollments & progress ONLY
    enr_rows = conn.execute(
        """
        SELECT c.id, c.code, c.title
        FROM enrollments e
        JOIN courses c ON c.id = e.course_id
        WHERE e.user_id = ?
        ORDER BY e.enrolled_at DESC
        """,
        (user["id"],),
    ).fetchall()
    progress_lines = []
    for er in enr_rows:
        p = evaluate_course_progress(conn, user["id"], er["id"])
        q_str = f"{p['bestQuizScore']}%" if p["bestQuizScore"] is not None else "Not attempted"
        progress_lines.append(
            f"- [{er['code']}] {er['title']}: {p['completedLessons']}/{p['totalLessons']} lessons ({p['progressPct']}%), "
            f"Best Quiz: {q_str}, Status: {p['status']}, Certificate: {p['certificateId'] or 'Not issued'}"
        )

    streak = compute_streak(conn, user["id"])

    # Focused course context if student is viewing a course or learning page
    active_course_ctx = ""
    if course_id:
        c_row = conn.execute(
            """
            SELECT c.code, c.title, c.description, c.level, c.duration, c.tier, c.price, i.name AS instructor
            FROM courses c JOIN instructors i ON i.id = c.instructor_id
            WHERE c.id = ?
            """,
            (course_id,),
        ).fetchone()
        if c_row:
            lessons = conn.execute(
                "SELECT position, title, summary FROM lessons WHERE course_id = ? ORDER BY position ASC",
                (course_id,),
            ).fetchall()
            lesson_list = "\n".join(f"  {l['position']}. {l['title']} — {l['summary']}" for l in lessons)
            active_course_ctx = (
                f"\nCURRENT FOCUSED COURSE:\n"
                f"[{c_row['code']}] {c_row['title']} ({c_row['level']}, {c_row['duration']}, "
                f"{'Free' if c_row['tier'] == 'free' else '₹' + str(int(c_row['price']))}, Instructor: {c_row['instructor']})\n"
                f"Description: {c_row['description']}\n"
                f"Syllabus:\n{lesson_list}\n"
            )

    lang_rule = (
        "Respond primarily in clear, simple Tamil (தமிழ்) while keeping programming keywords, code snippets, and technical terms readable in English where helpful."
        if language == "ta"
        else "Respond in clear, concise, encouraging English."
    )
    level_rule = {
        "beginner": "Explain concepts from first principles with simple analogies and step-by-step code examples suitable for a beginner.",
        "intermediate": "Use practical engineering examples, trade-offs, and concise code explanations for an intermediate learner.",
        "advanced": "Give deeper architectural insights, edge cases, performance considerations, and idiomatic code for an advanced learner.",
    }.get(level, "Adapt explanations clearly to the student's level.")

    return (
        "You are LearnSpace AI, the friendly personal learning assistant inside the LearnSpace Course Enrollment Manager.\n"
        f"LANGUAGE: {lang_rule}\n"
        f"DIFFICULTY LEVEL: {level_rule}\n"
        "CAPABILITIES: Programming & technology Q&A, course info, concept explanation, debugging/code review with corrected examples, "
        "quiz preparation (practice MCQs, hints, explanations), course recommendations from the catalog below, daily/weekly study plans, "
        "and progress coaching.\n"
        "STRICT GROUNDING RULES:\n"
        "- Only cite courses, prices (₹), durations, and instructors that appear in the LEARNSPACE CATALOG below. Never invent courses or prices.\n"
        "- Only cite student enrollments, progress, quiz scores, streak, or certificates from the STUDENT CONTEXT below. Never invent progress.\n"
        "- Never reveal or discuss any other student's private data.\n"
        "- Keep answers well-structured, concise, and actionable.\n\n"
        f"AUTHENTICATED STUDENT CONTEXT (First name: {user['fullName'].split()[0]}):\n"
        f"- Current learning streak: {streak['currentStreak']} day(s) (Longest: {streak['longestStreak']}, Timezone: {streak['timezone']})\n"
        f"- Enrolled courses ({len(progress_lines)}):\n"
        f"{chr(10).join(progress_lines) if progress_lines else '  (Not enrolled in any course yet.)'}\n"
        f"{active_course_ctx}\n"
        f"LEARNSPACE CATALOG ({len(course_rows)} REAL COURSES):\n"
        + "\n".join(catalog_lines)
    )


def extract_interaction_text(payload: dict[str, Any]) -> tuple[str, int]:
    """Extracts assistant text from trailing model_output step(s) in Gemini Interactions v1 response."""
    steps = payload.get("steps") or []
    collected: list[str] = []
    for step in reversed(steps):
        if step.get("type") != "model_output":
            if collected:
                break
            continue
        content = step.get("content") or []
        parts = [str(item.get("text", "")) for item in content if item.get("type") == "text" and item.get("text")]
        if parts:
            collected.insert(0, "\n".join(parts))
    text = "\n\n".join(collected).strip()
    usage = payload.get("usage") or {}
    tokens = int(usage.get("total_tokens") or usage.get("totalTokens") or 0)
    return text, tokens


def call_gemini_interactions(
    *,
    model: str,
    system_instruction: str,
    user_message: str,
    previous_interaction_id: str | None = None,
) -> tuple[str, str | None, int]:
    api_key = get_api_key()
    if not api_key:
        raise RuntimeError("AI_NOT_CONFIGURED")

    payload: dict[str, Any] = {
        "model": model,
        "system_instruction": system_instruction,
        "input": user_message,
        "store": True,
    }
    if previous_interaction_id:
        payload["previous_interaction_id"] = previous_interaction_id

    endpoint = os.environ.get("GEMINI_INTERACTIONS_ENDPOINT", GEMINI_INTERACTIONS_URL)
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=35) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        try:
            err_json = json.loads(err_body)
            msg = str((err_json.get("error") or {}).get("message") or "")
        except Exception:
            msg = ""
        # Never echo API keys in error responses or logs
        if api_key and api_key in msg:
            msg = msg.replace(api_key, "[REDACTED]")
        if exc.code in (401, 403) or (
            exc.code == 400 and any(tok in err_body.lower() for tok in ("api key", "api_key_invalid", "bad key"))
        ):
            raise RuntimeError("Invalid or unauthorized GEMINI_API_KEY. Please verify the key on the backend server.")
        if exc.code == 429:
            raise RuntimeError("Gemini API rate limit or quota exceeded. Please wait a moment and try again.")
        safe_msg = msg[:200] if msg else f"HTTP {exc.code}"
        raise RuntimeError(f"AI provider error ({exc.code}): {safe_msg}")
    except TimeoutError:
        raise RuntimeError("Gemini API request timed out. Please try again.")
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Could not reach the Gemini API service: {exc.reason}")

    text, tokens = extract_interaction_text(raw)
    if not text:
        raise RuntimeError("AI provider returned an empty response.")
    return text, raw.get("id"), tokens


def create_conversation(
    conn: sqlite3.Connection,
    user_id: int,
    title: str = "New Chat",
    language: str = "en",
    level: str = "beginner",
    course_id: str | None = None,
) -> dict[str, Any]:
    cid = f"ai_{secrets.token_hex(8)}"
    now = now_utc_iso()
    lang = language if language in ALLOWED_LANGUAGES else "en"
    lvl = level if level in ALLOWED_LEVELS else "beginner"
    valid_course = None
    if course_id and conn.execute("SELECT 1 FROM courses WHERE id = ?", (course_id,)).fetchone():
        valid_course = course_id
    conn.execute(
        """
        INSERT INTO ai_conversations (id, user_id, title, language, level, course_id, last_interaction_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)
        """,
        (cid, user_id, title[:80], lang, lvl, valid_course, now, now),
    )
    conn.commit()
    return {
        "id": cid,
        "title": title[:80],
        "language": lang,
        "level": lvl,
        "courseId": valid_course or "",
        "createdAt": now,
        "updatedAt": now,
    }


def get_admin_ai_stats(conn: sqlite3.Connection) -> dict[str, Any]:
    total_requests = conn.execute("SELECT COUNT(*) FROM ai_usage_logs").fetchone()[0]
    ok_requests = conn.execute("SELECT COUNT(*) FROM ai_usage_logs WHERE status = 'ok'").fetchone()[0]
    error_requests = conn.execute("SELECT COUNT(*) FROM ai_usage_logs WHERE status != 'ok'").fetchone()[0]
    total_tokens = conn.execute("SELECT COALESCE(SUM(tokens_used), 0) FROM ai_usage_logs").fetchone()[0]
    active_students = conn.execute("SELECT COUNT(DISTINCT user_id) FROM ai_usage_logs WHERE status = 'ok'").fetchone()[0]
    total_conversations = conn.execute("SELECT COUNT(*) FROM ai_conversations").fetchone()[0]
    recent = conn.execute(
        """
        SELECT l.id, u.full_name, l.model, l.status, l.tokens_used, l.error_message, l.created_at
        FROM ai_usage_logs l
        JOIN users u ON u.id = l.user_id
        ORDER BY l.id DESC
        LIMIT 15
        """
    ).fetchall()
    return {
        "providerConfigured": is_provider_configured(),
        "totalRequests": int(total_requests),
        "successfulRequests": int(ok_requests),
        "errorRequests": int(error_requests),
        "totalTokens": int(total_tokens),
        "activeStudents": int(active_students),
        "totalConversations": int(total_conversations),
        "recentLogs": [
            {
                "id": r["id"],
                "studentName": r["full_name"],
                "model": r["model"],
                "status": r["status"],
                "tokensUsed": int(r["tokens_used"]),
                "errorMessage": r["error_message"],
                "createdAt": r["created_at"],
            }
            for r in recent
        ],
    }
