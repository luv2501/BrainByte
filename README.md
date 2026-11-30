# BrainByte — Built Different

> **Code. Create. Conquer.**  
> A full-stack algorithmic coding practice platform featuring a Monaco IDE workspace, multi-language sandbox execution via JDoodle, a Gemini-powered contextual AI tutor, gamified XP & calendar-day streak tracking, and email/OAuth authentication.

---

## Problem Statement

Developers preparing for coding interviews often juggle disconnected tools: a problem bank in one tab, a local compiler for C++/Python/Java setup, and generic AI chat windows that either spoil the entire solution or lack problem constraints and test-case context. **BrainByte** unifies problem discovery, multi-language cloud execution, progress analytics, and non-spoiler AI mentoring into one streamlined workspace.

---

## Project Overview

BrainByte provides a curated curriculum of **53 Data Structures & Algorithms challenges** (`18 Easy`, `26 Medium`, `9 Hard`) across **8 core categories** (Arrays & Hashing, Two Pointers & Sliding Window, Stack & Queue, Linked Lists, Binary Search, Trees & Graphs, Dynamic Programming, and Math & Bit Manipulation). Users can write and execute solutions in **6 languages** (`JavaScript`, `TypeScript`, `Python 3`, `C++`, `C`, and `Java`), receive instant test-case verdicts, track XP and daily streaks, review historical submissions, and get targeted AI hints, complexity explanations, and debugging guidance.

---

## Key Features

- **Authentication & Account Linking**: Email/password signup & login (`bcryptjs` + JWT), Google OAuth 2.0 (server-verified via Google UserInfo API), and GitHub OAuth 2.0 (CSRF state cookie + URL-fragment JWT delivery).
- **Curated Problem Catalog**: Search by title or topic tag, filter by difficulty (`Easy`, `Medium`, `Hard`), tag pills, status (`All`, `Solved`, `Unsolved`, `Saved`), and toggle problem bookmarks.
- **Interactive Coding Workspace**:
  - Embedded **Monaco Editor** (`@monaco-editor/react`) with custom Obsidian & Crimson theme, font-size controls, copy/reset actions, and automatic `localStorage` draft persistence per problem and language.
  - Resizable horizontal/vertical split panes on desktop and a responsive `Problem & Hints` / `Code & Console` switcher on mobile & tablet.
  - Multi-tab **Workspace Console** supporting visible sample test cases, detailed pass/fail result inspection (while keeping hidden grading test cases masked), and custom `stdin` testing.
- **Multi-Language Sandbox Execution**: Runs user code securely in isolated **JDoodle** sandboxes across JavaScript, TypeScript, Python 3, C++, C, and Java, classifying `Accepted`, `Wrong Answer`, `Compilation Error`, `Runtime Error`, `Time Limit Exceeded`, and `Execution Provider Error`.
- **Contextual AI Assistant**: Uses Google **Gemini** (with OpenAI-compatible & deterministic fallback support) to generate progressive non-spoiler **Hints**, Big-O **Code Explanations**, and targeted **Bug Analysis** using problem metadata and sample cases (strictly excluding hidden test cases).
- **Gamification & Analytics**: Awards first-solve XP (`+10 Easy`, `+20 Medium`, `+30 Hard`), tracks calendar-day coding streaks (`Asia/Kolkata` configurable via `APP_TIMEZONE`) alongside longest streak, and visualizes curriculum mastery on the Progress dashboard.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 5, React Router v6, Tailwind CSS 3, Axios, Monaco Editor (`@monaco-editor/react`), `@react-oauth/google`, `lucide-react`, `canvas-confetti` |
| **Backend** | Node.js, Express 4, Mongoose 8, MongoDB Atlas, `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `cors` |
| **External Services** | JDoodle Compiler API (sandboxed execution), Google Gemini REST API (AI tutor), Google & GitHub OAuth 2.0 |
| **Testing & QA** | Node `assert` unit/integration/security suites, Chrome/Playwright headless E2E & responsive layout checks |

---

## System Architecture

```mermaid
flowchart LR
    U["Browser (React + Vite + Monaco)"] -->|REST + Bearer JWT| API["Express API Server"]
    U -->|OAuth Redirect / Token| OAUTH["Google & GitHub OAuth"]
    OAUTH -->|Verified Profile| API
    API -->|Mongoose ODM| DB[("MongoDB Atlas")]
    API -->|POST /v1/execute| JD["JDoodle Sandbox API"]
    API -->|x-goog-api-key Header| AI["Google Gemini API"]
