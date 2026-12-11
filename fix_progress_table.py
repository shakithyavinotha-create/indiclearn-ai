"""
fix_progress_table.py — adds any missing columns to the 'progress' table
so registration/login stops failing with UndefinedColumn errors.

HOW TO USE:
1. Put this file in the same folder as app.py (backend folder).
2. Run:  python fix_progress_table.py
"""

from app import app
from database import db
from sqlalchemy import text

# Each tuple: (column_name, SQL type + default)
COLUMNS_TO_ENSURE = [
    ("words_learned",          "INTEGER DEFAULT 0"),
    ("translations_count",     "INTEGER DEFAULT 0"),
    ("pronunciations_count",   "INTEGER DEFAULT 0"),
    ("ai_questions",           "INTEGER DEFAULT 0"),
    ("certificates_count",     "INTEGER DEFAULT 0"),
    ("languages_explored",     "TEXT DEFAULT '[]'"),
    ("vocab_history",          "TEXT DEFAULT '[]'"),
    ("last_ai_question_at",    "TIMESTAMP NULL"),
    ("session_started_at",     "TIMESTAMP NULL"),
    ("total_learning_seconds", "INTEGER DEFAULT 0"),
]

with app.app_context():
    try:
        for col_name, col_def in COLUMNS_TO_ENSURE:
            sql = f'ALTER TABLE progress ADD COLUMN IF NOT EXISTS {col_name} {col_def};'
            db.session.execute(text(sql))
            print(f"  ✓ ensured column: {col_name}")
        db.session.commit()
        print("\n✅ Done — all missing columns have been added to 'progress' table.")
        print("   Try registering / logging in again.\n")
    except Exception as e:
        db.session.rollback()
        print("\n❌ Something went wrong:")
        print(e)
        print()