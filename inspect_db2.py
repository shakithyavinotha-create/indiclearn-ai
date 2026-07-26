"""
inspect_db2.py — connects directly to the database (bypassing app.py's
init_db/create_all) so we can safely see what tables & columns already
exist, even while create_all() is crashing.

HOW TO USE:
1. Put this file in the backend folder.
2. Run:  python inspect_db2.py
"""

from config import Config
from sqlalchemy import create_engine, inspect

engine = create_engine(Config.SQLALCHEMY_DATABASE_URI)
inspector = inspect(engine)

tables = inspector.get_table_names()
print("\n=== Tables currently in the database ===")
for t in sorted(tables):
    print(f"\n📋 {t}")
    try:
        pks = inspector.get_pk_constraint(t)
        print(f"    primary key: {pks}")
    except Exception as e:
        print(f"    (could not read PK: {e})")
    for col in inspector.get_columns(t):
        print(f"    - {col['name']} ({col['type']})")
print("\n==========================================\n")