import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Terminal,
  Zap,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Play,
  Lock,
} from "lucide-react";
import { VerdictBadge } from "../common/Badge.jsx";

export default function WorkspaceConsole({
  activeTab = "testcases",
  setActiveTab,
  problem,
  selectedTestCaseIdx = 0,
  setSelectedTestCaseIdx,
  customInput = "",
  setCustomInput,
  onRunCustom,
  running = false,
  submitting = false,
  executionResult = null,
  isCollapsed = false,
  onToggleCollapse,
}) {
  const testCases = problem?.testCases || [];
  const [expandedCaseIdx, setExpandedCaseIdx] = useState(0);

  // Auto-select the first failed test case when new evaluation results arrive
  useEffect(() => {
    const results = executionResult?.results;
    if (Array.isArray(results) && results.length > 0) {
      const failIdx = results.findIndex((r) => !r.passed);
      setExpandedCaseIdx(failIdx >= 0 ? failIdx : 0);
    }
  }, [executionResult]);

  const hasRuntimeMs =
    executionResult?.runtimeMs !== null && executionResult?.runtimeMs !== undefined;

  return (
    <div className="flex-1 flex flex-col bg-[#0b0c12] min-h-0 overflow-hidden">
      {/* Console Header Tabs */}
      <div className="h-9 px-3 border-b border-white/[0.06] bg-[#0e1017] flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => {
              setActiveTab("testcases");
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium whitespace-nowrap transition-colors ${
              activeTab === "testcases"
                ? "text-white bg-white/[0.08] font-semibold shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]"
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Test Cases</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("result");
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium whitespace-nowrap transition-colors ${
              activeTab === "result"
                ? "text-white bg-white/[0.08] font-semibold shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                executionResult
                  ? (executionResult.verdict || executionResult.status) === "Accepted"
                    ? "bg-emerald-400"
                    : "bg-red-400"
                  : "bg-slate-500"
              }`}
            />
            <span>Test Result</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("custom");
              if (isCollapsed && onToggleCollapse) onToggleCollapse();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium whitespace-nowrap transition-colors ${
              activeTab === "custom"
                ? "text-white bg-white/[0.08] font-semibold shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]"
            }`}
          >
            <span>Custom Input</span>
          </button>
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? "Expand test panel" : "Collapse test panel"}
            aria-label={isCollapsed ? "Expand test panel" : "Collapse test panel"}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors shrink-0"
          >
            {isCollapsed ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Console Content Area */}
      {!isCollapsed && (
        <div className="flex-1 p-3.5 overflow-y-auto font-mono text-xs text-slate-300">
          {activeTab === "testcases" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                {testCases.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedTestCaseIdx(idx)}
                    className={`px-3 py-1 rounded-md text-xs font-mono transition-all border ${
                      selectedTestCaseIdx === idx
                        ? "bg-white/[0.1] text-white border-white/[0.15] font-semibold shadow-sm"
                        : "bg-white/[0.02] text-slate-400 border-white/[0.04] hover:bg-white/[0.06] hover:text-slate-200"
                    }`}
                  >
                    Case {idx + 1}
                  </button>
                ))}
              </div>

              {testCases[selectedTestCaseIdx] ? (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
                      Input (stdin)
                    </span>
                    <pre className="p-3 rounded-lg bg-[#12141c] border border-white/[0.06] text-slate-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap select-text">
                      {testCases[selectedTestCaseIdx].input}
                    </pre>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
                      Expected Output
                    </span>
                    <pre className="p-3 rounded-lg bg-[#12141c] border border-white/[0.06] text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre-wrap select-text">
                      {testCases[selectedTestCaseIdx].expectedOutput}
                    </pre>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 py-4">No sample test cases available.</p>
              )}
            </div>
          )}

          {activeTab === "result" && (
            <div>
              {running || submitting ? (
                <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-400">
                  <div className="w-6 h-6 rounded-full border-2 border-red-500/20 border-t-red-500 animate-spin" />
                  <p className="text-xs font-mono tracking-wide">
                    {submitting
                      ? "Evaluating all test cases on JDoodle..."
                      : "Executing code on JDoodle..."}
                  </p>
                </div>
              ) : !executionResult ? (
                <div className="py-10 text-center space-y-2">
                  <Terminal className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-slate-300 font-medium">Ready for execution</p>
                  <p className="text-slate-500 text-[11px]">
                    Click <strong className="text-slate-300">Run</strong> to test sample cases or{" "}
                    <strong className="text-slate-300">Submit</strong> to grade all test cases.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="p-3 rounded-xl bg-[#12141c] border border-white/[0.06] flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <VerdictBadge verdict={executionResult.verdict || executionResult.status} />

                      {executionResult.firstTimeSolved && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 text-[11px] font-semibold border border-amber-500/30 flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-400" />
                          +{executionResult.xpAwarded} XP Earned!
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                      {hasRuntimeMs && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{executionResult.runtimeMs}ms</span>
                        </span>
                      )}

                      {executionResult.totalTests > 0 && (
                        <span className="text-slate-300">
                          Passed:{" "}
                          <strong className="text-white">
                            {executionResult.passedTests}/{executionResult.totalTests}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {Array.isArray(executionResult.results) && executionResult.results.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {executionResult.results.map((r, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setExpandedCaseIdx(i)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono transition-all ${
                              expandedCaseIdx === i
                                ? "ring-1 ring-white/30"
                                : ""
                            } ${
                              r.passed
                                ? "bg-emerald-950/30 border-emerald-500/30 text-emerald-300"
                                : "bg-red-950/30 border-red-500/30 text-red-300"
                            }`}
                          >
                            {r.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-red-400" />
                            )}
                            <span>Case {r.testCaseNumber || i + 1}</span>
                            {r.isHidden && <Lock className="w-3 h-3 opacity-70" />}
                          </button>
                        ))}
                      </div>

                      {executionResult.results[expandedCaseIdx] && (
                        <div className="p-3 rounded-xl bg-[#12141c] border border-white/[0.06] space-y-2.5 select-text">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              Case {executionResult.results[expandedCaseIdx].testCaseNumber || expandedCaseIdx + 1}:{" "}
                              <strong
                                className={
                                  executionResult.results[expandedCaseIdx].passed
                                    ? "text-emerald-400"
                                    : "text-red-400"
                                }
                              >
                                {executionResult.results[expandedCaseIdx].status}
                              </strong>
                            </span>
                            {executionResult.results[expandedCaseIdx].time && (
                              <span>{executionResult.results[expandedCaseIdx].time}s</span>
                            )}
                          </div>

                          {executionResult.results[expandedCaseIdx].isHidden ? (
                            <p className="text-slate-400">
                              {executionResult.results[expandedCaseIdx].message ||
                                (executionResult.results[expandedCaseIdx].passed
                                  ? "Hidden test case passed."
                                  : "Hidden test case failed.")}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              <div>
                                <span className="text-[10px] uppercase text-slate-500">Input</span>
                                <pre className="mt-1 p-2 rounded bg-[#0a0b10] border border-white/[0.04] text-slate-200 whitespace-pre-wrap overflow-x-auto">
                                  {executionResult.results[expandedCaseIdx].input}
                                </pre>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <span className="text-[10px] uppercase text-slate-500">
                                    Expected Output
                                  </span>
                                  <pre className="mt-1 p-2 rounded bg-[#0a0b10] border border-white/[0.04] text-emerald-400 whitespace-pre-wrap overflow-x-auto">
                                    {executionResult.results[expandedCaseIdx].expectedOutput}
                                  </pre>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase text-slate-500">
                                    Your Output
                                  </span>
                                  <pre
                                    className={`mt-1 p-2 rounded bg-[#0a0b10] border border-white/[0.04] whitespace-pre-wrap overflow-x-auto ${
                                      executionResult.results[expandedCaseIdx].passed
                                        ? "text-emerald-300"
                                        : "text-red-300"
                                    }`}
                                  >
                                    {executionResult.results[expandedCaseIdx].actualOutput || "(empty)"}
                                  </pre>
                                </div>
                              </div>
                              {executionResult.results[expandedCaseIdx].compile_output && (
                                <pre className="p-2 rounded bg-orange-950/30 border border-orange-500/30 text-orange-300 whitespace-pre-wrap overflow-x-auto">
                                  {executionResult.results[expandedCaseIdx].compile_output}
                                </pre>
                              )}
                              {executionResult.results[expandedCaseIdx].stderr &&
                                !executionResult.results[expandedCaseIdx].compile_output && (
                                  <pre className="p-2 rounded bg-red-950/30 border border-red-500/30 text-red-300 whitespace-pre-wrap overflow-x-auto">
                                    {executionResult.results[expandedCaseIdx].stderr}
                                  </pre>
                                )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {executionResult.stdout !== undefined &&
                    executionResult.stdout !== "" &&
                    (!executionResult.results || executionResult.results.length === 0) && (
                      <div className="space-y-1.5 select-text">
                        <span className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider">
                          Stdout
                        </span>
                        <pre className="p-3 rounded-lg bg-[#12141c] border border-white/[0.06] text-slate-200 overflow-x-auto whitespace-pre-wrap font-mono text-xs">
                          {executionResult.stdout}
                        </pre>
                      </div>
                    )}

                  {executionResult.stderr &&
                    (!executionResult.results || executionResult.results.length === 0) && (
                      <div className="space-y-1.5 select-text">
                        <span className="text-[11px] font-mono font-medium text-red-400 uppercase tracking-wider flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Execution Error</span>
                        </span>
                        <pre className="p-3 rounded-lg bg-red-950/30 border border-red-500/30 text-red-300 overflow-x-auto whitespace-pre-wrap font-mono text-xs">
                          {executionResult.stderr}
                        </pre>
                      </div>
                    )}

                  {executionResult.compile_output &&
                    (!executionResult.results || executionResult.results.length === 0) && (
                      <div className="space-y-1.5 select-text">
                        <span className="text-[11px] font-mono font-medium text-orange-400 uppercase tracking-wider flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Compilation Error</span>
                        </span>
                        <pre className="p-3 rounded-lg bg-orange-950/30 border border-orange-500/30 text-orange-300 overflow-x-auto whitespace-pre-wrap font-mono text-xs">
                          {executionResult.compile_output}
                        </pre>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}

          {activeTab === "custom" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="custom-stdin-input"
                  className="text-[11px] font-mono font-medium text-slate-400 uppercase tracking-wider"
                >
                  Custom Standard Input (stdin)
                </label>
                {onRunCustom && (
                  <button
                    type="button"
                    onClick={onRunCustom}
                    disabled={running || submitting}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-xs font-sans font-semibold text-white border border-white/[0.1] disabled:opacity-50"
                  >
                    <Play className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                    <span>Run Custom Input</span>
                  </button>
                )}
              </div>
              <textarea
                id="custom-stdin-input"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Enter custom stdin test input..."
                rows={4}
                className="w-full p-3 rounded-lg bg-[#12141c] border border-white/[0.08] text-xs font-mono text-white focus:outline-none focus:border-red-500/50 resize-none placeholder-slate-600"
              />
              <p className="text-[11px] text-slate-500 font-mono">
                Feeds this stdin directly to your program without grading test cases.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
