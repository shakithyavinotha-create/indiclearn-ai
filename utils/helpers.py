"""
utils/helpers.py
=================
Shared helpers used across every route file:
  - success() / error()        -> consistent JSON response shape
  - track_activity()           -> THE central place all automatic
                                   progress/XP/streak/badge updates happen
  - check_and_award_badges()   -> badge unlock logic

Every route that performs a trackable action (lesson complete, quiz
submit, translation, pronunciation, vocabulary lookup, AI question,
certificate generated) should call track_activity(...) instead of
touching the Progress model directly. This keeps XP rules, streaks,
and badge checks in ONE place.
"""

import json
from datetime import datetime, timedelta

from flask import jsonify
from database import db
from models.progress import Progress


# ── Response helpers ──────────────────────────────────────────────────
def success(data=None, message="Success", status=200):
    return jsonify({"success": True, "message": message, "data": data}), status


def error(message="Error", status=400):
    return jsonify({"success": False, "message": message, "error": message}), status


# ── XP rules (single source of truth) ──────────────────────────────────
XP_RULES = {
    "lesson":       20,
    "quiz":         30,   # base; quiz can also pass a custom xp value
    "translation":  5,
    "pronunciation":2,
    "vocabulary":   5,
    "ai_question":  3,
    "certificate":  100,
}


# ── Badge catalogue ─────────────────────────────────────────────────────
# Each entry: (badge_id, check_function(prog) -> bool)
def _lessons_count(prog):
    return len(prog.get_lessons())


def _badge_checks(prog):
    words = prog.words_learned or 0
    xp = prog.xp or 0
    streak = prog.streak or 0
    lessons = _lessons_count(prog)
    langs = len(prog.get_languages_explored())

    return [
        ("first_lesson",     lessons >= 1),
        ("five_lessons",     lessons >= 5),
        ("ten_lessons",      lessons >= 10),
        ("twenty_lessons",   lessons >= 20),
        ("thirty_lessons",   lessons >= 30),
        ("xp_100",           xp >= 100),
        ("xp_500",           xp >= 500),
        ("xp_1000",          xp >= 1000),
        ("streak_7",         streak >= 7),
        ("streak_30",        streak >= 30),
        ("first_translation",(prog.translations_count or 0) >= 1),
        ("words_100",        words >= 100),
        ("words_500",        words >= 500),
        ("ai_explorer",      (prog.ai_questions or 0) >= 20),
        ("quiz_master",      (prog.quizzes_taken or 0) >= 10),
        ("pronunciation_master", (prog.pronunciations_count or 0) >= 20),
        ("language_explorer",langs >= 3),
        ("certificate_holder",(prog.certificates_count or 0) >= 1),
    ]


def check_and_award_badges(prog):
    """Runs every badge check against current progress. Awards any newly
    earned badges, appends to prog.badges (JSON list), and returns the
    list of badge_ids that were newly unlocked this call (so the caller
    can show a toast/celebration in the UI)."""
    earned = set(prog.get_badges())
    newly_awarded = []

    for badge_id, condition_met in _badge_checks(prog):
        if condition_met and badge_id not in earned:
            earned.add(badge_id)
            newly_awarded.append(badge_id)

    if newly_awarded:
        prog.badges = json.dumps(sorted(earned))

    return newly_awarded


# ── Streak handling ─────────────────────────────────────────────────────
def _update_streak(prog):
    today = datetime.utcnow().strftime("%Y-%m-%d")
    if prog.last_active == today:
        return  # already counted today

    yesterday = (datetime.utcnow() - timedelta(days=1)).strftime("%Y-%m-%d")
    if prog.last_active == yesterday:
        prog.streak = (prog.streak or 0) + 1
    else:
        prog.streak = 1  # missed a day (or first ever activity) -> reset to 1

    prog.last_active = today
    prog.days_learning = (prog.days_learning or 0) + 1


def _add_weekly_xp(prog, xp):
    weekly = prog.get_weekly_xp()
    weekly[datetime.utcnow().weekday()] += xp
    prog.weekly_xp = json.dumps(weekly)


