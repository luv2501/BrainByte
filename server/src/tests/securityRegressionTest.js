import assert from "node:assert";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import app from "../app.js";
import User from "../models/User.js";
import Problem from "../models/Problem.js";
import { getJwtSecret } from "../utils/jwt.js";

let server;
let baseUrl = "";

async function startServer() {
  return new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
}

async function stopServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

async function apiRequest(endpoint, options = {}) {
  const { headers = {}, ...restOptions } = options;
  const response = await fetch(`${baseUrl}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    redirect: "manual",
    ...restOptions,
  });

  const data = await response.json().catch(() => null);
  return { status: response.status, headers: response.headers, data };
}

async function runTests() {
  console.log("\n==================================================");
  console.log("  BrainByte Security & Regression Test Suite");
  console.log("==================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`\x1b[32m✓\x1b[0m ${name}`);
      passed++;
    } catch (err) {
      console.error(`\x1b[31m✗\x1b[0m ${name}`);
      console.error(`   \x1b[31m${err.message}\x1b[0m`);
      failed++;
    }
  }

  await startServer();

  await test("Security headers are present and X-Powered-By is hidden", async () => {
    const res = await apiRequest("/api/health");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("x-powered-by"), null);
    assert.strictEqual(res.headers.get("x-content-type-options"), "nosniff");
    assert.strictEqual(res.headers.get("x-frame-options"), "DENY");
  });

  await test("NoSQL operator payloads in auth endpoints return 400", async () => {
    const loginRes = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: { $ne: "" }, password: { $ne: "" } }),
    });
    assert.strictEqual(loginRes.status, 400);

    const regRes = await apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username: { $gt: "" }, email: "a@b.com", password: "password123" }),
    });
    assert.strictEqual(regRes.status, 400);
  });

  await test("Malformed JSON payload returns 400 instead of 500", async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    assert.strictEqual(response.status, 400);
    const data = await response.json();
    assert.ok(data.message.includes("Invalid JSON"));
  });

  await test("GitHub OAuth callback redirects cleanly on state mismatch without ReferenceError", async () => {
    const res = await apiRequest("/api/auth/github/callback?code=abc&state=invalid");
    assert.strictEqual(res.status, 302);
    const location = res.headers.get("location") || "";
    assert.ok(
      location.includes("/login?error=github_failed") ||
        location.includes("/login?error=github_not_configured"),
      `Unexpected redirect: ${location}`
    );
  });

  let dbConnected = false;
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/brainbyte";
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2000 });
    dbConnected = true;
  } catch (err) {
    console.log(`Skipping DB-backed regression tests: ${err.message}`);
  }

  if (dbConnected) {
    const secret = getJwtSecret();
    const userA = await User.create({
      username: `sec_user_a_${Date.now()}`,
      email: `sec_a_${Date.now()}@example.com`,
      password: "password123",
    });
    const userB = await User.create({
      username: `sec_user_b_${Date.now()}`,
      email: `sec_b_${Date.now()}@example.com`,
      password: "password123",
    });
    const tokenA = jwt.sign({ id: userA._id }, secret);
    const tokenB = jwt.sign({ id: userB._id }, secret);

    const ownedProblem = await Problem.create({
      title: `Owned Problem ${Date.now()}`,
      slug: `owned-problem-${Date.now()}`,
      description: "Test ownership",
      difficulty: "Easy",
      tags: ["Array"],
      testCases: [{ input: "1", expectedOutput: "1", isHidden: false }],
      createdBy: userA._id,
    });

    await test("GET /api/problems escapes regex metacharacters like '[' and '(' cleanly", async () => {
      const resBracket = await apiRequest("/api/problems?search=[");
      assert.strictEqual(resBracket.status, 200);
      assert.ok(Array.isArray(resBracket.data.problems));
      assert.ok(resBracket.data.stats && typeof resBracket.data.stats.total === "number");

      const resParen = await apiRequest("/api/problems?search=(test)*+");
      assert.strictEqual(resParen.status, 200);
    });

    await test("PUT and DELETE /api/problems/:id forbid non-creators (403)", async () => {
      const putRes = await apiRequest(`/api/problems/${ownedProblem._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${tokenB}` },
        body: JSON.stringify({ title: "Hijacked Title" }),
      });
      assert.strictEqual(putRes.status, 403);

      const delRes = await apiRequest(`/api/problems/${ownedProblem._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.strictEqual(delRes.status, 403);
    });

    await test("POST /api/problems/:id/save validates ObjectId and toggles bookmark", async () => {
      const invalidRes = await apiRequest("/api/problems/not-an-id/save", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.strictEqual(invalidRes.status, 400);

      const missingRes = await apiRequest(`/api/problems/${new mongoose.Types.ObjectId()}/save`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.strictEqual(missingRes.status, 404);

      const saveRes = await apiRequest(`/api/problems/${ownedProblem._id}/save`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.strictEqual(saveRes.status, 200);
      assert.strictEqual(saveRes.data.saved, true);
    });

    await test("GET /api/submissions/stats/me includes dynamic curriculum totals", async () => {
      const statsRes = await apiRequest("/api/submissions/stats/me", {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.strictEqual(statsRes.status, 200);
      assert.ok(statsRes.data.totals);
      assert.strictEqual(typeof statsRes.data.totals.total, "number");
      assert.strictEqual(typeof statsRes.data.totals.Easy, "number");
    });

    await Problem.deleteOne({ _id: ownedProblem._id });
    await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
  }

  await stopServer();

  console.log(`\nSecurity & Regression Tests Passed: ${passed}, Failed: ${failed}\n`);
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error("Test runner error:", err);
  stopServer().finally(() => process.exit(1));
});
