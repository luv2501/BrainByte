import mongoose from "mongoose";
import Problem from "../models/Problem.js";
import Submission from "../models/Submission.js";
import User from "../models/User.js";
import { runCode, evaluateSubmission } from "../services/jdoodleService.js";
import { recordAcceptedSolveStreak, syncAndGetEffectiveStreak } from "../utils/streak.js";
import { buildProblemLookupQuery } from "../utils/problemLookup.js";

function extractErrorDetails(evaluation) {
  if (!evaluation || evaluation.verdict === "Accepted") return "";
  if (evaluation.compile_output) return evaluation.compile_output;
  if (evaluation.stderr) return evaluation.stderr;
  const failedCase = (evaluation.results || []).find((r) => !r.passed);
  if (!failedCase) return "";
  if (failedCase.compile_output) return failedCase.compile_output;
  if (failedCase.stderr) return failedCase.stderr;
  if (failedCase.isHidden) return failedCase.message || "Failed on hidden test case";
  return `Failed on test case ${failedCase.testCaseNumber}: expected '${failedCase.expectedOutput}', got '${failedCase.actualOutput}'`;
}

// @route POST /api/submissions/run
// @desc  Quick transient code execution (no permanent DB save)
// @access Private (Protected)
export const runAgainstInput = async (req, res, next) => {
  try {
    const { code, language, input, problemId, slug } = req.body;

    if (!code || typeof code !== "string" || !code.trim()) {
      return res.status(400).json({ message: "Code is required" });
    }

    if (!language || typeof language !== "string" || !language.trim()) {
      return res.status(400).json({ message: "Language is required" });
    }

    // If problemId or slug is specified, evaluate against visible sample test cases only
    if (problemId || slug) {
      const identifier = problemId || slug;
      if (typeof identifier !== "string") {
        return res.status(400).json({ message: "Invalid problem identifier" });
      }

      const problem = await Problem.findOne(buildProblemLookupQuery(identifier));
      if (!problem) {
        return res.status(404).json({ message: "Problem not found" });
      }

      const visibleTestCases = problem.testCases.filter((tc) => !tc.isHidden);
      if (visibleTestCases.length === 0) {
        return res.status(400).json({ message: "No visible sample test cases found for this problem" });
      }

      const evaluation = await evaluateSubmission(code, language, visibleTestCases);

      if (evaluation.verdict === "Execution Provider Error") {
        const detail = evaluation.providerError || "Execution provider failure";
        return res.status(502).json({
          message: `Code execution provider unavailable: ${detail}`,
          status: "Execution Provider Error",
          error: detail,
          evaluation,
        });
      }

      return res.json({
        problemId: problem._id,
        problemSlug: problem.slug,
        ...evaluation,
      });
    }

    const safeInput = input === undefined || input === null ? "" : String(input);
    const result = await runCode(code, language, safeInput);

    if (result.status === "Execution Provider Error") {
      const detail = result.stderr || "Execution provider failure";
      return res.status(502).json({
        message: `Code execution provider unavailable: ${detail}`,
        status: "Execution Provider Error",
        error: detail,
        result,
      });
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
};

// @route POST /api/submissions/submit or POST /api/submissions/:problemId
// @desc  Final submission: evaluates all test cases (including hidden), saves to MongoDB, awards XP & tracks solved status
// @access Private (Protected)
export const submitSolution = async (req, res, next) => {
  try {
    const { code, language, problemId: bodyProblemId, slug } = req.body;
    const paramProblemId = req.params.problemId;
    const identifier = paramProblemId || bodyProblemId || slug;

    if (!identifier || typeof identifier !== "string") {
      return res.status(400).json({ message: "Problem ID or slug is required for submission" });
    }

    if (!code || typeof code !== "string" || !code.trim()) {
      return res.status(400).json({ message: "Code is required" });
    }

    if (!language || typeof language !== "string" || !language.trim()) {
      return res.status(400).json({ message: "Language is required" });
    }

    const problem = await Problem.findOne(buildProblemLookupQuery(identifier));
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const evaluation = await evaluateSubmission(code, language, problem.testCases);

    if (evaluation.verdict === "Execution Provider Error") {
      const detail = evaluation.providerError || "Execution provider failure";
      return res.status(502).json({
        message: `Code execution provider unavailable: ${detail}`,
        status: "Execution Provider Error",
        error: detail,
        evaluation,
      });
    }

    const runtimeMs =
      evaluation.totalTime !== undefined && evaluation.totalTime !== null
        ? Math.round(parseFloat(evaluation.totalTime) * 1000)
        : null;

    const submission = await Submission.create({
      user: req.user._id,
      problem: problem._id,
      language: language.toLowerCase().trim(),
      code,
      verdict: evaluation.verdict,
      passedTestCases: evaluation.passedTests,
      totalTestCases: evaluation.totalTests,
      runtimeMs,
      errorDetails: extractErrorDetails(evaluation),
    });

    let firstTimeSolved = false;
    let xpAwarded = 0;
    let updatedUserStreak;

    if (evaluation.verdict === "Accepted") {
      const priorAccepted = await Submission.findOne({
        user: req.user._id,
        problem: problem._id,
        verdict: "Accepted",
        _id: { $ne: submission._id },
      });

      const user = await User.findById(req.user._id);

      if (user) {
        if (!priorAccepted) {
          firstTimeSolved = true;
          const xpMap = { Easy: 10, Medium: 20, Hard: 30 };
          xpAwarded = xpMap[problem.difficulty] || 10;
          user.xp = (user.xp || 0) + xpAwarded;

          if (!user.solvedProblems) user.solvedProblems = [];
          if (!user.solvedProblems.some((id) => id.toString() === problem._id.toString())) {
            user.solvedProblems.push(problem._id);
          }
        }

        recordAcceptedSolveStreak(user);
        await user.save();
        updatedUserStreak = user.streak;
      }
    }

    res.status(201).json({
      submission,
      evaluation,
      firstTimeSolved,
      xpAwarded,
      streak: updatedUserStreak,
    });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/submissions/me?problemId=...&slug=...&verdict=...&language=...
// @desc  Get submission history for the authenticated user
// @access Private (Protected)
export const getMySubmissions = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };

    if (typeof req.query.problemId === "string" && req.query.problemId.trim()) {
      if (!mongoose.Types.ObjectId.isValid(req.query.problemId.trim())) {
        return res.status(400).json({ message: "Invalid problem ID filter" });
      }
      filter.problem = req.query.problemId.trim();
    } else if (typeof req.query.slug === "string" && req.query.slug.trim()) {
      const problem = await Problem.findOne({ slug: req.query.slug.toLowerCase().trim() });
      if (problem) {
        filter.problem = problem._id;
      } else {
        return res.json([]);
      }
    }

    if (typeof req.query.verdict === "string" && req.query.verdict.trim()) {
      filter.verdict = req.query.verdict.trim();
    }

    if (typeof req.query.language === "string" && req.query.language.trim()) {
      filter.language = req.query.language.toLowerCase().trim();
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const submissions = await Submission.find(filter)
      .populate("problem", "title slug difficulty tags")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json(submissions);
  } catch (error) {
    next(error);
  }
};

// @route GET /api/submissions/:id
// @desc  Get details for a single submission (authenticated user can only view their own)
// @access Private (Protected)
export const getSubmissionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid submission ID" });
    }

    const submission = await Submission.findById(id).populate(
      "problem",
      "title slug difficulty tags"
    );

    if (!submission) {
      return res.status(404).json({ message: "Submission not found" });
    }

    if (submission.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Forbidden: You cannot access another user's submission" });
    }

    res.json(submission);
  } catch (error) {
    next(error);
  }
};

