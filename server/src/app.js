import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import problemRoutes from "./routes/problemRoutes.js";
import submissionRoutes from "./routes/submissionRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { securityHeaders, createRateLimiter } from "./middleware/security.js";

const app = express();

app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") {
  const trustProxy = process.env.TRUST_PROXY;
  app.set("trust proxy", trustProxy ? (Number(trustProxy) || trustProxy) : 1);
}

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (no Origin header) or configured origins
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      const corsError = new Error("Not allowed by CORS");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many authentication attempts. Please try again later.",
});

const executionLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 80,
  message: "Too many code execution requests. Please wait a moment.",
});

const aiLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 60,
  message: "Too many AI assistant requests. Please wait a moment.",
});

app.get("/api/health", (req, res) =>
  res.json({
    status: "ok",
    uptime: Math.round(process.uptime()),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  })
);

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/submissions", executionLimiter, submissionRoutes);
app.use("/api/ai", aiLimiter, aiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
