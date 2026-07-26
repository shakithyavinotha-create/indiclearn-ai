from database import db
import json


class Quiz(db.Model):
    __tablename__ = 'quizzes'

    id        = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey('lessons.id'), nullable=False)

    # 'mcq' | 'fill_blank' | 'match'
    quiz_type = db.Column(db.String(20), nullable=False, default='mcq')

    question  = db.Column(db.Text, nullable=False)

    # MCQ + fill_blank: JSON list of option strings e.g. ["A","B","C","D"]
    # match: unused (pairs live in `data`)
    options   = db.Column(db.Text, nullable=True)

    # MCQ + fill_blank: index (0-3) of correct option in `options`
    # match: unused
    answer    = db.Column(db.Integer, nullable=True)

    # match: JSON list of {"left": "...", "right": "..."} pairs (already
    #        shuffled on the right side is done client-side)
    # fill_blank: JSON {"sentence": "... ___ ...", "blank_word": "..."}
    #             (kept separate from `question` so the UI can render the
    #             blank inline)
    data      = db.Column(db.Text, nullable=True)

    def to_dict(self):
        return {
            'id':        self.id,
            'lesson_id': self.lesson_id,
            'quiz_type': self.quiz_type,
            'question':  self.question,
            'options':   json.loads(self.options) if self.options else None,
            'answer':    self.answer,
            'data':      json.loads(self.data) if self.data else None,
        }