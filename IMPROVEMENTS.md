# BrainByte — Improvements & Changelog

This document records every file removed, bug fixed, UI/UX improvement implemented, security hardening applied, and verification run on the `improvement/production-ready` branch.

---

## 1. Removed Dead Code, Duplicate Assets & Unused Dependencies

### Deleted Files
- `client/src/assets/hero-reference.jpg` — Byte-for-byte duplicate (294 KB) of `client/public/assets/hero-reference.jpg`; never imported anywhere.
- `server/src/services/judge0Service.js` — Unused backward-compatibility shim redirecting to `pistonService.js`.
- `server/src/services/pistonService.js` — Unused backward-compatibility shim redirecting to `jdoodleService.js` (updated the 5 category test runners `testArrayProblems.js`, `testLinkedListProblems.js`, `testStackQueueProblems.js`, `testTreeProblems.js`, and `testTwoPointersProblems.js` to import `jdoodleService.js` directly).

### Removed Unused Dependencies & Dead Methods
- `client/package.json`: Removed `clsx`, `tailwind-merge`, and `react-icons` (replaced `FaGithub` with an inline SVG alongside the existing Google SVG).
- `server/package.json`: Removed unused `google-auth-library` (Google verification uses `axios` against Google's `userinfo` endpoint).
- `client/src/api/authApi.js`: Removed dead `githubAuth` POST method (GitHub OAuth uses server-side GET redirect).
- Cleaned unused icon/hook imports across `Footer.jsx`, `Navbar.jsx`, `LoginPage.jsx`, `ProblemsPage.jsx`, `SubmissionsPage.jsx`, `ProgressPage.jsx`, `WorkspacePage.jsx`, `WorkspaceEditor.jsx`, `WorkspaceConsole.jsx`, and `AIAssistantDrawer.jsx`.
- Removed `ENV CHECK` startup log in `server/src/server.js` and verbose `[GitHub OAuth Diagnostic]` logs in `server/src/controllers/githubAuthController.js`.

### Removed Non-Functional Placeholders & Copy Bugs
- Removed the non-functional LinkedIn login button (`"coming soon"` error stub) in `LoginPage.jsx`.
- Replaced `alert()` on `"Forgot Password?"` with an accessible inline modal explaining OAuth account linking.
- Replaced non-functional footer `<span>About / Contact / Privacy / Terms</span>` and generic social placeholders with working navigation links and an interactive platform/privacy/judge info modal.
- Fixed stray quote typos (`// A Brighter Tomorrow"`, `// Built Different. For Serious Coders."`), stale copyright year (`2025` -> dynamic), and outdated `"Judge0"` reference (`ProblemsPage.jsx` now references JDoodle + Gemini).

---

## 2. Functional Bugs Fixed

### Backend
- **GitHub OAuth `ReferenceError` Crash (`server/src/controllers/githubAuthController.js`)**: Defined `errorRedirect` cleanly and added missing OAuth env-var checks (`github_not_configured`) so failed callbacks redirect gracefully instead of throwing `ReferenceError: errorRedirect is not defined`.
- **Short OAuth Usernames (`githubAuthController.js`, `googleAuthController.js`)**: Sanitized special characters and padded usernames under 3 characters so Mongoose `minlength: 3` never rejects valid OAuth logins.
- **MongoDB Search Regex Crash (`server/src/controllers/problemController.js`)**: Escaped regex metacharacters via `escapeRegex` (typing `[` or `(` previously threw a 500 `MongoServerError`) and expanded search to match both `title` and `tags`.
- **Missing `errorDetails` on Failed Submissions (`server/src/controllers/submissionController.js`, `services/jdoodleService.js`)**: Preserved compiler/runtime/failure diagnostics in `Submission.errorDetails` instead of leaving the field empty.
- **Bookmark Validation (`problemController.js`)**: Validated `ObjectId` format and verified problem existence before toggling `savedProblems`.
- **Dynamic Curriculum Counts (`problemController.js`, `submissionController.js`)**: Added `stats` and `totals` (`total`, `Easy`, `Medium`, `Hard`) from MongoDB aggregations so frontend pages no longer hardcode `53 / 18 / 26 / 9`.

### Frontend
- **Broken Mobile Workspace (`client/src/pages/WorkspacePage.jsx`)**: Replaced `hidden lg:flex` (which hid the entire problem statement on `< 1024px` screens) with a responsive `Problem & Hints` / `Code & Console` tab switcher and wrapping compact header controls.
- **Double/Triple API Calls on `/problems` (`ProblemsPage.jsx`)**: Consolidated search and filter effects so mounting `/problems` does not fire duplicate `GET /api/problems` calls.
- **Stale Solved Status (`WorkspacePage.jsx`)**: Added `problem._id` to `user.solvedProblems` in `AuthContext` immediately upon `Accepted` submission so checkmarks update live on `/problems`.
- **Lost Code Drafts & Custom Run Bug (`WorkspacePage.jsx`)**: Persisted per-problem, per-language drafts in `localStorage`, tracked `lastRunMode` (`samples` vs `custom`) explicitly so re-running from the Test Result tab works reliably, and reset transient state when navigating between problems.
- **Raw Markdown Rendering (`MarkdownText.jsx`, `WorkspacePage.jsx`, `AIAssistantDrawer.jsx`)**: Built a zero-dependency React Markdown renderer so headings, lists, bold/italic text, and code blocks render cleanly instead of raw `###`, `**`, and backticks.
- **Stale AI Drawer & Test Case Diagnostics (`AIAssistantDrawer.jsx`, `WorkspaceConsole.jsx`)**: Cleared AI responses when switching problems, added clickable test-case breakdown (Input, Expected, Actual, Error) in `WorkspaceConsole`, fixed falsy `runtimeMs === 0` checks, and guarded null `sub.problem` in `SubmissionsPage.jsx`.
- **Crash-Safe Storage & 401 Sync (`AuthContext.jsx`, `client.js`)**: Wrapped `localStorage` JSON parsing in `try/catch`, eliminated duplicate `/auth/me` calls right after login, and wired `brainbyte:unauthorized` events so 401 responses sync React state immediately.

---

## 3. Security Hardening

- **Creator Ownership Enforcement (`problemController.js`)**: Restricted `PUT` and `DELETE /api/problems/:identifier` so only the problem creator can modify or delete a problem (`403 Forbidden` otherwise, protecting all 53 seeded problems).
- **Centralized JWT Config (`server/src/utils/jwt.js`)**: Unified JWT signing/verification across controllers, middleware, and tests; fails fast in `NODE_ENV=production` if `JWT_SECRET` is unset or still uses a placeholder.
- **GitHub OAuth Fragment Delivery (`githubAuthController.js`, `GitHubSuccessPage.jsx`)**: Moved JWT delivery from URL query parameters to URL `#` fragment and scrubbed history with `replaceState` before calling `/api/auth/me`.
- **NoSQL Injection & Payload Guards (`authController.js`, `aiController.js`, `submissionController.js`, `app.js`, `errorHandler.js`)**: Added `typeof === "string"` validation, `256kb` JSON payload limit, malformed JSON `400` handling, HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, disabled `X-Powered-By`), and in-memory IP rate limiters on `/api/auth`, `/api/submissions`, and `/api/ai`.
- **Gemini Key Header (`aiService.js`)**: Moved `GEMINI_API_KEY` from the request URL query parameter into the `x-goog-api-key` header.
- **Dependency Vulnerability Remediation**: Executed non-breaking `npm audit fix` (eliminating critical `proxy-addr` and all high-severity backend advisories; client production vulnerabilities reduced and remaining dev/major advisories documented).

