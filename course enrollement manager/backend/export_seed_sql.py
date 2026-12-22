"""Export existing SQLite catalog (50 courses, 42 instructors, 200 lessons, 250 quiz Qs, coupons) to Supabase/PostgreSQL SQL seed file."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "backend" / "learnspace.db"
OUT_PATH = ROOT / "supabase" / "seed_50_courses.sql"


def sql_str(value: str | None) -> str:
    if value is None:
        return "NULL"
    return "'" + str(value).replace("'", "''") + "'"


def main() -> None:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    lines = [
        "-- LearnSpace PostgreSQL / Supabase Seed Export",
        "-- Generated idempotently from live SQLite learnspace.db (zero user passwords exported).",
        "BEGIN;",
        "",
    ]

    # Categories
    cats = sorted({r["category"] for r in conn.execute("SELECT DISTINCT category FROM courses").fetchall()})
    for cat in cats:
        cid = cat.lower().replace("&", "and").replace(" ", "-")
        lines.append(f"INSERT INTO public.categories (id, name) VALUES ({sql_str(cid)}, {sql_str(cat)}) ON CONFLICT (id) DO NOTHING;")
    lines.append("")

    # Instructors
    for r in conn.execute("SELECT * FROM instructors ORDER BY id").fetchall():
        lines.append(
            "INSERT INTO public.instructors (id, name, title, expertise, experience, bio, initials, accent_theme) VALUES ("
            f"{sql_str(r['id'])}, {sql_str(r['name'])}, {sql_str(r['title'])}, {sql_str(r['expertise'])}, "
            f"{sql_str(r['experience'])}, {sql_str(r['bio'])}, {sql_str(r['initials'])}, {sql_str(r['accent_theme'])}"
            ") ON CONFLICT (id) DO NOTHING;"
        )
    lines.append("")

    # Courses
    for r in conn.execute("SELECT * FROM courses ORDER BY rowid").fetchall():
        lines.append(
            "INSERT INTO public.courses (id, code, title, category, tier, original_price, price, duration, level, seed_rating, instructor_id, featured, is_new, description, artwork) VALUES ("
            f"{sql_str(r['id'])}, {sql_str(r['code'])}, {sql_str(r['title'])}, {sql_str(r['category'])}, {sql_str(r['tier'])}, "
            f"{int(r['original_price'])}, {int(r['price'])}, {sql_str(r['duration'])}, {sql_str(r['level'])}, {float(r['seed_rating'])}, "
            f"{sql_str(r['instructor_id'])}, {'TRUE' if r['featured'] else 'FALSE'}, {'TRUE' if r['is_new'] else 'FALSE'}, "
            f"{sql_str(r['description'])}, {sql_str(r['artwork'])}"
            ") ON CONFLICT (id) DO NOTHING;"
        )
    lines.append("")

    # Lessons
    for r in conn.execute("SELECT * FROM lessons ORDER BY course_id, position").fetchall():
        lines.append(
            "INSERT INTO public.lessons (course_id, position, title, duration_minutes, content_type, summary, material_body, video_label) VALUES ("
            f"{sql_str(r['course_id'])}, {int(r['position'])}, {sql_str(r['title'])}, {int(r['duration_minutes'])}, "
            f"{sql_str(r['content_type'])}, {sql_str(r['summary'])}, {sql_str(r['material_body'])}, {sql_str(r['video_label'])}"
            ") ON CONFLICT (course_id, position) DO NOTHING;"
        )
    lines.append("")

    # Quiz Questions
    for r in conn.execute("SELECT * FROM quiz_questions ORDER BY course_id, position").fetchall():
        opts = json.dumps(json.loads(r["options_json"]), ensure_ascii=False)
        lines.append(
            "INSERT INTO public.quiz_questions (course_id, position, question, options_json, correct_index, explanation) VALUES ("
            f"{sql_str(r['course_id'])}, {int(r['position'])}, {sql_str(r['question'])}, {sql_str(opts)}::jsonb, "
            f"{int(r['correct_index'])}, {sql_str(r['explanation'])}"
            ") ON CONFLICT (course_id, position) DO NOTHING;"
        )
    lines.append("")

    # Coupons
    for r in conn.execute("SELECT * FROM coupons ORDER BY id").fetchall():
        lines.append(
            "INSERT INTO public.coupons (code, discount_type, discount_value, min_purchase, usage_limit, used_count, expires_at, active, description) VALUES ("
            f"{sql_str(r['code'])}, {sql_str(r['discount_type'])}, {int(r['discount_value'])}, {int(r['min_purchase'])}, "
            f"{int(r['usage_limit'])}, {int(r['used_count'])}, {sql_str(r['expires_at'])}, {'TRUE' if r['active'] else 'FALSE'}, {sql_str(r['description'])}"
            ") ON CONFLICT (code) DO NOTHING;"
        )

    lines.append("")
    lines.append("COMMIT;")
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    conn.close()
    print(f"Exported {len(lines)} SQL lines to {OUT_PATH}")


if __name__ == "__main__":
    main()
