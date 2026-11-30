import axios from "axios";
import crypto from "crypto";
import User from "../models/User.js";
import { syncAndGetEffectiveStreak } from "../utils/streak.js";
import { generateToken } from "../utils/jwt.js";

function buildSafeBaseUsername(name, email) {
  const raw = name
    ? name.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase()
    : email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").toLowerCase();
  const base = raw.slice(0, 20) || "coder";
  return base.length < 3 ? `${base}_bb` : base;
}

function getClientErrorRedirect(clientUrl, errorCode = "github_failed") {
  const cleanClientUrl = (clientUrl || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
  return `${cleanClientUrl}/login?error=${encodeURIComponent(errorCode)}`;
}

/**
 * GET /api/auth/github
 * Redirects the browser to GitHub's OAuth authorization page with a CSRF state cookie.
 */
export const githubLogin = (req, res) => {
  const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
  const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
  const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL;

  if (!GITHUB_CLIENT_ID || !GITHUB_CALLBACK_URL) {
    return res.redirect(getClientErrorRedirect(CLIENT_URL, "github_not_configured"));
  }

  const state = crypto.randomBytes(16).toString("hex");

  res.cookie("github_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    secure: process.env.NODE_ENV === "production",
  });

  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: GITHUB_CALLBACK_URL,
    scope: "read:user user:email",
    state,
  });

  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

/**
 * GET /api/auth/github/callback
 * Verifies CSRF state, exchanges code for token, resolves verified email,
 * links/creates user, and redirects to /auth/github/success#token=...
 */
export const githubCallback = async (req, res) => {
  const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
  const cleanClientUrl = CLIENT_URL.split(",")[0].trim().replace(/\/$/, "");
  const errorRedirect = getClientErrorRedirect(cleanClientUrl, "github_failed");

  const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
  const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
  const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL;

  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !GITHUB_CALLBACK_URL) {
    return res.redirect(getClientErrorRedirect(cleanClientUrl, "github_not_configured"));
  }

  try {
    const { code, state } = req.query;

    const storedState = req.cookies?.github_oauth_state;
    res.clearCookie("github_oauth_state", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    if (!state || !storedState || state !== storedState) {
      return res.redirect(errorRedirect);
    }

    if (!code || typeof code !== "string") {
      return res.redirect(errorRedirect);
    }

    let accessToken;
    try {
      const tokenRes = await axios.post(
        "https://github.com/login/oauth/access_token",
        {
          client_id: GITHUB_CLIENT_ID,
          client_secret: GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: GITHUB_CALLBACK_URL,
        },
        {
          headers: { Accept: "application/json" },
          timeout: 10000,
        }
      );

      accessToken = tokenRes.data?.access_token;
      if (!accessToken) {
        return res.redirect(errorRedirect);
      }
    } catch (err) {
      console.error("[GitHub OAuth] Token exchange failed:", err.message);
      return res.redirect(errorRedirect);
    }

    const ghHeaders = {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
    };

    let profile;
    try {
      const profileRes = await axios.get("https://api.github.com/user", {
        headers: ghHeaders,
        timeout: 10000,
      });
      profile = profileRes.data;
    } catch (err) {
      console.error("[GitHub OAuth] Profile fetch failed:", err.message);
      return res.redirect(errorRedirect);
    }

    if (!profile?.id) {
      return res.redirect(errorRedirect);
    }

    const githubId = String(profile.id);
    const name = profile.name || profile.login || "";
    const picture = profile.avatar_url || "";

    let email = profile.email;
    if (!email) {
      try {
        const emailsRes = await axios.get("https://api.github.com/user/emails", {
          headers: ghHeaders,
          timeout: 10000,
        });
        const primary = Array.isArray(emailsRes.data)
          ? emailsRes.data.find((e) => e.primary && e.verified) ||
            emailsRes.data.find((e) => e.verified)
          : null;
        email = primary?.email || null;
      } catch (err) {
        console.error("[GitHub OAuth] Email fetch failed:", err.message);
      }
    }

    if (!email) {
      return res.redirect(getClientErrorRedirect(cleanClientUrl, "github_no_email"));
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ githubId });

    if (!user) {
      user = await User.findOne({ email: normalizedEmail });

      if (user) {
        user.githubId = githubId;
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
          githubId,
          avatarUrl: picture,
        });
      }
    }

    await syncAndGetEffectiveStreak(user);
    const token = generateToken(user._id);

    // Use URL fragment (#) so the JWT is never sent in Referer headers or server query logs
    const successParams = new URLSearchParams({ token });

    return res.redirect(`${cleanClientUrl}/auth/github/success#${successParams.toString()}`);
  } catch (error) {
    console.error("[GitHub OAuth] Callback error:", error.message);
    return res.redirect(errorRedirect);
  }
};
