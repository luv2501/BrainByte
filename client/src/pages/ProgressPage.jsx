import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { submissionApi } from "../api/submissionApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import Navbar from "../components/common/Navbar.jsx";
import Footer from "../components/common/Footer.jsx";
import Avatar from "../components/common/Avatar.jsx";
import {
  CheckCircle2,
  Zap,
  Flame,
  BarChart3,
  Sparkles,
  Trophy,
  AlertCircle,
} from "lucide-react";

function getDeveloperTier(solvedCount) {
  if (solvedCount >= 40) return "Grandmaster";
  if (solvedCount >= 20) return "Algorithmist";
  if (solvedCount >= 5) return "Problem Solver";
  return "Builder";
}

export default function ProgressPage() {
  const { user, updateUserStats } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await submissionApi.getUserStats();
      setStats(data);
      updateUserStats({
        xp: data.xp,
        streak: data.streak,
        longestStreak: data.longestStreak,
      });
    } catch (err) {
      setError(err.message || "Failed to load progress statistics.");
    } finally {
      setLoading(false);
    }
  }, [updateUserStats]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const totalEasy = stats?.totals?.Easy || 18;
  const totalMedium = stats?.totals?.Medium || 26;
  const totalHard = stats?.totals?.Hard || 9;
  const totalProblems = stats?.totals?.total || totalEasy + totalMedium + totalHard;

  const easySolved = stats?.easySolved || 0;
  const mediumSolved = stats?.mediumSolved || 0;
  const hardSolved = stats?.hardSolved || 0;
  const problemsSolved = stats?.problemsSolved || 0;
  const totalSubmissions = stats?.totalSubmissions || 0;
  const acceptedSubmissions = stats?.acceptedSubmissions || 0;

  const currentStreak = stats?.streak ?? user?.streak ?? 0;
  const longestStreak = stats?.longestStreak ?? user?.longestStreak ?? 0;
  const totalXp = stats?.xp ?? user?.xp ?? 0;

  const acceptanceRate =
    totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 100) : 0;

  const solvedPercentage =
    totalProblems > 0 ? Math.min(100, Math.round((problemsSolved / totalProblems) * 100)) : 0;

  const memberYear = user?.createdAt ? new Date(user.createdAt).getFullYear() : null;

  return (
    <div className="min-h-screen bg-[#08090c] text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* User Hero Banner */}
        <section className="relative rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-[#12141c] via-[#0f1118] to-[#0a0b0e] border border-white/[0.08] shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0 w-full lg:w-auto">
              <Avatar user={user} size="lg" />

              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-3xl font-extrabold font-display text-white tracking-tight truncate max-w-full">
                    {user?.username}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-[#ff4b4b] text-xs font-mono font-semibold whitespace-nowrap">
                    {getDeveloperTier(problemsSolved)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 font-mono truncate">
                  {user?.email}
                  {memberYear ? ` • Member since ${memberYear}` : ""}
                </p>
              </div>
            </div>

            {/* Streak, Best Streak & XP Badges */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 w-full lg:w-auto">
              <div className="p-3 sm:p-4 rounded-2xl bg-[#141620] border border-white/[0.08] text-center sm:min-w-[105px]">
                <div className="flex items-center justify-center gap-1.5 text-orange-400 font-bold text-lg sm:text-xl">
                  <Flame className="w-4 h-4 sm:w-5 sm:h-5 fill-orange-500" />
                  <span>{currentStreak}</span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 uppercase mt-0.5">
                  Day Streak
                </p>
              </div>

              <div className="p-3 sm:p-4 rounded-2xl bg-[#141620] border border-white/[0.08] text-center sm:min-w-[105px]">
                <div className="flex items-center justify-center gap-1.5 text-cyan-400 font-bold text-lg sm:text-xl">
                  <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{longestStreak}</span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 uppercase mt-0.5">
                  Best Streak
                </p>
              </div>

              <div className="p-3 sm:p-4 rounded-2xl bg-[#141620] border border-white/[0.08] text-center sm:min-w-[105px]">
                <div className="flex items-center justify-center gap-1.5 text-amber-400 font-bold text-lg sm:text-xl">
                  <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-amber-400" />
                  <span>{totalXp}</span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-mono text-slate-400 uppercase mt-0.5">
                  Total XP
                </p>
              </div>
            </div>
          </div>
        </section>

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
              onClick={fetchStats}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-semibold text-white shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Analytics Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
            <div className="h-72 rounded-2xl bg-[#0f1117] border border-white/[0.08] animate-pulse" />
            <div className="h-72 rounded-2xl bg-[#0f1117] border border-white/[0.08] md:col-span-2 animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl p-6 bg-[#0f1117] border border-white/[0.08] space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold font-mono text-white uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Solved Problems</span>
                </h2>
                <span className="text-xs font-mono text-slate-400">
                  {problemsSolved}/{totalProblems}
                </span>
              </div>

              <div className="flex items-center justify-center py-4">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="currentColor"
                      strokeWidth="8"
                      className="text-white/[0.06]"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="currentColor"
                      strokeWidth="8"
                      strokeDasharray={251.2}
                      strokeDashoffset={251.2 - (251.2 * solvedPercentage) / 100}
                      strokeLinecap="round"
                      className="text-red-500 transition-all duration-700 ease-out"
                      fill="transparent"
                    />
                  </svg>

                  <div className="absolute text-center">
                    <p className="text-3xl font-extrabold text-white">{problemsSolved}</p>
                    <p className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">
                      Solved
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-center text-xs text-slate-400">
                You have completed <strong className="text-white">{solvedPercentage}%</strong> of the
                BrainByte curriculum.
              </div>
            </div>

            <div className="rounded-2xl p-6 bg-[#0f1117] border border-white/[0.08] space-y-6 md:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold font-mono text-white uppercase tracking-wider flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  <span>Difficulty Breakdown</span>
                </h2>
              </div>

              <div className="space-y-5 pt-1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-400">Easy</span>
                    <span className="font-mono text-slate-400">
                      <strong className="text-white">{easySolved}</strong> / {totalEasy}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-700"
                      style={{
                        width: `${totalEasy > 0 ? (easySolved / totalEasy) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-400">Medium</span>
                    <span className="font-mono text-slate-400">
                      <strong className="text-white">{mediumSolved}</strong> / {totalMedium}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-700"
                      style={{
                        width: `${totalMedium > 0 ? (mediumSolved / totalMedium) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-red-400">Hard</span>
                    <span className="font-mono text-slate-400">
                      <strong className="text-white">{hardSolved}</strong> / {totalHard}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-700"
                      style={{
                        width: `${totalHard > 0 ? (hardSolved / totalHard) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.06] text-xs font-mono">
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <p className="text-slate-400 text-[11px]">Total Submissions</p>
                  <p className="text-lg font-bold text-white mt-1">{totalSubmissions}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <p className="text-slate-400 text-[11px]">Acceptance Rate</p>
                  <p className="text-lg font-bold text-emerald-400 mt-1">{acceptanceRate}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <section className="rounded-2xl p-6 bg-gradient-to-r from-[#181a24] to-[#12141c] border border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-base font-bold text-white flex items-center gap-2 justify-center sm:justify-start">
              <Sparkles className="w-4 h-4 text-[#ff3b3b]" />
              <span>Continue Your Coding Streak</span>
            </h3>
            <p className="text-xs text-slate-400">
              Solve at least one problem every day to maintain your streak and earn XP (+10 Easy, +20 Medium, +30 Hard).
            </p>
          </div>
          <Link
            to="/problems"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#e13b3b] to-[#b91c1c] hover:from-[#f04b4b] hover:to-[#dc2626] text-white text-xs font-semibold shadow-[0_0_15px_rgba(225,59,59,0.3)] transition-all whitespace-nowrap"
          >
            Practice Next Problem &rarr;
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
