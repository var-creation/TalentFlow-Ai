import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/api";

function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!form.email || !form.password) {
      setError("Please fill all fields.");
      return;
    }

    if (!emailRegex.test(form.email.trim())) {
      setError("Invalid email format. Please enter a valid email.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      await loginUser({ email: form.email.trim(), password: form.password });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Branding */}
      <div className="hidden w-1/2 bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">

        <div>
          <div className="mb-16 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white font-bold text-slate-900">
              AI
            </div>

            <span className="text-xl font-bold">
              TalentFlow
            </span>
          </div>

          <div className="max-w-lg">
            <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-slate-400">
              AI-powered preparation
            </p>

            <h2 className="text-5xl font-bold leading-tight">
              Your next interview
              <br />
              starts here.
            </h2>

            <p className="mt-6 text-lg leading-8 text-slate-400">
              Practice realistic interview questions and understand
              exactly where you can improve.
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-500">
          Practice • Improve • Succeed
        </p>
      </div>

      {/* Login */}
      <div className="flex w-full items-center justify-center px-5 py-10 lg:w-1/2">

        <div className="w-full max-w-md">

          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold text-slate-500">
              WELCOME BACK
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Sign in to TalentFlow
            </h1>

            <p className="mt-2 text-slate-500">
              Continue your interview preparation.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div>
              <div className="mb-2 flex justify-between">
                <label className="block text-sm font-medium text-slate-700">
                  Password
                </label>

                <button
                  type="button"
                  className="text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                  Forgot password?
                </button>
              </div>

              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-slate-900 py-3.5 font-semibold text-white transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Signing in…
                </span>
              ) : (
                "Sign In"
              )}
            </button>

          </form>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">
              NEW TO TALENTFLOW?
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <Link
            to="/signup"
            className="block w-full rounded-xl border border-slate-200 bg-white py-3.5 text-center font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Create an account
          </Link>

        </div>
      </div>
    </div>
  );
}

export default Login;