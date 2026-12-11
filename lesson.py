from database import db

class Lesson(db.Model):
    __tablename__ = 'lessons'

    id          = db.Column(db.Integer, primary_key=True)
    language_id = db.Column(db.Integer, db.ForeignKey('languages.id'), nullable=False)
    lesson_key  = db.Column(db.String(10))   # b1-b10, i1-i10, a1-a10
    title       = db.Column(db.String(100), nullable=False)
    level       = db.Column(db.String(20))   # Beginner / Intermediate / Advanced
    xp          = db.Column(db.Integer, default=20)
    order_num   = db.Column(db.Integer, default=1)

    words  = db.relationship('Word', backref='lesson', lazy=True, cascade='all, delete-orphan')
    quizzes= db.relationship('Quiz', backref='lesson', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id':          self.id,
            'language_id': self.language_id,
            'lesson_key':  self.lesson_key,
            'title':       self.title,
            'level':       self.level,
            'xp':          self.xp,
            'order_num':   self.order_num,
        }
