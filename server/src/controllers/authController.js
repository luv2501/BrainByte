import User from "../models/User.js";
import { syncAndGetEffectiveStreak } from "../utils/streak.js";
import { formatAuthUserResponse } from "../utils/jwt.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// @route POST /api/auth/register or /api/auth/signup
export const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ message: "Username, email, and password are required" });
    }

    const trimmedUsername = username.trim();
    const normalizedEmail = email.toLowerCase().trim();

    if (trimmedUsername.length < 3) {
      return res.status(400).json({
        message: "Username must be at least 3 characters long",
      });
    }

    if (trimmedUsername.length > 30) {
      return res.status(400).json({
        message: "Username cannot exceed 30 characters",
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: trimmedUsername }],
    });

    if (existingUser) {
      const field = existingUser.email === normalizedEmail ? "Email" : "Username";
      return res.status(400).json({ message: `${field} is already in use` });
    }

    const user = await User.create({
      username: trimmedUsername,
      email: normalizedEmail,
      password,
    });

    res.status(201).json(formatAuthUserResponse(user, true));
  } catch (error) {
    next(error);
  }
};

// Backward-compatible alias for register
export const signup = register;

// @route POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    await syncAndGetEffectiveStreak(user);

    res.json(formatAuthUserResponse(user, true));
  } catch (error) {
    next(error);
  }
};

// @route GET /api/auth/me
export const getMe = async (req, res, next) => {
  try {
    res.json(req.user);
  } catch (error) {
    next(error);
  }
};
