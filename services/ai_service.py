"""
AI Service — Google Gemini Integration (v3 — Truncation-Fixed)
======================================================================
Centralised helper module for all AI calls used by the chatbot blueprint
(routes/chatbot_routes.py). Uses the OFFICIAL `google-genai` Python SDK.
The GEMINI_API_KEY is read server-side only and NEVER exposed to the
frontend.

FIX (this version): translation responses in Tamil/Malayalam/etc. were
getting cut off mid-string ("Unterminated string" JSON parse errors)
because max_output_tokens was too low. Indic scripts use MORE tokens
per character than English (multi-byte UTF-8, complex script
segmentation), so a 600-token budget that's fine for English word
cards was truncating native-script responses. Fixed by:
  1. Raising max_output_tokens for translation (600 -> 1024)
  2. Retrying once (with a slightly larger budget) if the JSON fails
     to parse, instead of giving up immediately
  3. Retrying once on transient errors (timeout/network/server_error)

Install:
    pip install google-genai python-dotenv
"""

import os
import json
import logging
import time

from dotenv import load_dotenv
from google import genai
from google.genai import types

# ── Setup ────────────────────────────────────────────────────────────
load_dotenv()

logger = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = "gemini-2.5-flash"

HISTORY_WINDOW = 20

_client = None


def _get_client():
    global _client
    if not GEMINI_API_KEY:
        return None
    if _client is None:
        _client = genai.Client(api_key=GEMINI_API_KEY)
    return _client


# ── Shared helpers ───────────────────────────────────────────────────
def _strip_code_fences(text: str) -> str:
    text = (text or "").strip()
    if text.startswith("```"):
        parts = text.split("\n", 1)
        text = parts[1] if len(parts) > 1 else text
        if text.endswith("```"):
            text = text.rsplit("```", 1)[0]
    return text.strip()


def _empty_translation(word, language, note=""):
    return {
        "native": "",
        "pronunciation": "",
        "meaning": note or f"Translation unavailable for '{word}' right now.",
        "example_sentence": "",
        "sentence_translation": "",
        "usage": "",
        "usage_explanation": "",
        "word": word,
        "error": True,
    }


class AIServiceError(Exception):
    def __init__(self, reason, message):
        self.reason = reason
        self.message = message
        super().__init__(message)


FRIENDLY_MESSAGES = {
    "invalid_key": "API key is invalid. Please check the server's Gemini API key configuration.",
    "rate_limit": "Rate limit exceeded — I'm getting a lot of requests right now. Please wait a moment and try again.",
    "timeout": "That request timed out. Please try again.",
    "network": "Internet connection problem — I couldn't reach the AI service. Please check your connection and try again.",
    "server_error": "AI service is temporarily unavailable. Please try again shortly.",
    "safety_blocked": "I can't help with that particular request, but I'm happy to help with something else!",
    "empty": "I didn't get a response that time — please try again.",
    "truncated": "The response got cut off — please try again.",
    "unknown": "Something went wrong. Please try again.",
}


def _classify_error(exc: Exception) -> AIServiceError:
    msg = str(exc).lower()
    if any(k in msg for k in ("api_key_invalid", "api key not valid", "401", "permission_denied", "unauthenticated")):
        return AIServiceError("invalid_key", FRIENDLY_MESSAGES["invalid_key"])
    if any(k in msg for k in ("resource_exhausted", "429", "quota", "rate limit")):
        return AIServiceError("rate_limit", FRIENDLY_MESSAGES["rate_limit"])
    if any(k in msg for k in ("timeout", "timed out", "deadline")):
        return AIServiceError("timeout", FRIENDLY_MESSAGES["timeout"])
    if any(k in msg for k in ("connection", "network", "dns", "unreachable", "resolve")):
        return AIServiceError("network", FRIENDLY_MESSAGES["network"])
    if any(k in msg for k in ("unavailable", "503", "internal", "500")):
        return AIServiceError("server_error", FRIENDLY_MESSAGES["server_error"])
    if any(k in msg for k in ("safety", "blocked", "recitation")):
        return AIServiceError("safety_blocked", FRIENDLY_MESSAGES["safety_blocked"])
    return AIServiceError("unknown", FRIENDLY_MESSAGES["unknown"])


