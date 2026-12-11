from database import db

class Language(db.Model):
    __tablename__ = 'languages'

    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(50), unique=True, nullable=False)
    code       = db.Column(db.String(10), unique=True, nullable=False)
    native     = db.Column(db.String(50))
    emoji      = db.Column(db.String(5))
    color      = db.Column(db.String(10))
    difficulty = db.Column(db.String(20))
    region     = db.Column(db.String(100))
    speakers   = db.Column(db.String(30))

    lessons = db.relationship('Lesson', backref='language', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id':         self.id,
            'name':       self.name,
            'code':       self.code,
            'native':     self.native,
            'emoji':      self.emoji,
            'color':      self.color,
            'difficulty': self.difficulty,
            'region':     self.region,
            'speakers':   self.speakers,
        }
