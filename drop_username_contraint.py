"""
drop_username_constraint.py — removes the old 'users_username_key' unique
constraint from the PostgreSQL 'users' table so usernames can repeat.

HOW TO USE:
1. Put this file in the same folder as app.py (backend folder).
2. Run:  python drop_username_constraint.py
"""

from app import app
from database import db
from sqlalchemy import text

with app.app_context():
    try:
        db.session.execute(text('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_username_key;'))
        db.session.commit()
        print("\n✅ Done — the 'users_username_key' unique constraint has been removed.")
        print("   Usernames can now repeat. Try registering again.\n")
    except Exception as e:
        db.session.rollback()
        print("\n❌ Something went wrong:")
        print(e)
        print()