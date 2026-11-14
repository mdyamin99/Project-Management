# ProjectFlow — Backend

REST API server for **ProjectFlow**, a full-stack project & task management application. It powers authentication, projects, tasks, comments, notifications, dashboards, and delivers contact-form messages straight to the site owner's inbox.

> **Frontend repository:** [mdyamin99/projectflow-frontend](https://github.com/mdyamin99/projectflow-frontend)

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Database Migrations](#database-migrations)
- [Running the Backend](#running-the-backend)
- [Running Tests](#running-tests)
- [Running Linting](#running-linting)
- [Running Pre-commit Hooks](#running-pre-commit-hooks)
- [Observability Setup](#observability-setup)
- [Sentry Setup](#sentry-setup)
- [OpenTelemetry Setup](#opentelemetry-setup)
- [API Documentation](#api-documentation)

## Project Overview

The backend is an Express 5 application written in TypeScript (ESM) that exposes a JWT-authenticated REST API under `/api`. It follows a layered architecture — routes → controllers → services → repositories → Mongoose models — with Zod request validation, a central error handler, structured logging, rate limiting, and email delivery through Gmail SMTP (with a console fallback in development).

It stores data in MongoDB (Atlas or a local instance) and ships with a full Vitest + Supertest test suite that runs against a dedicated test database.

## Features

- **Authentication & accounts** — register/login, email verification codes, resend verification, forgot/reset password, profile update, avatar upload, JWT access tokens (7-day expiry)
- **Social login (OAuth)** — Google, GitHub, and LinkedIn via Passport strategies
- **Projects** — full CRUD plus member management (add/remove members)
- **Tasks** — per-project CRUD with assignment, status (`TODO` / `IN_PROGRESS` / `DONE`), priority (`LOW` / `MEDIUM` / `HIGH`), due dates, and search/status/priority filters
- **Comments** — create, list, and delete comments on tasks (users can delete only their own)
- **Notifications** — list, mark-as-read, mark-all-as-read, and per-type notification preferences
- **Dashboard** — aggregated project/task summary for the signed-in user
- **Contact form** — public endpoint that emails the owner with `Reply-To` set to the sender; rate-limited per IP
- **Security** — Helmet security headers, CORS allow-list, global rate limiting (100 requests / 15 min / IP), bcrypt password hashing, Zod validation on every input
- **Developer workflow** — 192 tests across 19 suites, ESLint + Prettier, Husky pre-commit / pre-push / commit-msg hooks

## Architecture

```
HTTP request
   │
   ├─ helmet / cors / rate-limit (100 req / 15 min)
   ├─ pino-http logging + x-request-id
   │
   ▼
route  ──►  authenticate (JWT)          [middleware/auth.middleware.ts]
   │
   ▼
controller  ──►  schema.parse(req.body)  (Zod → 400 on failure)
   │
   ▼
service     ──►  business rules
   │
   ▼
repository  ──►  Mongoose model  ──►  MongoDB
   │
   ▼
response:  { success: true, message, data }

errors ──► error middleware (ZodError / AppError / unknown)
              ├─ structured JSON: { success: false, message, error }
              └─ Sentry.captureException for unexpected errors
```

| Layer | Responsibility |
|---|---|
| `src/routes/` | Path wiring, auth middleware, route-level tests |
| `src/controllers/` | HTTP layer: validation via `schema.parse()`, response envelopes |
| `src/services/` | Business logic and cross-entity rules |
| `src/repositories/` | All MongoDB queries (data access only) |
| `src/models/` | Mongoose schemas/models |
| `src/schemas/` | Shared Zod schemas for requests and query strings |
| `src/middleware/` | Authentication, error handling, async handler, request ID, avatar upload |
| `src/config/` | Passport OAuth strategies, Sentry, OpenTelemetry |
| `src/utils/` | Logger, email sender, JWT helpers, e-mail validation, `AppError` |

## Technology Stack

| Concern | Technology |
|---|---|
| Runtime & framework | Node.js + Express 5 |
| Language | TypeScript 5 (ESM) |
| Database | MongoDB + Mongoose 9 |
| Validation | Zod 4 |
| Authentication | JWT (`jsonwebtoken`), bcryptjs, Passport (Google / GitHub / LinkedIn) |
| File uploads | multer (avatars) |
| Email | Nodemailer (Gmail SMTP) with console fallback in development |
| Security | Helmet, CORS, express-rate-limit |
| Logging | Pino + pino-http |
| Error tracking | Sentry (`@sentry/node`) |
| Distributed tracing | OpenTelemetry (Node SDK + auto-instrumentations) |
| Tests | Vitest + Supertest |
| Lint / format | ESLint 10 + Prettier |
| Git hooks | Husky + lint-staged |

## Repository Structure

```
projectflow-backend/
├── src/
│   ├── app.ts                 Express app: middleware pipeline + route mounting
│   ├── server.ts              Bootstrap: Sentry, OpenTelemetry, DB connect, listen
│   ├── config/                Passport strategies, Sentry, OpenTelemetry setup
│   ├── controllers/           Request handlers (auth, project, task, comment,
│   │                          dashboard, notification, oauth, linkedin, contact)
│   ├── routes/                Route definitions + *.routes.test.ts
│   ├── schemas/               Zod validation schemas
│   ├── services/              Business logic (+ unit tests)
│   ├── repositories/          MongoDB data access
│   ├── models/                Mongoose schemas
│   ├── middleware/             authenticate, error handler, async handler,
│   │                          request-id, avatar upload
│   ├── utils/                 logger, email, jwt, validate-email, app-error
│   ├── types/                 Shared TypeScript declarations
│   └── test/                  Shared test helpers & setup
├── .env.example               Environment variable template
├── vitest.config.ts           Test runner configuration
├── package.json               Scripts, lint-staged config, husky prepare
└── tsconfig.json              TypeScript configuration
```

## Local Development Setup

### Prerequisites

- **Node.js 20+** (latest LTS recommended) and **npm**
- **MongoDB** — a free [Atlas](https://www.mongodb.com/atlas) cluster, or a local `mongod`
- (Optional) A **Gmail app password** for outgoing email, OAuth app credentials for social login, a Sentry DSN

### Steps

```bash
git clone https://github.com/mdyamin99/projectflow-backend.git
cd projectflow-backend
npm install          # the "prepare" script auto-installs Husky hooks
cp .env.example .env # PowerShell: Copy-Item .env.example .env
# edit .env — see "Environment Variables" below
npm run dev          # starts http://localhost:5000 with hot reload
```

**Minimum `.env` to boot locally:**

| Variable | Why it is needed |
|---|---|
| `MONGODB_URI` | Application database |
| `MONGODB_TEST_URI` | Separate database used by the test suite |
| `JWT_SECRET`, `SESSION_SECRET` | Token/session signing — any long random string |
| `FRONTEND_URL` | CORS origin (defaults to the Vite dev server) |

Everything else is optional: without SMTP settings, emails are **printed to the server console** (dev fallback); without `SENTRY_DSN`, Sentry calls become no-ops; OAuth entries are only needed for social login.

## Environment Variables

All variables are documented with placeholders in [`.env.example`](.env.example).

| Variable | Description |
|---|---|
| `NODE_ENV` | `development`, `production`, or `test` |
| `PORT` | API port (default `5000`) |
| `MONGODB_URI` | Main MongoDB connection string |
| `MONGODB_TEST_URI` | Separate test database for Vitest |
| `JWT_SECRET` | Secret for signing access tokens |
| `SESSION_SECRET` | Secret for session signing |
| `ACCESS_TOKEN_EXPIRES_IN` | JWT lifetime (default `7d`) |
| `EMAIL_VERIFY_TTL_MIN` | Lifetime of e-mail verification codes, in minutes |
| `PASSWORD_RESET_TTL_MIN` | Lifetime of password-reset codes, in minutes |
| `LOG_LEVEL` | Pino log level (`info`, `debug`, …) |
| `FRONTEND_URL` | Allowed CORS origin (e.g. `http://localhost:5173`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | SMTP server (Gmail: `smtp.gmail.com` / `465` / `true`) |
| `SMTP_USER`, `SMTP_PASS` | Gmail address and 16-character **app password** (2-Step Verification must be enabled) |
| `SMTP_FROM` | From-header, e.g. `ProjectFlow <you@gmail.com>` |
| `CONTACT_EMAIL` | Inbox that receives contact-form messages (falls back to `SMTP_FROM` / `SMTP_USER`) |
| `CONTACT_RATE_LIMIT` | Contact endpoint limit per IP per hour (default `5`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google OAuth app |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL` | GitHub OAuth app |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_CALLBACK_URL` | LinkedIn OAuth app |
| `SENTRY_DSN` | Sentry project DSN — leave empty to disable Sentry |

> OAuth callback URLs follow `http://localhost:5000/api/auth/<provider>/callback`.

## Database Setup

1. Create a free **MongoDB Atlas** project (or run a local MongoDB server).
2. Create a cluster and copy the connection string, e.g.
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/`
3. Under **Network Access**, allow your IP (`0.0.0.0/0` is acceptable for local development only).
4. In `.env`, set:
   - `MONGODB_URI` → your main database
   - `MONGODB_TEST_URI` → a **separate** database (e.g. `.../project-management-test`) used only by tests
5. No manual collection creation is required — Mongoose creates collections on first use.

**Local-only alternative:** run `mongod` and use `mongodb://127.0.0.1:27017/projectflow`.

## Database Migrations

This project uses **MongoDB with Mongoose**, which is schema-flexible: there are no migration files to run. The data shape is defined by the models in `src/models/`, and Mongoose applies changes automatically as documents are written.

Guidelines for evolving the schema:

- **Additive changes** (new optional fields) require no action — old documents simply lack the field.
- **Renames / type changes** should be handled with a small one-off script (e.g. `tsx scripts/migrate-<name>.ts`) that iterates existing documents and rewrites them, or by reading both fields with a fallback during a transition period.
- **Test first** against `MONGODB_TEST_URI`.

## Running the Backend

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload (`tsx watch`) on **http://localhost:5000** |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled production server (`node dist/server.js`) |

The API base URL is `http://localhost:5000/api`.

## Running Tests

| Command | What it does |
|---|---|
| `npm test` | Run the full suite once (Vitest) |
| `npm run test:watch` | Watch mode while developing |
| `npm run test:coverage` | Coverage report (`@vitest/coverage-v8`) |

Notes:

- Tests run against **`MONGODB_TEST_URI`** — a separate database so your development data is never touched.
- E-mail sending is **mocked** in tests; no real e-mails are sent.
- The suite currently covers **192 tests in 19 files** (route tests + unit tests).
- `npm run typecheck` (`tsc --noEmit`) verifies types without emitting output.

## Running Linting

| Command | What it does |
|---|---|
| `npm run lint` | ESLint across the project |
| `npm run format` | Prettier — format every file in place |

## Running Pre-commit Hooks

Hooks are managed by **Husky** and are installed automatically by the `prepare` script whenever you run `npm install` (they live in `.husky/` and are committed to the repository).

| Hook | File | What it runs |
|---|---|---|
| Pre-commit | `.husky/pre-commit` | `npm run typecheck` + `npx lint-staged` (ESLint `--fix` and Prettier on staged `*.{ts,js}` files) |
| Pre-push | `.husky/pre-push` | `npm test` — the full test suite must pass before a push |
| Commit message | `.husky/commit-msg` | Enforces [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): message` |

- A failed hook blocks the commit/push — fix the reported problem and try again.
- Emergency bypass (rarely): `git commit --no-verify` / `git push --no-verify`.

## Observability Setup

- **Structured logging** — [Pino](https://getpino.io/) via `pino-http` logs every request (method, path, status, response time) as JSON.
- **Request correlation** — `request-id.middleware.ts` accepts or generates an `x-request-id` header that appears in every log line and response.
- **Log verbosity** — controlled by `LOG_LEVEL` in `.env`.
- Unexpected exceptions additionally reach **Sentry** (below), and HTTP traffic can be traced with **OpenTelemetry** (below).

## Sentry Setup

Error tracking is wired in `src/config/sentry.ts` and started from `src/server.ts`.

1. Create a project at [sentry.io](https://sentry.io) (Node platform) and copy its **DSN**.
2. Add it to `.env`:
   ```bash
   SENTRY_DSN=https://abcdef00000000000000000000000000@o123456.ingest.sentry.io/1234567
   ```
3. Restart the server. From now on, the error middleware calls `Sentry.captureException(err)` for every unexpected error.
4. Leave `SENTRY_DSN` empty to disable Sentry entirely (calls become no-ops).

> `tracesSampleRate` is currently `0` (errors only, no performance traces) — adjust it in `src/config/sentry.ts` if you need performance data.

## OpenTelemetry Setup

Distributed tracing is configured in `src/config/telemetry.ts` and started/stopped by `src/server.ts`:

1. `initializeTelemetry()` boots the **OpenTelemetry Node SDK** with `getNodeAutoInstrumentations()` (HTTP, Mongoose, and other clients are instrumented automatically).
2. The SDK starts before the HTTP server listens and is shut down cleanly on process exit (`telemetry.shutdown()`).
3. It works out of the box with `npm run dev` — no extra command is required.
4. To export traces to a backend (Jaeger, an OTLP collector, Honeycomb, …), add an exporter (e.g. `@opentelemetry/exporter-trace-otlp-http`) inside `src/config/telemetry.ts`.

## API Documentation

**Base URL:** `http://localhost:5000/api`

### Conventions

- **Authentication:** protected routes require `Authorization: Bearer <token>`; the token is returned by the register/login endpoints and expires after `ACCESS_TOKEN_EXPIRES_IN` (7 days).
- **Success:** `{ "success": true, "message": "...", "data": ... }` (HTTP `200`/`201`)
- **Error:** `{ "success": false, "message": "...", "error": { "code": "...", "details": ... } }` — validation failures use `error.code = "VALIDATION_ERROR"` with Zod field details (HTTP `400`).
- **Rate limits:** 100 requests / 15 min / IP globally; `POST /api/contact` is limited to `CONTACT_RATE_LIMIT` (default 5) / hour / IP.

### Authentication — public

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account and e-mail a verification code |
| POST | `/api/auth/login` | Sign in, returns a JWT |
| POST | `/api/auth/forgot-password` | E-mail a password-reset code |
| POST | `/api/auth/reset-password` | Set a new password using the reset code |

### Authentication — protected

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/verify-email` | Verify the e-mail with the received code |
| POST | `/api/auth/resend-verification` | Resend the verification code |
| GET | `/api/auth/me` | Current user profile |
| PATCH | `/api/auth/me` | Update profile fields |
| PATCH | `/api/auth/me/avatar` | Upload avatar (multipart field `avatar`) |

### Social login (OAuth)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/auth/google` · `/api/auth/google/callback` | Google login |
| GET | `/api/auth/github` · `/api/auth/github/callback` | GitHub login |
| GET | `/api/auth/linkedin` · `/api/auth/linkedin/callback` | LinkedIn login |
| GET | `/api/auth/oauth/failure` | Failure redirect target |

### Projects *(Bearer)*

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/projects` | Create a project |
| GET | `/api/projects` | List the caller's projects |
| GET | `/api/projects/:projectId` | Project details |
| PATCH | `/api/projects/:projectId` | Update a project |
| DELETE | `/api/projects/:projectId` | Delete a project |
| POST | `/api/projects/:projectId/members` | Add a member (by e-mail or ID) |
| DELETE | `/api/projects/:projectId/members` | Remove a member |

### Tasks *(Bearer)*

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/projects/:projectId/tasks` | Create a task (`title`, optional `description`, `assignedUser`, `status`, `priority`, `dueDate`) |
| GET | `/api/projects/:projectId/tasks` | List tasks with filters (`search`, `status`, `priority`, …) |
| GET | `/api/projects/:projectId/tasks/:taskId` | Task details |
| PATCH | `/api/projects/:projectId/tasks/:taskId` | Update fields incl. status, priority, assignee, due date |
| DELETE | `/api/projects/:projectId/tasks/:taskId` | Delete a task |

### Comments *(Bearer)*

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/projects/:projectId/tasks/:taskId/comments` | Add a comment (`content`) |
| GET | `/api/projects/:projectId/tasks/:taskId/comments` | List comments for a task |
| DELETE | `/api/projects/:projectId/tasks/:taskId/comments/:commentId` | Delete your own comment |

### Dashboard & Notifications *(Bearer)*

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/summary` | Aggregated dashboard summary |
| GET | `/api/notifications` | List notifications |
| PATCH | `/api/notifications/:notificationId/read` | Mark one as read |
| PATCH | `/api/notifications/read-all` | Mark all as read |
| PATCH | `/api/notifications/preferences` | Update notification preferences |

### Contact — public

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/contact` | Send `{ name, email, subject, message }` to the site owner's inbox (`Reply-To` = sender). Returns `201`. |
