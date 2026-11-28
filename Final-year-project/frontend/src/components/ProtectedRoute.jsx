import { Navigate } from "react-router-dom";
import { isLoggedIn } from "../services/api";

/**
 * Guards a route: redirects to /login if no valid JWT token is stored.
 * Works together with the real backend auth (JWT in localStorage).
 */
function ProtectedRoute({ children }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default ProtectedRoute;