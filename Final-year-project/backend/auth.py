import os
import jwt
import bcrypt
from functools import wraps
from datetime import datetime, timedelta, timezone
from flask import request, jsonify

from database import (
    insert_user,
    get_user_by_email,
    get_user_by_id,
)


# ─────────────────────────────────────────────────────────────
# Config
# ─────────────────────────────────────────────────────────────

JWT_SECRET    = os.getenv("JWT_SECRET", "talentflow-super-secret-change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_H  = 168   # 7 days


# ─────────────────────────────────────────────────────────────
# Token helpers
# ─────────────────────────────────────────────────────────────

def _issue_token(user_id: str, email: str, name: str) -> str:
    payload = {
        "sub":   user_id,
        "email": email,
        "name":  name,
        "iat":   datetime.now(timezone.utc),
        "exp":   datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRY_H),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_token(token: str) -> dict | None:
    """
    Decode and validate a JWT.
    Returns the payload dict on success, None on failure.
    """
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


# ─────────────────────────────────────────────────────────────
# Register
# ─────────────────────────────────────────────────────────────

def register_user(name: str, email: str, password: str) -> dict:
    """
    Hash the password, insert user, and return a token + user info.
    Raises ValueError if email is already taken.
    """
    # Check duplicate
    if get_user_by_email(email.strip().lower()):
        raise ValueError("An account with this email already exists.")

    # Hash
    pw_hash = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt(rounds=12),
    ).decode("utf-8")

    # Persist
    user_id = insert_user(
        name=name.strip(),
        email=email.strip().lower(),
        password_hash=pw_hash,
    )

    token = _issue_token(user_id, email.strip().lower(), name.strip())

    return {
        "token": token,
        "user": {
            "id":    user_id,
            "name":  name.strip(),
            "email": email.strip().lower(),
        },
    }


# ─────────────────────────────────────────────────────────────
# Login
# ─────────────────────────────────────────────────────────────

def login_user(email: str, password: str) -> dict:
    """
    Verify credentials and return a token + user info.
    Raises ValueError on bad credentials.
    """
    user = get_user_by_email(email.strip().lower())

    if not user:
        raise ValueError("No account found with this email.")

    if not bcrypt.checkpw(
        password.encode("utf-8"),
        user["password_hash"].encode("utf-8"),
    ):
        raise ValueError("Incorrect password.")

    token = _issue_token(user["id"], user["email"], user["name"])

    return {
        "token": token,
        "user": {
            "id":    user["id"],
            "name":  user["name"],
            "email": user["email"],
        },
    }


# ─────────────────────────────────────────────────────────────
# Route decorator
# ─────────────────────────────────────────────────────────────

def token_required(f):
    """
    Flask decorator that checks the Authorization: Bearer <token> header.
    Injects `current_user` (dict from DB) as the first argument.
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")

        if not auth_header.startswith("Bearer "):
            return jsonify({"success": False, "error": "Missing token."}), 401

        token = auth_header[7:]   # strip "Bearer "
        payload = verify_token(token)

        if payload is None:
            return jsonify({"success": False, "error": "Invalid or expired token."}), 401

        user = get_user_by_id(payload["sub"])
        if not user:
            return jsonify({"success": False, "error": "User not found."}), 401

        return f(user, *args, **kwargs)

    return decorated
