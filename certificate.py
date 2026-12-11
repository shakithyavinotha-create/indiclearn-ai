from database import db
from datetime import datetime


class Certificate(db.Model):
    __tablename__ = 'certificates'

    id                  = db.Column(db.Integer, primary_key=True)
    user_id             = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    language_id         = db.Column(db.Integer, db.ForeignKey('languages.id'), nullable=False)
    level               = db.Column(db.String(20), nullable=False)   # Beginner / Intermediate / Advanced
    certificate_number  = db.Column(db.String(60), unique=True, nullable=False)
    issued_date         = db.Column(db.DateTime, default=datetime.utcnow)
    pdf_path            = db.Column(db.String(255), nullable=False)  # relative to /static
    created_at          = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('user_id', 'language_id', 'level', name='uq_user_lang_level_cert'),
    )

    user     = db.relationship('User', backref=db.backref('certificates', lazy=True, cascade='all, delete-orphan'))
    language = db.relationship('Language')

    def to_dict(self):
        return {
            'id':                  self.id,
            'user_id':             self.user_id,
            'language_id':         self.language_id,
            'language_name':       self.language.name if self.language else None,
            'level':                self.level,
            'certificate_number':  self.certificate_number,
            'issued_date':         self.issued_date.isoformat() if self.issued_date else None,
            'pdf_path':            self.pdf_path,
            'download_url':        f'/api/certificates/{self.id}/download',
            'created_at':          self.created_at.isoformat() if self.created_at else None,
        }