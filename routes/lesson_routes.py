from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import db
from models.lesson import Lesson
from models.word import Word
from models.quiz import Quiz
from models.language import Language
from models.lesson_progress import LessonProgress
from utils.helpers import success, error, track_activity

lesson_bp = Blueprint('lesson', __name__)

@lesson_bp.route('/<int:lesson_id>', methods=['GET'])
@jwt_required()
def get_lesson(lesson_id):
    lesson = Lesson.query.get(lesson_id)
    if not lesson:
        return error("Lesson not found", 404)
    data = lesson.to_dict()
    data['words'] = [w.to_dict() for w in lesson.words]
    return success(data)

@lesson_bp.route('/<int:lesson_id>/words', methods=['GET'])
@jwt_required()
def get_words(lesson_id):
    lesson = Lesson.query.get(lesson_id)
    if not lesson:
        return error("Lesson not found", 404)
    return success([w.to_dict() for w in lesson.words])

@lesson_bp.route('/<int:lesson_id>/quiz', methods=['GET'])
@jwt_required()
def get_quiz(lesson_id):
    quizzes = Quiz.query.filter_by(lesson_id=lesson_id).all()
    return success([q.to_dict() for q in quizzes])


# ── NEW: mark a lesson complete (relational — powers certificates) ─────
@lesson_bp.route('/<int:lesson_id>/complete', methods=['POST'])
@jwt_required()
def complete_lesson(lesson_id):
    user_id = get_jwt_identity()
    lesson = Lesson.query.get(lesson_id)
    if not lesson:
        return error("Lesson not found", 404)

    existing = LessonProgress.query.filter_by(user_id=user_id, lesson_id=lesson_id).first()
    if existing:
        from models.progress import Progress
        prog = Progress.query.filter_by(user_id=user_id).first()
        result = prog.to_dict() if prog else {}
        result['new_badges'] = []
        return success(result, "Lesson already completed")

    lp = LessonProgress(user_id=user_id, lesson_id=lesson_id)
    db.session.add(lp)

    lang = Language.query.get(lesson.language_id)
    prog, new_badges = track_activity(
        user_id, 'lesson',
        lesson_key=lesson.lesson_key or f"lesson_{lesson.id}",
        xp=lesson.xp or 20,
        language=lang.name if lang else None,
    )
    db.session.commit()

    result = prog.to_dict()
    result['new_badges'] = new_badges
    return success(result, "Lesson completed")