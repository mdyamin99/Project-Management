# ProjectFlow — Frontend

React single-page application for **ProjectFlow**, a project & task management platform. It provides the complete user interface — landing pages, authentication flows, dashboards, project and task management, notifications, and settings — and talks to the ProjectFlow backend REST API.

> **Backend repository:** [mdyamin99/projectflow-backend](https://github.com/mdyamin99/projectflow-backend) — the API, database, and environment variables live there.

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Database Setup & Migrations](#database-setup--migrations)
- [Running the Frontend](#running-the-frontend)
- [Running Tests](#running-tests)
- [Running Linting](#running-linting)
- [Running Pre-commit Hooks](#running-pre-commit-hooks)
- [Observability & Error Tracking](#observability--error-tracking)
- [API Documentation](#api-documentation)

## Project Overview

The frontend is a Vite + React 19 application written in TypeScript and styled with Tailwind CSS 4. Routing is handled by React Router 7, authentication state lives in a React context, and every API call goes through a single typed `fetch` wrapper (`src/services/api.ts`).

The app is developed against the local backend (`http://localhost:5000/api`) and can be built into a static bundle for deployment (Vercel, Netlify, or any static host).

## Features

- **Public pages** — landing page, about page, and a contact form that submits to the real backend endpoint
- **Authentication** — login, registration, e-mail verification, forgot/reset password, and social login callbacks (Google / GitHub / LinkedIn via the backend OAuth flow)
- **Dashboard** — project and task overview for the signed-in user
- **Projects** — create, view, edit, delete projects and manage members on the project details page
- **Tasks** — full CRUD inside a project, search and status/priority filters, and a **task detail popup** for editing title, description, assignee, status, priority, and due date
- **Notifications** — bell in the navbar with unread indicator and mark-as-read actions
- **Profile** — view/update profile information and upload an avatar
- **Settings** — appearance (dark mode) and notification preferences
- **UX** — protected routes that bounce guests to login, toast notifications (`react-hot-toast`), responsive dark-themed UI, 404 page

## Architecture

```
main.tsx
   └── <AuthContexts>            auth state: user, token, login/register/logout
        └── <App>                 React Router route definitions
             ├── pages/           one file per screen (route-level UI)
             ├── components/      shared UI (site navbar/footer,
             │                    ProtectedRoute, NotificationBell)
             └── services/api.ts  typed fetch wrapper for the backend
```

- **`src/services/api.ts`** — single API helper: prefixes `VITE_API_URL`, attaches `Authorization: Bearer <token>`, sets JSON headers, parses the response envelope, and throws `Error(message)` on non-2xx responses (pages catch this and surface it with toasts).
- **`src/contexts/AuthContexts.tsx`** — provides authentication state and actions to the whole tree; `ProtectedRoute` redirects unauthenticated users to `/login`.
- **`src/pages/`** — route components; tests live next to them in `src/pages/__tests__/`.
- **State** — server state is fetched per page; there is no global data-fetching library — plain `useEffect` + the API wrapper.

## Technology Stack

| Concern | Technology |
|---|---|
| UI framework | React 19 |
| Build tool | Vite 8 |
| Language | TypeScript ~6 |
| Routing | React Router 7 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) |
| Icons | lucide-react |
| Notifications (UI) | react-hot-toast |
| Tests | Vitest 5 + Testing Library + jsdom |
| Linting | ESLint 10 (`typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) |
| Git hooks | Husky + lint-staged |

## Repository Structure

```
projectflow-frontend/
├── src/
│   ├── main.tsx               App entry point
│   ├── App.tsx                Route definitions & layout
│   ├── index.css / App.css    Global styles (Tailwind)
│   ├── pages/                 Screens: Home, About, Contact, Login, Register,
│   │                          VerifyEmail, ForgotPassword, OAuthCallback,
│   │                          Dashboard, Projects, ProjectDetails, Tasks,
│   │                          Profile, Settings, NotFound
│   │   └── __tests__/         Page-level tests (Vitest + Testing Library)
│   ├── components/            NotificationBell, auth/ProtectedRoute,
│   │   │                      site/SiteNavbar, site/SiteFooter
│   │   └── __tests__/         Component tests
│   ├── contexts/              AuthContexts (authentication provider)
│   ├── services/              api.ts — typed fetch wrapper
│   ├── test/                  Test setup
│   ├── types/                 Shared TypeScript declarations
│   └── assets/                Static assets
├── .env.example               Frontend environment template
├── vite.config.ts             Vite + Vitest configuration
├── tsconfig.app.json          TypeScript configuration
└── package.json               Scripts, lint-staged config, husky prepare
```

## Local Development Setup

### Prerequisites

- **Node.js 20+** (latest LTS recommended) and **npm**
- The **backend running locally** — clone and start it first:
  [projectflow-backend](https://github.com/mdyamin99/projectflow-backend)

### Steps

```bash
git clone https://github.com/mdyamin99/projectflow-frontend.git
cd projectflow-frontend
npm install          # the "prepare" script auto-installs Husky hooks
cp .env.example .env # optional — the default API URL already fits local dev
npm run dev          # starts http://localhost:5173
```

Open **http://localhost:5173** — it expects the API on `http://localhost:5000/api`.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Optional | Base URL of the backend API. Defaults to `http://localhost:5000/api` when unset. Set it when the API is deployed elsewhere, e.g. `VITE_API_URL=https://api.yourdomain.com/api`. |

Create a `.env` file in the project root and restart `npm run dev` after changing it (Vite only reads env files at startup).

## Database Setup & Migrations

The frontend does **not** connect to a database — all data comes from the backend API. For database setup and the schema/migration policy, see the **[Backend README](https://github.com/mdyamin99/projectflow-backend#database-setup)** (MongoDB + Mongoose, no migration files required).

## Running the Frontend

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR on **http://localhost:5173** |
| `npm run build` | Type-check (`tsc -b`) and produce a production bundle in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only (`tsc -p tsconfig.app.json --noEmit`) |

## Running Tests

| Command | What it does |
|---|---|
| `npm run test:run` | Run the whole suite **once** (CI-friendly) |
| `npm test` | Watch mode — reruns tests on file changes, does not exit |
| `npm run test:coverage` | Coverage report (`@vitest/coverage-v8`) |

- The suite runs in a **jsdom** environment with Vitest + Testing Library and currently covers **108 tests across 16 files**.
- API calls are mocked in page tests — no backend is required to run the tests.

## Running Linting

| Command | What it does |
|---|---|
| `npm run lint` | ESLint across the project (TypeScript + React Hooks rules) |

> There is no Prettier configuration in this repository — formatting consistency is enforced through ESLint rules and the codebase's existing style.

## Running Pre-commit Hooks

Hooks are managed by **Husky** and installed automatically by the `prepare` script on `npm install` (files live in `.husky/` and are committed with the repository).

| Hook | File | What it runs |
|---|---|---|
| Pre-commit | `.husky/pre-commit` | `npm run typecheck` + `npx lint-staged` (ESLint `--fix` on staged `*.{ts,tsx}` files) |
| Pre-push | `.husky/pre-push` | `npm run test:run` — the full test suite must pass before a push |
| Commit message | `.husky/commit-msg` | Enforces [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): message` |

- A failed hook blocks the commit/push — fix the problem and try again.
- Emergency bypass (rarely): `git commit --no-verify` / `git push --no-verify`.

## Observability & Error Tracking

The frontend currently ships **without** client-side observability tooling — no Sentry browser SDK or analytics are wired in. Operational visibility (logging, Sentry, OpenTelemetry) is provided by the backend; see the backend README sections [Observability Setup](https://github.com/mdyamin99/projectflow-backend#observability-setup), [Sentry Setup](https://github.com/mdyamin99/projectflow-backend#sentry-setup), and [OpenTelemetry Setup](https://github.com/mdyamin99/projectflow-backend#opentelemetry-setup).

> If you add `@sentry/react` later, initialize it in `src/main.tsx` with a `VITE_SENTRY_DSN` env variable.

## API Documentation

The frontend consumes the backend REST API documented in the **[Backend README — API Documentation](https://github.com/mdyamin99/projectflow-backend#api-documentation)**.

- **Default base URL:** `http://localhost:5000/api` (override with `VITE_API_URL`)
- All requests go through `src/services/api.ts`, which attaches the bearer token from the auth context and unwraps the `{ success, message, data }` response envelope.
