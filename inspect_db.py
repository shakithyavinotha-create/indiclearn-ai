"""
inspect_db.py — lists every table in the database and its columns,
so we can see the REAL current schema before creating new tables.

HOW TO USE:
1. Put this file in the backend folder.
2. Run:  python inspect_db.py
"""

from app import app
from database import db
from sqlalchemy import text, inspect

with app.app_context():
    inspector = inspect(db.engine)
    tables = inspector.get_table_names()
    print("\n=== Tables in database ===")
    for t in sorted(tables):
        print(f"\n📋 {t}")
        for col in inspector.get_columns(t):
            print(f"    - {col['name']} ({col['type']})")
    print("\n===========================\n")