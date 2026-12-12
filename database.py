from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import IntegrityError

db = SQLAlchemy()

def init_db(app):
    db.init_app(app)

    with app.app_context():
        db.create_all()
        _seed_languages()

def _seed_languages():
    from models.language import Language

    if Language.query.count() == 0:
        languages = [
            ("Tamil", "ta", "தமிழ்", "☀️", "#9C27B0", "Intermediate", "Tamil Nadu", "80 Million"),
            ("Hindi", "hi", "हिन्दी", "🔶", "#FF6B35", "Beginner", "North India", "600 Million"),
            ("Telugu", "te", "తెలుగు", "💎", "#2196F3", "Intermediate", "Andhra Pradesh", "82 Million"),
            ("Kannada", "kn", "ಕನ್ನಡ", "🌺", "#F44336", "Intermediate", "Karnataka", "43 Million"),
            ("Malayalam", "ml", "മലയാളം", "🌴", "#009688", "Challenging", "Kerala", "38 Million"),
            ("Bengali", "bn", "বাংলা", "🌸", "#4CAF50", "Intermediate", "West Bengal", "230 Million"),
            ("Marathi", "mr", "मराठी", "⚔️", "#FF9800", "Beginner", "Maharashtra", "83 Million"),
            ("Gujarati", "gu", "ગુજરાતી", "🪔", "#00BCD4", "Intermediate", "Gujarat", "56 Million"),
            ("Punjabi", "pa", "ਪੰਜਾਬੀ", "🌾", "#FF5722", "Beginner", "Punjab", "33 Million"),
            ("Urdu", "ur", "اردو", "🌙", "#3F51B5", "Beginner", "UP, Hyderabad", "51 Million"),
            ("Odia", "or", "ଓଡ଼ିଆ", "🎭", "#8BC34A", "Intermediate", "Odisha", "37 Million"),
            ("Assamese", "as", "অসমীয়া", "🦚", "#607D8B", "Intermediate", "Assam", "23 Million"),
            ("Sanskrit", "sa", "संस्कृत", "🕉️", "#FFC107", "Expert", "Pan India", "24K+"),
            ("Nepali", "ne", "नेपाली", "🗻", "#43A047", "Beginner", "Sikkim", "16 Million"),
            ("Konkani", "kok", "कोंकणी", "🏖️", "#00897B", "Intermediate", "Goa", "7.4 Million"),
            ("Manipuri", "mni", "মৈতৈ", "💃", "#AB47BC", "Expert", "Manipur", "1.8 Million"),
            ("Maithili", "mai", "मैथिली", "🌻", "#795548", "Beginner", "Bihar", "13.6 Million"),
            ("Dogri", "dgo", "डोगरी", "🎵", "#EF6C00", "Intermediate", "Jammu", "2.6 Million"),
            ("Kashmiri", "ks", "كٲشُر", "❄️", "#E91E63", "Challenging", "J&K", "7 Million"),
            ("Santali", "sat", "ᱥᱟᱱᱛᱟᱲᱤ", "🍃", "#26A69A", "Expert", "Jharkhand", "7.6 Million"),
            ("Bodo", "brx", "बड़ो", "🦋", "#5C6BC0", "Expert", "Assam (BTAD)", "1.4 Million"),
            ("Sindhi", "sd", "سنڌي", "🌅", "#FF6F00", "Intermediate", "Gujarat, Sindh", "32 Million"),
        ]

        for lang in languages:
            db.session.add(Language(
                name=lang[0],
                code=lang[1],
                native=lang[2],
                emoji=lang[3],
                color=lang[4],
                difficulty=lang[5],
                region=lang[6],
                speakers=lang[7]
            ))

        try:
            db.session.commit()
            print("✅ Languages seeded!")
        except IntegrityError:
            db.session.rollback()