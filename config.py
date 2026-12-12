
import os
from dotenv import load_dotenv
from datetime import timedelta

load_dotenv()

def _fix_db_url(url):
    if url and url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    return url

IS_PRODUCTION = (
    os.environ.get("RENDER", "") != ""
    or os.environ.get("FLASK_ENV") == "production"
)

DATABASE_URL = os.environ.get("DATABASE_URL")

if DATABASE_URL:
    DATABASE_URL = _fix_db_url(DATABASE_URL)
elif IS_PRODUCTION:
    raise RuntimeError(
        "DATABASE_URL is missing. Add it in Render Environment Variables."
    )
else:
    DATABASE_URL = "postgresql://postgres:ROOT@localhost:5432/indiclearn_ai"


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "local-dev-secret")
    DEBUG = os.environ.get("DEBUG", "False") == "True" and not IS_PRODUCTION

    SQLALCHEMY_DATABASE_URI = DATABASE_URL
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
    }

    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "local-dev-jwt-secret")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)
    JWT_TOKEN_LOCATION = ["headers", "cookies"]
    JWT_COOKIE_SECURE = IS_PRODUCTION
    JWT_COOKIE_CSRF_PROTECT = False
    JWT_COOKIE_SAMESITE = "Lax"
    JWT_ACCESS_COOKIE_PATH = "/"
    JWT_SESSION_COOKIE = False

    GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

    MAIL_SERVER = "smtp.gmail.com"
    MAIL_PORT = 587
    MAIL_USE_TLS = True
    MAIL_USERNAME = os.environ.get("MAIL_USERNAME")
    MAIL_PASSWORD = os.environ.get("MAIL_PASSWORD")
    MAIL_DEFAULT_SENDER = os.environ.get("MAIL_USERNAME")

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS",
            "http://127.0.0.1:5000,http://localhost:5000"
        ).split(",")
        if origin.strip()
    ]
    _render_url = os.environ.get("RENDER_EXTERNAL_URL", "").strip()
    if _render_url and _render_url not in CORS_ORIGINS:
        CORS_ORIGINS.append(_render_url)