# ── THE central activity tracker ────────────────────────────────────────
def track_activity(user_id, activity_type, **kwargs):
    """
    Call this from any route after a trackable action happens.

    activity_type: one of
      'lesson' | 'quiz' | 'translation' | 'pronunciation' |
      'vocabulary' | 'ai_question' | 'certificate'

    kwargs (all optional, used depending on activity_type):
      lesson_key   -> for 'lesson': unique key, avoids duplicate XP
      level        -> for 'lesson': 'b'/'i'/'a' prefix already in lesson_key
      correct, wrong -> for 'quiz'
      xp           -> override the default XP_RULES amount
      language     -> language name, added to languages_explored (unique)
      word         -> for 'vocabulary'/'translation', used for words_learned

    Returns (progress_dict, new_badges_list). Always creates the Progress
    row if missing. Caller is responsible for db.session.commit()-ing
    ONCE at the end of the request (this function stages changes but
    does not commit, so multiple track_activity() calls in one request
    are cheap).
    """
    prog = Progress.query.filter_by(user_id=user_id).first()
    if not prog:
        prog = Progress(user_id=user_id)
        db.session.add(prog)
        db.session.flush()  # get defaults populated before we mutate

    xp = kwargs.get("xp", XP_RULES.get(activity_type, 0))

    if activity_type == "lesson":
        lesson_key = kwargs.get("lesson_key")
        if lesson_key:
            lessons = prog.get_lessons()
            if lesson_key not in lessons:
                lessons.append(lesson_key)
                prog.lessons_completed = json.dumps(lessons)
                prog.xp = (prog.xp or 0) + xp
                _add_weekly_xp(prog, xp)

    elif activity_type == "quiz":
        prog.quizzes_taken = (prog.quizzes_taken or 0) + 1
        prog.correct = (prog.correct or 0) + kwargs.get("correct", 0)
        prog.wrong = (prog.wrong or 0) + kwargs.get("wrong", 0)
        prog.xp = (prog.xp or 0) + xp
        _add_weekly_xp(prog, xp)

    elif activity_type == "translation":
        prog.translations_count = (prog.translations_count or 0) + 1
        prog.xp = (prog.xp or 0) + xp
        _add_weekly_xp(prog, xp)

    elif activity_type == "pronunciation":
        prog.pronunciations_count = (prog.pronunciations_count or 0) + 1
        prog.xp = (prog.xp or 0) + xp
        _add_weekly_xp(prog, xp)

    elif activity_type == "vocabulary":
        prog.words_learned = (prog.words_learned or 0) + 1
        history = prog.get_vocab_history()
        word = kwargs.get("word")
        if word:
            history.insert(0, {"word": word, "date": datetime.utcnow().strftime("%d %b %Y")})
            prog.vocab_history = json.dumps(history[:50])
        prog.xp = (prog.xp or 0) + xp
        _add_weekly_xp(prog, xp)

    elif activity_type == "ai_question":
        prog.ai_questions = (prog.ai_questions or 0) + 1
        prog.last_ai_question_at = datetime.utcnow().isoformat()
        prog.xp = (prog.xp or 0) + xp
        _add_weekly_xp(prog, xp)

    elif activity_type == "certificate":
        prog.certificates_count = (prog.certificates_count or 0) + 1
        prog.xp = (prog.xp or 0) + xp
        _add_weekly_xp(prog, xp)

    # Language tracking (unique) — applies to any activity_type that passes language=
    language = kwargs.get("language")
    if language:
        langs = prog.get_languages_explored()
        if language not in langs:
            langs.append(language)
            prog.languages_explored = json.dumps(langs)

    _update_streak(prog)
    new_badges = check_and_award_badges(prog)

    return prog, new_badges


# ── Learning session timing (call at session start/end from frontend) ──
def start_learning_session(user_id):
    prog = Progress.query.filter_by(user_id=user_id).first()
    if not prog:
        prog = Progress(user_id=user_id)
        db.session.add(prog)
        db.session.flush()
    prog.session_started_at = datetime.utcnow().isoformat()
    db.session.commit()
    return prog


def end_learning_session(user_id):
    prog = Progress.query.filter_by(user_id=user_id).first()
    if not prog or not prog.session_started_at:
        return prog
    started = datetime.fromisoformat(prog.session_started_at)
    seconds = max(0, int((datetime.utcnow() - started).total_seconds()))
    prog.total_learning_seconds = (prog.total_learning_seconds or 0) + seconds
    prog.session_started_at = None
    db.session.commit()
    return prog