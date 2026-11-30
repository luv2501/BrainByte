import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import confetti from "canvas-confetti";
import { problemApi } from "../api/problemApi.js";
import { submissionApi } from "../api/submissionApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import { DifficultyBadge, VerdictBadge } from "../components/common/Badge.jsx";
import MarkdownText from "../components/common/MarkdownText.jsx";
import WorkspaceEditor from "../components/editor/WorkspaceEditor.jsx";
import WorkspaceConsole from "../components/editor/WorkspaceConsole.jsx";
import AIAssistantDrawer from "../components/editor/AIAssistantDrawer.jsx";
import {
  Play,
  Send,
  Sparkles,
  ChevronLeft,
  FileText,
  History,
  Lightbulb,
  RotateCcw,
  Bookmark,
  Code2,
} from "lucide-react";

const SUPPORTED_LANGUAGES = [
  { id: "javascript", label: "JavaScript (Node.js)" },
  { id: "python", label: "Python 3" },
  { id: "cpp", label: "C++ (GCC)" },
  { id: "java", label: "Java (OpenJDK)" },
  { id: "typescript", label: "TypeScript" },
  { id: "c", label: "C (GCC)" },
];

const getDraftStorageKey = (slug, lang) => `brainbyte_draft_${slug}_${lang}`;