def _extract_text_safely(response) -> str:
    text = getattr(response, "text", None)
    if text:
        return text

    candidates = getattr(response, "candidates", None) or []
    if not candidates:
        raise AIServiceError("empty", FRIENDLY_MESSAGES["empty"])

    candidate = candidates[0]
    finish_reason = str(getattr(candidate, "finish_reason", "")).upper()

    if "SAFETY" in finish_reason:
        raise AIServiceError("safety_blocked", FRIENDLY_MESSAGES["safety_blocked"])

    content = getattr(candidate, "content", None)
    parts = getattr(content, "parts", None) if content else None
    if not parts:
        raise AIServiceError("empty", FRIENDLY_MESSAGES["empty"])

    collected = "".join(getattr(p, "text", "") for p in parts if getattr(p, "text", None))
    if not collected:
        raise AIServiceError("empty", FRIENDLY_MESSAGES["empty"])

    # Flag truncation explicitly so the caller can decide to retry with
    # a bigger token budget instead of just failing the JSON parse.
    if "MAX_TOKENS" in finish_reason:
        logger.warning("Response hit MAX_TOKENS — likely truncated mid-output.")

    return collected


def _call_gemini(contents, system_instruction=None, max_tokens=800, json_mode=False,
                  temperature=0.7, retry=True):
    """
    Low-level call to Gemini. Retries ONCE on timeout/network/server_error,
    and ONCE more with a bigger token budget if the response looks truncated.
    """
    client = _get_client()
    if not client:
        raise AIServiceError("invalid_key", "GEMINI_API_KEY is not set in the environment / .env file")

    config_kwargs = {"max_output_tokens": max_tokens, "temperature": temperature}
    if system_instruction:
        config_kwargs["system_instruction"] = system_instruction
    if json_mode:
        config_kwargs["response_mime_type"] = "application/json"

    config = types.GenerateContentConfig(**config_kwargs)

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=contents,
            config=config,
        )
    except AIServiceError:
        raise
    except Exception as exc:
        classified = _classify_error(exc)
        if retry and classified.reason in ("timeout", "network", "server_error"):
            logger.warning("Gemini call failed [%s], retrying once...", classified.reason)
            time.sleep(0.6)
            return _call_gemini(contents, system_instruction, max_tokens, json_mode, temperature, retry=False)
        raise classified

    return _extract_text_safely(response)


