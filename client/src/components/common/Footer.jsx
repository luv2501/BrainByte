import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { X, Shield, Cpu, Terminal } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const INFO_CONTENT = {
  about: {
    title: "About BrainByte",
    icon: Terminal,
    body: "BrainByte is an interactive algorithmic coding practice platform built with React, Monaco Editor, Express, MongoDB, JDoodle multi-language sandbox execution, and Gemini AI guidance.",
  },
  privacy: {
    title: "Privacy & Security",
    icon: Shield,
    body: "Your passwords are salted and hashed with bcrypt, sessions are authenticated via signed JWTs, and OAuth flows verify tokens directly with Google and GitHub. Source code submitted for execution runs inside isolated JDoodle sandboxes.",
  },
  execution: {
    title: "Execution Engine",
    icon: Cpu,
    body: "BrainByte supports JavaScript (Node.js), TypeScript, Python 3, C++ (GCC), C (GCC), and Java (OpenJDK). Test runs verify visible sample cases without saving submissions, while Submit grades all visible and hidden test cases.",
  },
};

export default function Footer({ className = "" }) {
  const { isAuthenticated } = useAuth();
  const [modalKey, setModalKey] = useState(null);

  useEffect(() => {
    if (!modalKey) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setModalKey(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalKey]);

  const activeInfo = modalKey ? INFO_CONTENT[modalKey] : null;
  const ActiveIcon = activeInfo?.icon;

  return (
    <>
      <footer
        className={`w-full border-t border-white/[0.06] bg-[#08090c]/90 py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-500 ${className}`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
            <span>&copy; {new Date().getFullYear()} BrainByte.</span>
            <span className="text-slate-400 font-mono font-medium">Built Different.</span>
            <span className="hidden md:inline text-slate-600">&bull;</span>
            <span className="hidden md:inline text-slate-400">Code. Create. Conquer.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-slate-400">
            {isAuthenticated && (
              <>
                <Link to="/problems" className="hover:text-slate-200 transition-colors">
                  Problems
                </Link>
                <Link to="/submissions" className="hover:text-slate-200 transition-colors">
                  Submissions
                </Link>
                <Link to="/progress" className="hover:text-slate-200 transition-colors">
                  Progress
                </Link>
                <span className="text-white/10">|</span>
              </>
            )}
            <button
              type="button"
              onClick={() => setModalKey("about")}
              className="hover:text-slate-200 transition-colors"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setModalKey("execution")}
              className="hover:text-slate-200 transition-colors"
            >
              Judge Specs
            </button>
            <button
              type="button"
              onClick={() => setModalKey("privacy")}
              className="hover:text-slate-200 transition-colors"
            >
              Privacy
            </button>
          </div>
        </div>
      </footer>

      {activeInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setModalKey(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-info-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#12141c] border border-white/[0.1] shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {ActiveIcon && <ActiveIcon className="w-5 h-5 text-[#ff3b3b]" />}
                <h3 id="footer-info-title" className="text-base font-bold text-white font-display">
                  {activeInfo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                aria-label="Close dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{activeInfo.body}</p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setModalKey(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
