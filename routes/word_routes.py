from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from models.word import Word
from models.lesson import Lesson
from models.language import Language
from services.ai_service import get_word_translation
from services.pronunciation_service import get_pronunciation_info
from utils.helpers import success, error

word_bp = Blueprint('word', __name__)

@word_bp.route('/search', methods=['GET'])
@jwt_required()
def search():
    q    = request.args.get('q', '').strip()
    lang = request.args.get('lang', '')
    if not q:
        return error("Query is required")

    # Search in DB first
    qs = Word.query.join(Lesson).join(Language)
    if lang:
        qs = qs.filter(Language.name == lang)
    results = qs.filter(
        (Word.meaning.ilike(f'%{q}%')) |
        (Word.word.ilike(f'%{q}%')) |
        (Word.transliteration.ilike(f'%{q}%'))
    ).limit(20).all()

    words = [w.to_dict() for w in results]
    return success({'words': words, 'count': len(words), 'source': 'database'})

@word_bp.route('/translate', methods=['POST'])
@jwt_required()
def translate():
    data     = request.get_json() or {}
    word     = (data.get('word') or '').strip()
    language = data.get('language', 'Hindi')

    if not word:
        return error("Word is required")

    # Check DB first
    db_word = Word.query.join(Lesson).join(Language).filter(
        Language.name == language,
        (Word.meaning.ilike(f'%{word}%')) | (Word.transliteration.ilike(f'%{word}%'))
    ).first()

    if db_word:
        lesson = db_word.lesson
        result = db_word.to_dict()
        result['source']      = 'database'
        result['lesson_name'] = lesson.title
        result['level']       = lesson.level
        result['lesson_key']  = lesson.lesson_key
        pron = get_pronunciation_info(db_word.transliteration or db_word.word, language)
        result['pronunciation_info'] = pron
        return success(result)

    # AI fallback
    ai_result = get_word_translation(word, language)
    if ai_result and not ai_result.get('error'):
        ai_result['source'] = 'ai'
        pron = get_pronunciation_info(ai_result.get('pronunciation', word), language)
        ai_result['pronunciation_info'] = pron
        return success(ai_result)

    return error((ai_result or {}).get('meaning') or "Could not translate word. Please try again.", 503)

@word_bp.route('/<int:word_id>/pronunciation', methods=['GET'])
@jwt_required()
def pronunciation(word_id):
    word = Word.query.get(word_id)
    if not word:
        return error("Word not found", 404)
    lang = word.lesson.language.name
    info = get_pronunciation_info(word.transliteration or word.word, lang)
    return success(info)
