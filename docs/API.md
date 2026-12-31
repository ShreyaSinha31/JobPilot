# JobPilot REST API Reference

Base URL (local): `http://localhost:5001`

All endpoints under `/api` (except `/api/auth/csrf`, `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`) require a valid `HttpOnly` JWT session cookie (`jp_session`). All mutating requests with an active session require the matching `X-CSRF-Token` header (`jp_csrf` double-submit cookie) and an allowed `Origin`.

## Health
- `GET /` — API metadata
- `GET /health` — Health check (`{ success, status, timestamp }`)

## Authentication (`/api/auth`)
- `GET /api/auth/csrf` — Retrieve/issue CSRF token
- `POST /api/auth/signup` — Register account (`{ name, email, password }`)
- `POST /api/auth/login` — Sign in, sets `jp_session` HttpOnly cookie & returns `csrfToken`
- `POST /api/auth/logout` — Clear session and CSRF cookies
- `GET /api/auth/me` — Current authenticated user profile (protected)

## Overview & Analytics (`/api`)
- `GET /api/dashboard` — KPIs, status breakdown, 6-month activity, recent apps, upcoming interviews & reminders
- `GET /api/analytics` — Full 12-month trends, conversion funnel, source/role/work-mode breakdowns & methodology

## Applications (`/api/applications`)
- `GET /api/applications` — Paginated list with `?search=&status=&source=&company=&workMode=&dateFrom=&dateTo=&sortBy=&sortOrder=&page=&limit=`
- `POST /api/applications` — Create application (writes initial `ApplicationStatusHistory`)
- `GET /api/applications/:id` — Detailed record with history, interviews, reminders, resume metadata
- `PATCH /api/applications/:id` — Update application fields (logs status change if status changed)
- `PATCH /api/applications/:id/status` — Update status and append `ApplicationStatusHistory`
- `DELETE /api/applications/:id` — Delete owned application

## Interviews (`/api/interviews`)
- `GET /api/interviews?scope=upcoming|past|all&applicationId=` — List user's interviews
- `POST /api/interviews` — Schedule interview round (auto-advances early-stage application status)
- `PATCH /api/interviews/:id` — Update notes, questions asked, feedback, outcome, or time
- `DELETE /api/interviews/:id` — Delete interview

## Resumes (`/api/resumes`)
- `GET /api/resumes` — List owned resumes with version metadata and linked application counts
- `POST /api/resumes` — Multipart PDF upload (`file`, optional `name`, `isDefault`, `versionGroupId`). Validates MIME, extension, `%PDF-` magic bytes, and 5 MB limit.
- `PATCH /api/resumes/:id` — Rename or set as default
- `GET /api/resumes/:id/download?preview=true` — Stream owned PDF from private storage
- `DELETE /api/resumes/:id` — Delete DB record and private file

## Reminders & Calendar (`/api/reminders`)
- `GET /api/reminders/calendar` — Unified feed of interviews, reminders, and applied dates
- `GET /api/reminders?includeCompleted=true|false`
- `POST /api/reminders` — Create in-app reminder
- `PATCH /api/reminders/:id` — Edit or toggle completion
- `DELETE /api/reminders/:id` — Delete reminder

## Notifications (`/api/notifications`)
- `GET /api/notifications` — Sync due in-app alerts and list latest 30 + unread count
- `POST /api/notifications/read-all` — Mark all read
- `PATCH /api/notifications/:id/read` — Mark single read
- `DELETE /api/notifications/:id` — Delete notification

## AI Career Assistant (`/api/ai`)
- `GET /api/ai/status` — Reports whether a backend LLM provider/key is configured
- `POST /api/ai/assist` — Rate-limited backend LLM proxy for: `resume_analysis`, `jd_analysis`, `resume_match`, `skill_gap`, `resume_suggestions`, `interview_questions`, `interview_prep`, `follow_up_message`. Returns `503 AI_NOT_CONFIGURED` honestly when unconfigured.

## Settings (`/api/settings`)
- `GET /api/settings` — Fetch profile, preferences, and email delivery configuration flag
- `PATCH /api/settings/profile` — Update user display name
- `POST /api/settings/password` — Change password (requires current password)
- `PATCH /api/settings/preferences` — Update goals, follow-up interval, notification preferences
- `DELETE /api/settings/account` — Permanently delete account & private files (requires password confirmation)
