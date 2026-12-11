from database import db
from datetime import datetime


class LessonProgress(db.Model):
    """Relational record of exactly which lessons a user has completed.
    One row per (user, lesson). This is what powers accurate per-language,
    per-level completion percentages and certificate eligibility — unlike
    the older Progress.lessons_completed JSON blob, which does not know
    which language a lesson_key like 'b1' belongs to.
    """
    __tablename__ = 'lesson_progress'

    id           = db.Column(db.Integer, primary_key=True)
    user_id      = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    lesson_id    = db.Column(db.Integer, db.ForeignKey('lessons.id'), nullable=False)
    completed_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('user_id', 'lesson_id', name='uq_user_lesson'),
    )

    user   = db.relationship('User', backref=db.backref('lesson_progress', lazy=True, cascade='all, delete-orphan'))
    lesson = db.relationship('Lesson')

    def to_dict(self):
        return {
            'id':           self.id,
            'user_id':      self.user_id,
            'lesson_id':    self.lesson_id,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
        }