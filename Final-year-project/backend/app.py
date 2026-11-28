from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename

from database      import insert_resume, get_resumes_by_user, get_resume_by_id
from auth          import register_user, login_user, token_required
from file_validator import validate_resume_file
from ats_score     import calculate_ats_score, categorize_skills

import os
import re
import json
import hashlib
import fitz
import pandas as pd
import spacy
import geonamescache
import pycountry

from dotenv import load_dotenv
from itertools import cycle
from concurrent.futures import ThreadPoolExecutor, as_completed

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_community.document_loaders import (
    PyPDFLoader,
    Docx2txtLoader,
    TextLoader,
)


load_dotenv()

# ── Flask app ───────────────────────────────────────────────
app = Flask(__name__)

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ]
        }
    },
)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

BASE_DIR       = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER  = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}


# ============================================================
# GENDER DATABASE
# ============================================================

gender_dict = {}
try:
    gender_file = os.path.join(BASE_DIR, "merged.csv")
    if os.path.exists(gender_file):
        gender_df = pd.read_csv(gender_file)
        if "Name" in gender_df.columns and "Gender" in gender_df.columns:
            gender_df["Name"] = gender_df["Name"].astype(str).str.lower().str.strip()
            gender_dict = dict(zip(gender_df["Name"], gender_df["Gender"]))
except Exception as e:
    print("Gender database could not be loaded:", e)


# ============================================================
# SPACY
# ============================================================

nlp = None
try:
    nlp = spacy.load("en_core_web_sm")
except Exception as e:
    print("spaCy model could not be loaded:", e)
    print("Run: python -m spacy download en_core_web_sm")


# ============================================================
# LOCATION DATABASE
# ============================================================

gc           = geonamescache.GeonamesCache()
cities_list  = [c["name"].lower() for c in gc.get_cities().values()]
countries_list = [c.name.lower() for c in pycountry.countries]

custom_cities = [
    "Bhopal", "Moradabad", "Modinagar", "Ghaziabad", "Noida Extension",
    "Greater Noida", "Ranchi", "Meerut", "Aligarh", "Bareilly", "Saharanpur",
    "Gorakhpur", "Varanasi", "Kanpur", "Allahabad", "Jabalpur", "Raipur",
    "Bilaspur", "Durgapur", "Asansol", "Siliguri", "Cuttack", "Sambalpur",
    "Jhansi", "Gwalior", "Ujjain", "Indore", "Kota", "Ajmer", "Alwar",
    "Patiala", "Ludhiana", "Amritsar", "Jalandhar", "Hisar", "Panipat",
    "Sonipat", "Rohtak", "Kurukshetra", "Ambala", "Palwal", "Rewari",
    "Gurugram", "Faridabad", "Panchkula", "Shimla", "Dehradun", "Haridwar",
    "Haldwani", "Rudrapur", "Morbi", "Anand", "Nadiad", "Mehsana",
    "Vapi", "Valsad", "Navsari", "Bharuch", "Junagadh", "Gandhidham",
    "Bhavnagar", "Porbandar", "Kutch", "Surendranagar", "Patan",
    "Doha", "Muscat", "Jeddah", "Dammam", "Riyadh", "Abu Dhabi",
    "Sharjah", "Dubai", "Kuwait City", "Manama",
    "Kathmandu", "Pokhara", "Thimphu",
    "Colombo", "Kandy", "Male",
    "Dhaka", "Chittagong", "Sylhet", "Khulna",
    "Lagos", "Nairobi", "Dar es Salaam", "Accra", "Addis Ababa",
    "Manila", "Cebu", "Davao",
    "Jakarta", "Bandung",
    "Ho Chi Minh City", "Hanoi", "Phnom Penh",
    "Yangon", "Mandalay",
]
cities_list.extend([c.lower() for c in custom_cities])
cities_list = list(set(cities_list))


# ============================================================
# SKILLS DATABASE
# ============================================================

