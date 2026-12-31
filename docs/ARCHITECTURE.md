# JobPilot — System Architecture

## Overview
JobPilot is a full-stack AI-powered Job Application Management SaaS built with a modular two-package layout:

- **Frontend (`frontend/`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, React Hook Form, Zod, `lucide-react`.
- **Backend (`backend/`)**: Node.js, Express 5, TypeScript (`NodeNext` ESM), Prisma 7.10.1 with `@prisma/adapter-pg`, PostgreSQL.

## Planned High-Level Architecture

```
Browser (Next.js App Router)
    │
    │  HTTPS / JSON + HttpOnly Session Cookie + X-CSRF-Token header
    ▼
Express 5 REST API (port 5001)
    ├── Security Layer (Helmet, strict CORS, rate limiting, CSRF check)
    ├── Auth Middleware (JWT verification from HttpOnly cookie)
    ├── Validation Layer (Zod schemas)
    ├── Controllers / Route Handlers
    ├── Services (Storage, AI Provider, Analytics, Notifications)
    └── Prisma 7 ORM (@prisma/adapter-pg)
            │
            ▼
       PostgreSQL (jobpilot_db)
```

## Authentication & Security Architecture
- **Session token**: Signed JWT stored in an `HttpOnly`, `SameSite=Lax` (or configurable `None` + `Secure` for cross-origin prod) cookie named `jp_session`.
- **CSRF protection**: Double-submit cookie pattern (`jp_csrf` readable cookie echoed in `X-CSRF-Token` header) plus Origin validation for all state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Password hashing**: `bcryptjs` with cost factor 12.
- **No user enumeration on login**: Constant-time comparison against a dummy bcrypt hash when an email is not found, always returning a generic `"Invalid email or password"` error.
- **User data isolation**: Every resource query filters explicitly by `userId: req.user.id` derived strictly from the verified JWT session.
- **Resume file storage**: Private storage directory outside web root by default (never served as static files), with strict MIME + `%PDF-` magic-byte checks, 5 MB limit, randomized server filenames, and authenticated ownership verification on download/preview. Pluggable storage adapter interface allows switching to S3-compatible / Supabase Storage in production.
- **AI assistant**: Optional, backend-only LLM integration configured via environment variables (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`). No static/fake fallback responses; honest configuration notice when unset.

## Design System
- Main background: `#F7F8FA`
- Card background: `#FFFFFF`
- Primary text: `#172B4D`
- Secondary text: `#526174`
- Muted text: `#8793A3`
- Primary accent: `#3F6F68` (hover `#315A54`, soft `#E8EFED`)
- Borders: `#DCE3EB`
- Typography: Geist Sans / Inter
- Spacing: 8px grid, 8–12px border radius, subtle borders and restrained shadows.

## Backend Folder Structure (Target)
```
backend/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── storage/resumes/        # Private local resume storage (gitignored)
├── src/
│   ├── config/             # env, prisma
│   ├── controllers/        # HTTP request handlers
│   ├── middleware/         # auth, csrf, rateLimit, errorHandler, upload
│   ├── routes/             # Express routers
│   ├── services/           # storage, ai, analytics, notifications
│   ├── validators/         # Zod schemas
│   ├── utils/              # jwt, cookies, asyncHandler, errors
│   ├── types/              # shared types & Express augmentation
│   ├── app.ts              # Express app factory (testable without listen)
│   └── server.ts           # Entry point
└── tests/                  # Automated API tests
```

## Frontend Folder Structure (Target)
```
frontend/src/
├── app/
│   ├── (auth)/             # login, signup (kept at /login, /signup)
│   ├── (workspace)/        # Protected shell: dashboard, applications, calendar,
│   │                       # resumes, interview-prep, analytics, settings
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── auth/
│   ├── layout/             # AppShell, Sidebar, Topbar, NotificationBell
│   ├── dashboard/
│   ├── applications/
│   ├── interviews/
│   ├── resumes/
│   ├── calendar/
│   ├── analytics/
│   ├── ai/
│   ├── settings/
│   └── ui/                 # Reusable Button, Input, Modal, Badge, Select, EmptyState
├── context/                # AuthContext
├── lib/                    # api client, constants, statusMeta, formatters, validations
└── types/                  # TypeScript API & domain types
```
