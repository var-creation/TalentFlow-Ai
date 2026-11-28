import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import ResumeUploadModal from "../components/ResumeUploadModal";

// ── helpers ──────────────────────────────────────────────────────────────────

/** Colour-code the ATS badge based on the numeric score */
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

// ── component ────────────────────────────────────────────────────────────────

function Dashboard() {
  const user     = JSON.parse(localStorage.getItem("currentUser") || "{}");
  const navigate = useNavigate();

  const [showModal, setShowModal] = useState(false);

  // Session state — persists across the page while the tab is open
  const [resumeFile,  setResumeFile]  = useState(null);   // File object
  const [targetRole,  setTargetRole]  = useState("");      // from step-2 form
  const [scanData,    setScanData]    = useState(null);    // raw backend response

  const openModal  = () => setShowModal(true);
  const closeModal = () => setShowModal(false);

  /**
   * Called when the user clicks "Start Interview 🎤" in the modal.
   * Receives the selected File, the confirmed form details, and the raw scan data.
   */
  const handleProceed = ({ file, details, scanData: data }) => {
    setResumeFile(file);
    setTargetRole(details.targetRole || "");
    setScanData(data || null);

    // Persist the interview session so the /analysis page can read it
    sessionStorage.setItem(
      "interviewSession",
      JSON.stringify({ details, scanData: data })
    );

    // Navigate to ATS analysis page if we have scan data
    if (data) {
      navigate("/analysis");
    } else {
      // TODO: navigate to /interview once that page exists
      console.log("Interview session ready (no scan data):", { file, details });
    }
  };

  // ATS data convenience reference
  const ats      = scanData?.ats;
  const atsScore = ats?.ats_score;

  const stats = [
    { title: "Interviews Completed", value: "0",  icon: "🎤" },
    { title: "Average Score",        value: "—",  icon: "⭐" },
    { title: "Practice Hours",       value: "0h", icon: "⏱️" },
    { title: "Skills Improved",      value: "0",  icon: "📈" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">

        {/* Welcome */}
        <section className="mb-8 rounded-2xl bg-slate-900 p-7 text-white sm:p-9">

          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-center">

            <div>
              <p className="mb-2 text-sm font-medium text-slate-400">
                STUDENT DASHBOARD
              </p>

              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Welcome back, {user.name?.split(" ")[0] || "Student"} 👋
              </h2>

              <p className="mt-3 max-w-xl text-slate-400">
                Ready to improve your interview skills?
                Start a mock interview and get personalized feedback.
              </p>
            </div>

            <button
              onClick={openModal}
              className="rounded-xl bg-white px-6 py-3.5 font-semibold text-slate-900 transition hover:bg-slate-100"
            >
              + Start Interview
            </button>

          </div>
        </section>

        {/* Stats */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {stats.map((stat) => (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm"
            >

              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-xl">
                  {stat.icon}
                </div>
              </div>

              <p className="text-sm text-slate-500">
                {stat.title}
              </p>

              <h3 className="mt-1 text-2xl font-bold text-slate-900">
                {stat.value}
              </h3>

            </div>
          ))}

        </section>

        {/* Main Grid */}
        <section className="grid gap-6 lg:grid-cols-3">

          {/* Start Interview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">

            <div className="mb-6">
              <p className="text-sm font-semibold text-slate-500">
                PRACTICE
              </p>

              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                Start a Mock Interview
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Choose an interview type and practice with AI-generated
                questions tailored to your career goals.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">

              <button
                onClick={openModal}
                className="group rounded-xl border border-slate-200 p-5 text-left transition hover:border-slate-400 hover:shadow-sm"
              >

                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl">
                  💼
                </div>

                <h3 className="font-semibold text-slate-900">
                  HR Interview
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Behavioral and personality questions
                </p>

                <span className="mt-4 inline-block text-sm font-semibold text-slate-900">
                  Start practice →
                </span>

              </button>

              <button
                onClick={openModal}
                className="group rounded-xl border border-slate-200 p-5 text-left transition hover:border-slate-400 hover:shadow-sm"
              >

                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl">
                  💻
                </div>

                <h3 className="font-semibold text-slate-900">
                  Technical Interview
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Role-specific technical questions
                </p>

                <span className="mt-4 inline-block text-sm font-semibold text-slate-900">
                  Start practice →
                </span>

              </button>

            </div>
          </div>

          {/* Profile + ATS */}
          <div className="flex flex-col gap-6">

            {/* Profile Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">

              <p className="text-sm font-semibold text-slate-500">
                PROFILE
              </p>

              <div className="mt-5 flex items-center gap-4">

                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-xl font-bold text-white">
                  {(user.name || "S").charAt(0).toUpperCase()}
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    {user.name || "Student"}
                  </h3>

                  <p className="text-sm text-slate-500">
                    {user.email}
                  </p>
                </div>

              </div>

              <div className="my-6 h-px bg-slate-100" />

              <div className="space-y-4">

                {/* Resume row — updates after modal is submitted */}
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">
                    Resume
                  </span>

                  {resumeFile ? (
                    <span
                      className="max-w-[140px] truncate text-sm font-semibold text-green-600"
                      title={resumeFile.name}
                    >
                      ✓ {resumeFile.name}
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">
                      Not uploaded
                    </span>
                  )}
                </div>

                {/* Target role row */}
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">
                    Target Role
                  </span>

                  {targetRole ? (
                    <span className="max-w-[140px] truncate text-sm font-semibold text-slate-800">
                      {targetRole}
                    </span>
                  ) : (
                    <span className="text-sm font-semibold text-slate-400">
                      Not set
                    </span>
                  )}
                </div>

                {/* Extracted skills preview */}
                {scanData?.skills?.length > 0 && (
                  <div className="flex justify-between gap-2">
                    <span className="text-sm text-slate-500 shrink-0">
                      Top Skills
                    </span>
                    <span className="text-right text-sm font-semibold text-slate-700 leading-snug">
                      {(Array.isArray(scanData.skills)
                        ? scanData.skills.slice(0, 3).join(", ")
                        : scanData.skills
                      )}
                    </span>
                  </div>
                )}

              </div>

              <button
                onClick={openModal}
                className="mt-7 w-full rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {resumeFile ? "Change Resume" : "Upload Resume"}
              </button>

            </div>

            {/* ATS Score Card — shown only after a scan with a JD */}
            {atsScore !== null && atsScore !== undefined && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">

                <p className="text-sm font-semibold text-slate-500">
                  ATS SCORE
                </p>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-5xl font-extrabold text-slate-900 leading-none">
                      {atsScore}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">out of 100</p>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${atsBadgeClasses(atsScore)}`}
                  >
                    {atsLabel(atsScore)}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      atsScore >= 75
                        ? "bg-green-500"
                        : atsScore >= 50
                        ? "bg-amber-400"
                        : "bg-red-400"
                    }`}
                    style={{ width: `${atsScore}%` }}
                  />
                </div>

                {/* Sub-scores */}
                {ats.details && (
                  <div className="mt-5 space-y-2.5">
                    {[
                      ["Skills",      ats.details.skills_match],
                      ["Keywords",    ats.details.keyword_match],
                      ["Experience",  ats.details.experience_match],
                      ["Education",   ats.details.education_match],
                    ].map(([label, pct]) => (
                      <div key={label}>
                        <div className="mb-1 flex justify-between text-xs text-slate-500">
                          <span>{label}</span>
                          <span className="font-medium text-slate-700">{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Missing skills */}
                {ats.missing_skills?.length > 0 && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-slate-500 mb-2">
                      Missing skills
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {ats.missing_skills.slice(0, 6).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* View full analysis link */}
                <button
                  onClick={() => navigate("/analysis")}
                  className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  View Full Analysis →
                </button>

                <button
                  onClick={openModal}
                  className="mt-2 w-full rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Re-scan with new JD
                </button>

              </div>
            )}

          </div>

        </section>

        {/* Recent Activity */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm font-semibold text-slate-500">
                ACTIVITY
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Recent Interviews
              </h2>
            </div>

            <button className="text-sm font-semibold text-slate-600 hover:text-slate-900">
              View all
            </button>

          </div>

          <div className="py-12 text-center">

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl">
              🎤
            </div>

            <h3 className="font-semibold text-slate-800">
              No interviews yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Your completed mock interviews will appear here.
              Start your first interview to begin tracking your progress.
            </p>

          </div>

        </section>

      </main>

      {showModal && (
        <ResumeUploadModal
          onClose={closeModal}
          onProceed={handleProceed}
        />
      )}
    </div>
  );
}

export default Dashboard;
