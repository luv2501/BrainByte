<div align="center">

# BrainByte

**Built Different — Code. Create. Conquer.**

A full-stack algorithmic coding practice platform built with React, Monaco Editor, Node.js, Express, MongoDB Atlas, sandboxed JDoodle multi-language code execution, and a Gemini-powered contextual AI tutor.

[**Live Demo**](https://brain-byte-gamma.vercel.app) · [**Backend Health**](https://brainbyte-pah1.onrender.com/api/health) · [**Architecture Guide**](PROJECT_GUIDE.md) · [**Improvements Log**](IMPROVEMENTS.md)

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Monaco Editor](https://img.shields.io/badge/IDE-Monaco_Editor-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white)](https://microsoft.github.io/monaco-editor/)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://brain-byte-gamma.vercel.app)
[![Render](https://img.shields.io/badge/Backend-Render-46E3B7?style=flat-square&logo=render&logoColor=black)](https://brainbyte-pah1.onrender.com/api/health)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Live Deployment](#live-deployment)
- [Implemented Features](#implemented-features)
- [Screenshots](#screenshots)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Deployment Architecture](#deployment-architecture)
- [Free-Tier Operational Limitations](#free-tier-operational-limitations)
- [Author](#author)

---

## Overview

Developers practicing Data Structures and Algorithms typically switch between disconnected tools: a static problem list, local compiler setups for different languages, and generic AI chat windows that lack problem constraints or reveal full spoilers.

**BrainByte** unifies problem discovery, an embedded Monaco IDE, isolated multi-language cloud execution, persistent submission analytics, XP/streak gamification, and a non-spoiler contextual AI assistant inside one responsive dark-themed web application.

### Curriculum Scope

- **53 Curated Challenges**: `18 Easy`, `26 Medium`, and `9 Hard` problems stored idempotently via `npm run seed`.
- **8 Algorithmic Modules**: Arrays & Hashing, Two Pointers & Sliding Window, Stack & Queue, Linked Lists, Binary Search, Trees & Graphs, Dynamic Programming, and Math & Bit Manipulation.
- **6 Supported Execution Languages**: JavaScript (Node.js), TypeScript, Python 3, C++ (C++17 / GCC), C (GCC), and Java.

---

## Live Deployment

| Component | Platform | Live URL |
|---|---|---|
| **Web Application** | Vercel (Vite React SPA) | [brain-byte-gamma.vercel.app](https://brain-byte-gamma.vercel.app) |
| **REST API Server** | Render (Node.js / Express) | [brainbyte-pah1.onrender.com](https://brainbyte-pah1.onrender.com/api/health) |
| **Database** | MongoDB Atlas | Managed cloud cluster (`problems`, `users`, `submissions`) |
| **Source Repository** | GitHub | [github.com/luv2501/BrainByte](https://github.com/luv2501/BrainByte) |

---

## Implemented Features

- **Authentication & Multi-Provider OAuth**:
  - Email/password registration and login with `bcryptjs` password hashing and signed 7-day JWTs.
  - Google OAuth 2.0 verified server-side against Google's UserInfo API.
  - GitHub OAuth 2.0 protected by an `httpOnly`, `sameSite: "lax"` CSRF `state` cookie, verified email account linking, URL-fragment (`#token=...`) handoff, and immediate browser-history scrubbing via `history.replaceState`.
- **Problem Catalog Dashboard (`/problems`)**:
  - Live search across titles and topic tags (regex-escaped on the backend to avoid ReDoS and syntax errors), difficulty filters, status filters (`All`, `Solved`, `Unsolved`, `Saved`), tag filters, and persistent problem bookmarks.
  - Dynamic curriculum difficulty totals fetched from MongoDB aggregations.
- **Coding Workspace (`/problems/:slug`)**:
  - Lazy-loaded `@monaco-editor/react` IDE keeping the initial client bundle lean, paired with resizable horizontal/vertical split panes on desktop and a `Problem & Hints` / `Code & Console` tab switcher on mobile and tablet.
  - Automatic `localStorage` code draft persistence keyed by problem slug and language, editor font-size adjustments, copy/reset actions, starter code across all 6 languages, visible sample test tabs, and custom `stdin` testing.
- **Sandboxed Execution & Grading Engine**:
  - **Transient `Run` (`POST /api/submissions/run`)**: Executes against visible sample cases or custom `stdin` without writing `Submission` records.
  - **Persistent `Submit` (`POST /api/submissions/submit`)**: Evaluates all visible and hidden test cases in isolated JDoodle containers, masks hidden case inputs and expected outputs, records diagnostic `errorDetails` (`Compilation Error`, `Runtime Error`, `Wrong Answer`, `Time Limit Exceeded`), and awards difficulty-weighted XP (`+10 Easy`, `+20 Medium`, `+30 Hard`) on first solve.
  - Provider failures or quota limits (`HTTP 429`) return `502 Bad Gateway` cleanly as `Execution Provider Error` without saving false failures or penalizing user stats.
- **Contextual AI Tutor (`Hint` · `Explain` · `Debug`)**:
  - Calls Google Gemini REST API using the `x-goog-api-key` header (with OpenAI-compatible and deterministic offline fallback support) using problem metadata, sample cases, user code, and failing test diagnostics while explicitly excluding hidden test cases.
  - Renders structured Markdown explanations safely in React without `dangerouslySetInnerHTML`.
- **Progress Analytics & Calendar-Day Streak Tracking (`/submissions`, `/progress`)**:
  - Submission history view with verdict and language filters, runtime inspection, and source-code inspection modal.
  - Calendar-day streak engine powered by `Intl.DateTimeFormat` (`APP_TIMEZONE`, default `Asia/Kolkata`) updating current and longest streaks cleanly across consecutive calendar days, paired with difficulty completion bars and acceptance rate metrics.
- **Security Hardening**:
  - Security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, disabled `X-Powered-By`), strict CORS origin validation, `256kb` JSON payload limit, creator-only `PUT`/`DELETE` problem authorization, NoSQL object-injection input guards, and IP-based rate limiters behind `TRUST_PROXY`.

---

## Screenshots

### Desktop Experience

| | |
|:---:|:---:|
| ![Authentication screen showing Email/Password, Google OAuth, and GitHub OAuth](docs/screenshots/login-desktop.png)<br/>**Authentication & OAuth Login**<br/><sub>Email/password sign-in, password recovery guidance modal, Google OAuth, and GitHub OAuth</sub> | ![Problem catalog dashboard showing 53 curated DSA problems and filters](docs/screenshots/problems-desktop.png)<br/>**Problem Catalog & Curriculum Dashboard**<br/><sub>Curated 53-problem dashboard with search, difficulty/status/tag filters, solved badges, and bookmarks</sub> |
| ![Coding workspace showing Accepted verdict, confetti, and test-case breakdown](docs/screenshots/workspace-desktop.png)<br/>**Coding Workspace & Accepted Execution**<br/><sub>Split-pane Monaco workspace displaying an Accepted `5/5` submission, `+10 XP`, and masked hidden cases</sub> | ![Contextual AI assistant drawer offering non-spoiler hints](docs/screenshots/workspace-ai-desktop.png)<br/>**Contextual AI Coding Assistant**<br/><sub>Embedded AI tutor drawer providing Hint, Explain, and Debug modes with Markdown formatting</sub> |
| ![Submission history page with verdict and language filters](docs/screenshots/submissions-desktop.png)<br/>**Submission Results & History**<br/><sub>Filterable submission log showing verdicts, passed test counts, runtime, and code inspection</sub> | ![Progress tracking dashboard showing XP, streak, and difficulty bars](docs/screenshots/progress-desktop.png)<br/>**Progress & Streak Analytics**<br/><sub>Gamified XP, current and best calendar-day streaks, completion gauge, and difficulty breakdown</sub> |

### Mobile Responsive Views (`390px`)

| | |
|:---:|:---:|
| ![Mobile problem catalog cards at 390px width](docs/screenshots/problems-mobile.png)<br/>**Problem Catalog (Mobile Cards)**<br/><sub>Stacked mobile problem cards with quick navbar streak/XP indicators</sub> | ![Mobile progress analytics layout at 390px width](docs/screenshots/progress-mobile.png)<br/>**Progress Dashboard (Mobile Layout)**<br/><sub>Responsive streak summary, completion ring, and difficulty bars</sub> |
| ![Mobile coding workspace Problem & Hints tab](docs/screenshots/workspace-mobile-problem.png)<br/>**Mobile Workspace — Problem & Hints**<br/><sub>Dedicated mobile tab view for problem statement, examples, and hints</sub> | ![Mobile coding workspace Code & Console tab](docs/screenshots/workspace-mobile-code.png)<br/>**Mobile Workspace — Code & Console**<br/><sub>Responsive mobile Monaco IDE editor with test-case and output console</sub> |

---

## System Architecture

```mermaid
flowchart LR
    User["Browser (React 18 + Vite + Monaco Editor)"]
    OAuth["Google & GitHub OAuth 2.0"]
    API["Express 4 API Server (Render)"]
    DB[("MongoDB Atlas")]
    JD["JDoodle Compiler API"]
    AI["Google Gemini REST API"]

    User -->|"HTTPS REST + Bearer JWT"| API
    User <-->|"OAuth Flow / UserInfo & Callback"| OAuth
    OAuth -->|"Verified Profile / CSRF State"| API
    API -->|"Mongoose ODM (Users, Problems, Submissions)"| DB
    API -->|"POST /v1/execute (6 Languages)"| JD
    API -->|"POST generateContent (x-goog-api-key)"| AI
```

### Request Flow Overview

1. **Client Requests**: Axios (`client/src/api/client.js`) attaches the stored Bearer JWT, targets `VITE_API_URL`, and dispatches a `brainbyte:unauthorized` event on `401` responses to synchronize auth state cleanly.
2. **Express Security Pipeline**: Incoming API traffic passes through HTTP security headers, normalized origin CORS checks, `256kb` JSON parsing limits, route-specific fixed-window rate limiters (`/api/auth`, `/api/submissions`, `/api/ai`), and JWT protection (`protect`).
3. **Execution & AI Isolation**: Problem lookups (`GET /api/problems/:identifier`), submission grading (`/api/submissions/submit`), and AI context construction (`/api/ai/*`) strip or mask `isHidden: true` test cases at the server boundary before responding or contacting external providers.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 5, React Router v6, Tailwind CSS 3, Axios, `@monaco-editor/react`, `@react-oauth/google`, `lucide-react`, `canvas-confetti` |
| **Backend** | Node.js, Express 4, Mongoose 8, MongoDB Atlas, `jsonwebtoken`, `bcryptjs`, `cookie-parser`, `cors` |
| **External Integrations** | JDoodle Compiler API (sandboxed execution), Google Gemini REST API (with deterministic fallback), Google & GitHub OAuth 2.0 |
| **Testing & Quality** | Node built-in `assert` suites (`streak`, `auth`, `problem`, `seed`, `execution`, `submission`, `ai`, `securityRegression`) + Vite production build verification |

---

## Project Structure

```text
BrainByte/
├── render.yaml                           # Render Web Service deployment blueprint
├── IMPROVEMENTS.md                       # Refactoring, security, and UI changelog
├── PROJECT_GUIDE.md                      # Technical architecture and interview guide
├── docs/
│   └── screenshots/                      # Application desktop & mobile screenshots
├── client/
│   ├── .env.example                      # Frontend environment template
│   ├── vercel.json                       # Vercel SPA rewrite configuration
│   ├── vite.config.js                    # Vite build & local /api proxy settings
│   ├── public/
│   │   ├── _redirects                    # Netlify SPA fallback configuration
│   │   └── assets/                       # brainbyte-logo.svg & hero-reference.jpg
│   └── src/
│       ├── api/                          # Axios client & domain API modules
│       ├── components/
│       │   ├── common/                   # Avatar, Badge, BrainByteLogo, Footer, MarkdownText, Navbar, ProtectedRoute
│       │   └── editor/                   # AIAssistantDrawer, WorkspaceConsole, WorkspaceEditor
│       ├── context/                      # AuthContext (session state, OAuth & 401 sync)
│       └── pages/                        # Login, Signup, GitHubSuccess, Problems, Workspace, Submissions, Progress
└── server/
    ├── .env.example                      # Backend environment template
    └── src/
        ├── app.js                        # Express app, security headers, CORS, rate limiters, routes
        ├── server.js                     # Production secret check, DB connection & HTTP server
        ├── config/db.js                  # Mongoose connection setup
        ├── controllers/                  # Auth, Google OAuth, GitHub OAuth, Problem, Submission & AI logic
        ├── data/
        │   ├── problemsData.js           # Aggregated 53-problem dataset
        │   └── categories/               # 8 DSA problem category modules
        ├── middleware/                   # authMiddleware.js, errorHandler.js, security.js
        ├── models/                       # User.js, Problem.js, Submission.js
        ├── routes/                       # authRoutes, problemRoutes, submissionRoutes, aiRoutes
        ├── scripts/seedProblems.js       # Idempotent MongoDB problem seeder
        ├── services/                     # jdoodleService.js & aiService.js
        ├── tests/                        # Backend integration, unit, security & category suites
        └── utils/                        # jwt.js, problemLookup.js, streak.js
```

---

## Local Development Setup

### Prerequisites

- **Node.js** `>= 18`
- **MongoDB** (local daemon or MongoDB Atlas cluster)
- **JDoodle API Credentials** (`JDOODLE_CLIENT_ID`, `JDOODLE_CLIENT_SECRET`) for code execution
- *Optional*: `GEMINI_API_KEY` (uses deterministic offline hints/explanations when omitted), `VITE_GOOGLE_CLIENT_ID`, and GitHub OAuth App credentials

### 1. Clone & Configure Backend

```bash
git clone https://github.com/luv2501/BrainByte.git
cd BrainByte/server
npm install
cp .env.example .env
# Add MONGO_URI, JWT_SECRET, JDOODLE_CLIENT_ID, JDOODLE_CLIENT_SECRET, and optional keys in server/.env
npm run seed        # Idempotently seeds all 53 curated problems into MongoDB
npm run dev         # Starts Express server with nodemon on http://localhost:5000
```

### 2. Configure & Run Frontend

```bash
cd ../client
npm install
cp .env.example .env
# Keep VITE_API_URL=http://localhost:5000 (or omit to use Vite's /api proxy)
npm run dev         # Starts Vite development server on http://localhost:5173
```

### 3. Build & Run Backend Tests

```bash
# Production frontend bundle check
cd client && npm run build

# Backend automated suites (requires MongoDB connectivity in server/.env)
cd ../server && npm test
```

> **Note:** In `submissionTest.js`, end-to-end live `POST /api/submissions/submit` assertions automatically skip when live JDoodle credentials are unavailable or daily execution credits are exhausted, while all auth, seeding, routing, security, AI, and mocked execution assertions continue running.

---

## Environment Variables

Templates are committed in [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example). Keep actual secrets solely in local `.env` files (gitignored) or hosting platform dashboards.

### Backend (`server/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | HTTP server port (default `5000`; `10000` in [render.yaml](render.yaml)) |
| `NODE_ENV` | Yes (prod) | `development`, `test`, or `production` |
| `MONGO_URI` | Yes | MongoDB Atlas or local MongoDB connection URI |
| `JWT_SECRET` | Yes (prod) | Strong random secret; server startup fails fast in production if missing or placeholder |
| `JWT_EXPIRES_IN` | No | Token expiration lifetime (default `7d`) |
| `CLIENT_URL` | Yes (prod) | Comma-separated allowed frontend origin(s) for CORS & GitHub OAuth redirect |
| `TRUST_PROXY` | No | Express `trust proxy` hop count in production (`1` on Render; default `1`) |
| `APP_TIMEZONE` | No | IANA timezone used for calendar-day streaks (default `Asia/Kolkata`) |
| `JDOODLE_API_URL` | No | JDoodle compiler endpoint (default `https://api.jdoodle.com/v1/execute`) |
| `JDOODLE_CLIENT_ID` | Yes | JDoodle Compiler API client ID |
| `JDOODLE_CLIENT_SECRET` | Yes | JDoodle Compiler API client secret |
| `GEMINI_API_KEY` | No | Google Gemini API key (uses deterministic fallback if omitted) |
| `AI_PROVIDER` | No | `gemini` (default) or `openai` |
| `AI_MODEL` | No | Target model name (for example `gemini-2.5-flash`) |
| `AI_BASE_URL` | No | Optional custom base URL when `AI_PROVIDER=openai` |
| `OPENAI_API_KEY` | No | Optional API key when `AI_PROVIDER=openai` |
| `GITHUB_CLIENT_ID` | No | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | No | GitHub OAuth App client secret |
| `GITHUB_CALLBACK_URL` | No | GitHub OAuth callback (`https://<api-domain>/api/auth/github/callback`) |

### Frontend (`client/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes (prod) | Public backend API base URL (for example `https://brainbyte-pah1.onrender.com`) |
| `VITE_GOOGLE_CLIENT_ID` | No | Google OAuth Web Client ID (Google button hides automatically if omitted) |

---

## API Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server uptime and MongoDB connection state |
| `POST` | `/api/auth/register` / `/signup` | Public | Register user and issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and sync streak |
| `POST` | `/api/auth/google` | Public | Verify Google access token and issue JWT |
| `GET` | `/api/auth/github` | Public | Redirect to GitHub OAuth with CSRF `state` cookie |
| `GET` | `/api/auth/github/callback` | Public | Exchange code, link user, redirect to `/auth/github/success#token=...` |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch current user profile with effective streak |
| `GET` | `/api/problems` | Public | Filter/search problems with dynamic difficulty counts |
| `GET` | `/api/problems/:identifier` | Public | Retrieve single problem by slug/ID (`isHidden` cases stripped) |
| `POST` | `/api/problems` | Bearer JWT | Create custom problem |
| `PUT` / `DELETE` | `/api/problems/:identifier` | Bearer JWT | Update or delete custom problem (`403` for non-creators) |
| `POST` | `/api/problems/:id/save` | Bearer JWT | Toggle bookmark in `savedProblems` |
| `GET` | `/api/problems/saved/me` | Bearer JWT | List bookmarked problems |
| `POST` | `/api/submissions/run` | Bearer JWT | Transient code execution against sample cases or custom `stdin` |
| `POST` | `/api/submissions/submit` | Bearer JWT | Evaluate all test cases, persist submission, award XP & streak |
| `GET` | `/api/submissions/me` | Bearer JWT | Query submission history (`problemId`, `slug`, `verdict`, `language`) |
| `GET` | `/api/submissions/:id` | Bearer JWT | Fetch single submission details (owner only) |
| `GET` | `/api/submissions/stats/me` | Bearer JWT | Solved counts, difficulty totals, XP, streak, and acceptance rate |
| `POST` | `/api/ai/hint` / `explain` / `debug` | Bearer JWT | Request non-spoiler hints, complexity breakdown, or bug analysis |

---

## Deployment Architecture

The repository ships ready-to-use deployment configurations for split frontend/backend hosting:

1. **Database (MongoDB Atlas)**: Provision a cluster, configure network access for Render, and run `MONGO_URI="<atlas-uri>" npm run seed` inside `server/` once to populate all 53 problems.
2. **Backend (Render via [render.yaml](render.yaml))**:
   - Deploys `server/` (`npm install`, `npm start`, health check `/api/health`) on Node runtime with `TRUST_PROXY=1`.
   - Set `CLIENT_URL=https://brain-byte-gamma.vercel.app`, `MONGO_URI`, `JWT_SECRET`, JDoodle/Gemini credentials, and GitHub callback URL (`https://brainbyte-pah1.onrender.com/api/auth/github/callback`).
3. **Frontend (Vercel via [client/vercel.json](client/vercel.json) or Netlify via [client/public/_redirects](client/public/_redirects))**:
   - Build root `client/` (`npm run build`, output directory `dist`) with SPA rewrites routing deep links like `/problems/two-sum` back to `index.html`.
   - Configure `VITE_API_URL=https://brainbyte-pah1.onrender.com` and `VITE_GOOGLE_CLIENT_ID`, and whitelist `https://brain-byte-gamma.vercel.app` under Google Cloud Authorized JavaScript Origins.

---

## Free-Tier Operational Limitations

- **Render Free Instance Cold Starts**: Render's free web service spins down after periods of inactivity, so the initial API request or OAuth callback after idle may experience a ~30–60 second cold start.
- **JDoodle Free Daily Credit Quota**: Code execution relies on JDoodle's free daily API allowance. If daily credits are exhausted (`HTTP 429`), BrainByte returns `502` with `Execution Provider Error` and avoids storing failed `Submission` records or altering acceptance rate.
- **Google Gemini Quotas & Offline Fallback**: AI mentoring adheres to Gemini API rate/quota limits; if unavailable or unconfigured, requests gracefully fall back to deterministic template responses in [aiService.js](server/src/services/aiService.js).
- **Single-Instance In-Memory Rate Limiter**: Fixed-window limiters in [security.js](server/src/middleware/security.js) store IP counters in process memory, which fits single-instance free hosting and would require Redis for multi-instance horizontal scaling.
- **MongoDB Atlas M0 Shared Storage**: Free cluster storage and concurrent connection limits apply.

---

## Author

**Luv Agarwal**  
GitHub: [@luv2501](https://github.com/luv2501) · Project Repository: [github.com/luv2501/BrainByte](https://github.com/luv2501/BrainByte)
