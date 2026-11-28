import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

// ── helpers ──────────────────────────────────────────────────────────────────

function atsBadgeClasses(score) {
  if (score >= 75) return "bg-green-100 text-green-700 border-green-200";
  if (score >= 50) return "bg-amber-100 text-amber-700 border-amber-200";
  return "bg-red-100 text-red-700 border-red-200";
}

function atsLabel(score) {
  if (score >= 75) return "Strong match";
  if (score >= 50) return "Moderate match";
  return "Low match";
}

function barColor(pct) {
  if (pct >= 75) return "bg-green-500";
  if (pct >= 50) return "bg-amber-400";
  return "bg-red-400";
}

/** Render a single horizontal sub-score bar */
function ScoreBar({ label, value }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-800">{value}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor(value)}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

/** Category skill chip row */
function SkillChip({ label, variant = "default" }) {
  const cls = {
    default:  "border-slate-200 bg-slate-50 text-slate-700",
    matched:  "border-green-200 bg-green-50 text-green-700",
    missing:  "border-amber-200 bg-amber-50 text-amber-700",
    extra:    "border-blue-200 bg-blue-50 text-blue-700",
  }[variant];

  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

/** Section header */
function SectionHead({ label, title, icon }) {
  return (
    <div className="mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
        {label}
      </p>
      <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-slate-900">
        {icon && <span>{icon}</span>}
        {title}
      </h2>
    </div>
  );
}

// ── component ────────────────────────────────────────────────────────────────

export default function ATSAnalysis() {
  const navigate = useNavigate();

  const [session,   setSession]   = useState(null);
  const [notFound,  setNotFound]  = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("interviewSession");
    if (!raw) {
      setNotFound(true);
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      setSession(parsed);
    } catch {
      setNotFound(true);
    }
  }, []);

  // ── No session guard ─────────────────────────────────────────────────────
  if (notFound) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <div className="mb-4 text-5xl">📄</div>
          <h2 className="text-xl font-bold text-slate-800">No analysis found</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Upload your resume and provide a job description to generate your ATS
            analysis.
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="mt-6 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <svg className="h-8 w-8 animate-spin text-slate-400" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        </div>
      </div>
    );
  }

  const { details, scanData } = session;
  const ats         = scanData?.ats || {};
  const atsScore    = ats.ats_score;
  const subScores   = ats.details || {};
  const categories  = scanData?.skill_categories || {};
  const gapAnalysis = ats.gap_analysis || {};

  // Candidate profile from scanData
  const name           = scanData?.name            || details?.fullName     || "Candidate";
  const email          = scanData?.email           || details?.email        || "—";
  const phone          = scanData?.phone           || details?.phone        || "—";
  const targetRole     = scanData?.Suggested_Job_Role || details?.targetRole || "—";
  const experience     = scanData?.experience      || details?.experience   || "—";
  const linkedIn       = scanData?.linkedin_URL    || details?.linkedIn     || "";
  const education      = scanData?.education       || [];
  const projects       = scanData?.projects        || [];
  const certifications = scanData?.certifications  || [];
  const languages      = scanData?.languages       || [];
  const summary        = scanData?.summary         || "";
  const employer       = scanData?.employee        || "";
  const position       = scanData?.position        || "";
  const department     = scanData?.department      || "";
  const interviewType  = details?.interviewType    || "HR Interview";

  const matchedSkills  = ats.matched_skills        || [];
  const missingSkills  = ats.missing_skills        || [];
  const jobReqSkills   = ats.job_required_skills   || [];
  const extraSkills    = gapAnalysis.extra_skills  || [];
  const recommendations = ats.recommendations      || [];

  // All candidate skills flat
  const allCandidateSkills = scanData?.skills || [];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">

        {/* Page Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              MODULE 2 — RESUME ANALYSIS
            </p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              ATS &amp; Skill Analysis
            </h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              ← Dashboard
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem("interviewSession");
                navigate("/dashboard");
              }}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              New Analysis
            </button>
            <button
  onClick={() => navigate("/interview")}
  className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.99]"
>
  Start Interview 🎤
</button>
          </div>
        </div>

        {/* ── Row 1: Candidate Profile + ATS Score ─────────────────────────── */}
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Candidate Profile */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <SectionHead label="Extracted" title="Candidate Profile" icon="👤" />

            <div className="grid gap-4 sm:grid-cols-2">

              {/* Basic Info */}
              <div className="space-y-3">
                {[
                  { label: "Full Name",      value: name },
                  { label: "Email",          value: email },
                  { label: "Phone",          value: phone },
                  { label: "Target Role",    value: targetRole },
                  { label: "Interview Type", value: interviewType },
                  { label: "Experience",     value: experience },
                  { label: "Department",     value: department || "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="flex gap-3">
                    <span className="w-32 shrink-0 text-xs font-semibold text-slate-400 pt-0.5">
                      {label}
                    </span>
                    <span className="text-sm font-medium text-slate-800 break-all">
                      {value || "—"}
                    </span>
                  </div>
                ))}

                {linkedIn && (
                  <div className="flex gap-3">
                    <span className="w-32 shrink-0 text-xs font-semibold text-slate-400 pt-0.5">
                      LinkedIn
                    </span>
                    <a
                      href={linkedIn}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-blue-600 hover:underline break-all"
                    >
                      {linkedIn}
                    </a>
                  </div>
                )}

                {employer && (
                  <div className="flex gap-3">
                    <span className="w-32 shrink-0 text-xs font-semibold text-slate-400 pt-0.5">
                      Employer
                    </span>
                    <span className="text-sm font-medium text-slate-800">
                      {employer} {position ? `· ${position}` : ""}
                    </span>
                  </div>
                )}
              </div>

              {/* Right column */}
              <div className="space-y-5">

                {/* Summary */}
                {summary && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-slate-400">
                      SUMMARY
                    </p>
                    <p className="text-sm leading-relaxed text-slate-600 italic">
                      "{summary}"
                    </p>
                  </div>
                )}

                {/* Education */}
                {education.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-slate-400">
                      EDUCATION
                    </p>
                    <ul className="space-y-1">
                      {education.map((edu, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                          {edu}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Certifications */}
                {certifications.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-slate-400">
                      CERTIFICATIONS
                    </p>
                    <ul className="space-y-1">
                      {certifications.map((c, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                          <span className="mt-1 text-slate-400">🏅</span>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Languages */}
                {languages.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-slate-400">
                      LANGUAGES
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {languages.map((lang) => (
                        <SkillChip key={lang} label={lang} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Projects */}
            {projects.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="mb-3 text-xs font-semibold text-slate-400">
                  PROJECTS
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {projects.map((proj, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="mt-0.5 text-slate-400">🔹</span>
                      {proj}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* ATS Score */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <SectionHead label="Job Match" title="ATS Score" icon="📊" />

            {atsScore !== null && atsScore !== undefined ? (
              <>
                {/* Big score */}
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-6xl font-extrabold leading-none text-slate-900">
                      {atsScore}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">out of 100</p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${atsBadgeClasses(atsScore)}`}>
                    {atsLabel(atsScore)}
                  </span>
                </div>

                {/* Big progress bar */}
                <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      atsScore >= 75 ? "bg-green-500"
                      : atsScore >= 50 ? "bg-amber-400"
                      : "bg-red-400"
                    }`}
                    style={{ width: `${atsScore}%` }}
                  />
                </div>

                {/* Sub-scores */}
                <div className="mt-6 space-y-4">
                  <p className="text-xs font-semibold text-slate-400">BREAKDOWN</p>
                  {subScores.skills_match      !== undefined && <ScoreBar label="Skills Match"       value={subScores.skills_match} />}
                  {subScores.keyword_match     !== undefined && <ScoreBar label="Keyword Match"      value={subScores.keyword_match} />}
                  {subScores.experience_match  !== undefined && <ScoreBar label="Experience Match"   value={subScores.experience_match} />}
                  {subScores.education_match   !== undefined && <ScoreBar label="Education Match"    value={subScores.education_match} />}
                  {subScores.role_match        !== undefined && <ScoreBar label="Role Match"         value={subScores.role_match} />}
                  {subScores.resume_completeness !== undefined && <ScoreBar label="Resume Completeness" value={subScores.resume_completeness} />}
                </div>

                {/* Coverage stat */}
                {gapAnalysis.coverage_pct !== undefined && (
                  <div className="mt-6 rounded-xl bg-slate-50 p-4 text-center">
                    <p className="text-3xl font-extrabold text-slate-900">
                      {gapAnalysis.coverage_pct}%
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      of required skills covered
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {gapAnalysis.total_matched} of {gapAnalysis.total_required} job skills matched
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="py-8 text-center text-sm text-slate-400">
                No job description was provided — ATS score unavailable.
              </div>
            )}
          </div>
        </div>

        {/* ── Row 2: Skill Analysis ─────────────────────────────────────────── */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          {/* Skill Categories */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <SectionHead label="Module 2" title="Skill Categorization" icon="🏷️" />

            {Object.keys(categories).length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2">
                {Object.entries(categories).map(([cat, skills]) => (
                  <div key={cat}>
                    <p className="mb-2 text-xs font-semibold text-slate-500">
                      {cat.toUpperCase()} ({skills.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((s) => (
                        <SkillChip
                          key={s}
                          label={s}
                          variant={matchedSkills.map(x => x.toLowerCase()).includes(s.toLowerCase()) ? "matched" : "default"}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : allCandidateSkills.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-500">ALL SKILLS</p>
                <div className="flex flex-wrap gap-1.5">
                  {allCandidateSkills.map((s) => (
                    <SkillChip key={s} label={s} />
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No skills extracted.</p>
            )}
          </div>

          {/* Skill Gap Summary */}
          <div className="flex flex-col gap-6">
            {/* Matched skills */}
            {matchedSkills.length > 0 && (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                <p className="mb-3 text-xs font-semibold text-green-600">
                  ✅ MATCHED SKILLS ({matchedSkills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {matchedSkills.map((s) => (
                    <SkillChip key={s} label={s} variant="matched" />
                  ))}
                </div>
              </div>
            )}

            {/* Missing skills */}
            {missingSkills.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <p className="mb-3 text-xs font-semibold text-amber-600">
                  ⚠️ MISSING SKILLS ({missingSkills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {missingSkills.map((s) => (
                    <SkillChip key={s} label={s} variant="missing" />
                  ))}
                </div>
              </div>
            )}

            {/* Extra skills */}
            {extraSkills.length > 0 && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
                <p className="mb-3 text-xs font-semibold text-blue-600">
                  ➕ EXTRA SKILLS ({extraSkills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {extraSkills.map((s) => (
                    <SkillChip key={s} label={s} variant="extra" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Row 3: Gap Analysis by Category ─────────────────────────────── */}
        {(gapAnalysis.missing_by_category || gapAnalysis.matched_by_category) && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">

            {/* Missing by category */}
            {Object.keys(gapAnalysis.missing_by_category || {}).length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <SectionHead label="Gap Analysis" title="Missing Skills by Category" icon="📉" />
                <div className="space-y-4">
                  {Object.entries(gapAnalysis.missing_by_category).map(([cat, skills]) => (
                    <div key={cat}>
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        {cat.toUpperCase()}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s) => (
                          <SkillChip key={s} label={s} variant="missing" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Matched by category */}
            {Object.keys(gapAnalysis.matched_by_category || {}).length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <SectionHead label="Gap Analysis" title="Matched Skills by Category" icon="📈" />
                <div className="space-y-4">
                  {Object.entries(gapAnalysis.matched_by_category).map(([cat, skills]) => (
                    <div key={cat}>
                      <p className="mb-2 text-xs font-semibold text-slate-500">
                        {cat.toUpperCase()}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s) => (
                          <SkillChip key={s} label={s} variant="matched" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Row 4: Job-required skills vs Candidate ──────────────────────── */}
        {jobReqSkills.length > 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
            <SectionHead label="JD Analysis" title="Job-Required Skills" icon="🎯" />
            <p className="mb-4 text-sm text-slate-500">
              All skills detected in the job description. Green = you have it · Amber = gap.
            </p>
            <div className="flex flex-wrap gap-2">
              {jobReqSkills.map((s) => {
                const has = matchedSkills.map(x => x.toLowerCase()).includes(s.toLowerCase());
                return (
                  <SkillChip key={s} label={s} variant={has ? "matched" : "missing"} />
                );
              })}
            </div>
          </div>
        )}

        {/* ── Row 5: Recommendations ───────────────────────────────────────── */}
        {recommendations.length > 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
            <SectionHead label="Action Items" title="Recommendations" icon="💡" />
            <ul className="space-y-3">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-slate-600">{rec}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

      </main>
    </div>
  );
}
