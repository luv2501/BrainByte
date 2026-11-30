import React, { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * Handles the GitHub OAuth callback redirect (/auth/github/success#token=...).
 * Reads the JWT from the URL hash fragment (keeping tokens out of server logs/referrers),
 * strips the token from browser history, fetches the verified user profile, and redirects.
 */
export default function GitHubSuccessPage() {
  const [searchParams] = useSearchParams();
  const { loginWithGitHubToken } = useAuth();
  const navigate = useNavigate();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const token = hashParams.get("token") || searchParams.get("token");

    if (!token) {
      navigate("/login?error=github_failed", { replace: true });
      return;
    }

    // Immediately scrub token from address bar & history
    window.history.replaceState(null, "", window.location.pathname);

    loginWithGitHubToken(token)
      .then(() => {
        navigate("/problems", { replace: true });
      })
      .catch(() => {
        navigate("/login?error=github_failed", { replace: true });
      });
  }, [loginWithGitHubToken, navigate, searchParams]);

  return (
    <div className="min-h-screen bg-[#08090c] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 rounded-full border-2 border-red-500/30 border-t-red-500 animate-spin" />
        <p className="text-slate-400 text-sm font-mono">Signing you in with GitHub...</p>
      </div>
    </div>
  );
}
