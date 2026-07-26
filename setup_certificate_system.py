"""
setup_certificate_system.py — creates the new 'lesson_progress' and
'certificates' tables, and adds 'current_language_id' / 'current_level'
columns to 'progress'. Does NOT touch any existing data.

HOW TO USE:
1. Put this file in the backend folder (same place as app.py).
2. Run:  python setup_certificate_system.py
"""

from app import app
from database import db
from sqlalchemy import text

# Import so db.create_all() knows about them
from models.lesson_progress import LessonProgress
from models.certificate import Certificate

with app.app_context():
    try:
        db.create_all()
        print("✓ 'lesson_progress' and 'certificates' tables ensured.")

        db.session.execute(text(
            "ALTER TABLE progress ADD COLUMN IF NOT EXISTS current_language_id INTEGER REFERENCES languages(id);"
        ))
        db.session.execute(text(
            "ALTER TABLE progress ADD COLUMN IF NOT EXISTS current_level VARCHAR(20);"
        ))
        db.session.commit()
        print("✓ progress.current_language_id and progress.current_level ensured.")
        print("\n✅ Certificate system database setup complete.\n")
    except Exception as e:
        db.session.rollback()
        print("\n❌ Something went wrong:")
        print(e)
        print()