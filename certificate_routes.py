import os
import uuid
from datetime import datetime

from flask import Blueprint, request, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt_identity

from database import db
from models.lesson import Lesson
from models.language import Language
from models.user import User
from models.lesson_progress import LessonProgress
from models.certificate import Certificate
from models.progress import Progress
from utils.helpers import success, error, track_activity
from services.certificate_service import generate_certificate_pdf, CERT_DIR

cert_bp = Blueprint('certificate', __name__)


def _level_completion(user_id, language_id, level):
    total = Lesson.query.filter_by(language_id=language_id, level=level).count()
    if total == 0:
        return 0, 0, 0
    done = (db.session.query(LessonProgress)
            .join(Lesson, LessonProgress.lesson_id == Lesson.id)
            .filter(LessonProgress.user_id == user_id,
                    Lesson.language_id == language_id,
                    Lesson.level == level)
            .count())
    pct = round((done / total) * 100) if total else 0
    return done, total, pct


def _best_quiz_pct(user_id, lang_name):
    prog = Progress.query.filter_by(user_id=user_id).first()
    best = 0
    if prog and lang_name:
        for h in prog.get_quiz_history():
            if h.get('lang') == lang_name:
                best = max(best, h.get('pct', 0))
    return best


@cert_bp.route('/progress/<int:language_id>/<level>', methods=['GET'])
@jwt_required()
def level_progress(language_id, level):
    user_id = get_jwt_identity()
    lang = Language.query.get(language_id)
    if not lang:
        return error("Language not found", 404)

    done, total, pct = _level_completion(user_id, language_id, level)
    best_quiz = _best_quiz_pct(user_id, lang.name)
    already = Certificate.query.filter_by(user_id=user_id, language_id=language_id, level=level).first()

    return success({
        'completed_lessons':      done,
        'total_lessons':          total,
        'remaining_lessons':      max(total - done, 0),
        'completion_percentage':  pct,
        'best_quiz_percentage':   best_quiz,
        'eligible':               (total > 0 and done == total and best_quiz >= 60),
        'certificate_issued':     bool(already),
        'certificate':            already.to_dict() if already else None,
    })


@cert_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    language_id = data.get('language_id')
    level = data.get('level')

    if not language_id or not level:
        return error("language_id and level are required")

    lang = Language.query.get(language_id)
    if not lang:
        return error("Language not found", 404)

    user = User.query.get(user_id)
    if not user:
        return error("User not found", 404)

    existing = Certificate.query.filter_by(user_id=user_id, language_id=language_id, level=level).first()
    if existing:
        return success(existing.to_dict(), "Certificate already issued")

    done, total, pct = _level_completion(user_id, language_id, level)
    if total == 0 or done < total:
        return error(f"Complete all {total} lessons in {level} level first ({done}/{total} done)", 400)

    best_quiz = _best_quiz_pct(user_id, lang.name)
    if best_quiz < 60:
        return error(f"Quiz score must be at least 60% to earn this certificate (current best: {best_quiz}%)", 400)

    cert_number = f"IL-{lang.code.upper()}-{level[:3].upper()}-{uuid.uuid4().hex[:8].upper()}"
    issued_date = datetime.utcnow()
    pdf_filename = f"{cert_number}.pdf"
    pdf_full_path = os.path.join(CERT_DIR, pdf_filename)

    generate_certificate_pdf(
        path=pdf_full_path,
        user_name=user.username,
        language_name=lang.name,
        level=level,
        certificate_number=cert_number,
        issued_date=issued_date,
    )

    cert = Certificate(
        user_id=user_id,
        language_id=language_id,
        level=level,
        certificate_number=cert_number,
        issued_date=issued_date,
        pdf_path=f"certificates/{pdf_filename}",
    )
    db.session.add(cert)
    track_activity(user_id, 'certificate', language=lang.name)
    db.session.commit()

    return success(cert.to_dict(), "Certificate generated", 201)


@cert_bp.route('', methods=['GET'])
@jwt_required()
def list_certificates():
    user_id = get_jwt_identity()
    certs = Certificate.query.filter_by(user_id=user_id).order_by(Certificate.created_at.desc()).all()
    return success([c.to_dict() for c in certs])


@cert_bp.route('/<int:cert_id>/download', methods=['GET'])
@jwt_required()
def download(cert_id):
    user_id = get_jwt_identity()
    cert = Certificate.query.get(cert_id)
    if not cert or str(cert.user_id) != str(user_id):
        return error("Certificate not found", 404)
    filename = os.path.basename(cert.pdf_path)
    return send_from_directory(
        CERT_DIR, filename, as_attachment=True,
        download_name=f"IndicLearn_Certificate_{filename}"
    )