skills_db = [
    "Python", "JavaScript", "Java", "C++", "C#", "PHP", "Ruby",
    "Swift", "Kotlin", "Go", "TypeScript", "Dart", "Scala", "Rust",
    "React", "Angular", "Vue.js", "Node.js", "Express", "Next.js",
    "Django", "Flask", "Spring Boot", "FastAPI", "Laravel",
    "HTML", "CSS", "Tailwind",
    "SQL", "MongoDB", "PostgreSQL", "MySQL", "Oracle", "Firebase",
    "Redis", "SQLite", "DynamoDB", "Elasticsearch",
    "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes",
    "CI/CD", "Linux", "Terraform", "Jenkins", "GitHub Actions",
    "Machine Learning", "Data Science", "Artificial Intelligence",
    "Deep Learning", "TensorFlow", "PyTorch", "Scikit-learn",
    "Pandas", "NumPy", "NLP", "Computer Vision",
    "R", "Tableau", "Power BI",
    "Mobile Development", "Web Development", "Full Stack",
    "Frontend", "Backend", "DevOps",
    "Agile", "Scrum", "REST API", "GraphQL", "Microservices",
    "Windows", "Networking", "Security",
    "Blockchain", "IoT", "AR/VR", "Game Development",
    "Solidity", "Ethereum", "Smart Contracts", "Web3", "DApp",
    "Hardhat", "Truffle",
    "Project Management", "Digital Marketing",
    "Teamwork", "Time Management", "Leadership",
    "Effective Communication", "Critical Thinking", "Problem Solving",
    "Analytical Skills", "Communication", "Adaptability", "Creativity",
    "Collaboration", "Attention to Detail", "Organization",
    "Interpersonal Skills", "Presentation Skills", "Negotiation",
    "Conflict Resolution", "Decision Making", "Emotional Intelligence",
    "Flexibility",
]


# ============================================================
# GEMINI
# ============================================================

google_api_keys = [
    k.strip()
    for k in os.getenv("GOOGLE_API_KEYS", "").split(",")
    if k.strip()
]
api_keys_cycle = cycle(google_api_keys) if google_api_keys else None


def get_llm():
    if not api_keys_cycle:
        raise Exception("No Gemini API key configured.")
    api_key = next(api_keys_cycle)
    print(f"Using Gemini key: {api_key[:6]}...")
    return ChatGoogleGenerativeAI(
        model="gemini-2.5-flash",
        google_api_key=api_key,
        temperature=0,
    )


# ============================================================
# FILE HELPERS
# ============================================================

def allowed_file(filename):
    if not filename or "." not in filename:
        return False
    return filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ============================================================
# TEXT EXTRACTION
# ============================================================

def extract_text_and_links_from_pdf(file_path):
    text = ""
    linkedin_urls = []
    try:
        doc = fitz.open(file_path)
        for page in doc:
            text += page.get_text() + "\n"
            for link in page.get_links():
                uri = link.get("uri", "")
                if uri and "linkedin.com/in/" in uri.lower():
                    linkedin_urls.append(uri)
        doc.close()
    except Exception as e:
        print("PDF extraction error:", e)
        return "", ""
    return text, (linkedin_urls[0] if linkedin_urls else "")


def load_resume_docs(file_path):
    ext = file_path.rsplit(".", 1)[-1].lower()
    try:
        if ext == "pdf":
            return PyPDFLoader(file_path).load()
        elif ext == "docx":
            return Docx2txtLoader(file_path).load()
        elif ext == "txt":
            return TextLoader(file_path, encoding="utf-8").load()
    except Exception as e:
        print("Document loading error:", e)
    return []


def clean_text(text):
    if not text:
        return ""
    text = text.strip()
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n+", "\n", text)
    return text.strip()


# ============================================================
# LOCAL EXTRACTION HELPERS
# ============================================================

def extract_email(text):
    m = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text or "")
    return m.group() if m else ""


def extract_phone(text):
    for pattern in [
        r"(?:\+91[\s\-]?)?[6789]\d{9}",
        r"(?:\+91[\s\-]?)?[6789]\d{4}[\s\-]?\d{5}",
        r"\+?\d{1,3}[\s\-]?\d{10}",
    ]:
        m = re.search(pattern, text or "")
        if m:
            return m.group()
    return ""


def extract_linkedin(text, link_url=""):
    if link_url and "linkedin.com/in/" in link_url.lower():
        return link_url
    m = re.search(
        r"https?://(?:www\.)?linkedin\.com/in/[^\s,\)\]\<\>\"']+",
        text or "",
        re.IGNORECASE,
    )
    return m.group() if m else ""


def extract_dob(text):
    for pattern in [
        r"\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b",
        r"\b\d{1,2}\s+(?:Jan|January|Feb|February|Mar|March|Apr|April|"
        r"May|Jun|June|Jul|July|Aug|August|Sep|September|"
        r"Oct|October|Nov|November|Dec|December)\s+\d{2,4}\b",
    ]:
        m = re.search(pattern, text or "", re.IGNORECASE)
        if m:
            return m.group()
    return ""


