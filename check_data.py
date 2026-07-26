"""
check_data.py — shows how many rows exist in each table, and a sample
row if any, so we know whether languages/lessons/quizzes/words have
real content or are empty.

HOW TO USE:
1. Put this file in the backend folder.
2. Run:  python check_data.py
"""

from config import Config
from sqlalchemy import create_engine, text

engine = create_engine(Config.SQLALCHEMY_DATABASE_URI)

TABLES = ['languages', 'lessons', 'quizzes', 'words', 'users', 'progress']

with engine.connect() as conn:
    print("\n=== Row counts ===")
    for t in TABLES:
        try:
            count = conn.execute(text(f'SELECT COUNT(*) FROM {t}')).scalar()
            print(f"  {t}: {count} rows")
        except Exception as e:
            print(f"  {t}: ERROR ({e})")

    print("\n=== Sample rows (first 2 from each) ===")
    for t in TABLES:
        try:
            rows = conn.execute(text(f'SELECT * FROM {t} LIMIT 2')).fetchall()
            print(f"\n--- {t} ---")
            if not rows:
                print("  (empty)")
            for r in rows:
                print(f"  {dict(r._mapping)}")
        except Exception as e:
            print(f"  {t}: ERROR ({e})")
    print()
    