```

---

## Application Workflow

1. **Authenticate**: User signs in via email/password, Google OAuth, or GitHub OAuth; the backend issues a signed 7-day JWT.
2. **Select Challenge**: On `/problems`, user filters by difficulty, tag, search term, or bookmark/solved status and opens `/problems/:slug`.
3. **Code & Test (`Run`)**: User writes code in Monaco (saved automatically as local drafts) and clicks **Run** to execute against visible sample test cases (`POST /api/submissions/run` — no database writes) or custom `stdin`.
4. **Grade & Track (`Submit`)**: Clicking **Submit** evaluates all visible and hidden test cases (`POST /api/submissions/submit`), persists the `Submission` document with `errorDetails` if failed, and on first-time `Accepted` awards XP, marks the problem solved, and updates the user's calendar-day streak.
5. **Learn with AI**: The AI Assistant drawer requests hints, code explanations, or debugging feedback (`/api/ai/*`) without ever exposing hidden test cases.

---

## Folder Structure

```text
brainbyte/
├── render.yaml                           # Render backend deployment blueprint
├── IMPROVEMENTS.md                       # Refactoring, bug fix, and hardening log
├── PROJECT_GUIDE.md                      # Interview & architecture study guide
├── docs/
│   └── screenshots/                      # Real desktop & mobile application screenshots
├── client/
│   ├── .env.example                      # Frontend environment variable template
│   ├── vercel.json                       # Vercel SPA rewrite configuration
│   ├── public/
│   │   ├── _redirects                    # Netlify SPA rewrite configuration
│   │   └── assets/                       # Logo SVG & login workspace hero image
│   └── src/
│       ├── api/                          # Axios client & modular API callers
│       ├── components/
│       │   ├── common/                   # Avatar, Badge, BrainByteLogo, Footer, MarkdownText, Navbar, ProtectedRoute
│       │   └── editor/                   # AIAssistantDrawer, WorkspaceConsole, WorkspaceEditor
│       ├── context/                      # AuthContext (session state & 401 sync)
│       └── pages/                        # Login, Signup, GitHubSuccess, Problems, Workspace, Submissions, Progress
└── server/
    ├── .env.example                      # Backend environment variable template
    └── src/
        ├── app.js                        # Express app, CORS, security headers, rate limiters, routes
        ├── server.js                     # Startup validation, DB connection & HTTP listener
        ├── config/db.js                  # Mongoose connection handler
        ├── controllers/                  # Auth, OAuth, Problem, Submission, and AI controllers
        ├── data/categories/              # 53 curated problems across 8 DSA modules
        ├── middleware/                   # Auth guard, security headers/rate limiting, error handler
        ├── models/                       # User, Problem, and Submission Mongoose schemas
        ├── routes/                       # Express routers for auth, problems, submissions, ai
        ├── scripts/seedProblems.js       # Idempotent database seeder
        ├── services/                     # jdoodleService.js & aiService.js
        ├── tests/                        # Unit, integration, security regression & category suites
        └── utils/                        # jwt.js, problemLookup.js, streak.js
```

---

## Installation & Setup

### Prerequisites
- **Node.js** >= 18
- **MongoDB** (local instance or MongoDB Atlas cluster)
- **JDoodle API** credentials (`JDOODLE_CLIENT_ID`, `JDOODLE_CLIENT_SECRET`) for code execution
- Optional: **Gemini API Key** (`GEMINI_API_KEY` — falls back to deterministic local hints if omitted), **Google OAuth Client ID**, and **GitHub OAuth App** credentials

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Populate MONGO_URI, JWT_SECRET, JDOODLE_CLIENT_ID, JDOODLE_CLIENT_SECRET, GEMINI_API_KEY, etc.
npm run seed        # Seeds all 53 curated problems idempotently
npm run dev         # Starts Express server with nodemon on http://localhost:5000
```

### 2. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
# Populate VITE_API_URL (e.g. http://localhost:5000) and optional VITE_GOOGLE_CLIENT_ID
npm run dev         # Starts Vite dev server on http://localhost:5173
```

### 3. Running Backend Tests

```bash
cd server
npm test            # Runs streak, auth, problem, seed, execution, submission, AI & security suites
```

---

## Environment Variables

### Backend (`server/.env`)
| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API server port (default `5000`) |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes (prod) | Strong signing secret for JWT authentication |
| `JWT_EXPIRES_IN` | No | JWT expiration window (default `7d`) |
| `CLIENT_URL` | Yes (prod) | Comma-separated allowed frontend origin(s) for CORS & OAuth |
| `TRUST_PROXY` | No | Express `trust proxy` hop count in production (`1` for Render/Railway; default `1`) |
| `APP_TIMEZONE` | No | IANA timezone for calendar-day streak tracking (default `Asia/Kolkata`) |
| `JDOODLE_API_URL` | No | JDoodle execution endpoint (default `https://api.jdoodle.com/v1/execute`) |
| `JDOODLE_CLIENT_ID` | Yes | JDoodle API client ID |
| `JDOODLE_CLIENT_SECRET` | Yes | JDoodle API client secret |
| `GEMINI_API_KEY` | No | Google Gemini API key (uses deterministic fallback if unset) |
| `AI_PROVIDER` | No | `gemini` (default) or `openai` |
| `AI_MODEL` | No | Model identifier (e.g., `gemini-2.5-flash`) |
| `GITHUB_CLIENT_ID` | No | GitHub OAuth app client ID |
| `GITHUB_CLIENT_SECRET` | No | GitHub OAuth app client secret |
| `GITHUB_CALLBACK_URL` | No | GitHub OAuth callback URL (`https://<api-domain>/api/auth/github/callback`) |

### Frontend (`client/.env`)
| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes (prod) | Public backend API base URL (e.g., `https://brainbyte-api.onrender.com`) |
| `VITE_GOOGLE_CLIENT_ID` | No | Google OAuth Web Client ID |

---

## API Documentation

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server uptime and MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Register user with email/password & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & sync daily streak |
| `POST` | `/api/auth/google` | Public | Verify Google access token & sign in/link user |
| `GET` | `/api/auth/github` | Public | Start GitHub OAuth flow with CSRF state cookie |
| `GET` | `/api/auth/github/callback` | Public | Complete GitHub OAuth & redirect with `#token=...` |
| `GET` | `/api/auth/me` | Bearer JWT | Get authenticated user profile |
| `GET` | `/api/problems` | Public | List/filter problems + curriculum difficulty counts |
| `GET` | `/api/problems/:identifier` | Public | Fetch problem by slug/ID (strips hidden test cases) |
| `POST` | `/api/problems` | Bearer JWT | Create a custom problem |
| `PUT` | `/api/problems/:identifier` | Bearer JWT | Update problem (creator only) |
| `DELETE` | `/api/problems/:identifier` | Bearer JWT | Delete problem (creator only) |
| `POST` | `/api/problems/:id/save` | Bearer JWT | Toggle bookmark on a problem |
| `GET` | `/api/problems/saved/me` | Bearer JWT | Get user's bookmarked problems |
| `POST` | `/api/submissions/run` | Bearer JWT | Transient code run against visible cases or custom `stdin` |
| `POST` | `/api/submissions/submit` | Bearer JWT | Grade all test cases, persist submission, award XP & streak |
| `GET` | `/api/submissions/me` | Bearer JWT | Get filtered submission history for current user |
| `GET` | `/api/submissions/:id` | Bearer JWT | Get single submission details (owner only) |
| `GET` | `/api/submissions/stats/me` | Bearer JWT | Get solved counts, XP, streaks, and curriculum totals |
| `POST` | `/api/ai/hint` | Bearer JWT | Generate non-spoiler problem hint |
| `POST` | `/api/ai/explain` | Bearer JWT | Explain code logic and Big-O complexity |
| `POST` | `/api/ai/debug` | Bearer JWT | Analyze bugs using failing test output |

---

## Application Screenshots

### Desktop Views

| Login & Brand Hero | Problem Catalog |
|---|---|
| ![Login Desktop](docs/screenshots/login-desktop.png) | ![Problems Desktop](docs/screenshots/problems-desktop.png) |

| Workspace (Accepted + Test Breakdown) | AI Coding Assistant |
|---|---|
| ![Workspace Desktop](docs/screenshots/workspace-desktop.png) | ![AI Assistant Desktop](docs/screenshots/workspace-ai-desktop.png) |

| Submission History | Progress Dashboard |
|---|---|
| ![Submissions Desktop](docs/screenshots/submissions-desktop.png) | ![Progress Desktop](docs/screenshots/progress-desktop.png) |

### Mobile Views (`390px`)

| Problems (Mobile) | Workspace Problem Tab | Workspace Code Tab | Progress (Mobile) |
|---|---|---|---|
| ![Problems Mobile](docs/screenshots/problems-mobile.png) | ![Workspace Mobile Problem](docs/screenshots/workspace-mobile-problem.png) | ![Workspace Mobile Code](docs/screenshots/workspace-mobile-code.png) | ![Progress Mobile](docs/screenshots/progress-mobile.png) |

---

## Deployment Instructions

Recommended free-tier hosting architecture: **MongoDB Atlas** (Database) + **Render** (Node.js API via `render.yaml`) + **Vercel** or **Netlify** (Static Vite frontend via `client/vercel.json` / `client/public/_redirects`).

1. **Database (MongoDB Atlas)**: Create a cluster, whitelist Render outbound access (or configure VPC/network access), and run `MONGO_URI="<atlas-uri>" npm run seed` inside `server/` once to populate all 53 problems.
2. **Backend (Render)**:
   - Connect your GitHub repository and deploy using `render.yaml` (`rootDir: server`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
   - Set environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL=https://<your-frontend-domain>`, `JDOODLE_CLIENT_ID`, `JDOODLE_CLIENT_SECRET`, `GEMINI_API_KEY`, and OAuth keys.
   - Update your GitHub OAuth App callback URL to `https://<your-api-domain>/api/auth/github/callback` and set `GITHUB_CALLBACK_URL` accordingly.
3. **Frontend (Vercel / Netlify)**:
   - Set root directory to `client`, build command to `npm run build`, output directory to `dist`.
   - Set `VITE_API_URL=https://<your-api-domain>` and `VITE_GOOGLE_CLIENT_ID=<your-google-client-id>`.
   - Add `https://<your-frontend-domain>` to Google Cloud Console Authorized JavaScript Origins if using Google Sign-In.

### Live Demo
- *Pending public deployment (ready for Render + Vercel/Netlify deployment).*

---

## Future Improvements

- Add self-hosted Judge0 / Piston container option or batched stdin runner to avoid JDoodle free-tier daily execution quota limits (`HTTP 429`).
- Add forgot-password email verification and password reset flow via transactional email.
- Support community/admin problem authoring UI and discussion comments per problem.
- Add automated frontend Vitest + React Testing Library unit tests in CI alongside the backend suite.

---

## Author

**Luv Agarwal**  
Built as a full-stack algorithmic practice platform for developer skill building and technical interview preparation.
