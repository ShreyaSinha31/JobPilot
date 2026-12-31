# JobPilot

> **Your entire job search. One intelligent workspace.**

JobPilot is a full-stack, security-hardened AI Job Application Management SaaS built for students, graduates, software engineers, and active job seekers who want a calm, structured CRM for their entire hiring pipeline.

---

## Problem

Job seekers apply across LinkedIn, Naukri, Indeed, Wellfound, referrals, and company career portals—leading to scattered spreadsheets, missed recruiter follow-ups, lost resume versions, and zero visibility into conversion rates.

## Solution

JobPilot centralizes the entire job search into one clean workspace:

- **Application CRM** — Full CRUD, search, filters, sorting, pagination, Table & drag-and-drop Kanban views, and full status change history.
- **Real-Data Dashboard** — Live KPIs, monthly activity chart, pipeline breakdown, upcoming interviews, pending follow-ups, and an honest onboarding flow.
- **Interview Management** — Track multiple interview rounds per role with notes, questions asked, feedback, and outcomes.
- **Private Resume Workspace** — Upload PDF resumes with `%PDF-` magic-byte validation, 5 MB limit, version tracking, ownership-verified preview/download, and pluggable cloud storage architecture.
- **Calendar & In-App Reminders** — Unified monthly calendar of interviews, follow-ups, and applied dates plus an in-app notification center (explicitly distinguishing in-app alerts from email delivery).
- **Analytics** — Real conversion funnels (response rate, interview rate, offer rate), 12-month trends, sources, work modes, top roles, and documented formulas.
- **Optional AI Career Assistant** — Backend-only configurable LLM proxy (`gemini`, `openai`, or `openai_compatible`) with rate limiting and zero fake fallback responses when unconfigured.
- **Settings & Account Security** — Profile editing, password updates, notification preferences, weekly goals, and password-confirmed account deletion.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, React Hook Form, Zod, Recharts, `lucide-react` |
| **Backend** | Node.js, Express 5, TypeScript (`ESM`), Zod, Helmet, CORS, `express-rate-limit`, Multer, `bcryptjs`, `jsonwebtoken`, `cookie-parser` |
| **Database** | PostgreSQL + Prisma 7.10.1 (`@prisma/adapter-pg`) |
| **Testing & CI** | Node built-in test runner (`node:test` + `tsx`), GitHub Actions CI |

---

## Architecture

```text
Browser (Next.js App Router)
    │  HTTPS / JSON + HttpOnly JWT Cookie (jp_session) + X-CSRF-Token
    ▼
Express 5 REST API (port 5001)
    ├── Security: Helmet, strict CORS allowlist, double-submit CSRF, rate limiting
    ├── Auth: JWT verification middleware (strict req.user.id ownership scoping)
    ├── Validation: Zod request schemas
    ├── Services: Private Storage Adapter, Analytics Engine, Notifications, AI Proxy
    └── Prisma 7 ORM (@prisma/adapter-pg)
            │
            ▼
       PostgreSQL (jobpilot_db)
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/API.md](docs/API.md) for full details.

---

## Folder Structure

```text
JobPilot/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── config/          # env, prisma
│   │   ├── controllers/     # auth, applications, interviews, resumes, reminders, notifications, ai, settings
│   │   ├── middleware/      # auth, csrf, rateLimit, errorHandler
│   │   ├── routes/
│   │   ├── services/        # storageService, analyticsService, aiService, notificationService
│   │   ├── validators/      # Zod schemas
│   │   ├── utils/           # jwt, cookies, errors
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/api.test.ts
│   ├── prisma7.config.ts
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/, signup/
│   │   │   └── (workspace)/ # dashboard, applications, calendar, resumes, interview-prep, analytics, settings
│   │   ├── components/      # auth, layout, applications, ui
│   │   ├── context/         # AuthContext
│   │   ├── lib/             # api client, constants, formatters
│   │   └── types/
│   └── .env.example
├── docs/                    # PROJECT_STATUS, ARCHITECTURE, API, DEVELOPMENT_LOG, ROADMAP
├── .github/workflows/ci.yml
└── README.md
```

---

## Database Design

Prisma 7 schema models in [backend/prisma/schema.prisma](backend/prisma/schema.prisma):

- `User` — account credentials (bcrypt cost 12) and timestamps
- `UserPreferences` — 1:1 notification, goal, and role preferences
- `JobApplication` — core CRM entity with status, source, work mode, recruiter info, resume FK
- `ApplicationStatusHistory` — immutable audit trail of every status transition
- `Resume` — private PDF metadata, version group, default flag, storage key
- `Interview` — multi-round interviews linked to applications with notes/questions/feedback/outcome
- `Reminder` — follow-ups, prep tasks, and deadlines
- `Notification` — real in-app notifications synced from due reminders and upcoming interviews

---

## Local Setup

### Prerequisites
- Node.js 20+ (developed with Node 24)
- PostgreSQL running locally with a database named `jobpilot_db`

### 1. Backend setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your DATABASE_URL and a strong JWT_SECRET
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run dev
```

### 2. Frontend setup
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Visit `http://localhost:3000`.

### Optional AI Assistant
Leave `AI_PROVIDER` and `AI_API_KEY` blank to run JobPilot without AI (the UI displays an honest configuration message). To enable live AI assistance on the backend:

```env
AI_PROVIDER=gemini          # or openai | openai_compatible
AI_API_KEY=your_api_key
AI_MODEL=gemini-2.5-flash
```

---

## Testing & Verification

```bash
# Backend build & integration tests (requires PostgreSQL)
cd backend
npm run build
npm test

# Frontend type-check, lint, and production build
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

---

## Security Highlights

- Passwords hashed with `bcryptjs` (12 rounds); password hashes are never returned in API responses.
- JWT sessions stored in `HttpOnly`, `SameSite`, environment-aware `Secure` cookies (`jp_session`).
- Constant-time login error handling (dummy bcrypt comparison) prevents email enumeration.
- Double-submit CSRF token (`jp_csrf` + `X-CSRF-Token`) and strict `Origin` allowlist checks on mutating requests.
- Helmet security headers, JSON body limits, and rate limiting on general, auth, and AI endpoints.
- Strict ownership checks (`userId: req.user.id`) on every database query and file download.
- PDF resume uploads validate extension, MIME type, `%PDF-` magic bytes, 5 MB cap, and safe path resolution outside the public web root.

---

## Deployment Architecture (Recommended)

- **Frontend**: Vercel (`NEXT_PUBLIC_API_URL=https://api.yourdomain.com`)
- **Backend**: Render or Railway (set `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true` if cross-domain)
- **Database**: Neon or Supabase PostgreSQL
- **Private Storage**: Implement the `StorageAdapter` interface in `backend/src/services/storageService.ts` for Supabase Storage or S3-compatible buckets before scaling across stateless containers.

> Note: Production cloud deployment and live screenshot capture have not yet been executed in this repository.

---

## Future Roadmap

- Chrome browser extension for one-click job saving
- OAuth Gmail/Outlook integration for recruiter email classification
- Transactional email provider for reminder digests and self-service password reset
- Google / Outlook calendar two-way sync
- S3 / Supabase private storage adapter

---

## License

[MIT](LICENSE)
