"""LearnSpace — Idempotent Database Seeder.

Reads all 50 courses directly from frontend/js/data.js so the exact existing
50-course catalogue and ₹ pricing remain 100% unchanged and synchronized.
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
from pathlib import Path

from db import hash_password, now_utc_iso

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "frontend" / "js" / "data.js"


def slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def parse_courses_from_data_js() -> list[dict]:
    text = DATA_JS.read_text(encoding="utf-8")
    blocks = re.findall(r"\{[^{}]*id:\s*'[^']+'[^{}]*\}", text, flags=re.S)
    courses: list[dict] = []

    def s_field(block: str, name: str, default: str = "") -> str:
        m = re.search(rf"{name}:\s*'((?:\\'|[^'])*)'", block)
        return m.group(1).replace("\\'", "'") if m else default

    def i_field(block: str, name: str, default: int = 0) -> int:
        m = re.search(rf"{name}:\s*(\d+)", block)
        return int(m.group(1)) if m else default

    def b_field(block: str, name: str) -> bool:
        return bool(re.search(rf"{name}:\s*true", block))

    for b in blocks:
        courses.append(
            {
                "id": s_field(b, "id"),
                "code": s_field(b, "code"),
                "title": s_field(b, "title"),
                "category": s_field(b, "category"),
                "tier": s_field(b, "tier"),
                "original_price": i_field(b, "originalPrice"),
                "price": i_field(b, "price"),
                "duration": s_field(b, "duration"),
                "level": s_field(b, "level"),
                "seed_rating": float(s_field(b, "rating", "4.8")),
                "instructor": s_field(b, "instructor"),
                "featured": 1 if b_field(b, "featured") else 0,
                "is_new": 1 if b_field(b, "isNew") else 0,
                "description": s_field(b, "description"),
                "artwork": s_field(b, "artwork", "web"),
            }
        )
    return courses


def make_lessons_for_course(course: dict) -> list[dict]:
    title = course["title"]
    cat = course["category"]
    level = course["level"]
    return [
        {
            "position": 1,
            "title": f"Course Orientation & {title} Foundations",
            "duration_minutes": 18,
            "content_type": "video",
            "video_label": f"Module 01 · {course['code']} Walkthrough (18m)",
            "summary": f"Get oriented with the {title} roadmap, setup checklist, and core mental models.",
            "material_body": (
                f"Welcome to {title} ({level}). In this opening lesson you will review the key outcomes "
                f"for {cat}, set up your local workspace, and understand how each module builds sequentially.\n\n"
                "Key Takeaways:\n"
                "• Define clear real-world goals for the track.\n"
                "• Organize your notes and practice repository.\n"
                "• Review the 70% passing benchmark for the final quiz."
            ),
        },
        {
            "position": 2,
            "title": f"Core Concepts & Architecture of {title}",
            "duration_minutes": 26,
            "content_type": "reading",
            "video_label": "",
            "summary": f"Break down the essential building blocks, patterns, and terminology used in {title}.",
            "material_body": (
                f"Now that your setup is ready, explore the foundational concepts that power {title}.\n\n"
                "Structured Study Guide:\n"
                "1. Core primitives and naming conventions.\n"
                "2. Separation of concerns and clean modular structure.\n"
                "3. Common beginner pitfalls and how to prevent them early.\n\n"
                "Practice Prompt: Write a short summary of three concepts from this lesson in your own words before moving on."
            ),
        },
        {
            "position": 3,
            "title": f"Hands-On Implementation Workshop",
            "duration_minutes": 34,
            "content_type": "video",
            "video_label": f"Module 03 · Guided Build Lab (34m)",
            "summary": f"Apply {title} concepts in a guided step-by-step mini project with best practices.",
            "material_body": (
                f"Follow along to construct a realistic {title} solution from scratch.\n\n"
                "Workshop Milestones:\n"
                "• Scaffold clean, readable source files.\n"
                "• Implement input validation and predictable error handling.\n"
                "• Verify edge cases with targeted manual and automated checks."
            ),
        },
        {
            "position": 4,
            "title": f"Production Best Practices & Final Review",
            "duration_minutes": 22,
            "content_type": "reading",
            "video_label": "",
            "summary": f"Consolidate everything you learned in {title} and prepare for the final graded quiz.",
            "material_body": (
                f"Before taking the final quiz for {title}, review these production-ready habits:\n\n"
                "• Prioritize maintainability, security hygiene, and clear documentation.\n"
                "• Measure performance before optimizing prematurely.\n"
                "• Complete all lessons, then score 70% or higher on the final quiz to unlock your automatic certificate."
            ),
        },
    ]


def make_quiz_for_course(course: dict) -> list[dict]:
    title = course["title"]
    cat = course["category"]
    level = course["level"]
    return [
        {
            "position": 1,
            "question": f"What is the primary focus of the {title} course?",
            "options": [
                f"Structured mastery of {title} within {cat}",
                "Unstructured random trivia without projects",
                "Replacing software engineering fundamentals with guesswork",
                "Skipping validation and testing completely",
            ],
            "correct_index": 0,
            "explanation": f"{title} teaches structured, practical skills under {cat}.",
        },
        {
            "position": 2,
            "question": "Which practice best prevents early defects during hands-on implementation?",
            "options": [
                "Hardcoding credentials directly inside source files",
                "Ignoring error messages until deployment",
                "Adding input validation and testing edge cases early",
                "Deleting documentation and version history",
            ],
            "correct_index": 2,
            "explanation": "Validating inputs and checking edge cases early catches defects before they spread.",
        },
        {
            "position": 3,
            "question": f"How is the {level}-level {title} curriculum structured on LearnSpace?",
            "options": [
                "All lessons are skipped straight to a certificate",
                "Sequential lessons that unlock step by step after completion",
                "Randomly shuffled modules with no tracking",
                "Manual admin approval for each lesson",
            ],
            "correct_index": 1,
            "explanation": "LearnSpace unlocks each required lesson sequentially after completing the previous lesson.",
        },
        {
            "position": 4,
            "question": "When choosing an architecture or workflow, what should you prioritize first?",
            "options": [
                "Maximum complexity with zero justification",
                "Copying unreviewed code without understanding it",
                "Clarity, maintainability, and secure defaults",
                "Disabling all warnings and checks",
            ],
            "correct_index": 2,
            "explanation": "Clear, maintainable, secure defaults keep systems reliable over time.",
        },
        {
            "position": 5,
            "question": "What is required to earn your automatic certificate on LearnSpace?",
            "options": [
                "Wait for manual admin review only",
                "Only register an account without studying",
                "Complete all required lessons and pass the final quiz with at least 70%",
                "Leave a 5-star review before taking the quiz",
            ],
            "correct_index": 2,
            "explanation": "Certificates are generated automatically once all required lessons are completed and the quiz score is ≥ 70%.",
        },
    ]


def seed_database(conn: sqlite3.Connection) -> None:
    now = now_utc_iso()

    # 1. Seed Admin account (idempotent)
    admin_email = "admin@learnspace.edu"
    admin_exists = conn.execute("SELECT 1 FROM users WHERE email = ?", (admin_email,)).fetchone()
    if not admin_exists:
        admin_pw = os.environ.get("LEARNSPACE_ADMIN_PASSWORD", "Admin@LearnSpace2026")
        salt, pw_hash = hash_password(admin_pw)
        conn.execute(
            """
            INSERT INTO users (full_name, email, phone, role, password_salt, password_hash, created_at)
            VALUES (?, ?, ?, 'admin', ?, ?, ?)
            """,
            ("LearnSpace Admin", admin_email, "", salt, pw_hash, now),
        )

    # 2. Seed Courses & Instructors from frontend/js/data.js
    courses = parse_courses_from_data_js()
    instructor_themes = ["yellow", "dark", "paper"]
    seen_instructors: dict[str, str] = {}

    for idx, c in enumerate(courses):
        inst_name = c["instructor"]
        inst_id = slugify(inst_name)
        if inst_id not in seen_instructors:
            parts = [p for p in inst_name.replace("Dr.", "").split() if p]
            initials = "".join(p[0].upper() for p in parts[:2]) or "IN"
            theme = instructor_themes[len(seen_instructors) % len(instructor_themes)]
            conn.execute(
                """
                INSERT OR IGNORE INTO instructors (id, name, title, expertise, experience, bio, initials, accent_theme)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    inst_id,
                    inst_name,
                    f"Senior {c['category']} Educator",
                    f"{c['category']} · Curriculum Design · Hands-On Labs",
                    f"{8 + (len(seen_instructors) % 7)}+ Years Experience",
                    (
                        f"{inst_name} is a dedicated educator and practitioner specializing in {c['category']}. "
                        "Focused on clear explanations, sequential skill-building, and practical projects that prepare "
                        "learners for real-world engineering challenges."
                    ),
                    initials,
                    theme,
                ),
            )
            seen_instructors[inst_id] = inst_name

        conn.execute(
            """
            INSERT OR IGNORE INTO courses (
                id, code, title, category, tier, original_price, price, duration, level,
                seed_rating, instructor_id, featured, is_new, description, artwork, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                c["id"],
                c["code"],
                c["title"],
                c["category"],
                c["tier"],
                c["original_price"],
                c["price"],
                c["duration"],
                c["level"],
                c["seed_rating"],
                inst_id,
                c["featured"],
                c["is_new"],
                c["description"],
                c["artwork"],
                now,
            ),
        )

        # Ensure every course has lessons
        lesson_count = conn.execute(
            "SELECT COUNT(*) FROM lessons WHERE course_id = ?", (c["id"],)
        ).fetchone()[0]
        if lesson_count == 0:
            for lesson in make_lessons_for_course(c):
                conn.execute(
                    """
                    INSERT INTO lessons (course_id, position, title, duration_minutes, content_type, summary, material_body, video_label)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        c["id"],
                        lesson["position"],
                        lesson["title"],
                        lesson["duration_minutes"],
                        lesson["content_type"],
                        lesson["summary"],
                        lesson["material_body"],
                        lesson["video_label"],
                    ),
                )

        # Ensure every course has quiz questions
        q_count = conn.execute(
            "SELECT COUNT(*) FROM quiz_questions WHERE course_id = ?", (c["id"],)
        ).fetchone()[0]
        if q_count == 0:
            for q in make_quiz_for_course(c):
                conn.execute(
                    """
                    INSERT INTO quiz_questions (course_id, position, question, options_json, correct_index, explanation)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        c["id"],
                        q["position"],
                        q["question"],
                        json.dumps(q["options"]),
                        q["correct_index"],
                        q["explanation"],
                    ),
                )

    # 3. Seed Starter Coupons (idempotent)
    starter_coupons = [
        (
            "WELCOME10",
            "percent",
            10,
            4999,
            100,
            "2027-12-31",
            1,
            "10% off any paid course worth ₹4,999 or more.",
        ),
        (
            "SAVE1500",
            "fixed",
            1500,
            8000,
            50,
            "2027-12-31",
            1,
            "Flat ₹1,500 off courses priced ₹8,000 and above.",
        ),
        (
            "EXPIRED20",
            "percent",
            20,
            4999,
            10,
            "2025-01-01",
            1,
            "Sample expired coupon for expiry validation testing.",
        ),
    ]
    for code, dtype, dval, minp, limit, exp, active, desc in starter_coupons:
        conn.execute(
            """
            INSERT OR IGNORE INTO coupons (code, discount_type, discount_value, min_purchase, usage_limit, used_count, expires_at, active, description, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
            """,
            (code, dtype, dval, minp, limit, exp, active, desc, now),
        )

    conn.commit()
