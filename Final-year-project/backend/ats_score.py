import re
from collections import Counter


# ============================================================
# STOP WORDS
# ============================================================

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being",
    "by", "for", "from", "has", "have", "had", "he", "her", "his",
    "i", "in", "into", "is", "it", "its", "of", "on", "or", "our",
    "she", "that", "the", "their", "them", "there", "these", "they",
    "this", "to", "was", "were", "will", "with", "you", "your",
    "we", "who", "which", "while", "using", "use", "used",
    "work", "working", "looking", "seeking", "candidate", "role",
    "job", "position", "experience", "years", "year"
}


# ============================================================
# SKILL CATEGORY MAP
# ============================================================

SKILL_CATEGORY_MAP = {
    "Programming Languages": [
        "Python", "JavaScript", "Java", "C++", "C#", "PHP", "Ruby",
        "Swift", "Kotlin", "Go", "R", "TypeScript", "Scala", "Rust",
        "Solidity", "Dart",
    ],
    "Web Frameworks": [
        "React", "Angular", "Vue.js", "Node.js", "Express",
        "Django", "Flask", "Spring Boot", "Next.js", "Nuxt.js",
        "FastAPI", "Laravel", "Rails",
    ],
    "Databases": [
        "SQL", "MongoDB", "PostgreSQL", "MySQL", "Oracle",
        "Firebase", "Redis", "Cassandra", "SQLite", "DynamoDB",
        "Elasticsearch",
    ],
    "Cloud & DevOps": [
        "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes",
        "CI/CD", "Linux", "Terraform", "Jenkins", "GitHub Actions",
        "Ansible", "Nginx",
    ],
    "ML & AI": [
        "Machine Learning", "Data Science", "Artificial Intelligence",
        "Deep Learning", "TensorFlow", "PyTorch", "Scikit-learn",
        "Pandas", "NumPy", "NLP", "Computer Vision",
    ],
    "Web & UI": [
        "HTML", "CSS", "Tailwind", "Bootstrap", "SASS",
        "Web Development", "Frontend", "Full Stack",
    ],
    "Tools & Platforms": [
        "Git", "Tableau", "Power BI", "REST API", "GraphQL",
        "Microservices", "Agile", "Scrum", "Jira", "Postman",
        "Figma",
    ],
    "Blockchain": [
        "Blockchain", "Ethereum", "Solidity", "Smart Contracts",
        "Web3", "DApp", "Hardhat", "Truffle",
    ],
    "Soft Skills": [
        "Teamwork", "Time Management", "Leadership",
        "Effective Communication", "Critical Thinking",
        "Problem Solving", "Analytical Skills", "Communication",
        "Adaptability", "Creativity", "Collaboration",
        "Attention to Detail", "Organization", "Interpersonal Skills",
        "Presentation Skills", "Negotiation", "Conflict Resolution",
        "Decision Making", "Emotional Intelligence", "Flexibility",
    ],
    "Other": [],
}


def categorize_skills(skills: list[str]) -> dict[str, list[str]]:
    """
    Place each skill into its category bucket.
    Returns a dict {category: [skills]}.
    Uncategorised skills land in "Other".
    """
    # build reverse lookup  skill_lower → category
    lookup: dict[str, str] = {}
    for category, skill_list in SKILL_CATEGORY_MAP.items():
        for s in skill_list:
            lookup[s.lower()] = category

    categorised: dict[str, list[str]] = {k: [] for k in SKILL_CATEGORY_MAP}

    for skill in skills:
        cat = lookup.get(skill.lower(), "Other")
        categorised[cat].append(skill)

    # Remove empty categories (except Other) for clean output
    return {k: v for k, v in categorised.items() if v}


# ============================================================
# NORMALIZATION
# ============================================================

