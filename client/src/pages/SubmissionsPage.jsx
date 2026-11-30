import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { submissionApi } from "../api/submissionApi.js";
import Navbar from "../components/common/Navbar.jsx";
import Footer from "../components/common/Footer.jsx";
import { VerdictBadge } from "../components/common/Badge.jsx";
import {
  FileCheck2,
  Code2,
  X,
  ExternalLink,
  AlertCircle,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react";

const VERDICT_OPTIONS = [
  "All",
  "Accepted",
  "Wrong Answer",
  "Compilation Error",
  "Runtime Error",
  "Time Limit Exceeded",
];

const LANGUAGE_OPTIONS = ["All", "javascript", "typescript", "python", "cpp", "c", "java"];

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verdictFilter, setVerdictFilter] = useState("All");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await submissionApi.getMySubmissions({ limit: 100 });
      setSubmissions(data || []);
    } catch (err) {
      setError(err.message || "Failed to load submissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  useEffect(() => {
    if (!selectedSubmission) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedSubmission(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedSubmission]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      if (verdictFilter !== "All" && sub.verdict !== verdictFilter) return false;
      if (languageFilter !== "All" && sub.language !== languageFilter) return false;
      return true;
    });
  }, [submissions, verdictFilter, languageFilter]);

  const handleCopyModalCode = async () => {
    if (!selectedSubmission?.code) return;
    try {
      await navigator.clipboard.writeText(selectedSubmission.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard write unavailable
    }
  };

  return (
    <div className="min-h-screen bg-[#08090c] text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-white flex items-center gap-2.5">
              <FileCheck2 className="w-7 h-7 text-[#ff3b3b]" />
              <span>Submission History</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Review your past coding submissions, verdicts, runtime performance, and source code.
            </p>
          </div>

          <div className="text-xs font-mono text-slate-400 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06]">
            Showing <strong className="text-white">{filteredSubmissions.length}</strong> of{" "}
            <strong className="text-white">{submissions.length}</strong>
          </div>
        </div>

        {/* Filters */}
        {submissions.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {VERDICT_OPTIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVerdictFilter(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                    verdictFilter === v
                      ? "bg-red-500/15 text-white border-red-500/40"
                      : "bg-[#12141a] text-slate-400 border-white/[0.08] hover:text-slate-200"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="bg-[#12141a] border border-white/[0.08] text-xs font-mono text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-red-500/50 capitalize"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang} className="bg-[#12141a]">
                  {lang === "All" ? "All Languages" : lang}
                </option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-4 text-sm text-red-200"
          >
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchSubmissions}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-semibold text-white shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Submissions List */}
        <div className="rounded-2xl bg-[#0f1117] border border-white/[0.08] overflow-hidden shadow-xl">
          {loading ? (
            <div className="p-6 space-y-3" aria-busy="true" aria-label="Loading submissions">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-white/[0.03] border border-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <div className="p-14 text-center space-y-3">
              <Code2 className="w-12 h-12 text-slate-600 mx-auto" />
              <h2 className="text-lg font-semibold text-slate-200">No submissions recorded yet</h2>
              <p className="text-sm text-slate-400">
                Open a problem, write a solution, and submit your code to see history here.
              </p>
              <Link
                to="/problems"
                className="inline-block mt-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
              >
                Browse Problems
              </Link>
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="p-14 text-center space-y-3">
              <Code2 className="w-10 h-10 text-slate-600 mx-auto" />
              <h2 className="text-base font-semibold text-slate-200">
                No submissions match the selected filters
              </h2>
              <button
                type="button"
                onClick={() => {
                  setVerdictFilter("All");
                  setLanguageFilter("All");
                }}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="sm:hidden divide-y divide-white/[0.06]">
                {filteredSubmissions.map((sub) => (
                  <div key={sub._id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      {sub.problem?.slug ? (
                        <Link
                          to={`/problems/${sub.problem.slug}`}
                          className="font-semibold text-sm text-slate-100 hover:text-[#ff3b3b] flex items-center gap-1.5"
                        >
                          <span>{sub.problem.title}</span>
                          <ExternalLink className="w-3 h-3 text-slate-500" />
                        </Link>
                      ) : (
                        <span className="font-semibold text-sm text-slate-400">
                          Deleted Problem
                        </span>
                      )}
                      <VerdictBadge verdict={sub.verdict} />
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                      <span className="capitalize">
                        {sub.language} &bull; {sub.passedTestCases}/{sub.totalTestCases}
                        {sub.runtimeMs !== null && sub.runtimeMs !== undefined
                          ? ` • ${sub.runtimeMs}ms`
                          : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedSubmission(sub)}
                        className="px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.1] text-slate-200"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      <th className="py-3.5 px-4">Problem</th>
                      <th className="py-3.5 px-4">Verdict</th>
                      <th className="py-3.5 px-4">Language</th>
                      <th className="py-3.5 px-4">Test Cases</th>
                      <th className="py-3.5 px-4">Runtime</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4 text-right">View Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04] text-xs font-mono">
                    {filteredSubmissions.map((sub) => (
                      <tr
                        key={sub._id}
                        className="hover:bg-white/[0.02] transition-colors group"
                      >
                        <td className="py-4 px-4 font-sans font-medium text-slate-200">
                          {sub.problem?.slug ? (
                            <Link
                              to={`/problems/${sub.problem.slug}`}
                              className="hover:text-[#ff3b3b] transition-colors inline-flex items-center gap-1.5"
                            >
                              <span>{sub.problem.title}</span>
                              <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-red-400" />
                            </Link>
                          ) : (
                            <span className="text-slate-500">Deleted Problem</span>
                          )}
                        </td>

                        <td className="py-4 px-4">
                          <VerdictBadge verdict={sub.verdict} />
                        </td>

                        <td className="py-4 px-4 text-slate-400 capitalize">{sub.language}</td>

                        <td className="py-4 px-4 text-slate-300">
                          {sub.passedTestCases} / {sub.totalTestCases}
                        </td>

                        <td className="py-4 px-4 text-slate-400">
                          {sub.runtimeMs !== null && sub.runtimeMs !== undefined
                            ? `${sub.runtimeMs}ms`
                            : "-"}
                        </td>

                        <td className="py-4 px-4 text-slate-500 font-sans text-[11px]">
                          {new Date(sub.createdAt).toLocaleDateString()}{" "}
                          {new Date(sub.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        <td className="py-4 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedSubmission(sub)}
                            className="px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Code Viewer Modal */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedSubmission(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-modal-title"
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-[#12141c] border border-white/[0.1] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 min-w-0">
                <Code2 className="w-5 h-5 text-[#ff3b3b] shrink-0" />
                <h3 id="submission-modal-title" className="text-sm font-bold text-white truncate">
                  {selectedSubmission.problem?.title || "Problem"} &bull;{" "}
                  <span className="capitalize font-mono text-slate-400">
                    {selectedSubmission.language}
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-2.5 bg-[#0a0b0e] border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-3">
                <VerdictBadge verdict={selectedSubmission.verdict} />
                <span className="text-slate-400">
                  {selectedSubmission.passedTestCases}/{selectedSubmission.totalTestCases} Passed
                </span>
              </div>
              <span className="text-slate-500">
                {new Date(selectedSubmission.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-[#090a0d] space-y-4">
              {selectedSubmission.errorDetails && (
                <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-500/30 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-red-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Diagnostic Details</span>
                  </div>
                  <pre className="font-mono text-xs text-red-200 whitespace-pre-wrap overflow-x-auto">
                    {selectedSubmission.errorDetails}
                  </pre>
                </div>
              )}

              <pre className="p-4 rounded-xl bg-[#0e1017] border border-white/[0.06] font-mono text-xs text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                {selectedSubmission.code}
              </pre>
            </div>

            <div className="px-6 py-3 border-t border-white/[0.08] flex items-center justify-between">
              <button
                type="button"
                onClick={handleCopyModalCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-300 hover:text-white transition-colors"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
