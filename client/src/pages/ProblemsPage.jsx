import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { problemApi } from "../api/problemApi.js";
import Navbar from "../components/common/Navbar.jsx";
import Footer from "../components/common/Footer.jsx";
import { DifficultyBadge, TagBadge } from "../components/common/Badge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  Search,
  CheckCircle2,
  Circle,
  Code2,
  Sparkles,
  ArrowRight,
  Bookmark,
  AlertCircle,
  RotateCcw,
  X,
} from "lucide-react";

const CATEGORIES = [
  "All",
  "Array",
  "String",
  "Hash Table",
  "Two Pointers",
  "Sliding Window",
  "Stack",
  "Binary Search",
  "Linked List",
  "Tree",
  "Graph",
  "Dynamic Programming",
  "Greedy",
  "Math",
  "Bit Manipulation",
  "Sorting",
  "Heap",
  "Trie",
];

export default function ProblemsPage() {
  const { user, updateUserStats } = useAuth();
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [difficulty, setDifficulty] = useState("All");
  const [selectedTag, setSelectedTag] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All"); // All | Solved | Unsolved | Saved
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProblems, setTotalProblems] = useState(0);
  const [catalogStats, setCatalogStats] = useState({ total: 0, Easy: 0, Medium: 0, Hard: 0 });
  const [savingId, setSavingId] = useState(null);

  // Single debounced search updater so we never double-fetch on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== search.trim()) {
          setPage(1);
        }
        return search.trim();
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchProblems = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {
        page,
        limit: 100,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (difficulty !== "All") params.difficulty = difficulty;
      if (selectedTag !== "All") params.tag = selectedTag;

      const data = await problemApi.getProblems(params);
      setProblems(data.problems || []);
      setTotalPages(data.totalPages || 1);
      setTotalProblems(data.total || 0);
      if (data.stats) {
        setCatalogStats(data.stats);
      }
    } catch (err) {
      setError(err.message || "Failed to load problems.");
    } finally {
      setLoading(false);
    }
  }, [page, difficulty, selectedTag, debouncedSearch]);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  const solvedSet = useMemo(
    () =>
      new Set(
        (user?.solvedProblems || []).map((id) =>
          String(typeof id === "object" ? id._id || id : id)
        )
      ),
    [user?.solvedProblems]
  );

  const savedSet = useMemo(
    () =>
      new Set(
        (user?.savedProblems || []).map((id) =>
          String(typeof id === "object" ? id._id || id : id)
        )
      ),
    [user?.savedProblems]
  );

  const visibleProblems = useMemo(() => {
    if (statusFilter === "All") return problems;
    if (statusFilter === "Solved") return problems.filter((p) => solvedSet.has(String(p._id)));
    if (statusFilter === "Unsolved") return problems.filter((p) => !solvedSet.has(String(p._id)));
    if (statusFilter === "Saved") return problems.filter((p) => savedSet.has(String(p._id)));
    return problems;
  }, [problems, statusFilter, solvedSet, savedSet]);

  const handleToggleSave = async (problemId) => {
    if (savingId === problemId) return;
    try {
      setSavingId(problemId);
      const data = await problemApi.toggleSaveProblem(problemId);
      updateUserStats({ savedProblems: data.savedProblems });
    } catch (err) {
      setError(err.message || "Could not update bookmark.");
    } finally {
      setSavingId(null);
    }
  };

  const resetAllFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setDifficulty("All");
    setSelectedTag("All");
    setStatusFilter("All");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    difficulty !== "All" ||
    selectedTag !== "All" ||
    statusFilter !== "All";

  const displayTotal = catalogStats.total || totalProblems;

  return (
    <div className="min-h-screen bg-[#08090c] text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* Hero Banner */}
        <section className="relative rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-[#12141c] via-[#0e1017] to-[#0a0b0e] border border-white/[0.08] shadow-2xl overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-mono text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-[#ff3b3b]" />
              <span>{displayTotal || 53} CURATED ALGORITHMIC CHALLENGES</span>
            </div>

            <h1 className="text-2xl sm:text-5xl font-extrabold font-display tracking-tight text-white leading-tight">
              Master Data Structures &amp; <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-red-400">
                Algorithmic Thinking
              </span>
            </h1>

            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              Solve real-world coding challenges across 6 languages with live JDoodle sandbox execution, progressive hints, and our Gemini-powered AI Coding Assistant.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 font-mono text-xs text-slate-400">
              <div>
                <span className="text-white font-bold text-base">{displayTotal}</span> Total Problems
              </div>
              <div className="border-l border-white/[0.1] pl-5">
                <span className="text-emerald-400 font-bold text-base">{catalogStats.Easy}</span> Easy
              </div>
              <div className="border-l border-white/[0.1] pl-5">
                <span className="text-amber-400 font-bold text-base">{catalogStats.Medium}</span> Medium
              </div>
              <div className="border-l border-white/[0.1] pl-5">
                <span className="text-red-400 font-bold text-base">{catalogStats.Hard}</span> Hard
              </div>
            </div>
          </div>
        </section>

        {/* Filters & Search Control Bar */}
        <section className="space-y-4" aria-label="Problem filters">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 lg:max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                aria-label="Search problems by title or topic"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search problem title or topic..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#12141a] border border-white/[0.08] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50 transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Difficulty & Status Selectors */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center rounded-xl bg-[#12141a] border border-white/[0.08] p-1">
                {["All", "Easy", "Medium", "Hard"].map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      setDifficulty(diff);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      difficulty === diff
                        ? "bg-white/[0.1] text-white shadow-sm font-semibold"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-xl bg-[#12141a] border border-white/[0.08] p-1">
                {["All", "Solved", "Unsolved", "Saved"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      statusFilter === st
                        ? "bg-red-500/15 text-white border border-red-500/30 font-semibold"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category Tag Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <TagBadge
                key={cat}
                tag={cat}
                active={selectedTag === cat}
                onClick={() => {
                  setSelectedTag(cat);
                  setPage(1);
                }}
              />
            ))}
          </div>
        </section>

        {/* Error Alert */}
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
              onClick={fetchProblems}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-semibold text-white shrink-0 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Problems List Container */}
        <section className="rounded-2xl bg-[#0f1117] border border-white/[0.08] overflow-hidden shadow-xl">
          {loading ? (
            <div className="p-6 space-y-3" aria-busy="true" aria-label="Loading problems">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-white/[0.03] border border-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : visibleProblems.length === 0 ? (
            <div className="p-14 text-center space-y-3">
              <Code2 className="w-12 h-12 text-slate-600 mx-auto" />
              <h2 className="text-lg font-semibold text-slate-200">No matching problems found</h2>
              <p className="text-sm text-slate-400">
                Try adjusting your search query, difficulty, or topic filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-white border border-white/[0.08] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Card View (< sm) — prevents horizontal clipping */}
              <div className="sm:hidden divide-y divide-white/[0.06]">
                {visibleProblems.map((problem) => {
                  const isSolved = solvedSet.has(String(problem._id));
                  const isSaved = savedSet.has(String(problem._id));
                  return (
                    <div key={problem._id} className="p-4 space-y-3 hover:bg-white/[0.02]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {isSolved ? (
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-400 shrink-0 mt-1"
                              aria-label="Solved"
                            />
                          ) : (
                            <Circle
                              className="w-4 h-4 text-slate-600 shrink-0 mt-1"
                              aria-label="Unsolved"
                            />
                          )}
                          <Link
                            to={`/problems/${problem.slug}`}
                            className="font-semibold text-sm text-slate-100 hover:text-[#ff4b4b] transition-colors leading-snug"
                          >
                            {problem.title}
                          </Link>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleSave(problem._id)}
                          disabled={savingId === problem._id}
                          aria-label={isSaved ? "Remove bookmark" : "Bookmark problem"}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-white/[0.05] shrink-0"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              isSaved ? "text-amber-400 fill-amber-400" : ""
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pl-6">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <DifficultyBadge difficulty={problem.difficulty} size="sm" />
                          {(problem.tags || []).slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-slate-400 border border-white/[0.04]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <Link
                          to={`/problems/${problem.slug}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] shrink-0"
                        >
                          <span>Solve</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop / Tablet Table View (>= sm) */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      <th className="py-3.5 px-4 w-14 text-center">Status</th>
                      <th className="py-3.5 px-4">Title</th>
                      <th className="py-3.5 px-4 w-28">Difficulty</th>
                      <th className="py-3.5 px-4 hidden md:table-cell">Tags</th>
                      <th className="py-3.5 px-4 w-36 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04] text-sm">
                    {visibleProblems.map((problem) => {
                      const isSolved = solvedSet.has(String(problem._id));
                      const isSaved = savedSet.has(String(problem._id));
                      return (
                        <tr
                          key={problem._id}
                          className="hover:bg-white/[0.02] transition-colors group"
                        >
                          <td className="py-4 px-4 text-center">
                            {isSolved ? (
                              <CheckCircle2
                                className="w-4 h-4 text-emerald-400 inline-block"
                                title="Solved"
                              />
                            ) : (
                              <Circle
                                className="w-4 h-4 text-slate-600 inline-block group-hover:text-slate-400"
                                title="Unsolved"
                              />
                            )}
                          </td>

                          <td className="py-4 px-4">
                            <Link
                              to={`/problems/${problem.slug}`}
                              className="font-semibold text-slate-200 group-hover:text-[#ff4b4b] transition-colors inline-flex items-center gap-2"
                            >
                              <span>{problem.title}</span>
                            </Link>
                          </td>

                          <td className="py-4 px-4">
                            <DifficultyBadge difficulty={problem.difficulty} size="sm" />
                          </td>

                          <td className="py-4 px-4 hidden md:table-cell">
                            <div className="flex flex-wrap gap-1.5">
                              {(problem.tags || []).slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-slate-400 border border-white/[0.04]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </td>

                          <td className="py-4 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleSave(problem._id)}
                                disabled={savingId === problem._id}
                                title={isSaved ? "Remove bookmark" : "Bookmark problem"}
                                aria-label={isSaved ? "Remove bookmark" : "Bookmark problem"}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-amber-400 hover:bg-white/[0.06] transition-colors"
                              >
                                <Bookmark
                                  className={`w-4 h-4 ${
                                    isSaved ? "text-amber-400 fill-amber-400" : ""
                                  }`}
                                />
                              </button>
                              <Link
                                to={`/problems/${problem.slug}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 bg-white/[0.04] hover:bg-white/[0.08] hover:text-white border border-white/[0.08] transition-all"
                              >
                                <span>Solve</span>
                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {totalPages > 1 && (
            <div className="p-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 disabled:cursor-not-allowed text-slate-300"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-30 disabled:cursor-not-allowed text-slate-300"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