---

## 4. UI/UX & Performance Improvements

- Fixed two-line wrapped tag pills in `Badge.jsx` (`whitespace-nowrap shrink-0`).
- Added responsive mobile card views for `ProblemsPage.jsx` and `SubmissionsPage.jsx` to eliminate right-edge table clipping on `390px` screens.
- Fixed username/email clipping in `ProgressPage.jsx` (`min-w-0` + `truncate`), added `Avatar.jsx` for Google/GitHub avatars, added loading skeletons, dynamic `longestStreak` card, and retry error banners.
- Added Verdict & Language filters + Copy Code + diagnostic details in `SubmissionsPage.jsx` modal, plus `Escape` key closing across all modals/drawers.
- Lazy-loaded `WorkspacePage.jsx` via `React.lazy`, reducing the initial client JS bundle from `360.13 kB` (`108.34 kB` gzip) to `310.46 kB` (`92.96 kB` gzip) with a separate `74.73 kB` (`21.31 kB` gzip) workspace chunk.
- Added `ResizeObserver` to `WorkspaceEditor.jsx` and pointer-event protection during split-pane resizing.
- Opted into React Router v7 future flags in `App.jsx` to eliminate console warnings.

---

## 5. Deployment & Documentation Readiness

- Updated `server/.env.example` with all JDoodle, Gemini, OAuth, CORS, and timezone variables (zero secrets).
- Created `client/.env.example` for `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID`.
- Added `client/vercel.json`, `client/public/_redirects`, and `render.yaml` for public Render + Vercel/Netlify deployment.
- Created `README.md`, `PROJECT_GUIDE.md`, and `IMPROVEMENTS.md` backed by real screenshots in `docs/screenshots/`.
