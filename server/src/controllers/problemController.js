import mongoose from "mongoose";
import Problem from "../models/Problem.js";
import User from "../models/User.js";
import { buildProblemLookupQuery, escapeRegex } from "../utils/problemLookup.js";

// Helper function to generate URL-safe slugs
export const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

// @route POST /api/problems
// @desc  Create a new coding problem
// @access Private (Protected)
export const createProblem = async (req, res, next) => {
  try {
    const {
      title,
      slug: customSlug,
      description,
      difficulty,
      tags = [],
      constraints = [],
      examples = [],
      starterCode = {},
      testCases = [],
      hints = [],
    } = req.body;

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof difficulty !== "string" ||
      !title.trim() ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: "Title, description, and difficulty are required",
      });
    }

    const validDifficulties = ["Easy", "Medium", "Hard"];
    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({
        message: "Difficulty must be one of: Easy, Medium, Hard",
      });
    }

    if (!Array.isArray(testCases) || testCases.length === 0) {
      return res.status(400).json({
        message: "At least one test case is required",
      });
    }

    const finalSlug =
      typeof customSlug === "string" && customSlug.trim()
        ? slugify(customSlug)
        : slugify(title);
    if (!finalSlug) {
      return res.status(400).json({
        message: "Unable to generate a valid slug from the title",
      });
    }

    const existingProblem = await Problem.findOne({ slug: finalSlug });
    if (existingProblem) {
      return res.status(400).json({
        message: `A problem with slug '${finalSlug}' already exists`,
      });
    }

    const normalizedConstraints = Array.isArray(constraints)
      ? constraints.map((c) => String(c).trim()).filter(Boolean)
      : typeof constraints === "string" && constraints.trim()
      ? [constraints.trim()]
      : [];

    const problem = await Problem.create({
      title: title.trim(),
      slug: finalSlug,
      description: description.trim(),
      difficulty,
      tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
      constraints: normalizedConstraints,
      examples: Array.isArray(examples) ? examples : [],
      starterCode: {
        javascript: starterCode.javascript || "",
        python: starterCode.python || "",
        cpp: starterCode.cpp || "",
        c: starterCode.c || "",
        java: starterCode.java || "",
        typescript: starterCode.typescript || "",
      },
      testCases,
      hints: Array.isArray(hints) ? hints.map((h) => String(h).trim()).filter(Boolean) : [],
      createdBy: req.user?._id || null,
    });

    res.status(201).json(problem);
  } catch (error) {
    next(error);
  }
};

