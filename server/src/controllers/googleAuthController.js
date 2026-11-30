import axios from "axios";
import User from "../models/User.js";
import { syncAndGetEffectiveStreak } from "../utils/streak.js";
import { formatAuthUserResponse } from "../utils/jwt.js";

function buildSafeBaseUsername(name, email) {
  const raw = name
    ? name.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase()
    : email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").toLowerCase();
  const base = raw.slice(0, 20) || "coder";
  return base.length < 3 ? `${base}_bb` : base;
}

/**
 * POST /api/auth/google
 * Body: { access_token: "<Google OAuth access token from the client>" }
 */
export const googleAuth = async (req, res, next) => {
  try {
    const { access_token } = req.body;

    if (typeof access_token !== "string" || !access_token.trim()) {
      return res.status(400).json({ message: "Google access token is required" });
    }

    let googleUser;
    try {
      const response = await axios.get("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${access_token.trim()}` },
        timeout: 10000,
      });
      googleUser = response.data;
    } catch {
      return res.status(401).json({ message: "Invalid or expired Google token" });
    }

    const { sub: googleId, email, name, picture } = googleUser || {};

    if (!email || !googleId) {
      return res.status(400).json({ message: "Google account does not provide a valid email" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    let user = await User.findOne({ googleId });

    if (!user) {
      user = await User.findOne({ email: normalizedEmail });

      if (user) {
        user.googleId = googleId;
        if (!user.avatarUrl && picture) {
          user.avatarUrl = picture;
        }
        await user.save();
      } else {
        const baseUsername = buildSafeBaseUsername(name, normalizedEmail);
        let username = baseUsername;
        let attempt = 0;
        while (await User.findOne({ username })) {
          attempt++;
          username = `${baseUsername.slice(0, 24)}${attempt}`;
        }

        user = await User.create({
          username,
          email: normalizedEmail,
          googleId,
          avatarUrl: picture || "",
        });
      }
    }

    await syncAndGetEffectiveStreak(user);

    return res.status(200).json(formatAuthUserResponse(user, true));
  } catch (error) {
    next(error);
  }
};
