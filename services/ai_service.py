
"""
AI Service — Google Gemini Integration
IndicLearn AI
"""

import os
import json
import logging
import ssl
import time

import certifi
from dotenv import load_dotenv
from google import genai
from google.genai import types

# Setup
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, ".env"))

logger = logging.getLogger(__name__)

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-4-hydrogen")

HISTORY_WINDOW = 20

_client = None
_client_api_key = None


def _build_ssl_context() -> ssl.SSLContext:
    """Create a verified SSLContext using certifi plus Windows CA stores when present."""
    ctx = ssl.create_default_context(cafile=certifi.where())
    if hasattr(ssl, "enum_certificates"):
        for store in ("ROOT", "CA"):
            try:
                for cert_bytes, encoding, _trust in ssl.enum_certificates(store):
                    if encoding == "x509_asn":
                        try:
                            ctx.load_verify_locations(cadata=cert_bytes)
                        except ssl.SSLError:
                            pass
            except OSError:
                pass
    return ctx


def _get_client():
    global _client, _client_api_key

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    if _client is None or _client_api_key != api_key:
        _client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                client_args={"verify": _build_ssl_context()},
                timeout=25000,
            ),
        )
        _client_api_key = api_key

    return _client


# Shared helpers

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
    "invalid_key": "API key is invalid or missing. Please check the server's Gemini API key configuration.",
    "rate_limit": "Rate limit exceeded. Please wait a moment and try again.",
    "timeout": "That request timed out. Please try again.",
    "ssl": "Secure SSL connection to Gemini AI could not be verified. Please check system certificates.",
    "network": "Network connection problem while reaching Gemini AI. Please check your internet connection.",
    "server_error": "AI service is temporarily unavailable. Please try again shortly.",
    "safety_blocked": "I can't help with that particular request.",
    "empty": "I didn't get a response that time. Please try again.",
    "truncated": "The response got cut off. Please try again.",
    "unknown": "Something went wrong. Please try again.",
}


def _classify_error(exc: Exception) -> AIServiceError:

    msg = f"{type(exc).__name__}: {exc}".lower()

    if any(k in msg for k in (
        "api_key_invalid", "api key not valid", "401", "403",
        "permission_denied", "unauthenticated", "invalid argument"
    )) and "key" in msg or any(k in msg for k in (
        "api_key_invalid", "api key not valid", "401",
        "permission_denied", "unauthenticated"
    )):
        return AIServiceError("invalid_key", FRIENDLY_MESSAGES["invalid_key"])

    if any(k in msg for k in (
        "resource_exhausted", "429", "quota", "rate limit", "too many requests"
    )):
        return AIServiceError("rate_limit", FRIENDLY_MESSAGES["rate_limit"])

    if any(k in msg for k in ("timeout", "timed out", "deadline")):
        return AIServiceError("timeout", FRIENDLY_MESSAGES["timeout"])

    if any(k in msg for k in (
        "certificate_verify_failed", "certificate verify failed", "ssl", "tls"
    )):
        return AIServiceError("ssl", FRIENDLY_MESSAGES["ssl"])

    if any(k in msg for k in (
        "connection", "connecterror", "network", "dns", "unreachable", "resolve", "socket", "eof"
    )):
        return AIServiceError("network", FRIENDLY_MESSAGES["network"])

    if any(k in msg for k in ("unavailable", "503", "internal", "500")):
        return AIServiceError("server_error", FRIENDLY_MESSAGES["server_error"])

    if any(k in msg for k in ("safety", "blocked", "recitation")):
        return AIServiceError("safety_blocked", FRIENDLY_MESSAGES["safety_blocked"])

    logger.exception("Unknown Gemini error: %s", exc)

    return AIServiceError("unknown", FRIENDLY_MESSAGES["unknown"])


