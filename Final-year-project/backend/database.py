import os
from datetime import datetime, timezone
from pymongo import MongoClient
from dotenv import load_dotenv

# Load variables from .env file explicitly using absolute path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

# Fetch the MONGO_URI
MONGO_URI = os.getenv("MONGO_URI")

# Initialize MongoDB client
client = MongoClient(MONGO_URI)

# Select database and collections
db = client["talentflow_db"]
users_collection = db["users"]
resumes_collection = db["resumes"]

# Create indexes on email and user_id
users_collection.create_index("email", unique=True)
resumes_collection.create_index("user_id")


# ─────────────────────────────────────────────────────────────
# User helpers
# ─────────────────────────────────────────────────────────────

def insert_user(name: str, email: str, password_hash: str) -> str:
    """Insert a new user document and return the new user id as string."""
    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "name": name,
        "email": email,
        "password_hash": password_hash,
        "created_at": now
    }
    result = users_collection.insert_one(user_doc)
    return str(result.inserted_id)


def get_user_by_email(email: str) -> dict | None:
    """Return a user document dict or None."""
    user = users_collection.find_one({"email": email})
    if user:
        user["id"] = str(user["_id"])
        del user["_id"]
    return user


def get_user_by_id(user_id: str) -> dict | None:
    """Return a user document dict or None."""
    from bson import ObjectId
    try:
        user = users_collection.find_one({"_id": ObjectId(user_id)})
        if user:
            user["id"] = str(user["_id"])
            del user["_id"]
        return user
    except Exception:
        return None


# ─────────────────────────────────────────────────────────────
# Resume helpers
# ─────────────────────────────────────────────────────────────

def insert_resume(
    user_id: str | None,
    original_name: str,
    file_type: str,
    file_size: int,
    parsed_data: dict,
    ats_data: dict,
    job_description: str,
) -> str:
    """Insert a resume document and return the new document id as string."""
    now = datetime.now(timezone.utc).isoformat()
    resume_doc = {
        "user_id": user_id,
        "original_name": original_name,
        "file_type": file_type,
        "file_size": file_size,
        "parsed_data": parsed_data,
        "ats_data": ats_data,
        "job_description": job_description,
        "uploaded_at": now
    }
    result = resumes_collection.insert_one(resume_doc)
    return str(result.inserted_id)


def get_resumes_by_user(user_id: str, limit: int = 10) -> list[dict]:
    """Return the most recent resumes for a user."""
    cursor = resumes_collection.find({"user_id": user_id}).sort("uploaded_at", -1).limit(limit)
    result = []
    for doc in cursor:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        result.append(doc)
    return result


def get_resume_by_id(resume_id: str) -> dict | None:
    """Return a single resume document or None."""
    from bson import ObjectId
    try:
        doc = resumes_collection.find_one({"_id": ObjectId(resume_id)})
        if doc:
            doc["id"] = str(doc["_id"])
            del doc["_id"]
        return doc
    except Exception:
        return None
