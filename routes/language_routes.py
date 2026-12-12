from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from models.language import Language
from models.lesson import Lesson
from utils.helpers import success, error

lang_bp = Blueprint('language', __name__)

@lang_bp.route('', methods=['GET'])
def get_all():
    q    = request.args.get('q', '').lower()
    diff = request.args.get('difficulty', '')
    qs   = Language.query
    if q:
        qs = qs.filter(Language.name.ilike(f'%{q}%') | Language.native.ilike(f'%{q}%') | Language.region.ilike(f'%{q}%'))
    if diff:
        qs = qs.filter_by(difficulty=diff)
    return success([l.to_dict() for l in qs.all()])

@lang_bp.route('/<int:lang_id>', methods=['GET'])
def get_one(lang_id):
    lang = Language.query.get(lang_id)
    if not lang:
        return error("Language not found", 404)
    return success(lang.to_dict())

@lang_bp.route('/<int:lang_id>/lessons', methods=['GET'])
@jwt_required()
def get_lessons(lang_id):
    lang = Language.query.get(lang_id)
    if not lang:
        return error("Language not found", 404)
    level = request.args.get('level', '')
    qs    = Lesson.query.filter_by(language_id=lang_id)
    if level:
        qs = qs.filter_by(level=level)
    lessons = qs.order_by(Lesson.order_num).all()
    return success([l.to_dict() for l in lessons])