// @route GET /api/problems?difficulty=Easy&tag=Array&search=two+sum&page=1&limit=20
// @desc  Get all problems with optional filters, pagination, and global difficulty counts
// @access Public
export const getProblems = async (req, res, next) => {
  try {
    const { difficulty, tag, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (typeof difficulty === "string" && difficulty.trim()) {
      filter.difficulty = difficulty.trim();
    }

    if (typeof tag === "string" && tag.trim()) {
      filter.tags = tag.trim();
    }

    if (typeof search === "string" && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ title: safeRegex }, { tags: safeRegex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [problems, total, difficultyCounts] = await Promise.all([
      Problem.find(filter)
        .select("title slug difficulty tags createdAt")
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(limitNum),
      Problem.countDocuments(filter),
      Problem.aggregate([{ $group: { _id: "$difficulty", count: { $sum: 1 } } }]),
    ]);

    const stats = { total: 0, Easy: 0, Medium: 0, Hard: 0 };
    for (const entry of difficultyCounts) {
      if (entry._id && entry._id in stats) {
        stats[entry._id] = entry.count;
      }
      stats.total += entry.count;
    }

    res.json({
      problems,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      page: pageNum,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/problems/:identifier (identifier can be slug or MongoDB ObjectId)
// @desc  Get a single problem by ID or slug (hides secret grading test cases)
// @access Public
export const getProblemByIdOrSlug = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const query = buildProblemLookupQuery(identifier);

    const problem = await Problem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const problemObj = problem.toObject();
    const visibleTestCases = (problemObj.testCases || []).filter((tc) => !tc.isHidden);

    res.json({
      ...problemObj,
      testCases: visibleTestCases,
    });
  } catch (error) {
    next(error);
  }
};

// Backward-compatible alias for getProblemByIdOrSlug
export const getProblemBySlug = getProblemByIdOrSlug;

// @route PUT /api/problems/:id or /api/problems/:identifier
// @desc  Update an existing problem (creator only)
// @access Private (Protected)
export const updateProblem = async (req, res, next) => {
  try {
    const id = req.params.identifier || req.params.id;
    const query = buildProblemLookupQuery(id);

    const problem = await Problem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    if (!problem.createdBy || problem.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Forbidden: You are not authorized to modify this problem",
      });
    }

    const {
      title,
      slug: customSlug,
      description,
      difficulty,
      tags,
      constraints,
      examples,
      starterCode,
      testCases,
      hints,
    } = req.body;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ message: "Title must be a non-empty string" });
      }
      problem.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({ message: "Description must be a non-empty string" });
      }
      problem.description = description.trim();
    }

    if (difficulty !== undefined) {
      const validDifficulties = ["Easy", "Medium", "Hard"];
      if (!validDifficulties.includes(difficulty)) {
        return res.status(400).json({
          message: "Difficulty must be one of: Easy, Medium, Hard",
        });
      }
      problem.difficulty = difficulty;
    }

    if (typeof customSlug === "string" && customSlug.trim()) {
      const newSlug = slugify(customSlug);
      if (newSlug !== problem.slug) {
        const existing = await Problem.findOne({ slug: newSlug, _id: { $ne: problem._id } });
        if (existing) {
          return res.status(400).json({
            message: `A problem with slug '${newSlug}' already exists`,
          });
        }
        problem.slug = newSlug;
      }
    }

    if (tags !== undefined) {
      problem.tags = Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [];
    }

    if (constraints !== undefined) {
      problem.constraints = Array.isArray(constraints)
        ? constraints.map((c) => String(c).trim()).filter(Boolean)
        : typeof constraints === "string" && constraints.trim()
        ? [constraints.trim()]
        : [];
    }

    if (examples !== undefined) {
      problem.examples = Array.isArray(examples) ? examples : [];
    }

    if (starterCode !== undefined && typeof starterCode === "object") {
      problem.starterCode = {
        javascript: starterCode.javascript ?? problem.starterCode?.javascript ?? "",
        python: starterCode.python ?? problem.starterCode?.python ?? "",
        cpp: starterCode.cpp ?? problem.starterCode?.cpp ?? "",
        c: starterCode.c ?? problem.starterCode?.c ?? "",
        java: starterCode.java ?? problem.starterCode?.java ?? "",
        typescript: starterCode.typescript ?? problem.starterCode?.typescript ?? "",
      };
    }

    if (testCases !== undefined) {
      if (!Array.isArray(testCases) || testCases.length === 0) {
        return res.status(400).json({
          message: "At least one test case is required",
        });
      }
      problem.testCases = testCases;
    }

    if (hints !== undefined) {
      problem.hints = Array.isArray(hints) ? hints.map((h) => String(h).trim()).filter(Boolean) : [];
    }

    await problem.save();
    res.json(problem);
  } catch (error) {
    next(error);
  }
};

// @route DELETE /api/problems/:id or /api/problems/:identifier
// @desc  Delete a problem (creator only)
// @access Private (Protected)
export const deleteProblem = async (req, res, next) => {
  try {
    const id = req.params.identifier || req.params.id;
    const query = buildProblemLookupQuery(id);

    const problem = await Problem.findOne(query);
    if (!problem) {
      return res.status(404).json({ message: "Problem not found" });
    }

    if (!problem.createdBy || problem.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Forbidden: You are not authorized to delete this problem",
      });
    }

    await Problem.deleteOne({ _id: problem._id });

    res.json({
      message: "Problem deleted successfully",
      id: problem._id,
      slug: problem.slug,
    });
  } catch (error) {
    next(error);
  }
};

// @route POST /api/problems/:id/save (toggle save/unsave)
// @desc  Bookmark or unbookmark a problem for current user
// @access Private (Protected)
export const toggleSaveProblem = async (req, res, next) => {
  try {
    const problemId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ message: "Invalid problem ID" });
    }

    const exists = await Problem.exists({ _id: problemId });
    if (!exists) {
      return res.status(404).json({ message: "Problem not found" });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const alreadySaved = user.savedProblems.some((id) => id.toString() === problemId);

    if (alreadySaved) {
      user.savedProblems = user.savedProblems.filter((id) => id.toString() !== problemId);
    } else {
      user.savedProblems.push(problemId);
    }

    await user.save();
    res.json({ savedProblems: user.savedProblems, saved: !alreadySaved });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/problems/saved/me
// @desc  Get bookmarked problems for current user
// @access Private (Protected)
export const getSavedProblems = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "savedProblems",
      "title slug difficulty tags"
    );
    res.json(user?.savedProblems || []);
  } catch (error) {
    next(error);
  }
};
