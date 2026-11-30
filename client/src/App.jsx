import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/common/ProtectedRoute.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import ProblemsPage from "./pages/ProblemsPage.jsx";
import SubmissionsPage from "./pages/SubmissionsPage.jsx";
import ProgressPage from "./pages/ProgressPage.jsx";
import GitHubSuccessPage from "./pages/GitHubSuccessPage.jsx";

// Lazy-load Monaco Editor workspace so initial auth & catalog pages stay lightweight
const WorkspacePage = lazy(() => import("./pages/WorkspacePage.jsx"));

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function WorkspaceFallback() {
  return (
    <div className="min-h-screen bg-[#08090c] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-red-500/20 border-t-red-500 animate-spin" />
        <p className="text-slate-400 font-mono text-xs tracking-wider">
          LOADING WORKSPACE...
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || "unconfigured"}>
      <AuthProvider>
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <Routes>
            {/* Public Authentication Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/auth/github/success" element={<GitHubSuccessPage />} />

            {/* Protected Application Routes */}
            <Route path="/" element={<Navigate to="/problems" replace />} />
            <Route
              path="/problems"
              element={
                <ProtectedRoute>
                  <ProblemsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/problems/:slug"
              element={
                <ProtectedRoute>
                  <Suspense fallback={<WorkspaceFallback />}>
                    <WorkspacePage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/submissions"
              element={
                <ProtectedRoute>
                  <SubmissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/progress"
              element={
                <ProtectedRoute>
                  <ProgressPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/problems" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}