def extract_name(text):
    if not text:
        return ""
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    ignored = {"resume", "curriculum vitae", "cv", "profile",
               "personal details", "contact", "contact details"}
    for line in lines[:8]:
        if line.lower() in ignored:
            continue
        if any(s in line for s in ["@", "linkedin.com", "github.com"]):
            continue
        if re.search(r"\d", line):
            continue
        words = line.split()
        if 2 <= len(words) <= 5 and all(re.match(r"^[A-Za-z.'\-]+$", w) for w in words):
            return " ".join(w.capitalize() for w in words)
    return ""


def extract_skills(text, skills_list):
    if not text:
        return []
    found = []
    lower = text.lower()
    for skill in skills_list:
        pattern = r"(?<!\w)" + re.escape(skill.lower()) + r"(?!\w)"
        if re.search(pattern, lower):
            found.append(skill)
    return list(dict.fromkeys(found))


def extract_gpes(text):
    if not text or not nlp:
        return []
    try:
        doc = nlp(text)
        return [e.text for e in doc.ents if e.label_ == "GPE"]
    except Exception as e:
        print("GPE error:", e)
        return []


def classify_gpes(gpes):
    cities, countries = [], []
    for loc in gpes:
        name = re.sub(r"[^a-z\s]", "", loc.lower().strip())
        if name in cities_list:
            cities.append(loc)
        elif name in countries_list:
            countries.append(loc)
    return list(dict.fromkeys(cities)), list(dict.fromkeys(countries))


def extract_city(text):
    if not text:
        return ""
    lower = text.lower()
    best, best_pos = "", None
    for city in sorted(cities_list, key=len, reverse=True):
        if len(city) < 4:
            continue
        m = re.search(r"\b" + re.escape(city) + r"\b", lower)
        if m and (best_pos is None or m.start() < best_pos):
            best, best_pos = city.title(), m.start()
    return best


def extract_country(text):
    if not text:
        return ""
    lower = text.lower()
    for country in sorted(countries_list, key=len, reverse=True):
        if len(country) < 4:
            continue
        if re.search(r"\b" + re.escape(country) + r"\b", lower):
            return country.title()
    return ""


def extract_gender(text):
    name = extract_name(text)
    if not name:
        return ""
    return gender_dict.get(name.split()[0].lower(), "")


# ============================================================
# GEMINI EXTRACTION (enhanced prompt)
# ============================================================

