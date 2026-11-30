import jwt from "jsonwebtoken";

const DEV_FALLBACK_SECRET = "brainbyte_jwt_dev_secret_key";

/**
 * Resolves the JWT signing secret.
 * In production, JWT_SECRET must be explicitly set and non-placeholder.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.includes("change_in_production")) {
      throw new Error("JWT_SECRET must be configured with a strong secret in production.");
    }
  }
  return secret || DEV_FALLBACK_SECRET;
}

/**
 * Signs a JWT for a user ID.
 */
export function generateToken(id) {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

/**
 * Verifies a JWT and returns its decoded payload.
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Formats a sanitized user response object consistently across all auth endpoints.
 */
export function formatAuthUserResponse(user, includeToken = true) {
  const payload = {
    _id: user._id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl || "",
    xp: user.xp || 0,
    streak: user.streak || 0,
    longestStreak: user.longestStreak || 0,
    solvedProblems: user.solvedProblems || [],
    savedProblems: user.savedProblems || [],
    createdAt: user.createdAt,
  };

  if (includeToken) {
    payload.token = generateToken(user._id);
  }

  return payload;
}
