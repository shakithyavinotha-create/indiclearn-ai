from database import db

class Word(db.Model):
    __tablename__ = 'words'

    id            = db.Column(db.Integer, primary_key=True)
    lesson_id     = db.Column(db.Integer, db.ForeignKey('lessons.id'), nullable=False)
    word          = db.Column(db.String(200), nullable=False)   # native script
    transliteration = db.Column(db.String(200))
    meaning       = db.Column(db.String(200))                   # English meaning
    example       = db.Column(db.Text)
    example_trans = db.Column(db.Text)

    def to_dict(self):
        return {
            'id':               self.id,
            'lesson_id':        self.lesson_id,
            'word':             self.word,
            'transliteration':  self.transliteration,
            'meaning':          self.meaning,
            'example':          self.example,
            'example_trans':    self.example_trans,
        }
