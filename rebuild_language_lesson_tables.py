"""
rebuild_language_lesson_tables.py

The 'languages', 'lessons', 'quizzes', 'words' tables in the database were
created with an OLD, different schema than the current Python models
(models/language.py, models/lesson.py, models/quiz.py, models/word.py).

'lessons', 'quizzes', 'words' are completely EMPTY (0 rows) — safe to drop
and recreate to match the models exactly.

'languages' has 22 rows of real data, but in the old schema. This script
drops it too and reseeds it with the SAME 22 languages, now with the full
field set the model expects (code, emoji, color, difficulty, region,
speakers) — using the same data already used on the frontend.

'users' and 'progress' are NOT touched — your accounts and progress stay
exactly as they are.

HOW TO USE:
1. Put this file in the backend folder.
2. Run:  python rebuild_language_lesson_tables.py
"""

from config import Config
from sqlalchemy import create_engine, text

engine = create_engine(Config.SQLALCHEMY_DATABASE_URI)

LANGUAGES = [
    dict(name='Tamil',     code='ta',  native='தமிழ்',   region='Tamil Nadu',        speakers='80 Million',  difficulty='Intermediate', color='#9C27B0', emoji='☀️'),
    dict(name='Hindi',     code='hi',  native='हिन्दी',    region='North India',       speakers='600 Million', difficulty='Beginner',     color='#FF6B35', emoji='🔶'),
    dict(name='Telugu',    code='te',  native='తెలుగు',    region='Andhra Pradesh',    speakers='82 Million',  difficulty='Intermediate', color='#2196F3', emoji='💎'),
    dict(name='Kannada',   code='kn',  native='ಕನ್ನಡ',    region='Karnataka',         speakers='43 Million',  difficulty='Intermediate', color='#F44336', emoji='🌺'),
    dict(name='Malayalam', code='ml',  native='മലയാളം',   region='Kerala',            speakers='38 Million',  difficulty='Challenging',  color='#009688', emoji='🌴'),
    dict(name='Bengali',   code='bn',  native='বাংলা',     region='West Bengal',       speakers='230 Million', difficulty='Intermediate', color='#4CAF50', emoji='🌸'),
    dict(name='Marathi',   code='mr',  native='मराठी',     region='Maharashtra',       speakers='83 Million',  difficulty='Beginner',     color='#FF9800', emoji='⚔️'),
    dict(name='Gujarati',  code='gu',  native='ગુજરાતી',   region='Gujarat',           speakers='56 Million',  difficulty='Intermediate', color='#00BCD4', emoji='🪔'),
    dict(name='Punjabi',   code='pa',  native='ਪੰਜਾਬੀ',   region='Punjab',            speakers='33 Million',  difficulty='Beginner',     color='#FF5722', emoji='🌾'),
    dict(name='Urdu',      code='ur',  native='اردو',      region='UP, Hyderabad',     speakers='51 Million',  difficulty='Beginner',     color='#3F51B5', emoji='🌙'),
    dict(name='Sanskrit',  code='sa',  native='संस्कृत',   region='Pan India',         speakers='24K+',        difficulty='Expert',       color='#FFC107', emoji='🕉️'),
    dict(name='Nepali',    code='ne',  native='नेपाली',    region='Sikkim, Darjeeling',speakers='16 Million',  difficulty='Beginner',     color='#43A047', emoji='🗻'),
    dict(name='Odia',      code='or',  native='ଓଡ଼ିଆ',    region='Odisha',            speakers='37 Million',  difficulty='Intermediate', color='#8BC34A', emoji='🎭'),
    dict(name='Assamese',  code='as',  native='অসমীয়া',   region='Assam',             speakers='23 Million',  difficulty='Intermediate', color='#607D8B', emoji='🦚'),
    dict(name='Konkani',   code='kok', native='कोंकणी',   region='Goa',               speakers='7.4 Million', difficulty='Intermediate', color='#00897B', emoji='🏖️'),
    dict(name='Manipuri',  code='mni', native='মৈতৈ',     region='Manipur',           speakers='1.8 Million', difficulty='Expert',       color='#AB47BC', emoji='💃'),
    dict(name='Kashmiri',  code='ks',  native='كٲشُر',    region='Jammu & Kashmir',   speakers='7 Million',   difficulty='Challenging',  color='#E91E63', emoji='❄️'),
    dict(name='Sindhi',    code='sd',  native='سنڌي',     region='Sindh, Gujarat',    speakers='32 Million',  difficulty='Intermediate', color='#FF6F00', emoji='🌅'),
    dict(name='Maithili',  code='mai', native='मैथिली',   region='Bihar, Nepal',      speakers='13.6 Million',difficulty='Beginner',     color='#795548', emoji='🌻'),
    dict(name='Dogri',     code='doi', native='डोगरी',    region='Jammu',             speakers='2.6 Million', difficulty='Intermediate', color='#EF6C00', emoji='🎵'),
    dict(name='Santali',   code='sat', native='ᱥᱟᱱᱛᱟᱲᱤ', region='Jharkhand',        speakers='7.6 Million', difficulty='Expert',       color='#26A69A', emoji='🍃'),
    dict(name='Bodo',      code='brx', native='बड़ो',    region='Assam (BTAD)',      speakers='1.4 Million', difficulty='Expert',       color='#5C6BC0', emoji='🦋'),
]

with engine.begin() as conn:
    print("Dropping old-schema tables (lessons, quizzes, words, languages)...")
    conn.execute(text('DROP TABLE IF EXISTS quizzes CASCADE;'))
    conn.execute(text('DROP TABLE IF EXISTS words CASCADE;'))
    conn.execute(text('DROP TABLE IF EXISTS lessons CASCADE;'))
    conn.execute(text('DROP TABLE IF EXISTS languages CASCADE;'))
    print("✓ Old tables dropped (users and progress were NOT touched).\n")

print("Now run:  python setup_certificate_system.py")
print("(that script imports app.py, which will recreate languages/lessons/")
print(" quizzes/words/lesson_progress/certificates with the CORRECT schema)\n")

# Reseed languages after tables are recreated — done in a separate step
# below using the SQLAlchemy models, so IDs/columns match exactly.
from app import app
from database import db
from models.language import Language

with app.app_context():
    db.create_all()  # recreates languages/lessons/quizzes/words/lesson_progress/certificates
    if Language.query.count() == 0:
        for lang in LANGUAGES:
            db.session.add(Language(**lang))
        db.session.commit()
        print(f"✅ Reseeded {len(LANGUAGES)} languages with the correct schema.")
    else:
        print("Languages table already has data — skipped reseeding.")

print("\n✅ Done. Your app.py should now start without errors.\n")