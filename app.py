from flask import Flask, render_template
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from config import Config
from database import init_db
from utils.page_auth import page_login_required

# Import all models
from models.user import User
from models.language import Language
from models.lesson import Lesson
from models.word import Word
from models.quiz import Quiz
from models.progress import Progress
from models.lesson_progress import LessonProgress
from models.certificate import Certificate

# Import blueprints
from routes.auth_routes import auth_bp
from routes.language_routes import lang_bp
from routes.lesson_routes import lesson_bp
from routes.word_routes import word_bp
from routes.quiz_routes import quiz_bp
from routes.progress_routes import progress_bp
from routes.chatbot_routes import chatbot_bp
from routes.certificate_routes import cert_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(
        app,
        origins=Config.CORS_ORIGINS,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        supports_credentials=True,
    )

    JWTManager(app)
    init_db(app)

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(lang_bp, url_prefix="/api/languages")
    app.register_blueprint(lesson_bp, url_prefix="/api/lessons")
    app.register_blueprint(word_bp, url_prefix="/api/words")
    app.register_blueprint(quiz_bp, url_prefix="/api/quiz")
    app.register_blueprint(progress_bp, url_prefix="/api/progress")
    app.register_blueprint(chatbot_bp, url_prefix="/api/chatbot")
    app.register_blueprint(cert_bp, url_prefix="/api/certificates")

    # -----------------------------------------------------------------
    # HTML page routes:
    # Public pages (Home, About, Languages catalog, Login) open freely
    # without requiring authentication so visitors can explore all 22
    # Indian languages.
    # All learning features (Learn, Levels 1-3, Quiz, Vocab AI Tutor,
    # Progress, Dashboard, Profile, Certificates) require login.
    # -----------------------------------------------------------------
    @app.route("/")
    def home():
        return render_template("index.html")

    @app.route("/about")
    def about():
        return render_template("about.html")

    @app.route("/login")
    def login():
        return render_template("login.html")

    @app.route("/language")
    def language():
        return render_template("language.html")

    @app.route("/learn")
    @page_login_required
    def learn():
        return render_template("learn.html")

    @app.route("/level1")
    @page_login_required
    def level1():
        return render_template("level1.html")

    @app.route("/level2")
    @page_login_required
    def level2():
        return render_template("level2.html")

    @app.route("/level3")
    @page_login_required
    def level3():
        return render_template("level3.html")

    @app.route("/quiz")
    @page_login_required
    def quiz():
        return render_template("quiz.html")

    @app.route("/progress")
    @page_login_required
    def progress():
        return render_template("progress.html")

    @app.route("/dashboard")
    @page_login_required
    def dashboard():
        return render_template("progress.html")

    @app.route("/profile")
    @page_login_required
    def profile():
        return render_template("progress.html")

    @app.route("/certificate")
    @page_login_required
    def certificate():
        return render_template("certificate.html")

    @app.route("/vocab-chat")
    @page_login_required
    def vocab_chat():
        return render_template("vocab-chat.html")

    @app.route("/api/health")
    def health():
        return {"success": True, "message": "IndicLearn AI Backend running!"}

    return app


app = create_app()

if __name__ == "__main__":
    print("🚀 IndicLearn AI Backend starting on http://localhost:5000")
    app.run(host="0.0.0.0", port=5000, debug=True, use_reloader=False)