def normalize_text(text):
    """Normalize text for keyword comparison."""

    if not text:
        return ""

    text = str(text).lower()

    replacements = {
        "machine-learning": "machine learning",
        "deep-learning": "deep learning",
        "data-analysis": "data analysis",
        "data-analytics": "data analytics",
        "natural-language-processing": "natural language processing",
        "artificial-intelligence": "artificial intelligence",
        "restful-api": "rest api",
        "restful-apis": "rest api",
        "ci/cd": "ci cd",
    }

    for old, new in replacements.items():
        text = text.replace(old, new)

    text = re.sub(r"[^a-z0-9+#./\s]", " ", text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


# ============================================================
# SKILL MATCHING
# ============================================================

def find_skills_in_text(text, skills_catalog):
    """Find known skills from a skill catalog inside text."""

    if not text:
        return []

    normalized = normalize_text(text)
    found = []

    for skill in skills_catalog:
        skill_normalized = normalize_text(skill)

        if not skill_normalized:
            continue

        pattern = (
            r"(?<!\w)"
            + re.escape(skill_normalized)
            + r"(?!\w)"
        )

        if re.search(pattern, normalized):
            found.append(skill)

    return list(dict.fromkeys(found))


def calculate_skill_match(resume_skills, job_skills):
    """Calculate percentage of required job skills present in the resume."""

    if not job_skills:
        return 100

    resume_normalized = {normalize_text(s) for s in resume_skills}
    job_normalized    = {normalize_text(s) for s in job_skills}
    matched = resume_normalized.intersection(job_normalized)

    return round((len(matched) / len(job_normalized)) * 100)


# ============================================================
# KEYWORD EXTRACTION
# ============================================================

def extract_keywords(text):
    """Extract meaningful single-word keywords from text."""

    normalized = normalize_text(text)

    words = re.findall(r"\b[a-z][a-z0-9+#./-]{2,}\b", normalized)

    keywords = [
        word for word in words
        if word not in STOP_WORDS and not word.isdigit()
    ]

    frequency = Counter(keywords)
    return {word for word, count in frequency.items() if count >= 1}


def calculate_keyword_match(resume_text, job_description):
    """Compare meaningful JD keywords with resume text."""

    if not job_description:
        return 0

    job_keywords    = extract_keywords(job_description)
    resume_keywords = extract_keywords(resume_text)

    if not job_keywords:
        return 100

    matched = job_keywords.intersection(resume_keywords)
    return round((len(matched) / len(job_keywords)) * 100)


# ============================================================
# EXPERIENCE MATCHING
# ============================================================

def extract_required_years(job_description):
    if not job_description:
        return None

    text = normalize_text(job_description)

    patterns = [
        r"(\d+)\s*\+?\s*years?\s+of\s+experience",
        r"(\d+)\s*\+?\s*years?\s+experience",
        r"minimum\s+of\s+(\d+)\s*years?",
        r"at\s+least\s+(\d+)\s*years?",
    ]

    values = []
    for pattern in patterns:
        for v in re.findall(pattern, text):
            try:
                values.append(int(v))
            except ValueError:
                pass

    return max(values) if values else None


def extract_candidate_years(experience):
    if not experience:
        return None

    text = normalize_text(str(experience))

    patterns = [
        r"(\d+)\s*\+?\s*years?",
        r"(\d+)\s*\+?\s*year",
    ]

    values = []
    for pattern in patterns:
        for v in re.findall(pattern, text):
            try:
                values.append(int(v))
            except ValueError:
                pass

    return max(values) if values else None


def calculate_experience_match(experience, job_description):
    required_years  = extract_required_years(job_description)
    candidate_years = extract_candidate_years(experience)

    if required_years is None:
        return 100
    if candidate_years is None:
        return 0
    if candidate_years >= required_years:
        return 100

    return round(min((candidate_years / required_years) * 100, 100))


# ============================================================
# EDUCATION MATCHING
# ============================================================

EDUCATION_TERMS = [
    "b.tech", "btech", "b.e", "be", "bachelor", "bachelors",
    "b.sc", "bsc", "bca", "m.tech", "mtech", "m.e", "master",
    "masters", "m.sc", "msc", "mca", "mba", "phd", "doctorate",
    "computer science", "information technology", "software engineering",
    "artificial intelligence", "machine learning", "data science",
    "business administration",
]


def find_education_terms(text):
    normalized = normalize_text(text)
    found = []
    for term in EDUCATION_TERMS:
        if normalize_text(term) in normalized:
            found.append(term)
    return list(dict.fromkeys(found))


def calculate_education_match(resume_data, job_description):
    if not job_description:
        return 0

    job_education = find_education_terms(job_description)
    if not job_education:
        return 100

    education = resume_data.get("education", [])
    if isinstance(education, list):
        resume_education = " ".join(str(i) for i in education)
    else:
        resume_education = str(education)

    resume_terms = set(find_education_terms(resume_education))
    job_terms    = set(job_education)
    matched      = resume_terms.intersection(job_terms)

    return round((len(matched) / len(job_terms)) * 100)


# ============================================================
# JOB ROLE MATCHING
# ============================================================

def calculate_role_match(resume_data, job_description):
    if not job_description:
        return 0

    role = (
        resume_data.get("Suggested_Job_Role", "")
        or resume_data.get("position", "")
    )

    if not role:
        return 0

    role_keywords = extract_keywords(role)
    jd_keywords   = extract_keywords(job_description)

    if not role_keywords:
        return 0

    matched = role_keywords.intersection(jd_keywords)
    return round((len(matched) / len(role_keywords)) * 100)


# ============================================================
# RESUME COMPLETENESS
# ============================================================

def calculate_completeness(resume_data):
    fields = [
        "name", "email", "phone", "skills",
        "education", "experience", "projects",
    ]

    completed = 0
    for field in fields:
        value = resume_data.get(field)
        if value:
            if isinstance(value, list):
                if len(value) > 0:
                    completed += 1
            elif str(value).strip():
                completed += 1

    return round((completed / len(fields)) * 100)


# ============================================================
# GAP ANALYSIS
# ============================================================

def build_gap_analysis(
    resume_skills: list[str],
    job_skills: list[str],
    matched_skills: list[str],
    missing_skills: list[str],
) -> dict:
    """
    Build a structured gap analysis showing:
     - strength  : skills the candidate has that match the JD
     - gaps      : missing skills grouped by category
     - extra     : skills the candidate has beyond the JD requirements
    """
    job_set    = {s.lower() for s in job_skills}
    resume_set = {s.lower() for s in resume_skills}

    extra_skills = [
        s for s in resume_skills
        if s.lower() not in job_set
    ]

    missing_categorised = categorize_skills(missing_skills)
    matched_categorised = categorize_skills(matched_skills)

    coverage_pct = (
        round(len(matched_skills) / len(job_skills) * 100)
        if job_skills else 100
    )

    return {
        "coverage_pct":        coverage_pct,
        "matched_by_category": matched_categorised,
        "missing_by_category": missing_categorised,
        "extra_skills":        extra_skills[:10],   # top 10 extras
        "total_required":      len(job_skills),
        "total_matched":       len(matched_skills),
        "total_missing":       len(missing_skills),
    }


# ============================================================
# ATS SCORE  (main entry point)
# ============================================================

def calculate_ats_score(
    resume_text: str,
    resume_data: dict,
    job_description: str,
    skills_catalog: list[str],
) -> dict:
    """
    Calculate a job-specific ATS score.

    Weights
    -------
    Skills       40 %
    Keywords     25 %
    Experience   15 %
    Education    10 %
    Role Match    5 %
    Completeness  5 %
    """

    if not job_description or not job_description.strip():
        return {
            "ats_score":        None,
            "message":          "Job description is required for a job-specific ATS score.",
            "matched_skills":   [],
            "missing_skills":   [],
            "skill_categories": {},
            "gap_analysis":     {},
            "details":          {},
            "recommendations":  [],
        }

    # ── Skills ───────────────────────────────────────────────
    job_skills    = find_skills_in_text(job_description, skills_catalog)
    resume_skills = resume_data.get("skills", [])

    skill_percentage = calculate_skill_match(resume_skills, job_skills)

    resume_skill_norm = {normalize_text(s) for s in resume_skills}
    matched_skills = [s for s in job_skills if normalize_text(s) in resume_skill_norm]
    missing_skills = [s for s in job_skills if normalize_text(s) not in resume_skill_norm]

    # ── Keywords ─────────────────────────────────────────────
    keyword_percentage = calculate_keyword_match(resume_text, job_description)

    # ── Experience ───────────────────────────────────────────
    experience_percentage = calculate_experience_match(
        resume_data.get("experience", ""), job_description
    )

    # ── Education ────────────────────────────────────────────
    education_percentage = calculate_education_match(resume_data, job_description)

    # ── Role match ───────────────────────────────────────────
    role_percentage = calculate_role_match(resume_data, job_description)

    # ── Completeness ─────────────────────────────────────────
    completeness_percentage = calculate_completeness(resume_data)

    # ── Weighted score ───────────────────────────────────────
    weighted = (
        skill_percentage      * 0.40
        + keyword_percentage  * 0.25
        + experience_percentage * 0.15
        + education_percentage  * 0.10
        + role_percentage       * 0.05
        + completeness_percentage * 0.05
    )
    ats_score = round(min(max(weighted, 0), 100))

    # ── Skill categories (candidate's full skill set) ────────
    skill_categories = categorize_skills(resume_skills)

    # ── Gap analysis ─────────────────────────────────────────
    gap_analysis = build_gap_analysis(
        resume_skills, job_skills, matched_skills, missing_skills
    )

    # ── Recommendations ──────────────────────────────────────
    recommendations = []

    if missing_skills:
        recommendations.append(
            "Add the missing job-required skills to your resume "
            "if you genuinely have experience with them."
        )
    if keyword_percentage < 60:
        recommendations.append(
            "Several important job-description keywords are absent "
            "from your resume. Mirror the language used in the JD."
        )
    if experience_percentage < 70:
        recommendations.append(
            "The resume may not demonstrate the required level of experience. "
            "Quantify your achievements with numbers and timeframes."
        )
    if education_percentage < 70:
        recommendations.append(
            "Ensure your education section clearly states the degree and "
            "field required by this role."
        )
    if role_percentage < 50:
        recommendations.append(
            "Your target job role is not strongly represented. "
            "Align your summary/headline with the job title."
        )
    if completeness_percentage < 80:
        recommendations.append(
            "Complete all key resume sections: experience, education, "
            "skills, and projects."
        )
    if not recommendations:
        recommendations.append(
            "Your resume has strong alignment with the provided job description. "
            "Focus on tailoring your cover letter to stand out."
        )

    return {
        "ats_score": ats_score,

        "details": {
            "skills_match":        skill_percentage,
            "keyword_match":       keyword_percentage,
            "experience_match":    experience_percentage,
            "education_match":     education_percentage,
            "role_match":          role_percentage,
            "resume_completeness": completeness_percentage,
        },

        "job_required_skills": job_skills,
        "matched_skills":      matched_skills,
        "missing_skills":      missing_skills,
        "skill_categories":    skill_categories,
        "gap_analysis":        gap_analysis,
        "recommendations":     recommendations,
    }