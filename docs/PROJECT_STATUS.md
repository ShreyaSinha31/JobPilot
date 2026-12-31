# JobPilot — Project Status

> Last updated: 2026-12-31

## Current Phase
- **All Core MVP Phases Implemented (Phases 1–7)** — verified via backend/frontend builds, ESLint, and automated API integration tests.

## Completed Features
1. **Authentication & Security (Phase 1)**
   - `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/csrf`
   - JWT in `HttpOnly` cookie (`jp_session`), double-submit CSRF protection (`jp_csrf` + `X-CSRF-Token`), strict `Origin` CORS allowlist, Helmet headers, rate limiting (general/auth/AI), Zod validation, constant-time login failure (no email enumeration).
   - Redesigned `AuthLayout`, `LoginForm`, `SignupForm` in the official JobPilot teal/slate design system.
   - `AuthContext` + `ProtectedRoute` guard.
2. **Database Schema & Migrations (Phase 2)**
   - Extended Prisma 7 schema (`User`, `UserPreferences`, `Resume`, `JobApplication`, `ApplicationStatusHistory`, `Interview`, `Reminder`, `Notification`) with enums, indexes, and safe cascade/SetNull policies.
   - Applied additive migration `20261231094952_add_jobpilot_models` preserving all existing `User` rows.
3. **App Shell & Dashboard (Phase 3)**
   - Responsive white sidebar shell (`AppShell`), mobile drawer, `NotificationBell` (real synced in-app alerts).
   - Real-data `/dashboard` KPIs, Recharts monthly activity bar chart, pipeline breakdown bars, recent applications, upcoming interviews, pending reminders, Quick Add modal, onboarding card for new accounts.
4. **Job Applications CRM (Phase 4)**
   - Full CRUD + status history API (`/api/applications`) with pagination, search, filters (status, source, company, date), sorting, strict user ownership isolation.
   - `/applications` Table & drag-and-drop Kanban views persisting status transitions to PostgreSQL.
   - `/applications/[id]` detail page with metadata, interview rounds, reminders, notes, JD, and status timeline.
5. **Interviews, Resumes, Calendar & Reminders (Phase 5)**
   - Multi-round `/interview-prep` management (upcoming/past/all, notes, questions asked, feedback, outcome).
   - `/resumes` private PDF storage (extension + MIME + `%PDF-` magic-byte check, 5 MB cap, randomized key outside web root, versioning, default flag, authenticated preview/download, safe delete).
   - `/calendar` unified monthly grid + reminders CRUD + explicit in-app vs email delivery notice.
6. **Analytics, AI Assistant & Settings (Phase 6)**
   - `/analytics` real-data Recharts suite (monthly apps vs interviews, status bar chart, source donut chart, work mode, top roles, documented metric formulas).
   - Optional backend AI Career Assistant (`/api/ai/status`, `/api/ai/assist`) supporting `gemini`, `openai`, `openai_compatible` with honest `503 AI_NOT_CONFIGURED` notice when unset and zero fake responses.
   - `/settings` profile edit, password change, preferences, honest email delivery flag, password-confirmed account deletion.
7. **Testing & GitHub Prep (Phase 7)**
   - `backend/tests/api.test.ts` (Node built-in `node:test` integration tests covering auth, CSRF, CRUD, user isolation, analytics, PDF magic-byte rejection, AI unconfigured honesty).
   - Root `README.md`, `CONTRIBUTING.md`, `LICENSE`, `.gitignore`, `.env.example` files, `docs/API.md`, `.github/workflows/ci.yml`.

## Deferred / Needs User Configuration
- External AI provider key (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` in `backend/.env`).
- Cloud object storage adapter (S3 / Supabase Storage) for stateless multi-instance production hosting.
- Transactional email provider for email reminders & self-service password reset.
- Git repository consolidation (`frontend/` still contains a nested `.git/` directory from Next.js init; root is not yet initialized) and manual GitHub push.
- Public cloud deployment (Vercel + Render/Railway + Neon/Supabase) and live screenshots.

## Current Database Schema
Models: `User`, `UserPreferences`, `Resume`, `JobApplication`, `ApplicationStatusHistory`, `Interview`, `Reminder`, `Notification`.
Migrations applied:
- `20261220094008_init`
- `20261231094952_add_jobpilot_models`

## Commands to Run
```bash
# Backend
cd backend && npm run dev    # http://localhost:5001
cd backend && npm test       # Run API integration tests

# Frontend
cd frontend && npm run dev   # http://localhost:3000
cd frontend && npm run build # Production build
```
