import { useState, useRef } from "react";
import { scanResume } from "../services/api";

/* ─── constants ─────────────────────────────────────────────────────────── */
const INTERVIEW_TYPES = ["HR Interview", "Technical Interview", "Mixed"];

const EXPERIENCE_LEVELS = [
  "Fresher / Intern",
  "0–1 years",
  "1–3 years",
  "3–5 years",
  "5+ years",
];

/* ─── helpers ───────────────────────────────────────────────────────────── */

/** Map backend field names → form field names and normalise types */
function mapBackendToDetails(data, currentUser) {
  // skills may be an array from the backend
  const skills = Array.isArray(data.skills)
    ? data.skills.join(", ")
    : data.skills || "";

  return {
    fullName: data.name || currentUser.name || "",
    email: data.email || currentUser.email || "",
    phone: data.phone || "",
    targetRole: data.Suggested_Job_Role || data.position || "",
    skills,
    experience: "", // not returned by backend; user fills manually
    interviewType: "HR Interview",
    linkedIn: data.linkedin_URL || "",
    portfolio: "",
  };
}

/* ─── component ─────────────────────────────────────────────────────────── */
export default function ResumeUploadModal({ onClose, onProceed }) {
  const [step, setStep] = useState(1); // 1 = upload, 2 = confirm details

  /* Step-1 state */
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploadErr, setUploadErr] = useState("");
  const fileInputRef = useRef();

  /* Scan state */
  const [scanning, setScanning] = useState(false);
  const [scanErr, setScanErr] = useState("");
  const [scanData, setScanData] = useState(null); // raw backend response

  /* Job description used for ATS scoring */
  const [jobDescription, setJobDescription] = useState("");

  /* Step-2 state */
  const [details, setDetails] = useState({
    fullName: "",
    email: "",
    phone: "",
    targetRole: "",
    skills: "",
    experience: "",
    interviewType: "HR Interview",
    linkedIn: "",
    portfolio: "",
  });

  const [detailsErr, setDetailsErr] = useState({});

  /* ── Step-1 handlers ── */

  const accept = (f) => {
    if (!f) return;

    const ok = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ].includes(f.type);

    if (!ok) {
      setUploadErr("Only PDF or Word documents are accepted.");
      return;
    }

    if (f.size > 5 * 1024 * 1024) {
      setUploadErr("File must be under 5 MB.");
      return;
    }

    setUploadErr("");
    setScanErr("");
    setScanData(null);
    setFile(f);
  };

  const onFileChange = (e) => accept(e.target.files?.[0]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    accept(e.dataTransfer.files?.[0]);
  };

  /**
   * Called when the user clicks "Continue →"
   * Uploads the file and moves to step 2.
   */
  const handleContinue = async () => {
    if (!file) return;

    if (!jobDescription.trim()) {
      setScanErr(
        "Please enter the job description to calculate the ATS score."
      );
      return;
    }

    setScanning(true);
    setScanErr("");

    const currentUser = JSON.parse(
      localStorage.getItem("currentUser") || "{}"
    );

    try {
      const data = await scanResume(file, jobDescription.trim());

      setScanData(data);

      // Pre-fill form fields from the backend hybrid extraction
      setDetails(mapBackendToDetails(data, currentUser));
    } catch (err) {
      // Backend unavailable or failed — still advance but show a notice.
      // The user can fill in the details manually.
      setScanErr(
        "Could not auto-fill details from your resume " +
          "(backend may be offline). Please fill in the form manually."
      );

      // Pre-fill only from localStorage user data
      setDetails((d) => ({
        ...d,
        fullName: currentUser.name || "",
        email: currentUser.email || "",
      }));
    } finally {
      setScanning(false);
      setStep(2);
    }
  };

  /* ── Step-2 handlers ── */

  const handleDetailChange = (e) => {
    const { name, value } = e.target;

    setDetails((d) => ({
      ...d,
      [name]: value,
    }));

    setDetailsErr((err) => ({
      ...err,
      [name]: "",
    }));
  };

  const validateDetails = () => {
    const errs = {};

    if (!details.fullName.trim()) {
      errs.fullName = "Name is required.";
    }

    if (!details.email.trim()) {
      errs.email = "Email is required.";
    }

    if (!/\S+@\S+\.\S+/.test(details.email)) {
      errs.email = "Enter a valid email.";
    }

    if (!details.targetRole.trim()) {
      errs.targetRole = "Target role is required.";
    }

    if (!details.experience) {
      errs.experience = "Select experience level.";
    }

    return errs;
  };

  const handleProceed = () => {
    const errs = validateDetails();

    if (Object.keys(errs).length) {
      setDetailsErr(errs);
      return;
    }

    /*
     * scanData still contains the ATS score.
     * It is passed to the parent component so the ATS score
     * can be displayed on the next screen.
     */
    onProceed?.({
      file,
      details,
      scanData,
    });

    onClose();
  };

  /* ── shared style tokens ── */

  const inputCls =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

  const labelCls =
    "mb-1.5 block text-sm font-medium text-slate-700";

  const errCls =
    "mt-1 text-xs text-red-500";

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm"
      onClick={(e) =>
        e.target === e.currentTarget && onClose()
      }
    >
      {/* Panel */}
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">

        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-slate-100 px-7 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              {step === 1 ? "Step 1 of 2" : "Step 2 of 2"}
            </p>

            <h2 className="mt-0.5 text-xl font-bold text-slate-900">
              {step === 1
                ? "Upload Your Resume"
                : "Confirm Your Details"}
            </h2>
          </div>

          {/* Step pills */}
          <div className="flex items-center gap-2">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${
                step >= 1
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              1
            </span>

            <div className="h-px w-6 bg-slate-200" />

            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${
                step === 2
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              2
            </span>
          </div>
        </div>

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <div className="px-7 py-7">

            {/* Drop zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() =>
                fileInputRef.current?.click()
              }
              className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition
                ${
                  dragging
                    ? "border-slate-500 bg-slate-50"
                    : file
                    ? "border-slate-300 bg-slate-50"
                    : "border-slate-200 hover:border-slate-400 hover:bg-slate-50"
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={onFileChange}
              />

              {file ? (
                <>
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-3xl text-white">
                    📄
                  </div>

                  <p className="text-base font-semibold text-slate-900">
                    {file.name}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB · Click to change
                  </p>
                </>
              ) : (
                <>
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl group-hover:bg-slate-200 transition">
                    📂
                  </div>

                  <p className="text-base font-semibold text-slate-800">
                    Drag &amp; drop your resume here
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    or click to browse files
                  </p>

                  <p className="mt-4 rounded-full bg-slate-100 px-4 py-1.5 text-xs font-medium text-slate-500">
                    PDF, DOC or DOCX · max 5 MB
                  </p>
                </>
              )}
            </div>

            {/* Upload error */}
            {uploadErr && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {uploadErr}
              </div>
            )}

            {/* Job Description for ATS */}
            <div className="mt-6">
              <label className={labelCls}>
                Job Description{" "}
                <span className="text-red-400">*</span>
              </label>

              <textarea
                value={jobDescription}
                onChange={(e) => {
                  setJobDescription(e.target.value);
                  setScanErr("");
                }}
                placeholder="Paste the job description here. The ATS score will compare your resume against this job."
                rows={7}
                className={inputCls + " resize-y"}
              />

              <p className="mt-1 text-xs text-slate-400">
                Your resume will be parsed first, then matched against this job description.
              </p>
            </div>

            {/* Tips */}
            <div className="mt-5 space-y-2">
              {[
                "Your resume is scanned by our AI to auto-fill your profile details.",
                "A well-formatted resume helps generate tailored interview questions.",
              ].map((tip) => (
                <div
                  key={tip}
                  className="flex items-start gap-2 text-sm text-slate-500"
                >
                  <span className="mt-0.5 text-slate-400">
                    ✓
                  </span>

                  {tip}
                </div>
              ))}
            </div>

            {/* Footer buttons */}
            <div className="mt-8 flex justify-end gap-3">
              <button
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                disabled={!file || scanning}
                onClick={handleContinue}
                className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {scanning ? (
                  <>
                    <svg
                      className="h-4 w-4 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />

                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z"
                      />
                    </svg>

                    Scanning…
                  </>
                ) : (
                  "Continue →"
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2 ── */}
        {step === 2 && (
          <div className="max-h-[75vh] overflow-y-auto px-7 py-7">

            {/* Uploaded file badge */}
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <span className="text-xl">📄</span>

              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {file?.name}
                </p>

                <p className="text-xs text-slate-500">
                  Resume uploaded
                </p>
              </div>

              <button
                onClick={() => {
                  setScanErr("");
                  setStep(1);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white"
              >
                Change
              </button>
            </div>

            {/* Scan notice */}
            {scanErr ? (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                ⚠️ {scanErr}
              </div>
            ) : scanData ? (
              <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                ✓ Resume scanned successfully

                {scanData.ai_extraction_success === false && (
                  <span className="ml-1 text-green-600">
                    (local extraction used)
                  </span>
                )}

                . Please review the pre-filled details below.
              </div>
            ) : null}

            <p className="mb-5 text-sm text-slate-500">
              Please review and fill in any details below. These will be used to personalise your interview.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">

              {/* Full Name */}
              <div className="sm:col-span-2">
                <label className={labelCls}>
                  Full Name{" "}
                  <span className="text-red-400">*</span>
                </label>

                <input
                  name="fullName"
                  value={details.fullName}
                  onChange={handleDetailChange}
                  placeholder="e.g. Ishika Sharma"
                  className={inputCls}
                />

                {detailsErr.fullName && (
                  <p className={errCls}>
                    {detailsErr.fullName}
                  </p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className={labelCls}>
                  Email Address{" "}
                  <span className="text-red-400">*</span>
                </label>

                <input
                  name="email"
                  type="email"
                  value={details.email}
                  onChange={handleDetailChange}
                  placeholder="you@example.com"
                  className={inputCls}
                />

                {detailsErr.email && (
                  <p className={errCls}>
                    {detailsErr.email}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className={labelCls}>
                  Phone Number
                </label>

                <input
                  name="phone"
                  value={details.phone}
                  onChange={handleDetailChange}
                  placeholder="+91 98765 43210"
                  className={inputCls}
                />
              </div>

              {/* Target Role */}
              <div>
                <label className={labelCls}>
                  Target Role{" "}
                  <span className="text-red-400">*</span>
                </label>

                <input
                  name="targetRole"
                  value={details.targetRole}
                  onChange={handleDetailChange}
                  placeholder="e.g. Frontend Developer"
                  className={inputCls}
                />

                {detailsErr.targetRole && (
                  <p className={errCls}>
                    {detailsErr.targetRole}
                  </p>
                )}
              </div>

              {/* Experience */}
              <div>
                <label className={labelCls}>
                  Experience Level{" "}
                  <span className="text-red-400">*</span>
                </label>

                <select
                  name="experience"
                  value={details.experience}
                  onChange={handleDetailChange}
                  className={
                    inputCls +
                    " appearance-none cursor-pointer"
                  }
                >
                  <option value="">
                    Select level…
                  </option>

                  {EXPERIENCE_LEVELS.map((level) => (
                    <option
                      key={level}
                      value={level}
                    >
                      {level}
                    </option>
                  ))}
                </select>

                {detailsErr.experience && (
                  <p className={errCls}>
                    {detailsErr.experience}
                  </p>
                )}
              </div>

              {/* Skills */}
              <div className="sm:col-span-2">
                <label className={labelCls}>
                  Key Skills
                </label>

                <input
                  name="skills"
                  value={details.skills}
                  onChange={handleDetailChange}
                  placeholder="e.g. React, Node.js, Python, SQL"
                  className={inputCls}
                />

                <p className="mt-1 text-xs text-slate-400">
                  Comma-separated list of your main skills
                </p>
              </div>

              {/* ATS SCORE CARD REMOVED */}
              {/* The ATS score is still stored in scanData and passed
                  to the next screen through handleProceed(). */}

              {/* Interview Type */}
              <div className="sm:col-span-2">
                <label className={labelCls}>
                  Interview Type
                </label>

                <div className="grid grid-cols-3 gap-3">
                  {INTERVIEW_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        setDetails((d) => ({
                          ...d,
                          interviewType: type,
                        }))
                      }
                      className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition
                        ${
                          details.interviewType === type
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 text-slate-700 hover:border-slate-400"
                        }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* LinkedIn */}
              <div>
                <label className={labelCls}>
                  LinkedIn URL
                </label>

                <input
                  name="linkedIn"
                  value={details.linkedIn}
                  onChange={handleDetailChange}
                  placeholder="linkedin.com/in/username"
                  className={inputCls}
                />
              </div>

              {/* Portfolio */}
              <div>
                <label className={labelCls}>
                  Portfolio / GitHub
                </label>

                <input
                  name="portfolio"
                  value={details.portfolio}
                  onChange={handleDetailChange}
                  placeholder="github.com/username"
                  className={inputCls}
                />
              </div>
            </div>

            {/* Footer buttons */}
            <div className="mt-8 flex justify-between gap-3">

              <button
                onClick={() => {
                  setScanErr("");
                  setStep(1);
                }}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                ← Back
              </button>

              <div className="flex gap-3">

                <button
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleProceed}
                  className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.99]"
                >
                  View ATS Score
                </button>

              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}