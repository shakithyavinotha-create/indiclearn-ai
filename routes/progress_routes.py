from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import db
from models.progress import Progress
from utils.helpers import (
    success, error, track_activity, check_and_award_badges,
    start_learning_session, end_learning_session,
)

progress_bp = Blueprint('progress', __name__)


@progress_bp.route('', methods=['GET'])
@jwt_required()
def get_progress():
    user_id = int(get_jwt_identity())
    prog = Progress.query.filter_by(user_id=user_id).first()
    if not prog:
        prog = Progress(user_id=user_id)
        db.session.add(prog)
        db.session.commit()
    return success(prog.to_dict())


@progress_bp.route('/track', methods=['POST'])
@jwt_required()
def track():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    activity_type = data.get('type')
    if not activity_type:
        return error("Activity 'type' is required")

    kwargs = {k: v for k, v in data.items() if k != 'type'}
    prog, new_badges = track_activity(user_id, activity_type, **kwargs)
    db.session.commit()

    result = prog.to_dict()
    result['new_badges'] = new_badges
    return success(result, "Progress updated")


@progress_bp.route('/update', methods=['POST'])
@jwt_required()
def update_progress():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    lesson_key = data.get('lesson_key')
    extra_xp = data.get('extra_xp', 0)

    if lesson_key:
        prog, new_badges = track_activity(
            user_id, 'lesson', lesson_key=lesson_key, xp=data.get('xp', 20)
        )
    else:
        prog = Progress.query.filter_by(user_id=user_id).first()
        if not prog:
            prog = Progress(user_id=user_id)
            db.session.add(prog)
            db.session.flush()
        if extra_xp:
            prog.xp = (prog.xp or 0) + extra_xp
        new_badges = check_and_award_badges(prog)

    db.session.commit()
    result = prog.to_dict()
    result['new_badges'] = new_badges
    return success(result, "Progress updated")


@progress_bp.route('/set-current', methods=['POST'])
@jwt_required()
def set_current():
    user_id = int(get_jwt_identity())
    data = request.get_json() or {}
    language_id = data.get('language_id')
    level = data.get('level')

    prog = Progress.query.filter_by(user_id=user_id).first()
    if not prog:
        prog = Progress(user_id=user_id)
        db.session.add(prog)
        db.session.flush()

    if language_id is not None:
        prog.current_language_id = language_id
    if level is not None:
        prog.current_level = level

    db.session.commit()
    return success(prog.to_dict(), "Current language/level updated")


@progress_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    from models.language import Language
    from models.lesson import Lesson
    from models.lesson_progress import LessonProgress
    from models.certificate import Certificate

    user_id = int(get_jwt_identity())
    prog = Progress.query.filter_by(user_id=user_id).first()
    if not prog:
        prog = Progress(user_id=user_id)
        db.session.add(prog)
        db.session.commit()

    result = prog.to_dict()
    lang = Language.query.get(prog.current_language_id) if prog.current_language_id else None
    level = prog.current_level

    if lang and level:
        total = Lesson.query.filter_by(language_id=lang.id, level=level).count()
        completed_ids = {
            row.lesson_id for row in
            LessonProgress.query.filter_by(user_id=user_id).all()
        }
        done = (db.session.query(LessonProgress)
                .join(Lesson, LessonProgress.lesson_id == Lesson.id)
                .filter(LessonProgress.user_id == user_id,
                        Lesson.language_id == lang.id,
                        Lesson.level == level)
                .count())
        pct = round((done / total) * 100) if total else 0

        level_lessons = Lesson.query.filter_by(language_id=lang.id, level=level).order_by(Lesson.order_num).all()
        next_lesson = next((l for l in level_lessons if l.id not in completed_ids), None)

        cert = Certificate.query.filter_by(user_id=user_id, language_id=lang.id, level=level).first()

        result['dashboard'] = {
            'language':               lang.to_dict(),
            'level':                  level,
            'total_lessons':          total,
            'completed_lessons':      done,
            'remaining_lessons':      max(total - done, 0),
            'completion_percentage':  pct,
            'continue_lesson':        next_lesson.to_dict() if next_lesson else None,
            'certificate_issued':     bool(cert),
            'certificate':            cert.to_dict() if cert else None,
        }
    else:
        result['dashboard'] = None

    return success(result)


@progress_bp.route('/session/start', methods=['POST'])
@jwt_required()
def session_start():
    user_id = int(get_jwt_identity())
    prog = start_learning_session(user_id)
    return success(prog.to_dict())


@progress_bp.route('/session/end', methods=['POST'])
@jwt_required()
def session_end():
    user_id = int(get_jwt_identity())
    prog = end_learning_session(user_id)
    return success(prog.to_dict() if prog else None)


@progress_bp.route('/reset', methods=['DELETE'])
@jwt_required()
def reset_progress():
    user_id = int(get_jwt_identity())
    prog = Progress.query.filter_by(user_id=user_id).first()
    if prog:
        prog.xp                    = 0
        prog.streak                = 0
        prog.lessons_completed     = '[]'
        prog.quizzes_taken         = 0
        prog.correct               = 0
        prog.wrong                 = 0
        prog.badges                = '[]'
        prog.weekly_xp             = '[0,0,0,0,0,0,0]'
        prog.quiz_history          = '[]'
        prog.days_learning         = 1
        prog.words_learned         = 0
        prog.translations_count    = 0
        prog.pronunciations_count  = 0
        prog.ai_questions          = 0
        prog.certificates_count    = 0
        prog.languages_explored    = '[]'
        prog.vocab_history         = '[]'
        prog.total_learning_seconds= 0
        prog.session_started_at    = None
        db.session.commit()
    return success(None, "Progress reset")