def _extract_text_safely(response) -> str:

    text = getattr(response, "text", None)

    if text:
        return text

    candidates = getattr(response, "candidates", None) or []

    if not candidates:
        raise AIServiceError("empty", FRIENDLY_MESSAGES["empty"])

    candidate = candidates[0]

    finish_reason = str(
        getattr(candidate, "finish_reason", "")
    ).upper()

    if "SAFETY" in finish_reason:
        raise AIServiceError(
            "safety_blocked",
            FRIENDLY_MESSAGES["safety_blocked"]
        )

    content = getattr(candidate, "content", None)
    parts = getattr(content, "parts", None) if content else None

    if not parts:
        raise AIServiceError("empty", FRIENDLY_MESSAGES["empty"])

    collected = "".join(
        getattr(p, "text", "")
        for p in parts
        if getattr(p, "text", None)
    )

    if not collected:
        raise AIServiceError("empty", FRIENDLY_MESSAGES["empty"])

    if "MAX_TOKENS" in finish_reason:
        logger.warning("Gemini response reached MAX_TOKENS.")

    return collected


def _call_gemini(
    contents,
    system_instruction=None,
    max_tokens=800,
    json_mode=False,
    json_schema=None,
    temperature=0.7,
    retry=True,
    model_name=None
):

    client = _get_client()

    if not client:
        raise AIServiceError(
            "invalid_key",
            "GEMINI_API_KEY is missing from the server environment."
        )

    active_model = model_name or MODEL_NAME

    config_kwargs = {
        "max_output_tokens": max_tokens,
        "temperature": temperature
    }

    if system_instruction:
        config_kwargs["system_instruction"] = system_instruction

    if json_mode:
        config_kwargs["response_mime_type"] = "application/json"
        if json_schema:
            config_kwargs["response_json_schema"] = json_schema

    config = types.GenerateContentConfig(**config_kwargs)

    try:

        response = client.models.generate_content(
            model=active_model,
            contents=contents,
            config=config
        )

    except Exception as exc:

        classified = _classify_error(exc)

        if retry and classified.reason in (
            "timeout", "network", "server_error"
        ):
            next_model = FALLBACK_MODEL if (FALLBACK_MODEL and active_model != FALLBACK_MODEL) else active_model
            logger.warning(
                "Gemini error [%s] on %s. Retrying once on %s.",
                classified.reason,
                active_model,
                next_model,
            )

            time.sleep(0.5)

            return _call_gemini(
                contents,
                system_instruction,
                max_tokens,
                json_mode,
                json_schema,
                temperature,
                retry=False,
                model_name=next_model,
            )

        raise classified

    return _extract_text_safely(response)


# Word translation

TRANSLATION_SCHEMA = {
    "type": "OBJECT",
    "required": [
        "word",
        "native",
        "pronunciation",
        "meaning",
        "example_sentence",
        "sentence_translation",
        "usage",
        "similar_words",
    ],
    "properties": {
        "word": {"type": "STRING", "description": "The English word or clarified interpretation if misspelled/unclear"},
        "native": {"type": "STRING", "description": "Translation in the target Indian language native script"},
        "pronunciation": {"type": "STRING", "description": "Clear romanized pronunciation"},
        "meaning": {"type": "STRING", "description": "Meaning explained in the target Indian language with English clarity"},
        "example_sentence": {"type": "STRING", "description": "Natural example sentence in the target Indian language native script"},
        "sentence_translation": {"type": "STRING", "description": "English translation of the example sentence"},
        "usage": {"type": "STRING", "description": "Short usage or cultural explanation, including a note if the input looked like a typo or unclear word"},
        "similar_words": {"type": "ARRAY", "items": {"type": "STRING"}, "description": "2 to 4 related words in the target language"},
    },
}