def extract_other_details(text):
    if not text:
        return {
            "name": "", "current_employer": "", "current_position": "",
            "education": [], "experience": "", "projects": [],
            "date_of_birth": "", "phone": "", "suggested_job_role": "",
            "department": "", "industry": "", "certifications": [],
            "languages": [], "summary": "",
        }

    short_text = text[:15000]

    prompt = f"""
You are an expert resume parser.

Analyze the following resume.

Return ONLY valid JSON — no markdown, no ```json, no explanations.

Use exactly this JSON structure:

{{
    "name": "",
    "current_employer": "",
    "current_position": "",
    "education": [],
    "experience": "",
    "projects": [],
    "date_of_birth": "",
    "phone": "",
    "suggested_job_role": "",
    "department": "",
    "industry": "",
    "certifications": [],
    "languages": [],
    "summary": ""
}}

Rules:
1.  name            — candidate's full name only; no email/phone/URLs.
2.  current_employer — most recent / current company name.
3.  current_position — most recent / current job title.
4.  education       — list of degree + institution strings.
5.  experience      — total professional experience as a string, e.g. "3 years".
6.  projects        — list of notable project names or short descriptions.
7.  date_of_birth   — only if explicitly stated in the resume.
8.  phone           — only if explicitly present.
9.  suggested_job_role — role that best fits the candidate's profile.
10. department      — Engineering / IT / HR / Finance / Marketing / etc.
11. industry        — identified only when sufficient evidence exists.
12. certifications  — list of all certifications, licenses, or credentials.
13. languages       — list of spoken/written languages (not programming languages).
14. summary         — the candidate's professional summary or objective statement
                      (verbatim if present, otherwise derive a one-sentence summary).
15. Missing strings → "".  Missing arrays → [].
16. Do NOT invent missing information.

RESUME:
{short_text}
"""

    llm = get_llm()
    response = llm.invoke(prompt)
    raw = (getattr(response, "content", "") or "").strip()

    # Strip markdown fences
    raw = re.sub(r"^```json\s*", "", raw, flags=re.IGNORECASE)
    raw = re.sub(r"^```\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw).strip()

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", raw, re.DOTALL)
        if not m:
            raise Exception("Gemini returned invalid JSON.")
        data = json.loads(m.group(0))

    fields = [
        "name", "current_employer", "current_position", "education",
        "experience", "projects", "date_of_birth", "phone",
        "suggested_job_role", "department", "industry",
        "certifications", "languages", "summary",
    ]
    defaults = {
        "education": [], "projects": [], "certifications": [], "languages": []
    }

    return {
        f: data.get(f, defaults.get(f, ""))
        for f in fields
    }


# ============================================================
# CACHE
# ============================================================

_process_cache: dict = {}


# ============================================================
# PROCESS SINGLE RESUME
# ============================================================

def process_resume_file(
    save_path: str,
    filename: str,
    job_description: str = "",
    user_id: str | None = None,
    file_size: int = 0,
) -> dict | None:

    try:
        # ── Hash-based cache key ──────────────────────────────
        with open(save_path, "rb") as f:
            file_bytes = f.read()

        file_hash = hashlib.md5(file_bytes).hexdigest()
        jd_hash   = hashlib.md5(
            job_description.encode("utf-8", errors="ignore")
        ).hexdigest()
        cache_key = file_hash + jd_hash

        if cache_key in _process_cache:
            print("Returning cached result:", filename)
            return _process_cache[cache_key]

        # ── Text extraction ───────────────────────────────────
        ext              = filename.rsplit(".", 1)[-1].lower()
        linkedin_from_pdf = ""

        if ext == "pdf":
            text, linkedin_from_pdf = extract_text_and_links_from_pdf(save_path)
        else:
            docs = load_resume_docs(save_path)
            text = "\n".join(d.page_content for d in docs)

        text = clean_text(text)

        if not text:
            print(f"No text extracted from {filename}")
            return None

        # ── Local extraction ──────────────────────────────────
        local_email   = extract_email(text)
        local_phone   = extract_phone(text)
        local_linkedin = extract_linkedin(text, linkedin_from_pdf)
        local_dob     = extract_dob(text)
        local_name    = extract_name(text)
        local_gender  = extract_gender(text)
        local_skills  = extract_skills(text, skills_db)

        gpes = extract_gpes(text)
        cities, countries = classify_gpes(gpes)

        local_city    = cities[0]    if cities    else extract_city(text)
        local_country = countries[0] if countries else extract_country(text)

        # ── Gemini extraction ─────────────────────────────────
        ai_data = {
            "name": "", "current_employer": "", "current_position": "",
            "education": [], "experience": "", "projects": [],
            "date_of_birth": "", "phone": "", "suggested_job_role": "",
            "department": "", "industry": "", "certifications": [],
            "languages": [], "summary": "",
        }
        gemini_success = False

        try:
            ai_data        = extract_other_details(text)
            gemini_success = True
            print(f"Gemini extraction successful: {filename}")
        except Exception as e:
            print(f"Gemini failed for {filename}:", e)
            print("Using local extraction fallback.")

        # ── Hybrid merge ──────────────────────────────────────
        extracted = {
            "name":               ai_data.get("name") or local_name or "",
            "email":              local_email or "",
            "phone":              ai_data.get("phone") or local_phone or "",
            "skills":             local_skills or [],
            "linkedin_URL":       local_linkedin or "",
            "date_of_birth":      local_dob or ai_data.get("date_of_birth", "") or "",
            "gender":             local_gender or "",
            "nationality":        local_country or "",
            "city":               local_city or "",
            "country":            local_country or "",
            "employee":           ai_data.get("current_employer", "") or "",
            "position":           ai_data.get("current_position", "") or "",
            "education":          ai_data.get("education", []) or [],
            "Suggested_Job_Role": ai_data.get("suggested_job_role", "") or "",
            "experience":         ai_data.get("experience", "") or "",
            "projects":           ai_data.get("projects", []) or [],
            "certifications":     ai_data.get("certifications", []) or [],
            "languages":          ai_data.get("languages", []) or [],
            "summary":            ai_data.get("summary", "") or "",
            "department":         ai_data.get("department", "") or "",
            "industry":           ai_data.get("industry", "") or "",
            "currency_type":      "",
            "current_salary":     "",
            "notice_period":      "",
            "resume_filename":    filename,
            "ai_extraction_success": gemini_success,
        }

        # ── Skill categories (candidate full profile) ─────────
        extracted["skill_categories"] = categorize_skills(extracted["skills"])

        # ── ATS Score ─────────────────────────────────────────
        ats_result = calculate_ats_score(
            resume_text=text,
            resume_data=extracted,
            job_description=job_description,
            skills_catalog=skills_db,
        )
        extracted["ats"] = ats_result

        # ── Persist to DB ─────────────────────────────────────
        try:
            resume_id = insert_resume(
                user_id=user_id,
                original_name=filename,
                file_type=ext,
                file_size=file_size,
                parsed_data={k: v for k, v in extracted.items() if k != "ats"},
                ats_data=ats_result,
                job_description=job_description,
            )
            extracted["resume_id"] = resume_id
        except Exception as e:
            print("DB insert warning:", e)

        # ── Cache ─────────────────────────────────────────────
        _process_cache[cache_key] = extracted
        return extracted

    except Exception as e:
        print(f"Error processing {filename}:", e)
        return None


# ============================================================
# ── AUTH ROUTES ──────────────────────────────────────────────
# ============================================================

@app.route("/api/auth/register", methods=["POST"])
def api_register():
    body = request.get_json(silent=True) or {}

    name     = (body.get("name", "") or "").strip()
    email    = (body.get("email", "") or "").strip()
    password = body.get("password", "") or ""

    # Validation
    if not name or not email or not password:
        return jsonify({"success": False, "error": "Name, email and password are required."}), 400

    if not re.match(r"^[A-Za-z]+(?:\s[A-Za-z]+)*$", name):
        return jsonify({"success": False, "error": "Name should contain only letters."}), 400

    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", email):
        return jsonify({"success": False, "error": "Invalid email format."}), 400

    if len(password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters."}), 400

    try:
        result = register_user(name, email, password)
        return jsonify({"success": True, **result}), 201
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 409
    except Exception as e:
        print("Register error:", e)
        return jsonify({"success": False, "error": "Registration failed. Please try again."}), 500


@app.route("/api/auth/login", methods=["POST"])
def api_login():
    body = request.get_json(silent=True) or {}

    email    = (body.get("email", "") or "").strip()
    password = body.get("password", "") or ""

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required."}), 400

    try:
        result = login_user(email, password)
        return jsonify({"success": True, **result}), 200
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 401
    except Exception as e:
        print("Login error:", e)
        return jsonify({"success": False, "error": "Login failed. Please try again."}), 500


@app.route("/api/auth/me", methods=["GET"])
@token_required
def api_me(current_user):
    return jsonify({
        "success": True,
        "user": {
            "id":         current_user["id"],
            "name":       current_user["name"],
            "email":      current_user["email"],
            "created_at": current_user["created_at"],
        },
    })


# ============================================================
# ── RESUME HISTORY ───────────────────────────────────────────
# ============================================================

@app.route("/api/resumes", methods=["GET"])
@token_required
def api_resume_history(current_user):
    try:
        resumes = get_resumes_by_user(current_user["id"], limit=20)
        # Slim down for list view
        slim = [
            {
                "id":               r["id"],
                "original_name":    r["original_name"],
                "file_type":        r["file_type"],
                "file_size":        r["file_size"],
                "uploaded_at":      r["uploaded_at"],
                "ats_score":        r["ats_data"].get("ats_score"),
                "job_description":  r["job_description"][:120] + "…"
                                    if len(r["job_description"]) > 120
                                    else r["job_description"],
                "candidate_name":   r["parsed_data"].get("name", ""),
                "target_role":      r["parsed_data"].get("Suggested_Job_Role", ""),
            }
            for r in resumes
        ]
        return jsonify({"success": True, "data": slim}), 200
    except Exception as e:
        print("Resume history error:", e)
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/resumes/<resume_id>", methods=["GET"])
@token_required
def api_resume_detail(current_user, resume_id):
    try:
        resume = get_resume_by_id(resume_id)
        if not resume:
            return jsonify({"success": False, "error": "Resume not found."}), 404

        return jsonify({"success": True, "data": resume}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ============================================================
# ── HEALTH CHECK ─────────────────────────────────────────────
# ============================================================

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "message": "Resume Scanner Backend is running",
        "gemini":  bool(google_api_keys),
        "db":      "mongodb",
    })


# ============================================================
# ── SCAN SINGLE RESUME ───────────────────────────────────────
# ============================================================

@app.route("/api/scan-resume", methods=["POST"])
def scan_resume():
    file_path = None

    try:
        if "resume" not in request.files:
            return jsonify({"success": False, "error": "No resume file uploaded."}), 400

        file = request.files["resume"]
        job_description = request.form.get("job_description", "")

        # ── File validation ───────────────────────────────────
        ok, error_msg = validate_resume_file(file)
        if not ok:
            return jsonify({"success": False, "error": error_msg}), 400

        file_size = len(file.read())
        file.seek(0)

        filename = secure_filename(file.filename)

        import uuid
        stored = str(uuid.uuid4()) + "_" + filename
        file_path = os.path.join(app.config["UPLOAD_FOLDER"], stored)
        file.save(file_path)

        # ── Optional auth (attach to user if token present) ───
        user_id = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            from auth import verify_token
            from database import get_user_by_id
            payload = verify_token(auth_header[7:])
            if payload:
                u = get_user_by_id(payload["sub"])
                if u:
                    user_id = u["id"]

        result = process_resume_file(
            file_path, filename, job_description, user_id, file_size
        )

        if not result:
            return jsonify({"success": False, "error": "Could not extract text from resume."}), 400

        return jsonify({
            "success": True,
            "message": "Resume scanned successfully.",
            "data":    result,
        }), 200

    except Exception as e:
        print("Scan error:", e)
        return jsonify({"success": False, "error": str(e)}), 500

    finally:
        if file_path:
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
            except Exception as e:
                print("Cleanup error:", e)


# ============================================================
# ── SCAN MULTIPLE RESUMES ────────────────────────────────────
# ============================================================

@app.route("/api/scan-multiple", methods=["POST"])
def scan_multiple():
    saved_files: list[tuple[str, str, int]] = []
    job_description = request.form.get("job_description", "")

    try:
        files = request.files.getlist("resumes") or request.files.getlist("resume")

        if not files:
            return jsonify({"success": False, "error": "No resume files uploaded."}), 400

        # Optional auth
        user_id = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            from auth import verify_token
            from database import get_user_by_id
            payload = verify_token(auth_header[7:])
            if payload:
                u = get_user_by_id(payload["sub"])
                if u:
                    user_id = u["id"]

        for file in files:
            if not file.filename:
                continue
            ok, err = validate_resume_file(file)
            if not ok:
                continue   # skip invalid files silently in bulk mode

            fsize = len(file.read())
            file.seek(0)

            fname = secure_filename(file.filename)
            import uuid
            stored = str(uuid.uuid4()) + "_" + fname
            save_path = os.path.join(app.config["UPLOAD_FOLDER"], stored)
            file.save(save_path)
            saved_files.append((save_path, fname, fsize))

        if not saved_files:
            return jsonify({"success": False, "error": "No valid resume files found."}), 400

        all_extracted = []
        max_workers   = min(5, len(saved_files))

        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = {
                executor.submit(
                    process_resume_file, path, fname, job_description, user_id, fsize
                ): fname
                for path, fname, fsize in saved_files
            }
            for future in as_completed(futures):
                try:
                    r = future.result()
                    if r:
                        all_extracted.append(r)
                except Exception as e:
                    print("Parallel processing error:", e)

        return jsonify({
            "success": True,
            "message": f"{len(all_extracted)} resume(s) processed.",
            "data":    all_extracted,
        }), 200

    except Exception as e:
        print("Multiple scan error:", e)
        return jsonify({"success": False, "error": str(e)}), 500

    finally:
        for path, _, _ in saved_files:
            try:
                if os.path.exists(path):
                    os.remove(path)
            except Exception as e:
                print("Cleanup error:", e)


# ============================================================
# ── ERROR HANDLERS ───────────────────────────────────────────
# ============================================================

@app.errorhandler(413)
def file_too_large(error):
    return jsonify({"success": False, "error": "File too large. Maximum size is 10 MB."}), 413


@app.errorhandler(404)
def not_found(error):
    return jsonify({"success": False, "error": "API endpoint not found."}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({"success": False, "error": "Internal server error."}), 500


# ============================================================
# ── RUN ──────────────────────────────────────────────────────
# ============================================================

if __name__ == "__main__":
    print("=" * 60)
    print("AI RESUME SCANNER BACKEND — TalentFlow")
    print("=" * 60)
    print(f"Upload folder : {UPLOAD_FOLDER}")
    print(f"Gemini keys   : {len(google_api_keys)}")
    print(f"Database      : {os.path.join(BASE_DIR, 'talentflow.db')}")
    print("Server        : http://localhost:5000")
    print("=" * 60)

    app.run(host="0.0.0.0", port=5000, debug=True)
