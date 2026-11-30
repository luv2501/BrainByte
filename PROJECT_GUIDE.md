# BrainByte — Project Architecture & Interview Guide

This guide explains BrainByte end-to-end so you can walk an interviewer through every layer, design decision, security guard, and algorithm confidently.

---

## 1. High-Level Overview

BrainByte is a LeetCode-style algorithmic practice platform built with the **MERN stack** (MongoDB, Express, React, Node.js) plus **Monaco Editor**, **JDoodle** sandbox execution, and **Google Gemini** AI tutoring.

### Core User Flows
1. **Authentication**: Email/password registration & login (`bcryptjs` + JWT), Google OAuth access-token verification, and GitHub OAuth authorization-code flow.
2. **Problem Exploration**: Paginated, filterable catalog of 53 problems across 8 DSA categories with bookmarks (`savedProblems`) and live solved indicators (`solvedProblems`).
3. **Interactive Solving Workspace**: Split-pane Monaco IDE with per-language starter templates, `localStorage` draft saving, transient `Run` against visible/custom inputs, and permanent `Submit` grading against visible + hidden test cases.
4. **Gamification & Analytics**: First-time `Accepted` solves award difficulty-weighted XP (`Easy: 10`, `Medium: 20`, `Hard: 30`), update solved sets, and maintain calendar-day coding streaks.
5. **Contextual AI Tutor**: Non-spoiler hints, Big-O explanations, and debugging suggestions tailored to the current problem and user code.

---

## 2. Architecture & Data Flow

### Request Lifecycle (`Client -> Server -> External Services`)
```text
React Component -> src/api/* (Axios + Bearer Interceptor)
  -> Express App (Security Headers -> CORS -> JSON 256KB Limit -> Rate Limiter)
  -> Router (/api/auth | /api/problems | /api/submissions | /api/ai)
  -> authMiddleware.protect (JWT Verify -> User Lookup -> Streak Decay Sync)
  -> Controller -> Service (jdoodleService / aiService) / Mongoose Model
```

### Data Models (`server/src/models/`)
- **`User.js`**: Stores `username`, `email`, optional `password` (hashed via `pre("save")` bcrypt hook), `googleId`, `githubId`, `avatarUrl`, `xp`, `streak`, `longestStreak`, `lastSolvedDate`, `savedProblems[]`, and `solvedProblems[]`.
- **`Problem.js`**: Stores `title`, unique `slug`, `description`, `difficulty` (`Easy`/`Medium`/`Hard`), `tags[]`, `constraints[]`, `examples[]`, `starterCode` (6 languages), `testCases[]` (each tagged `isHidden: Boolean`), `hints[]`, and `createdBy`.
- **`Submission.js`**: Stores `user`, `problem`, `language`, `code`, `verdict`, `passedTestCases`, `totalTestCases`, `runtimeMs`, and `errorDetails`, indexed on `user`, `problem`, and `verdict`.

---

## 3. Explanation of Major Modules

| Module | Location | Responsibility |
|---|---|---|
| **Auth & OAuth Controllers** | `server/src/controllers/authController.js`, `googleAuthController.js`, `githubAuthController.js` | Validates credentials, verifies OAuth tokens server-side with Google/GitHub APIs, links accounts by verified email, issues JWTs via `utils/jwt.js`. |
| **Problem Controller** | `server/src/controllers/problemController.js` | Escaped regex search across titles & tags, aggregation of difficulty totals, hidden test-case stripping, creator-only `PUT`/`DELETE` enforcement, bookmark toggling. |
| **Submission & Execution** | `server/src/controllers/submissionController.js`, `services/jdoodleService.js` | Separates transient `/run` from persistent `/submit`, sends code + `stdin` to JDoodle, classifies compiler/runtime/timeout errors, masks hidden test outputs, updates XP & streaks. |
| **AI Service & Controller** | `server/src/controllers/aiController.js`, `services/aiService.js` | Resolves sanitized problem context (never including hidden test cases), calls Gemini via `x-goog-api-key` header (or falls back deterministically when unconfigured). |
| **Streak Engine** | `server/src/utils/streak.js` | Timezone-aware calendar-day difference logic for resetting expired streaks on read and incrementing consecutive-day streaks on solve. |
| **Frontend Workspace** | `client/src/pages/WorkspacePage.jsx`, `components/editor/*` | Lazy-loaded Monaco IDE, resizable panes (desktop) & tabbed view (mobile), per-language drafts, detailed test-case diff console, and Markdown-rendered AI drawer. |