export default function WorkspacePage() {
  const { slug } = useParams();
  const { user, updateUserStats } = useAuth();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Editor & Draft states
  const [language, setLanguage] = useState("javascript");
  const [draftsByLang, setDraftsByLang] = useState({});
  const [code, setCode] = useState("");
  const [activeLeftTab, setActiveLeftTab] = useState("description");
  const [activeConsoleTab, setActiveConsoleTab] = useState("testcases");
  const [mobilePane, setMobilePane] = useState("problem"); // problem | code (for < lg screens)
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState("");
  const [lastRunMode, setLastRunMode] = useState("samples"); // samples | custom

  // Execution states
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [executionResult, setExecutionResult] = useState(null);
  const [submissionHistory, setSubmissionHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  // Layout states (resizable panels & fullscreen editor)
  const [leftWidthPercent, setLeftWidthPercent] = useState(() => {
    const saved = parseFloat(localStorage.getItem("brainbyte_workspace_split") || "");
    return Number.isFinite(saved) && saved >= 25 && saved <= 70 ? saved : 45;
  });
  const [consoleHeightPx, setConsoleHeightPx] = useState(() => {
    const saved = parseInt(localStorage.getItem("brainbyte_console_height") || "", 10);
    return Number.isFinite(saved) && saved >= 120 && saved <= 500 ? saved : 250;
  });
  const [isEditorMaximized, setIsEditorMaximized] = useState(false);
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const isDraggingHorizontal = useRef(false);
  const isDraggingVertical = useRef(false);
  const workspaceContainerRef = useRef(null);
  const rightPaneRef = useRef(null);

  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  // Load problem and reset transient execution state when slug changes
  useEffect(() => {
    let active = true;
    const loadProblem = async () => {
      try {
        setLoading(true);
        setError("");
        setExecutionResult(null);
        setSubmissionHistory([]);
        setSelectedTestCaseIdx(0);
        setActiveLeftTab("description");
        setActiveConsoleTab("testcases");
        setCustomInput("");
        setLastRunMode("samples");

        const data = await problemApi.getProblemBySlug(slug);
        if (!active) return;
        setProblem(data);

        const initialDrafts = {};
        for (const lang of SUPPORTED_LANGUAGES) {
          const savedDraft = localStorage.getItem(getDraftStorageKey(slug, lang.id));
          initialDrafts[lang.id] =
            savedDraft !== null
              ? savedDraft
              : data.starterCode?.[lang.id] || "// Write your solution here\n";
        }
        setDraftsByLang(initialDrafts);
        setCode(initialDrafts[language] || data.starterCode?.javascript || "");
      } catch (err) {
        if (active) setError(err.message || "Failed to load problem");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProblem();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCodeChange = useCallback(
    (newCode) => {
      setCode(newCode);
      setDraftsByLang((prev) => ({ ...prev, [language]: newCode }));
      if (slug) {
        localStorage.setItem(getDraftStorageKey(slug, language), newCode);
      }
    },
    [language, slug]
  );

  const handleLanguageChange = (newLang) => {
    setDraftsByLang((prev) => ({ ...prev, [language]: code }));
    setLanguage(newLang);
    const nextCode =
      draftsByLang[newLang] ??
      localStorage.getItem(getDraftStorageKey(slug, newLang)) ??
      problem?.starterCode?.[newLang] ??
      "// Write your solution here\n";
    setCode(nextCode);
  };

  const handleResetCode = () => {
    const starter = problem?.starterCode?.[language] || "// Write your solution here\n";
    setCode(starter);
    setDraftsByLang((prev) => ({ ...prev, [language]: starter }));
    if (slug) {
      localStorage.removeItem(getDraftStorageKey(slug, language));
    }
  };

  const handleResetLayout = () => {
    setLeftWidthPercent(45);
    setConsoleHeightPx(250);
    setIsEditorMaximized(false);
    setIsConsoleCollapsed(false);
    localStorage.removeItem("brainbyte_workspace_split");
    localStorage.removeItem("brainbyte_console_height");
  };

  const fetchSubmissionHistory = useCallback(async () => {
    if (!problem?._id) return;
    try {
      setLoadingHistory(true);
      const data = await submissionApi.getMySubmissions({ problemId: problem._id });
      setSubmissionHistory(data || []);
    } catch {
      // Keep UI clean; retry when user switches back
    } finally {
      setLoadingHistory(false);
    }
  }, [problem?._id]);

  useEffect(() => {
    if (activeLeftTab === "submissions") {
      fetchSubmissionHistory();
    }
  }, [activeLeftTab, fetchSubmissionHistory]);

  // Panel Resizing logic
  const handleMouseDownH = useCallback((e) => {
    e.preventDefault();
    isDraggingHorizontal.current = true;
    setIsResizing(true);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);

  const handleMouseDownV = useCallback((e) => {
    e.preventDefault();
    isDraggingVertical.current = true;
    setIsResizing(true);
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDraggingHorizontal.current && workspaceContainerRef.current) {
        const containerRect = workspaceContainerRef.current.getBoundingClientRect();
        const minLeft = 280;
        const minRight = 360;
        const maxLeftPct = Math.max(30, ((containerRect.width - minRight) / containerRect.width) * 100);
        const minLeftPct = Math.min(45, (minLeft / containerRect.width) * 100);
        const rawPct = ((e.clientX - containerRect.left) / containerRect.width) * 100;
        const clamped = Math.max(minLeftPct, Math.min(maxLeftPct, rawPct));
        setLeftWidthPercent(clamped);
        localStorage.setItem("brainbyte_workspace_split", clamped.toFixed(1));
      }

      if (isDraggingVertical.current && rightPaneRef.current) {
        const rightRect = rightPaneRef.current.getBoundingClientRect();
        const newConsoleHeight = rightRect.bottom - e.clientY;
        const clampedHeight = Math.max(120, Math.min(rightRect.height - 140, newConsoleHeight));
        setConsoleHeightPx(clampedHeight);
        localStorage.setItem("brainbyte_console_height", String(Math.round(clampedHeight)));
      }
    };

    const handleMouseUp = () => {
      if (isDraggingHorizontal.current || isDraggingVertical.current) {
        isDraggingHorizontal.current = false;
        isDraggingVertical.current = false;
        setIsResizing(false);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const executeRun = async (modeOverride = null) => {
    if (!code || !code.trim()) return;

    const effectiveMode =
      modeOverride ||
      (activeConsoleTab === "custom"
        ? "custom"
        : activeConsoleTab === "testcases"
        ? "samples"
        : lastRunMode);

    setLastRunMode(effectiveMode);
    setMobilePane("code");

    try {
      setRunning(true);
      setActiveConsoleTab("result");
      setIsConsoleCollapsed(false);
      setExecutionResult(null);

      const payload = { code, language };
      if (effectiveMode === "custom") {
        payload.input = customInput;
      } else {
        payload.slug = problem.slug;
        payload.problemId = problem._id;
      }

      const result = await submissionApi.runCode(payload);
      setExecutionResult({
        type: "run",
        ...result,
      });
    } catch (err) {
      const isProvider = /jdoodle|provider|429|quota|limit/i.test(err.message || "");
      setExecutionResult({
        type: "run",
        verdict: isProvider ? "Execution Provider Error" : "Error",
        status: isProvider ? "Execution Provider Error" : "Error",
        stderr: err.message,
      });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!code || !code.trim()) return;

    setMobilePane("code");

    try {
      setSubmitting(true);
      setActiveConsoleTab("result");
      setIsConsoleCollapsed(false);
      setExecutionResult(null);

      const data = await submissionApi.submitCode({
        code,
        language,
        problemId: problem._id,
        slug: problem.slug,
      });

      const submission = data.submission;
      const evaluation = data.evaluation;

      setExecutionResult({
        type: "submit",
        verdict: submission.verdict,
        status: submission.verdict,
        passedTests: submission.passedTestCases,
        totalTests: submission.totalTestCases,
        runtimeMs: submission.runtimeMs,
        firstTimeSolved: data.firstTimeSolved,
        xpAwarded: data.xpAwarded,
        results: evaluation?.results || [],
      });

      if (submission.verdict === "Accepted") {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#ef4444", "#06b6d4", "#f59e0b", "#ffffff"],
        });

        const updatedStats = {};
        if (data.firstTimeSolved && data.xpAwarded) {
          updatedStats.xp = (user?.xp || 0) + data.xpAwarded;
        }
        if (typeof data.streak === "number") {
          updatedStats.streak = data.streak;
        }
        const currentSolved = (user?.solvedProblems || []).map((id) =>
          String(typeof id === "object" ? id._id || id : id)
        );
        if (!currentSolved.includes(String(problem._id))) {
          updatedStats.solvedProblems = [...(user?.solvedProblems || []), problem._id];
        }
        if (Object.keys(updatedStats).length > 0) {
          updateUserStats(updatedStats);
        }
      }

      fetchSubmissionHistory();
    } catch (err) {
      const isProvider = /jdoodle|provider|429|quota|limit/i.test(err.message || "");
      setExecutionResult({
        type: "submit",
        verdict: isProvider ? "Execution Provider Error" : "Error",
        status: isProvider ? "Execution Provider Error" : "Error",
        stderr: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isSaved = useMemo(() => {
    if (!problem?._id || !user?.savedProblems) return false;
    return user.savedProblems.some(
      (id) => String(typeof id === "object" ? id._id || id : id) === String(problem._id)
    );
  }, [problem?._id, user?.savedProblems]);

  const handleToggleBookmark = async () => {
    if (!problem?._id || savingBookmark) return;
    try {
      setSavingBookmark(true);
      const data = await problemApi.toggleSaveProblem(problem._id);
      updateUserStats({ savedProblems: data.savedProblems });
    } catch {
      // Ignore transient bookmark errors
    } finally {
      setSavingBookmark(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08090c] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-red-500/20 border-t-red-500 animate-spin" />
          <p className="text-slate-400 font-mono text-xs tracking-wider animate-pulse">
            INITIALIZING WORKSPACE...
          </p>
        </div>
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="min-h-screen bg-[#08090c] text-white flex flex-col items-center justify-center p-6 space-y-4">
        <p className="text-red-400 font-semibold">{error || "Problem not found"}</p>
        <Link
          to="/problems"
          className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-sm font-medium transition-colors"
        >
          &larr; Back to Problems
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#08090c] text-slate-200 overflow-hidden font-sans">
      {/* Top Workspace Header — responsive 2-row wrap on narrow viewports */}
      <header className="px-3 sm:px-4 py-2 bg-[#0c0d13] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 shrink-0 z-30 select-none">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            to="/problems"
            aria-label="Back to Problems"
            className="flex items-center gap-1 text-xs font-mono text-slate-400 hover:text-white transition-colors shrink-0 p-1 rounded hover:bg-white/[0.04]"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Problems</span>
          </Link>

          <div className="h-4 w-[1px] bg-white/[0.1] shrink-0" />

          <h1 className="text-xs sm:text-sm font-bold font-display text-white truncate max-w-[160px] sm:max-w-xs md:max-w-md">
            {problem.title}
          </h1>
          <DifficultyBadge difficulty={problem.difficulty} size="sm" />

          <button
            type="button"
            onClick={handleToggleBookmark}
            disabled={savingBookmark}
            title={isSaved ? "Remove bookmark" : "Bookmark problem"}
            aria-label={isSaved ? "Remove bookmark" : "Bookmark problem"}
            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-white/[0.05] transition-colors shrink-0"
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "text-amber-400 fill-amber-400" : ""}`} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-auto">
          <button
            type="button"
            onClick={handleResetLayout}
            title="Reset workspace panels layout"
            aria-label="Reset workspace panels layout"
            className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-mono text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden xl:inline text-[11px]">Reset Layout</span>
          </button>

          <select
            aria-label="Select programming language"
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-[#141622] border border-white/[0.1] text-xs font-mono font-medium text-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:border-red-500/50 cursor-pointer max-w-[125px] sm:max-w-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id} className="bg-[#141622] text-slate-200">
                {lang.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAiDrawerOpen((open) => !open)}
            aria-expanded={aiDrawerOpen}
            aria-label="Toggle AI Assistant"
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
              aiDrawerOpen
                ? "bg-gradient-to-r from-red-600/30 to-cyan-600/30 text-white border-red-500/40"
                : "bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/[0.08]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#ff3b3b]" />
            <span className="hidden sm:inline">AI Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => executeRun()}
            disabled={running || submitting}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-white/[0.06] hover:bg-white/[0.1] hover:text-white border border-white/[0.1] transition-all disabled:opacity-50"
          >
            {running ? (
              <div className="w-3.5 h-3.5 border-2 border-slate-300/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
            )}
            <span>Run</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={running || submitting}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#e13b3b] to-[#b91c1c] hover:from-[#f04b4b] hover:to-[#dc2626] border border-red-500/30 shadow-[0_0_15px_rgba(225,59,59,0.35)] transition-all disabled:opacity-50"
          >
            {submitting ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Submit</span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Pane Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-2 p-1.5 gap-1.5 bg-[#0a0b10] border-b border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane("problem")}
          className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === "problem"
              ? "bg-white/[0.1] text-white border border-white/[0.12]"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-[#ff3b3b]" />
          <span>Problem &amp; Hints</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("code")}
          className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors ${
            mobilePane === "code"
              ? "bg-white/[0.1] text-white border border-white/[0.12]"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Code2 className="w-3.5 h-3.5 text-cyan-400" />
          <span>Code &amp; Console</span>
        </button>
      </div>

      {/* Main Split-Pane Workspace */}
      <div
        ref={workspaceContainerRef}
        className="flex-1 flex flex-col lg:flex-row overflow-hidden relative min-h-0"
      >
        {/* Left Pane: Problem Details / Submissions / Hints */}
        {!isEditorMaximized && (
          <div
            style={{ "--left-w": `${leftWidthPercent}%` }}
            className={`${
              mobilePane === "problem" ? "flex flex-1" : "hidden"
            } lg:flex lg:flex-none lg:w-[var(--left-w)] flex-col bg-[#0d0e14] overflow-hidden min-h-0 lg:min-w-[280px]`}
          >
            <div className="flex items-center gap-1 px-4 border-b border-white/[0.08] bg-[#12141c] h-10 shrink-0 select-none">
              <button
                type="button"
                onClick={() => setActiveLeftTab("description")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  activeLeftTab === "description"
                    ? "text-white bg-white/[0.08] font-semibold shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-[#ff3b3b]" />
                <span>Description</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveLeftTab("submissions")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  activeLeftTab === "submissions"
                    ? "text-white bg-white/[0.08] font-semibold shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <History className="w-3.5 h-3.5 text-cyan-400" />
                <span>Submissions</span>
              </button>

              {problem.hints && problem.hints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveLeftTab("hints")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeLeftTab === "hints"
                      ? "text-white bg-white/[0.08] font-semibold shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  <span>Hints ({problem.hints.length})</span>
                </button>
              )}
            </div>

            <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-6 text-sm leading-relaxed text-slate-300">
              {activeLeftTab === "description" && (
                <>
                  <MarkdownText content={problem.description} className="text-xs sm:text-sm" />

                  {problem.examples && problem.examples.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <h2 className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                        Examples
                      </h2>
                      <div className="space-y-3">
                        {problem.examples.map((ex, i) => (
                          <div
                            key={i}
                            className="p-3.5 rounded-xl bg-[#141620] border border-white/[0.06] space-y-2 font-mono text-xs shadow-inner"
                          >
                            <p className="font-semibold text-slate-300">Example {i + 1}:</p>
                            <p className="break-words">
                              <span className="text-slate-500">Input: </span>
                              <span className="text-slate-200">{ex.input}</span>
                            </p>
                            <p className="break-words">
                              <span className="text-slate-500">Output: </span>
                              <span className="text-emerald-400">{ex.output}</span>
                            </p>
                            {ex.explanation && (
                              <p className="text-slate-400 text-[11px] font-sans pt-1">
                                <span className="text-slate-500 font-mono">Explanation: </span>
                                {ex.explanation}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {problem.constraints && problem.constraints.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <h2 className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                        Constraints
                      </h2>
                      <ul className="list-disc list-inside space-y-1.5 text-xs font-mono text-slate-400 pl-1">
                        {problem.constraints.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {problem.tags && problem.tags.length > 0 && (
                    <div className="pt-4 border-t border-white/[0.06] flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-slate-500 font-mono">Tags:</span>
                      {problem.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] text-[11px] text-slate-400 font-mono"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeLeftTab === "submissions" && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                    My Submission History
                  </h2>
                  {loadingHistory ? (
                    <div className="py-8 text-center text-xs text-slate-500 font-mono animate-pulse">
                      LOADING SUBMISSIONS...
                    </div>
                  ) : submissionHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No submissions yet for this problem.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {submissionHistory.map((sub) => (
                        <div
                          key={sub._id}
                          className="p-3 rounded-xl bg-[#141620] border border-white/[0.06] flex items-center justify-between gap-2 text-xs font-mono"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <VerdictBadge verdict={sub.verdict} />
                              <span className="text-slate-400 capitalize">{sub.language}</span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {new Date(sub.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right text-slate-400">
                            <p>
                              {sub.passedTestCases}/{sub.totalTestCases} Passed
                            </p>
                            {sub.runtimeMs !== null && sub.runtimeMs !== undefined && (
                              <p className="text-[11px]">{sub.runtimeMs}ms</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeLeftTab === "hints" && (
                <div className="space-y-4">
                  <h2 className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                    Problem Hints
                  </h2>
                  {problem.hints.map((hint, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-[#141620] border border-white/[0.06] text-xs text-slate-300 space-y-1"
                    >
                      <p className="font-semibold text-amber-400 font-mono">Hint {i + 1}:</p>
                      <p>{hint}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Vertical Draggable Divider (Desktop) */}
        {!isEditorMaximized && (
          <div
            onMouseDown={handleMouseDownH}
            className="hidden lg:flex w-2 bg-[#090a0f] hover:bg-red-500/40 active:bg-red-500/60 workspace-resizer-col items-center justify-center transition-colors border-x border-white/[0.04] z-20 group shrink-0"
            title="Drag to resize panels"
          >
            <div className="w-0.5 h-8 bg-slate-600 rounded group-hover:bg-red-400 transition-colors" />
          </div>
        )}

        {/* Right Pane: Code Editor & Test Console */}
        <div
          ref={rightPaneRef}
          className={`${
            mobilePane === "code" ? "flex" : "hidden"
          } lg:flex flex-1 flex-col bg-[#0b0c10] overflow-hidden min-h-0 lg:min-w-[320px] ${
            isEditorMaximized ? "w-full" : ""
          } ${isResizing ? "pointer-events-none" : ""}`}
        >
          <WorkspaceEditor
            language={language}
            code={code}
            onChange={handleCodeChange}
            onResetCode={handleResetCode}
            isMaximized={isEditorMaximized}
            onToggleMaximize={() => setIsEditorMaximized((prev) => !prev)}
          />

          {!isConsoleCollapsed && (
            <div
              onMouseDown={handleMouseDownV}
              className="h-2 bg-[#090a0f] hover:bg-red-500/40 active:bg-red-500/60 workspace-resizer-row flex items-center justify-center transition-colors border-y border-white/[0.04] z-20 group shrink-0"
              title="Drag to resize test console"
            >
              <div className="h-0.5 w-12 bg-slate-600 rounded group-hover:bg-red-400 transition-colors" />
            </div>
          )}

          <div
            style={{
              height: isConsoleCollapsed ? "36px" : `${consoleHeightPx}px`,
            }}
            className="flex flex-col shrink-0 overflow-hidden"
          >
            <WorkspaceConsole
              activeTab={activeConsoleTab}
              setActiveTab={setActiveConsoleTab}
              problem={problem}
              selectedTestCaseIdx={selectedTestCaseIdx}
              setSelectedTestCaseIdx={setSelectedTestCaseIdx}
              customInput={customInput}
              setCustomInput={setCustomInput}
              onRunCustom={() => executeRun("custom")}
              running={running}
              submitting={submitting}
              executionResult={executionResult}
              isCollapsed={isConsoleCollapsed}
              onToggleCollapse={() => setIsConsoleCollapsed((prev) => !prev)}
            />
          </div>
        </div>

        {/* AI Assistant Drawer */}
        {aiDrawerOpen && (
          <div className="absolute inset-y-0 right-0 w-full sm:w-96 z-40 shadow-2xl">
            <AIAssistantDrawer
              problem={problem}
              code={code}
              language={language}
              lastExecutionResult={executionResult}
              isOpen={aiDrawerOpen}
              onClose={() => setAiDrawerOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