def get_word_translation(word, language):

    prompt = f"""
You are an expert {language} language teacher helping a learner.

Analyze this English input: "{word}"
Target Indian language: {language}

Rules:
- If the input is a valid English word or short phrase, translate it accurately into {language}.
- If the input looks like a typo, slang, or unclear word (for example "hoo" meaning "who" or an exclamation), politely clarify the closest likely English meaning in `word` and `usage` and provide the helpful {language} translation, pronunciation, meaning in {language}, and example sentences.
- If the input is completely meaningless or gibberish, still respond gracefully in the JSON fields (explain in `usage` and `meaning` that it is unclear and suggest trying a standard English word, while giving a polite {language} greeting or fallback example).
- Ensure `native`, `meaning`, and `example_sentence` use authentic {language} native script, `pronunciation` uses clear romanization, and `sentence_translation` is in English.
"""

    def _attempt(max_tokens):

        raw = _call_gemini(
            prompt,
            max_tokens=max_tokens,
            json_mode=True,
            json_schema=TRANSLATION_SCHEMA,
            temperature=0.4
        )

        cleaned = _strip_code_fences(raw)

        parsed = json.loads(cleaned)

        if not isinstance(parsed, dict):
            raise ValueError("Response was not a JSON object")

        return parsed

    parsed = None

    try:

        parsed = _attempt(max_tokens=2048)

    except AIServiceError as e:

        logger.warning(
            "Translation AI error [%s]: %s",
            e.reason,
            e.message
        )

        return _empty_translation(word, language, note=e.message)

    except (json.JSONDecodeError, TypeError, ValueError) as e:

        logger.warning(
            "Gemini JSON parse failed: %s. Retrying.",
            e
        )

        try:

            parsed = _attempt(max_tokens=4096)

        except AIServiceError as e2:

            logger.warning(
                "Translation retry error [%s]: %s",
                e2.reason,
                e2.message
            )

            return _empty_translation(word, language, note=e2.message)

        except (json.JSONDecodeError, TypeError, ValueError) as e2:

            logger.warning("Gemini JSON parse failed again: %s", e2)

            return _empty_translation(
                word,
                language,
                note="Could not parse the AI response. Please try again."
            )

    def _field(key):

        val = parsed.get(key)

        return val.strip() if isinstance(val, str) else ""

    usage = _field("usage")
    similar = parsed.get("similar_words")
    if not isinstance(similar, list):
        similar = []
    similar = [str(s).strip() for s in similar if str(s).strip()][:5]

    return {
        "native": _field("native"),
        "pronunciation": _field("pronunciation"),
        "meaning": _field("meaning"),
        "example_sentence": _field("example_sentence"),
        "sentence_translation": _field("sentence_translation"),
        "usage": usage,
        "usage_explanation": usage,
        "similar_words": similar,
        "word": _field("word") or word,
    }


# Chat tutor

def _build_system_instruction(language):

    return f"""
You are Mayur, the friendly AI assistant built into IndicLearn AI.

The user's selected language is {language}.

You are a helpful general-purpose assistant.

You can help with:
- Language learning
- Translation
- Grammar
- Pronunciation
- Programming
- Mathematics
- Science
- History
- Technology
- General questions

Understand English, Tamil written in English letters,
and other Indian language transliterations.

When teaching {language}, provide:
- Native script
- Pronunciation
- Meaning
- Example sentence
- English translation
- Usage explanation

Keep responses friendly, educational and concise.
"""


def chat_with_tutor(message, language, history=None):

    if not os.getenv("GEMINI_API_KEY", "").strip():

        return (
            f"Namaste! I'm Mayur. Ask me anything about {language}. "
            "Please configure the Gemini API key on the server."
        )

    system_instruction = _build_system_instruction(language)

    contents = []

    for h in (history or [])[-HISTORY_WINDOW:]:

        role = "model" if h.get("role") == "assistant" else "user"

        text = h.get("content", "")

        if text:
            contents.append({
                "role": role,
                "parts": [{"text": text}]
            })

    contents.append({
        "role": "user",
        "parts": [{"text": message}]
    })

    try:

        reply = _call_gemini(
            contents,
            system_instruction=system_instruction,
            max_tokens=1200,
            json_mode=False,
            temperature=0.8
        )

    except AIServiceError as e:

        logger.warning(
            "Chat AI error [%s]: %s",
            e.reason,
            e.message
        )

        return FRIENDLY_MESSAGES.get(
            e.reason,
            FRIENDLY_MESSAGES["unknown"]
        )

    return reply.strip()