// @route GET /api/submissions/stats/me or /api/submissions/me/stats
// @desc  Get user progress statistics and curriculum difficulty totals
// @access Private (Protected)
export const getUserStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [totalSubmissions, acceptedSubmissions, solvedProblemIds, curriculumCounts, user] =
      await Promise.all([
        Submission.countDocuments({ user: userId }),
        Submission.countDocuments({ user: userId, verdict: "Accepted" }),
        Submission.distinct("problem", { user: userId, verdict: "Accepted" }),
        Problem.aggregate([{ $group: { _id: "$difficulty", count: { $sum: 1 } } }]),
        User.findById(userId).select("xp streak longestStreak lastSolvedDate"),
      ]);

    const problemsSolved = solvedProblemIds.length;

    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;

    if (problemsSolved > 0) {
      const solvedProblems = await Problem.find({
        _id: { $in: solvedProblemIds },
      }).select("difficulty");

      for (const p of solvedProblems) {
        if (p.difficulty === "Easy") easySolved++;
        else if (p.difficulty === "Medium") mediumSolved++;
        else if (p.difficulty === "Hard") hardSolved++;
      }
    }

    const totals = { total: 0, Easy: 0, Medium: 0, Hard: 0 };
    for (const entry of curriculumCounts) {
      if (entry._id && entry._id in totals) {
        totals[entry._id] = entry.count;
      }
      totals.total += entry.count;
    }

    const liveStreak = user ? await syncAndGetEffectiveStreak(user) : 0;

    res.json({
      totalSubmissions,
      acceptedSubmissions,
      problemsSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      xp: user?.xp || 0,
      streak: liveStreak,
      longestStreak: user?.longestStreak || 0,
      totals,
    });
  } catch (error) {
    next(error);
  }
};
