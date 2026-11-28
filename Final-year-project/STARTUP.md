# TalentFlow — Modules 1 & 2 Startup Guide

## Project Structure

```
ai resume/
├── backend/                   ← Flask Python backend
│   ├── app.py                 ← Main Flask application (all API routes)
│   ├── auth.py                ← JWT register/login/verify helpers
│   ├── database.py            ← SQLite schema + CRUD helpers
│   ├── ats_score.py           ← ATS scoring + skill categorization engine
│   ├── file_validator.py      ← PDF/DOCX/TXT validation
│   ├── requirements.txt       ← Python dependencies
│   ├── .env                   ← Gemini key + JWT secret (already filled)
│   ├── talentflow.db          ← SQLite database (auto-created)
│   └── resume/                ← Python virtual environment
│
└── student-interview/         ← React + Vite frontend
    ├── src/
    │   ├── pages/
    │   │   ├── Login.jsx      ← Connects to /api/auth/login
    │   │   ├── Signup.jsx     ← Connects to /api/auth/register
    │   │   ├── Dashboard.jsx  ← Main dashboard with ATS card
    │   │   └── ATSAnalysis.jsx← Full Module 2 analysis page
    │   ├── components/
    │   │   ├── Navbar.jsx     ← JWT-aware logout
    │   │   ├── ProtectedRoute.jsx ← JWT token guard
    │   │   └── ResumeUploadModal.jsx ← Upload + scan + ATS form
    │   ├── services/
    │   │   └── api.js         ← All API calls with JWT auth headers
    │   └── App.jsx            ← Routes: /login /signup /dashboard /analysis
    └── vite.config.js         ← Proxies /api/* → http://localhost:5000
```

## Running the Backend

Open **Terminal 1** (PowerShell):

```powershell
cd "c:\Users\Ishika\Downloads\ai resume\backend"

# Activate the virtual environment
.\resume\Scripts\Activate.ps1

# Install dependencies (only needed once)
pip install -r requirements.txt

# Download spaCy model (only needed once)
python -m spacy download en_core_web_sm

# Start Flask
python app.py
```

Backend runs at: **http://localhost:5000**

## Running the Frontend

Open **Terminal 2** (PowerShell):

```powershell
cd "c:\Users\Ishika\Downloads\ai resume\student-interview"
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## API Endpoints

### Auth
| Method | Endpoint              | Body / Notes                        |
|--------|-----------------------|-------------------------------------|
| POST   | `/api/auth/register`  | `{ name, email, password }` → JWT   |
| POST   | `/api/auth/login`     | `{ email, password }` → JWT         |
| GET    | `/api/auth/me`        | `Authorization: Bearer <token>`     |

### Resume
| Method | Endpoint               | Notes                                    |
|--------|------------------------|------------------------------------------|
| POST   | `/api/scan-resume`     | `multipart/form-data` — resume + JD      |
| GET    | `/api/resumes`         | Requires Bearer token                    |
| GET    | `/api/resumes/<id>`    | Requires Bearer token                    |
| GET    | `/api/health`          | Ping check                               |

---

## Module 1 — What Was Built

- ✅ SQLite database with `users` and `resumes` tables
- ✅ JWT-based registration and login (bcrypt password hashing)
- ✅ `ProtectedRoute` guards dashboard and analysis pages with real JWT
- ✅ Login/Signup wired to the backend API (no more localStorage-only auth)
- ✅ `api.js` centralizes all auth + scan calls with `Authorization` header
- ✅ Resume upload with PDF/DOCX/TXT type, size (10MB), empty, and corrupt-file validation
- ✅ Files saved to `backend/uploads/`, processed, then cleaned up
- ✅ Resume scan result linked to the authenticated user in DB
- ✅ Logout clears JWT + user info

## Module 2 — What Was Built

- ✅ Text extraction from PDF (PyMuPDF) and DOCX (Docx2txtLoader)
- ✅ Local NLP extraction: name, email, phone, LinkedIn, city, skills (regex + spaCy)
- ✅ Gemini AI extraction: education, projects, experience, certifications, summary, suggested role
- ✅ Hybrid merge: best of local + AI extraction
- ✅ Skill categorization: Programming, Web Frameworks, Databases, Cloud/DevOps, ML/AI, etc.
- ✅ ATS scoring (weighted):
  - Skills match 40%
  - Keyword match 25%
  - Experience match 15%
  - Education match 10%
  - Role match 5%
  - Resume completeness 5%
- ✅ Gap analysis: matched skills, missing skills, extra skills, by category
- ✅ Recommendations generated from score weaknesses
- ✅ Full **`/analysis`** page displaying all extracted data + ATS breakdown

---

## Flow

```
User → Signup/Login → JWT stored → Dashboard
  → Click "Upload Resume" → Modal: drop file + paste JD
  → Backend: validate → extract (local + Gemini) → ATS score → save to DB
  → Modal Step 2: pre-filled profile review → "Start Interview"
  → Navigate to /analysis
  → Full analysis: profile, skills, ATS score, gap analysis, recommendations
```
