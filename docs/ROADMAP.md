# JobPilot — Product Roadmap

## MVP / V1 (Completed)
- [x] Project setup (Next.js 16 + Express 5 + PostgreSQL + Prisma 7)
- [x] User signup with bcrypt hashing and duplicate email protection
- [x] Phase 1: Complete auth (login, logout, session persistence, protected routes, CSRF, rate limiting, security headers) & official teal/slate design system
- [x] Phase 2: Extended relational Prisma schema & non-destructive migration (`20261231094952_add_jobpilot_models`)
- [x] Phase 3: Authenticated workspace shell & real-data Dashboard
- [x] Phase 4: Job Applications CRM (full CRUD, filters, search, sorting, pagination, Table + Kanban, status history)
- [x] Phase 5: Interview management (multi-round), private PDF Resume management (versioning), Calendar & Reminders, In-app Notifications
- [x] Phase 6: Real-data Analytics charts, optional backend AI Career Assistant (configurable LLM), User Settings & Profile
- [x] Phase 7: Automated tests, CI workflow, comprehensive GitHub documentation & `.env.example` files

## Deferred / Future Integrations (Post-V1)
- **Chrome Browser Extension**: Save job postings directly from LinkedIn, Indeed, Wellfound, and company career sites using an authenticated API token.
- **Gmail / Outlook Integration**: OAuth-based read-only scanning to classify recruiter replies and interview invites (no unauthorized scraping).
- **Email / Push Reminder Delivery**: Transactional email provider (e.g. Resend / Postmark) for reminder digests (V1 supports in-app reminders and explicitly distinguishes them from delivered emails).
- **Google Calendar / Outlook Calendar Sync**: Two-way calendar sync for scheduled interviews.
- **Cloud Object Storage (S3 / Supabase Storage)**: Production adapter alongside the private local storage implementation.
- **Password Reset via Email**: Tokenized reset flow once transactional email is configured.
- **Team / Career Coach Sharing**: Read-only share links for mentors or university career centers.
- **Subscription Billing**: Stripe integration for tiered AI & storage quotas.