---

## 4. Key Technical Decisions & Reasoning

1. **Separating `/run` (Transient) vs `/submit` (Persistent)**:
   - `/run` only evaluates visible sample cases (or custom `stdin`) and writes zero MongoDB records so users can experiment freely without polluting submission history or acceptance rate.
   - `/submit` evaluates all test cases (including `isHidden: true`) and creates a permanent `Submission` record only if the execution provider responded cleanly (failing with `502` on provider errors so users aren't penalized for third-party downtime).
2. **Hidden Test Case Isolation at API Boundary**:
   - `GET /api/problems/:identifier` and `POST /api/ai/*` strip every `isHidden: true` test case before returning JSON or constructing LLM prompts.
   - `evaluateSubmission` masks hidden case inputs and expected outputs, returning only `"Hidden test case passed"` or `"Hidden test case failed"`.
3. **GitHub OAuth Token Delivery via URL Fragment (`#token=...`)**:
   - Instead of passing the JWT in query strings (`?token=...`), which get logged by proxies and leaked via `Referer` headers, the callback redirects with `#token=...` and `GitHubSuccessPage.jsx` scrubs browser history immediately using `window.history.replaceState` before hydrating via `/api/auth/me`.
4. **Code-Splitting Monaco Editor (`React.lazy`)**:
   - Monaco is heavy compared to auth/catalog pages. Lazy-loading `WorkspacePage.jsx` keeps the initial bundle compact (`~93 KB` gzipped main JS chunk) while loading the IDE chunk only when opening a problem.
5. **Regex Escaping & NoSQL Type Guards**:
   - User search terms are sanitized with `escapeRegex` before building MongoDB `RegExp` queries, preventing crashes on characters like `[` or `(` and eliminating ReDoS risk. Auth endpoints verify `typeof === "string"` to block MongoDB operator object injection (`$ne`, `$gt`).

---

## 5. Challenges & Solutions

| Challenge | Solution |
|---|---|
| **Mobile IDE usability** | On `< 1024px` screens, side-by-side split panes squeezed out the problem statement. Added a top `Problem & Hints` / `Code & Console` view switcher and compact wrapping header controls so mobile users can read, edit, run, and submit cleanly. |
| **JDoodle merged stdout/stderr format** | JDoodle `/v1/execute` returns output in a single `output` field rather than separate stdout/stderr streams. `parseJDoodleOutput` uses ordered regex classification (timeout -> runtime traceback/exceptions -> compiler diagnostics -> normal output) to determine accurate verdicts. |
| **Flexible output formatting across 6 languages** | Different languages format booleans (`true` vs `True`) or arrays (`[0, 1]` vs `0 1`) slightly differently. `compareOutputs` normalizes `\r\n`, case for booleans, whitespace-separated tokens, and bracket/comma-stripped array tokens. |
| **Keeping solved status & XP synced in UI** | Submitting an `Accepted` solution updated backend DB state, but previously didn't update `solvedProblems` in React context. Updated `WorkspacePage` to sync `xp`, `streak`, and `solvedProblems` immediately upon acceptance. |

---

## 6. Key Algorithms & Business Logic

### Calendar-Day Streak Algorithm (`server/src/utils/streak.js`)
Instead of checking raw 24-hour intervals (which break streaks if you solve at 11 PM Monday and 9 AM Tuesday, or double-count within 24 hours), BrainByte computes calendar days in a target IANA timezone (`APP_TIMEZONE`, default `Asia/Kolkata`):
1. `getDayKey(date, timeZone)` uses `Intl.DateTimeFormat("en-CA", ...)` to normalize any timestamp into `"YYYY-MM-DD"`.
2. `getDayDifference(dayKey1, dayKey2)` converts both `"YYYY-MM-DD"` strings to UTC midnight (`Date.UTC`) to compute exact integer day differences immune to Daylight Saving Time shifts.
3. **Read-time sync (`syncAndGetEffectiveStreak`)**: When loading `/auth/me` or stats, if `diff >= 2` (user missed at least one full calendar day), `streak` resets to `0` and persists to MongoDB.
4. **Solve-time update (`recordAcceptedSolveStreak`)**:
   - `diff === 0` (same day): streak unchanged (`streakIncreased = false`).
   - `diff === 1` (yesterday): `streak += 1`, updates `longestStreak = max(longestStreak, streak)`.
   - `diff >= 2` or no prior solve: `streak = 1`.

### Multi-Stage Output Comparator (`compareOutputs` in `jdoodleService.js`)
1. Exact normalized string match (`\r\n` -> `\n`, trimmed).
2. Case-insensitive boolean match (`true` == `True`).
3. Whitespace token-by-token equality (treats newline-separated vs space-separated outputs consistently).
4. Punctuation-stripped array/list comparison (`[24, 12, 8, 6]` == `24 12 8 6`).

---

## 7. Project-Specific Interview Questions & Answers

1. **Q: How do you prevent users from seeing hidden test cases or cheating via the AI Assistant?**  
   **A:** Every `testCases` entry has an `isHidden` flag. In `GET /api/problems/:identifier` and `POST /api/ai/*`, the backend explicitly filters out `tc.isHidden` before returning problem data or building LLM prompts. During `/submit`, `evaluateSubmission` masks hidden case `input` and `expectedOutput` in the returned `results` array, surfacing only pass/fail status.

2. **Q: Why did you separate `/api/submissions/run` from `/api/submissions/submit`?**  
   **A:** Users test incomplete code frequently while iterating. Keeping `/run` transient avoids inflating `totalSubmissions`, skewing acceptance rates, or triggering XP/streak updates until the user submits against the full hidden test suite.

3. **Q: How do you handle authentication across email/password, Google, and GitHub safely?**  
   **A:** Passwords are salted and hashed with `bcryptjs`. Google OAuth sends the client access token to the backend, which verifies it server-side against Google's `userinfo` endpoint instead of trusting client-supplied profile fields. GitHub OAuth uses a random CSRF `state` stored in an `httpOnly` `sameSite: "lax"` cookie, verifies it on callback, links existing accounts by verified email, and delivers the BrainByte JWT in a URL `#` fragment so it stays out of server query logs and `Referer` headers.

4. **Q: What happens if JDoodle rate-limits or goes down during a submission?**  
   **A:** `jdoodleService` catches HTTP errors and JDoodle `statusCode !== 200` (such as `429 Daily limit reached`) and returns `Execution Provider Error`. The submission controller responds with `502 Bad Gateway` and intentionally aborts before creating a `Submission` record or modifying user stats so a provider outage never records a false `Wrong Answer`.

5. **Q: How did you prevent NoSQL injection and regex crashes in search and login?**  
   **A:** Auth and AI controllers verify `typeof input === "string"` so JSON objects like `{ "$ne": "" }` are rejected with `400 Bad Request` before hitting Mongoose queries. Problem search runs user input through `escapeRegex()` so metacharacters like `[` or `(` are treated as literal characters instead of throwing `MongoServerError`.

6. **Q: How does your streak system avoid off-by-one bugs across timezones and 24-hour boundaries?**  
   **A:** Rather than subtracting timestamps by `86,400,000 ms`, we format `lastSolvedDate` and the current timestamp into `"YYYY-MM-DD"` calendar strings inside a consistent IANA timezone (`Intl.DateTimeFormat("en-CA")`), then compute integer day gaps via `Date.UTC`. That guarantees consecutive calendar days always count as `+1` regardless of exact hour solved.

---

## 8. Resume Bullet Points

- **Built BrainByte**, a full-stack algorithmic coding platform (**React, Vite, Monaco Editor, Node.js, Express, MongoDB**) supporting **53 curated DSA problems** across **6 languages** via isolated **JDoodle** sandbox execution and **Gemini AI** contextual mentoring.
- **Engineered secure authentication & grading pipelines** supporting email/password (`bcryptjs` + JWT), Google OAuth, and CSRF-protected GitHub OAuth, while isolating hidden test cases, escaping MongoDB regex queries, and enforcing creator ownership and per-IP rate limiting.
- **Improved reliability & mobile UX** by implementing timezone-aware calendar-day streak tracking, per-language draft persistence, lazy-loaded Monaco code splitting, responsive problem/editor mobile views, and **automated backend integration & security test suites** plus headless Chrome E2E verification.
