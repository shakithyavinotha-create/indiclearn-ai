"""
Chatbot Routes
==============
Flask blueprint exposing the two AI-powered endpoints used by the
frontend (vocab-chat.html, vocab-widget.js, api.js):

    POST /api/chatbot/chat        -> free-form chat with Mayur (now a
                                       general-purpose assistant, not
                                       just vocabulary-focused)
    POST /api/chatbot/translate   -> single-word translation card

All AI work happens in services/ai_service.py — this file only handles
request validation and HTTP response shaping. The Gemini API key never
touches this layer (or the frontend).
"""

from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from services.ai_service import chat_with_tutor, get_word_translation
from utils.helpers import success, error

chatbot_bp = Blueprint('chatbot', __name__)


@chatbot_bp.route('/chat', methods=['POST'])
@jwt_required()
def chat():
    """Multi-turn chat with Mayur. Answers ANY message — greetings,
    general knowledge, coding, maths, science, history, tech — as well
    as language-learning questions. Always returns plain text, never
    raw JSON, and never a hard failure (chat_with_tutor degrades to a
    friendly message internally on any AI error)."""
    data = request.get_json(silent=True) or {}
    message = (data.get('message') or '').strip()
    language = data.get('language', 'Hindi')
    history = data.get('history', [])

    if not message:
        return error("Message is required")

    reply = chat_with_tutor(message, language, history)

    # chat_with_tutor() never returns empty/None by design, but guard
    # anyway so the frontend's loading spinner always resolves cleanly.
    if not reply:
        reply = "Sorry, I didn't quite catch that — could you try rephrasing?"

    return success({'reply': reply, 'language': language})


@chatbot_bp.route('/translate', methods=['POST'])
@jwt_required()
def translate():
    """Translate a single English word into the selected language,
    returning native script, pronunciation, meaning, example, and usage."""
    data = request.get_json(silent=True) or {}
    word = (data.get('word') or '').strip()
    language = data.get('language', 'Hindi')

    if not word:
        return error("Word is required")

    result = get_word_translation(word, language)

    # get_word_translation() always returns a dict (never None).
    # An 'error' key means Gemini failed and this is the safe fallback
    # shape — surface that as a proper HTTP error with the friendly
    # message ai_service.py already generated.
    if result.get('error'):
        return error(result.get('meaning') or "Translation failed. Please try again.", 503)

    return success(result)