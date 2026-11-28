import { useNavigate } from "react-router-dom";
import { clearAuth } from "../services/api";

function Navbar() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("currentUser") || "{}");

  const handleLogout = () => {
    clearAuth();           // clear JWT + currentUser from localStorage
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">

        {/* Logo */}
        <div
          onClick={() => navigate("/dashboard")}
          className="flex cursor-pointer items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-lg font-bold text-white">
            AI
          </div>

          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              TalentFlow
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              AI Interview Platform
            </p>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-4">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold text-slate-800">
              {user.name || "Student"}
            </p>
            <p className="text-xs text-slate-500">
              Student
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-700">
            {(user.name || "S").charAt(0).toUpperCase()}
          </div>

          <button
            onClick={handleLogout}
            className="hidden rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 sm:block"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;