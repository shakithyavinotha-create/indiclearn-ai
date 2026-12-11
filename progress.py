from database import db
from datetime import datetime
import json

class Progress(db.Model):
    __tablename__ = 'progress'

    id                    = db.Column(db.Integer, primary_key=True)
    user_id               = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    xp                    = db.Column(db.Integer, default=0)
    streak                = db.Column(db.Integer, default=0)
    last_active           = db.Column(db.String(20))
    lessons_completed     = db.Column(db.Text, default='[]')   # JSON list of lesson_keys (legacy)
    quizzes_taken         = db.Column(db.Integer, default=0)
    correct               = db.Column(db.Integer, default=0)
    wrong                 = db.Column(db.Integer, default=0)
    badges                = db.Column(db.Text, default='[]')   # JSON list
    weekly_xp             = db.Column(db.Text, default='[0,0,0,0,0,0,0]')
    quiz_history          = db.Column(db.Text, default='[]')
    days_learning         = db.Column(db.Integer, default=1)

    # ── automatic activity tracking ───────────────────────────────────
    words_learned          = db.Column(db.Integer, default=0)
    translations_count     = db.Column(db.Integer, default=0)
    pronunciations_count   = db.Column(db.Integer, default=0)
    ai_questions            = db.Column(db.Integer, default=0)
    certificates_count      = db.Column(db.Integer, default=0)
    languages_explored      = db.Column(db.Text, default='[]')   # JSON list, unique
    vocab_history            = db.Column(db.Text, default='[]')   # JSON list of {word, date}
    last_ai_question_at     = db.Column(db.String(40))
    session_started_at      = db.Column(db.String(40))
    total_learning_seconds  = db.Column(db.Integer, default=0)

    # ── NEW: which language/level the user is currently studying ──────
    current_language_id = db.Column(db.Integer, db.ForeignKey('languages.id'), nullable=True)
    current_level        = db.Column(db.String(20), nullable=True)  # Beginner/Intermediate/Advanced

    updated_at        = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    current_language = db.relationship('Language', foreign_keys=[current_language_id])

    def get_lessons(self):
        return json.loads(self.lessons_completed or '[]')

    def get_badges(self):
        return json.loads(self.badges or '[]')

    def get_weekly_xp(self):
        return json.loads(self.weekly_xp or '[0,0,0,0,0,0,0]')

    def get_quiz_history(self):
        return json.loads(self.quiz_history or '[]')

    def get_languages_explored(self):
        return json.loads(self.languages_explored or '[]')

    def get_vocab_history(self):
        return json.loads(self.vocab_history or '[]')

    def to_dict(self):
        total = (self.correct or 0) + (self.wrong or 0)
        accuracy = round((self.correct or 0) / total * 100) if total > 0 else 0

        return {
            'id':                  self.id,
            'user_id':             self.user_id,
            'xp':                  self.xp,
            'level':               (self.xp or 0) // 100 + 1,
            'streak':              self.streak,
            'last_active':         self.last_active,
            'completedLessons':    self.get_lessons(),
            'lessonsCompleted':    len(self.get_lessons()),
            'quizzesTaken':        self.quizzes_taken,
            'correct':             self.correct,
            'wrong':               self.wrong,
            'quizAccuracy':        accuracy,
            'badges':              self.get_badges(),
            'weeklyXP':            self.get_weekly_xp(),
            'quizHistory':         self.get_quiz_history(),
            'daysLearning':        self.days_learning,
            'wordsLearned':        self.words_learned or 0,
            'translationsCount':   self.translations_count or 0,
            'pronunciationsCount': self.pronunciations_count or 0,
            'aiQuestions':         self.ai_questions or 0,
            'certificatesCount':   self.certificates_count or 0,
            'languagesExplored':   self.get_languages_explored(),
            'vocabHistory':        self.get_vocab_history(),
            'totalLearningSeconds':self.total_learning_seconds or 0,
            'currentLanguageId':   self.current_language_id,
            'currentLanguageName': self.current_language.name if self.current_language else None,
            'currentLevel':        self.current_level,
        }