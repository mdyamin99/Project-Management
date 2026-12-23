# ProjectFlow — Project & Task Management Platform

ProjectFlow is a full-stack project and task management application that brings projects, tasks, deadlines, team conversations, and notifications into one clean workspace. It is built as a TypeScript monorepo with a **React + Vite frontend** and an **Express + MongoDB REST API**, deployed on **Vercel**.

![ProjectFlow home page](docs/screenshot-home.png)

## 🔗 Live Links

| Service | Link |
|---|---|
| **Live App** | [project-management-rust-zeta.vercel.app](https://project-management-rust-zeta.vercel.app) |
| **Backend API** | [project-management-vo2e.vercel.app](https://project-management-vo2e.vercel.app) |
| **API Health Check** | [project-management-vo2e.vercel.app/health](https://project-management-vo2e.vercel.app/health) |
| **GitHub Repository** | [mdyamin99/Project-Management](https://github.com/mdyamin99/Project-Management) |
| **Frontend Docs** | [frontend/README.md](frontend/README.md) |
| **Backend Docs** | [backend/README.md](backend/README.md) |

## ✨ Overview

ProjectFlow lets a team plan work, assign tasks, track progress, and communicate in one place:

- A responsive, dark-first React UI with protected routes and role-aware flows.
- A secure Express REST API backed by MongoDB Atlas/Mongoose.
- JWT authentication plus optional Google, GitHub, and LinkedIn OAuth login.
- Project and task management with status, priority, assignees, due dates, search, and filters.
- Task comments, an aggregated dashboard, and in-app notifications.
- Production deployment split into two Vercel projects from one repository (`frontend/` and `backend/`).

## 🛠️ Technology Stack

| Area | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, TypeScript, React Router 7, Tailwind CSS 4, Lucide React, React Hot Toast |
| **Backend** | Node.js, Express 5, TypeScript (ESM), MongoDB, Mongoose 9 |
| **Authentication** | JWT (`jsonwebtoken`), `bcryptjs`, Passport (Google / GitHub / LinkedIn OAuth) |
| **Validation & Security** | Zod 4, Helmet, CORS, `express-rate-limit` |
| **File Uploads** | Multer (avatar uploads, JPG/PNG/WEBP, 2 MB limit) |
| **Email & Logging** | Nodemailer (SMTP with console fallback), Pino + `pino-http` |
| **Observability** | Sentry (`@sentry/node`), OpenTelemetry Node SDK + auto-instrumentations |
| **Testing** | Vitest, Supertest, Testing Library, jsdom, V8 coverage |
| **Tooling & Quality** | ESLint, Prettier, Husky, lint-staged, Conventional Commits |
| **Deployment** | Vercel (static Vite frontend + Node.js serverless backend) |

## 🚀 Main Features

- **Landing, About & Contact pages** — marketing pages plus a public contact endpoint that emails the site owner with the sender's address as `Reply-To` (rate-limited per IP).
- **Authentication & account flows** — register, login, email verification with expiring codes, resend verification, forgot/reset password, profile update, and avatar upload.
- **Social login (optional)** — Google, GitHub, and LinkedIn OAuth via Passport strategies (enabled when credentials are configured).
- **Dashboard** — aggregated project and task overview for the signed-in user.
- **Projects** — create, view, edit, and delete projects; add or remove members from the project details page.
- **Tasks** — full CRUD per project with title, description, assignee, status (`TODO` / `IN_PROGRESS` / `DONE`), priority (`LOW` / `MEDIUM` / `HIGH`), due date, search, and filters, including a task detail popup.
- **Comments** — create, list, and delete comments on tasks (users can delete only their own comments).
- **Notifications** — unread badge in the navbar, mark-one/mark-all as read, and per-type notification preferences.
- **Profile & Settings** — update user information, upload an avatar, toggle appearance (dark mode) and compact mode, and manage notification preferences.
- **Security & reliability** — bearer-token protected routes, Helmet security headers, CORS allow-list, request IDs, centralized error handling, structured JSON logging, Zod validation, and rate limiting.
- **Automated testing** — backend route + service tests (Vitest + Supertest on a dedicated test database) and frontend page/component tests (Vitest + Testing Library with mocked API).

## 📦 Project Structure

```text
Project-Management/
├── frontend/                 # Vite + React 19 SPA
│   ├── src/
│   │   ├── pages/            # Home, About, Contact, auth, Dashboard, Projects, Tasks...
│   │   ├── components/       # Navbar, Footer, NotificationBell, ProtectedRoute...
│   │   ├── contexts/         # AuthContexts (token/user state)
│   │   ├── services/api.ts   # Typed fetch wrapper using VITE_API_URL
│   │   └── assets/
│   ├── vercel.json           # SPA rewrites for React Router
│   └── package.json
├── backend/                  # Express 5 + Mongoose REST API
│   ├── api/index.js          # Vercel serverless entry (exports compiled app)
│   ├── src/
│   │   ├── routes/           # /api route definitions + route tests
│   │   ├── controllers/      # HTTP handlers and Zod validation
│   │   ├── services/         # Business logic
│   │   ├── repositories/     # MongoDB data access
│   │   ├── models/           # Mongoose schemas
│   │   ├── middleware/       # Auth, errors, request ID, avatar upload
│   │   ├── config/           # Passport, database, Sentry, OpenTelemetry
│   │   └── utils/            # JWT, email, logger, AppError...
│   ├── vercel.json           # Build command + all routes rewritten to /api
│   └── package.json
├── docs/screenshot-home.png  # README screenshot
└── README.md
```

## 🧩 Dependencies Used

### Frontend

**Runtime dependencies**

| Package | Purpose |
|---|---|
| `react`, `react-dom` | UI library and DOM renderer |
| `react-router-dom` | Client-side routing, protected routes, OAuth callback handling |
| `tailwindcss`, `@tailwindcss/vite` | Utility-first styling and Vite integration |
| `lucide-react` | Icon set |
| `react-hot-toast` | Toast notifications for success/error feedback |

**Development dependencies**

| Package | Purpose |
|---|---|
| `vite`, `@vitejs/plugin-react` | Dev server, fast refresh, production build |
| `typescript`, `@types/react`, `@types/react-dom`, `@types/node` | Type checking and editor support |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals` | Linting rules for TypeScript + React |
| `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event` | Unit/component tests and coverage |
| `husky`, `lint-staged` | Git hooks and staged-file linting |

### Backend

**Runtime dependencies**

| Package | Purpose |
|---|---|
| `express` | HTTP framework and routing |
| `mongoose` | MongoDB ODM, schemas, validation |
| `dotenv` | Loads environment variables from `.env` |
| `jsonwebtoken`, `bcryptjs` | JWT access tokens and password hashing |
| `passport`, `passport-google-oauth20`, `passport-github2`, `passport-linkedin-oauth2`, `express-session` | OAuth social login strategies |
| `zod` | Request body/query schema validation |
| `helmet`, `cors`, `express-rate-limit` | Security headers, CORS allow-list, rate limiting |
| `multer` | Avatar uploads (type + 2 MB size limits) |
| `nodemailer` | Verification/reset/contact emails via SMTP |
| `pino`, `pino-http` | Structured JSON logging with request IDs |
| `uuid` | Request/entity identifiers |
| `@sentry/node` | Error tracking for unexpected exceptions |
| `@opentelemetry/api`, `@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node` | Distributed tracing with automatic instrumentation |

**Development dependencies**

| Package | Purpose |
|---|---|
| `typescript`, `tsx`, `@types/node` | TypeScript compilation and dev hot reload (`tsx watch`) |
| `vitest`, `supertest`, `@vitest/coverage-v8` | API/service tests against a dedicated test database |
| `eslint`, `@eslint/js`, `typescript-eslint` | Linting |
| `prettier` | Code formatting |
| `husky`, `lint-staged` | Pre-commit/typecheck/test hooks |
| `@types/*` | Type definitions for Express, CORS, Multer, JWT, Nodemailer, Passport strategies, Pino, Superagent/Supertest, etc. |

## 💻 Local Development Setup

### Prerequisites

- **Node.js 20+** and **npm**
- A **MongoDB** database — [MongoDB Atlas](https://www.mongodb.com/atlas) free cluster or a local `mongod` instance
- Optional: Gmail app password for outgoing email, OAuth app credentials for social login, Sentry DSN, and an OpenTelemetry exporter

### 1. Clone the repository

```bash
git clone https://github.com/mdyamin99/Project-Management.git
cd Project-Management
```

### 2. Start the backend

```bash
cd backend
npm install

# create your local environment file
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env` — at minimum set:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db-name>
MONGODB_TEST_URI=mongodb+srv://<user>:<password>@<cluster>/project-management-test
JWT_SECRET=change-me-to-a-long-random-string
SESSION_SECRET=change-me-to-a-long-random-string
ACCESS_TOKEN_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

Then run:

```bash
npm run dev
```

The API starts at **http://localhost:5000/api** (health check: **http://localhost:5000/health**).

> Without SMTP settings, verification/reset/contact emails are printed to the server console in development. OAuth and Sentry are optional and remain disabled unless their environment variables are set.

### 3. Start the frontend

In a new terminal:

```bash
cd frontend
npm install

# optional: only needed if your API is not on http://localhost:5000/api
# create frontend/.env
# VITE_API_URL=http://localhost:5000/api

npm run dev
```

Open **http://localhost:5173** in your browser. The default API URL is already `http://localhost:5000/api`.

### Useful commands

| Location | Command | Description |
|---|---|---|
| `backend/` | `npm run dev` | Start API with hot reload |
| `backend/` | `npm run build` | Compile TypeScript to `dist/` |
| `backend/` | `npm start` | Run compiled production server |
| `backend/` | `npm test` | Run backend tests (uses `MONGODB_TEST_URI`) |
| `backend/` | `npm run typecheck` | Type-check without emitting |
| `backend/` | `npm run lint` | Run ESLint |
| `frontend/` | `npm run dev` | Start Vite dev server |
| `frontend/` | `npm run build` | Type-check and build production bundle |
| `frontend/` | `npm run preview` | Preview the production build |
| `frontend/` | `npm run test:run` | Run frontend tests once |
| `frontend/` | `npm run typecheck` | Type-check frontend |
| `frontend/` | `npm run lint` | Run ESLint |

## 🌐 Deployment (Vercel)

This repository is deployed as **two Vercel projects**:

1. **Frontend project** (`project-management`)
   - Root Directory: `frontend`
   - Framework preset: Vite
   - Build command: `npm run build`
   - Environment variable: `VITE_API_URL=https://project-management-vo2e.vercel.app/api`
   - `frontend/vercel.json` rewrites every route to `/` so React Router deep links work on refresh.

2. **Backend project** (`project-management-vo2e`)
   - Root Directory: `backend`
   - Framework preset: Express / Node.js serverless
   - Build command: `npm run build` (`tsc`)
   - Serverless entry: `backend/api/index.js` exports the compiled Express app from `dist/app.js`
   - `backend/vercel.json` rewrites all traffic to `/api`
   - Environment variables: `MONGODB_URI`, `JWT_SECRET`, `SESSION_SECRET`, `ACCESS_TOKEN_EXPIRES_IN`, `EMAIL_VERIFY_TTL_MIN`, `PASSWORD_RESET_TTL_MIN`, `LOG_LEVEL`, `NODE_ENV=production`, `FRONTEND_URL=https://project-management-rust-zeta.vercel.app`

**Notes for production:**

- Avatar uploads on Vercel are written to the temporary writable filesystem (`os.tmpdir()`) because serverless code cannot write to the deployment directory. For permanent uploads, connect external object storage (e.g. Vercel Blob, Cloudinary, or S3).
- To enable live email delivery, OAuth login, or Sentry, add `SMTP_*`, `GOOGLE_*`, `GITHUB_*`, `LINKEDIN_*` and `SENTRY_DSN` variables to the backend Vercel project as described in [`backend/README.md`](backend/README.md).
- Whenever the backend deployment URL changes, update `VITE_API_URL` on the frontend Vercel project and redeploy the frontend. Likewise update the backend `FRONTEND_URL` so CORS allows the frontend origin.

## 🧠 Why These Technologies?

- **React 19 + Vite 8 + TypeScript** — Vite gives a very fast dev server and small production bundle; React's component model fits a dashboard-style UI with reusable pages/components; TypeScript catches API and props mistakes at compile time on both sides of the stack.
- **Tailwind CSS 4** — keeps styling co-located with components and makes the responsive, dark-first interface quick to build and maintain without a large CSS codebase.
- **React Router 7** — industry-standard SPA routing with nested/protected routes for authenticated pages.
- **Express 5 + TypeScript (ESM)** — a lightweight, familiar HTTP framework; ESM keeps the backend modern and consistent with the frontend.
- **MongoDB + Mongoose** — flexible document model fits projects, tasks, comments, and notifications with evolving fields, while Mongoose provides schema validation and population of related users.
- **Layered backend architecture** — routes → controllers → services → repositories → models keeps HTTP handling, business rules, and data access separated and testable.
- **Zod + central error handler** — every request is validated at the boundary and errors are returned in one consistent `{ success, message, error }` envelope.
- **JWT + Passport** — stateless bearer-token auth works well with a separate frontend and serverless backend; Passport adds OAuth providers cleanly when configured.
- **Vitest on both sides** — one fast test runner for frontend component tests and backend Supertest integration/unit tests.
- **Vercel** — simple Git-based deployments for both the static SPA and the Express API as serverless functions, with environment-variable configuration per project.

## 🧗 Challenges Faced & Solved

1. **Deploying a monorepo with two different apps on Vercel**  
   One repository contains both the Vite SPA and the Express API. Solved by creating two Vercel projects with separate Root Directories (`frontend` and `backend`), dedicated `vercel.json` configs, and separate environment variables. The frontend build receives `VITE_API_URL` at build time, and the backend allows the deployed frontend origin through `FRONTEND_URL`/CORS.

2. **Express on Vercel serverless**  
   The local server uses `src/server.ts` to listen on a port, but Vercel expects an exported handler. Added `backend/api/index.js` that exports the compiled Express app and rewrites all routes to `/api` in `vercel.json`. The app's database connection is cached in a module-level promise so warm serverless invocations reuse the MongoDB connection instead of reconnecting on every request.

3. **Vercel build failing on TypeScript default imports**  
   Vercel's build-time TypeScript checker resolved `helmet` and `express-rate-limit` differently than the local `tsc` build (`TS2349: expression is not callable`). Fixed by normalizing helmet's callable/default export at runtime and switching `express-rate-limit` to its named import. This kept local type-checking and cloud builds both green.

4. **Read-only filesystem crash in serverless**  
   The avatar upload middleware created `uploads/avatars` at module load time with `fs.mkdirSync`, which crashed every serverless invocation with `EROFS: read-only file system`. Fixed by using `os.tmpdir()` on Vercel, wrapping directory creation defensively, and serving `/uploads` from the same writable location. Documented the ephemeral-storage limitation for production uploads.

5. **Frontend calling `localhost` after deployment**  
   The initial frontend deployment silently fell back to `http://localhost:5000/api` because `VITE_API_URL` was unset. Fixed by setting `VITE_API_URL` in the Vercel frontend project and verifying the built JS bundle points to the live API.

6. **Authentication and authorization flows**  
   Implemented JWT access tokens, password hashing with bcrypt, expiring email-verification and password-reset codes, protected frontend routes, and optional per-provider OAuth strategies with graceful fallbacks when credentials are absent.

7. **Consistent validation, errors, and security**  
   Added Zod schemas for all inputs, a centralized error middleware for Zod/AppError/unknown failures, Helmet security headers, request IDs, structured Pino logs, global rate limiting, and a stricter per-IP contact-form limit.

8. **Testing against real database behavior**  
   Backend tests run against a separate `MONGODB_TEST_URI` database and clean collections between tests, preventing development data loss while still exercising real Mongoose queries. Frontend tests mock API calls so UI tests stay fast and deterministic.
