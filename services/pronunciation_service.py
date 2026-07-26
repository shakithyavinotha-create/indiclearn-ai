LANG_CODE_MAP = {
    'Tamil':     'ta-IN', 'Hindi':    'hi-IN', 'Telugu':   'te-IN',
    'Kannada':   'kn-IN', 'Malayalam':'ml-IN', 'Bengali':  'bn-IN',
    'Marathi':   'mr-IN', 'Gujarati': 'gu-IN', 'Punjabi':  'pa-IN',
    'Urdu':      'ur-IN', 'Nepali':   'ne-NP', 'Sanskrit': 'sa-IN',
}

def get_lang_code(language_name):
    return LANG_CODE_MAP.get(language_name, 'hi-IN')

def get_pronunciation_info(word, language_name):
    """Returns info for browser-side TTS — no server audio needed."""
    return {
        'word':      word,
        'lang_code': get_lang_code(language_name),
        'tts_engine': 'browser',
        'note': 'Use window.speechSynthesis with lang code on frontend'
    }
