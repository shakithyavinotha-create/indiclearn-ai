"""
utils/page_auth.py — protects server-rendered HTML pages (not API
endpoints, those already use @jwt_required()). If the JWT cookie is
missing or invalid, the user is redirected to /login?next=<the page
they wanted>, so after logging in they land back where they intended
to go instead of always going to the home page.
"""

from functools import wraps
from flask import redirect, url_for, request
from flask_jwt_extended import verify_jwt_in_request


def page_login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        try:
            verify_jwt_in_request(locations=["cookies"])
        except Exception:
            next_target = request.full_path.rstrip("?") if request.query_string else request.path
            return redirect(url_for("login", next=next_target, msg="learn"))
        return f(*args, **kwargs)
    return wrapper