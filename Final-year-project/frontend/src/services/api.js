/**
 * api.js — centralized API service for the TalentFlow frontend.
 *
 * All requests go to /api/* which is proxied to Flask (http://localhost:5000)
 * by the Vite dev server.
 *
 * Auth tokens are stored in localStorage under the key "token".
 * User info is stored under "currentUser".
 */

const BASE = '/api';

// ─────────────────────────────────────────────────────────────
// Token helpers
// ─────────────────────────────────────────────────────────────

/** Read the JWT stored after login */
export function getToken() {
  return localStorage.getItem('token') || '';
}

/** Store token + user info after a successful auth call */
export function saveAuth({ token, user }) {
  localStorage.setItem('token', token);
  localStorage.setItem('currentUser', JSON.stringify(user));
}

/** Clear all auth data (called on logout) */
export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('currentUser');
}

/** Return true when a JWT is present (does NOT verify expiry client-side) */
export function isLoggedIn() {
  return Boolean(getToken());
}

/** Build the Authorization header object */
function authHeader() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ─────────────────────────────────────────────────────────────
// Helper
// ─────────────────────────────────────────────────────────────

async function handleResponse(res) {
  const contentType = res.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  }

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw new Error(json.error || `HTTP ${res.status}`);
  }

  return json;
}

// ─────────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────────

/**
 * Ping the backend.
 * @returns {{ success: boolean, gemini: boolean }}
 */
export async function checkHealth() {
  const res = await fetch(`${BASE}/health`);
  return handleResponse(res);
}

// ─────────────────────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────────────────────

/**
 * Register a new account. Stores auth data on success.
 * @param {{ name: string, email: string, password: string }} data
 * @returns {Promise<{ token: string, user: object }>}
 */
export async function registerUser({ name, email, password }) {
  const res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const json = await handleResponse(res);
  // Backend returns { success, token, user }
  saveAuth({ token: json.token, user: json.user });
  return json;
}

/**
 * Log in with email + password. Stores auth data on success.
 * @param {{ email: string, password: string }} data
 * @returns {Promise<{ token: string, user: object }>}
 */
export async function loginUser({ email, password }) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await handleResponse(res);
  saveAuth({ token: json.token, user: json.user });
  return json;
}

/**
 * Fetch current user profile (validates token server-side).
 * @returns {Promise<{ user: object }>}
 */
export async function getMe() {
  const res = await fetch(`${BASE}/auth/me`, {
    headers: { ...authHeader() },
  });
  return handleResponse(res);
}

// ─────────────────────────────────────────────────────────────
// Resume history
// ─────────────────────────────────────────────────────────────

/**
 * Fetch the authenticated user's resume scan history.
 * @returns {Promise<object[]>}
 */
export async function getUserResumes() {
  const res = await fetch(`${BASE}/resumes`, {
    headers: { ...authHeader() },
  });
  const json = await handleResponse(res);
  return json.data;
}

/**
 * Fetch a single resume record by ID.
 * @param {number} id
 * @returns {Promise<object>}
 */
export async function getResumeById(id) {
  const res = await fetch(`${BASE}/resumes/${id}`, {
    headers: { ...authHeader() },
  });
  const json = await handleResponse(res);
  return json.data;
}

// ─────────────────────────────────────────────────────────────
// Resume scanning
// ─────────────────────────────────────────────────────────────

/**
 * Upload a single resume and receive the hybrid-extracted data + ATS score.
 *
 * The backend runs local extraction (regex, spaCy, gender DB, skill DB) first
 * and Gemini AI extraction in parallel, then merges the two results.
 * Even if Gemini fails, the local extraction is returned.
 *
 * When a jobDescription is provided the response will include an `ats` field
 * with { ats_score, details, matched_skills, missing_skills, recommendations }.
 *
 * @param {File}   file            — PDF, DOCX, or TXT file object
 * @param {string} [jobDescription] — paste of the target job description
 * @returns {Promise<object>}       — extracted resume fields (+ ats if JD given)
 */
export async function scanResume(file, jobDescription = '') {
  const form = new FormData();
  form.append('resume', file);

  if (jobDescription && jobDescription.trim()) {
    form.append('job_description', jobDescription.trim());
  }

  const res = await fetch(`${BASE}/scan-resume`, {
    method: 'POST',
    headers: { ...authHeader() },   // attach JWT so scan is linked to user
    body: form,
  });

  const json = await handleResponse(res);
  // json.data contains the extracted fields (+ ats when JD was supplied)
  return json.data;
}

/**
 * Upload multiple resumes at once.
 *
 * Optionally pass a jobDescription to get ATS scores for every resume.
 *
 * Returns all extracted records directly in the response.
 * The caller is responsible for storing / displaying them.
 *
 * @param {File[]} files
 * @param {string} [jobDescription]
 * @returns {Promise<object[]>}
 */
export async function scanMultipleResumes(files, jobDescription = '') {
  const form = new FormData();
  files.forEach((file) => form.append('resumes', file));

  if (jobDescription && jobDescription.trim()) {
    form.append('job_description', jobDescription.trim());
  }

  const res = await fetch(`${BASE}/scan-multiple`, {
    method: 'POST',
    headers: { ...authHeader() },
    body: form,
  });

  const json = await handleResponse(res);
  return json.data;
}