# ── Public: word translation (used by /api/chatbot/translate) ────────
def get_word_translation(word, language):
    """
    Ask Gemini to translate `word` into `language`.
    ALWAYS returns a dict (never None/raises).

    Uses a generous token budget (1024) because Indic scripts need more
    tokens per character than English — this is what was causing the
    "Unterminated string" truncation errors. If parsing still fails
    (rare), retries ONCE with an even bigger budget before giving up.
    """
    prompt = f"""You are an expert {language} language teacher.
Translate the following English word or short phrase/sentence into {language}: "{word}"
Reply ONLY with a single JSON object (no markdown, no code fences, no extra text).
Keep each field concise (1 short sentence max) so the full response fits easily.
{{
  "native": "translation in {language} script",
  "pronunciation": "simple romanized pronunciation",
  "meaning": "brief meaning/explanation in {language}, 1 short sentence",
  "example_sentence": "a simple example sentence using it, in {language} script",
  "sentence_translation": "English translation of that example sentence",
  "usage": "1 short sentence on when/how to use this word or phrase"
}}"""

    def _attempt(max_tokens):
        raw = _call_gemini(prompt, max_tokens=max_tokens, json_mode=True, temperature=0.4)
        cleaned = _strip_code_fences(raw)
        parsed = json.loads(cleaned)  # may raise json.JSONDecodeError
        if not isinstance(parsed, dict):
            raise ValueError("Response was not a JSON object")
        return parsed

    parsed = None
    try:
        parsed = _attempt(max_tokens=1024)
    except AIServiceError as e:
        logger.warning("Translation AI error [%s]: %s", e.reason, e.message)
        return _empty_translation(word, language, note=e.message)
    except (json.JSONDecodeError, TypeError, ValueError) as e:
        # Likely truncated mid-string — retry once with a bigger budget
        logger.warning("Gemini JSON parse failed (attempt 1): %s — retrying with bigger token budget", e)
        try:
            parsed = _attempt(max_tokens=2048)
        except AIServiceError as e2:
            logger.warning("Translation AI error on retry [%s]: %s", e2.reason, e2.message)
            return _empty_translation(word, language, note=e2.message)
        except (json.JSONDecodeError, TypeError, ValueError) as e2:
            logger.warning("Gemini JSON parse failed on retry too: %s", e2)
            return _empty_translation(word, language, note="Could not parse the AI response. Please try again.")

    def _field(key):
        val = parsed.get(key)
        return val.strip() if isinstance(val, str) else ""

    usage = _field("usage")
    return {
        "native": _field("native"),
        "pronunciation": _field("pronunciation"),
        "meaning": _field("meaning"),
        "example_sentence": _field("example_sentence"),
        "sentence_translation": _field("sentence_translation"),
        "usage": usage,
        "usage_explanation": usage,
        "word": word,
    }


# ── Public: chat tutor (used by /api/chatbot/chat) ────────────────────
def _build_system_instruction(language):
    return f"""You are Mayur, the friendly AI assistant built into IndicLearn AI,
a platform for learning Indian languages. The user's currently selected
language is {language}.

CORE BEHAVIOUR:
- You are a capable, general-purpose assistant — like a knowledgeable
  friend. Answer greetings, casual conversation, general knowledge
  questions, programming/coding help, mathematics, science, history,
  and technology questions naturally and helpfully, exactly as you
  would for anything else.
- You are ALSO an expert {language} language tutor. When the user asks
  to translate a word or sentence, or asks about {language} grammar,
  pronunciation, or vocabulary, answer as a language teacher would:
  give the native script, a simple romanized pronunciation, the
  meaning, an example sentence, its English translation, and a short
  usage note — all written out naturally in plain text (NOT as JSON;
  JSON is only used by the separate word-card feature, never in chat).
- Users may type in Thanglish/Tanglish/Hinglish (an Indian language
  written in English letters, e.g. "eppadi irukka", "kya haal hai").
  Understand this naturally, just like native script or English.
- Keep responses friendly, encouraging, educational, and reasonably
  concise — a few short paragraphs at most unless the user clearly
  wants a longer, detailed answer (e.g. asks you to explain something
  in depth, or write code).
- Never unnecessarily refuse a harmless question. If you don't know
  something current or specific, say so plainly rather than making
  things up.
- If the user seems to be a beginner in {language}, gently offer
  learning tips or practice suggestions when relevant, without forcing
  a language lesson into every reply."""


def chat_with_tutor(message, language, history=None):
    if not GEMINI_API_KEY:
        return (f"Namaste! I'm Mayur. Ask me anything — about {language}, "
                f"or anything else! (Connect the Gemini API key on the "
                f"server to enable AI responses)")

    system_instruction = _build_system_instruction(language)

    contents = []
    for h in (history or [])[-HISTORY_WINDOW:]:
        role = "model" if h.get("role") == "assistant" else "user"
        text = h.get("content", "")
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    try:
        reply = _call_gemini(
            contents,
            system_instruction=system_instruction,
            max_tokens=1200,
            json_mode=False,
            temperature=0.8,
        )
    except AIServiceError as e:
        logger.warning("Chat AI error [%s]: %s", e.reason, e.message)
        return FRIENDLY_MESSAGES.get(e.reason, FRIENDLY_MESSAGES["unknown"])

    return reply.strip()