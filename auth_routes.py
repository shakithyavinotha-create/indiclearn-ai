import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, jwt_required, get_jwt_identity,
    set_access_cookies, unset_jwt_cookies,
)
from database import db
from models.user import User
from models.progress import Progress
from utils.helpers import success, error

auth_bp = Blueprint('auth', __name__)

# Only allow real Gmail addresses (blocks fake/random domains)
EMAIL_REGEX = re.compile(r'^[a-zA-Z0-9_.+-]+@gmail\.com$')


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = (data.get('username') or '').strip()
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password', '')
    language = data.get('language', 'Hindi')
    avatar   = data.get('avatar', '😊')

    if not username or not email or not password:
        return error("Username, email and password are required")

    # --- NEW: only Gmail addresses allowed ---
    if not EMAIL_REGEX.match(email):
        return error("Please register with a valid Gmail address (e.g. name@gmail.com)")

    if len(password) < 6:
        return error("Password must be at least 6 characters")
    if User.query.filter_by(email=email).first():
        return error("An account with this email already exists. Please log in instead.")

    user = User(username=username, email=email, language=language, avatar=avatar)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    prog = Progress(user_id=user.id)
    db.session.add(prog)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    resp = jsonify({
        "success": True,
        "message": "Registration successful",
        "data": {"token": token, "user": user.to_dict()}
    })
    set_access_cookies(resp, token)
    return resp, 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data     = request.get_json() or {}
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return error("Email and password are required")

    user = User.query.filter_by(email=email).first()
    if not user:
        return error("Email not found. Please register first.", 404)

    if not user.check_password(password):
        return error("Incorrect email or password.", 401)

    token = create_access_token(identity=str(user.id))
    resp = jsonify({
        "success": True,
        "message": "Login successful",
        "data": {"token": token, "user": user.to_dict()}
    })
    set_access_cookies(resp, token)
    return resp, 200


@auth_bp.route('/logout', methods=['POST'])
def logout():
    resp = jsonify({"success": True, "message": "Logged out"})
    unset_jwt_cookies(resp)
    return resp, 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    user = User.query.get(int(get_jwt_identity()))
    if not user:
        return error("User not found", 404)
    return success(user.to_dict())


@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_me():
    user = User.query.get(int(get_jwt_identity()))
    if not user:
        return error("User not found", 404)
    data = request.get_json() or {}
    if 'language' in data:
        user.language = data['language']
    if 'avatar' in data:
        user.avatar = data['avatar']
    if 'username' in data and data['username']:
        user.username = data['username']
    db.session.commit()
    return success(user.to_dict(), "Profile updated")