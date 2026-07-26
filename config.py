import os
from dotenv import load_dotenv
from datetime import timedelta

load_dotenv()

def _fix_db_url(url):
    # Render (and Heroku) give postgres:// but SQLAlchemy 2.x needs postgresql://
    if url and url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    return url

IS_PRODUCTION = os.environ.get('RENDER', '') != '' or os.environ.get('FLASK_ENV') == 'production'

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'indiclearn-shakithya')
    DEBUG = os.environ.get('DEBUG', 'True') == 'True' and not IS_PRODUCTION

    SQLALCHEMY_DATABASE_URI = _fix_db_url(os.environ.get(
        'DATABASE_URL',
        'postgresql://postgres:ROOT@localhost:5432/indiclearn_ai'
    ))
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'indiclearn-jwt-s')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)
    JWT_TOKEN_LOCATION = ["headers", "cookies"]
    JWT_COOKIE_SECURE = IS_PRODUCTION      # True on Render (HTTPS), False locally
    JWT_COOKIE_CSRF_PROTECT = False
    JWT_COOKIE_SAMESITE = "Lax"
    JWT_ACCESS_COOKIE_PATH = "/"
    JWT_SESSION_COOKIE = False

    GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')

    MAIL_SERVER = "smtp.gmail.com"
    MAIL_PORT = 587
    MAIL_USE_TLS = True
    MAIL_USERNAME = os.environ.get("MAIL_USERNAME")
    MAIL_PASSWORD = os.environ.get("MAIL_PASSWORD")
    MAIL_DEFAULT_SENDER = os.environ.get("MAIL_USERNAME")

    # Add your live Render URL here once you have it, e.g.
    # 'https://indiclearn-ai.onrender.com'
    CORS_ORIGINS = [
        'http://127.0.0.1:5000',
        'http://localhost:5000',
    ]