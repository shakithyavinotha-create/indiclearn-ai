from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import db
from models.quiz import Quiz
from models.lesson import Lesson
from models.language import Language
from models.progress import Progress
from utils.helpers import success, error, check_and_award_badges
from datetime import datetime
import json

quiz_bp = Blueprint('quiz', __name__)

@quiz_bp.route('/<int:lesson_id>', methods=['GET'])
@jwt_required()
def get_quiz(lesson_id):
    lesson = Lesson.query.get(lesson_id)
    if not lesson:
        return error("Lesson not found", 404)
    quizzes = Quiz.query.filter_by(lesson_id=lesson_id).all()
    return success({
        'lesson':  lesson.to_dict(),
        'quizzes': [q.to_dict() for q in quizzes],
    })

@quiz_bp.route('/by-language/<int:lang_id>', methods=['GET'])
@jwt_required()
def get_by_language(lang_id):
    lang = Language.query.get(lang_id)
    if not lang:
        return error("Language not found", 404)
    quizzes = (Quiz.query.join(Lesson)
               .filter(Lesson.language_id == lang_id)
               .limit(20).all())
    return success([q.to_dict() for q in quizzes])

@quiz_bp.route('/submit', methods=['POST'])
@jwt_required()
def submit():
    data       = request.get_json() or {}
    answers    = data.get('answers', [])   # [{"quiz_id": 1, "selected": 2}, ...]
    lang_name  = data.get('language', '')
    xp_earned  = data.get('xp_earned', 0)

    # If the frontend already computed correct/wrong (like quiz.js does),
    # use those numbers directly instead of requiring quiz_id-based answers.
    if not answers and ('correct' in data or 'wrong' in data):
        correct = data.get('correct', 0)
        wrong   = data.get('wrong', 0)
        details = []
    else:
        correct = 0
        wrong   = 0
        details = []
        for ans in answers:
            quiz = Quiz.query.get(ans.get('quiz_id'))
            if not quiz:
                continue
            is_correct = ans.get('selected') == quiz.answer
            if is_correct:
                correct += 1
            else:
                wrong += 1
            details.append({
                'quiz_id':      quiz.id,
                'correct':      is_correct,
                'your_answer':  ans.get('selected'),
                'right_answer': quiz.answer,
            })

    total   = correct + wrong
    pct     = round((correct / total * 100)) if total > 0 else 0
    new_badges = []

    # Save to user progress if logged in
    user_id = get_jwt_identity()
    if user_id:
        prog = Progress.query.filter_by(user_id=user_id).first()
        if prog:
            prog.quizzes_taken = (prog.quizzes_taken or 0) + 1
            prog.correct       = (prog.correct or 0) + correct
            prog.wrong         = (prog.wrong or 0) + wrong
            prog.xp            = (prog.xp or 0) + xp_earned
            # weekly xp
            weekly = prog.get_weekly_xp()
            weekly[datetime.utcnow().weekday()] += xp_earned
            prog.weekly_xp = json.dumps(weekly)
            # quiz history
            history = prog.get_quiz_history()
            history.insert(0, {
                'lang': lang_name, 'pct': pct, 'score': xp_earned,
                'date': datetime.utcnow().strftime('%d %b %Y')
            })
            prog.quiz_history = json.dumps(history[:10])
            new_badges = check_and_award_badges(prog)
            db.session.commit()

    return success({
        'correct':    correct,
        'wrong':      wrong,
        'total':      total,
        'percentage': pct,
        'xp_earned':  xp_earned,
        'details':    details,
        'new_badges': new_badges,
    }, "Quiz submitted")