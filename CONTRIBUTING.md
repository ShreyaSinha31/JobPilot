# Contributing to JobPilot

Thank you for your interest in contributing to JobPilot!

## Getting Started
1. Fork the repository and create a feature branch from `main`.
2. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env.local`.
3. Install dependencies in both `backend/` and `frontend/`.
4. Run Prisma migrations against a local PostgreSQL instance:
   ```bash
   cd backend
   npx prisma migrate dev --config prisma7.config.ts
   ```

## Quality Checks
Before opening a pull request, ensure:
- `cd backend && npm run build && npm test` passes.
- `cd frontend && npx tsc --noEmit && npm run lint && npm run build` passes.
- No `.env` files, API keys, private resumes, or credentials are staged.
- Database changes include non-destructive Prisma migrations.
- New API endpoints verify `req.user.id` ownership on every query.

## Design Guidelines
Follow the official JobPilot palette (`#F7F8FA`, `#FFFFFF`, `#172B4D`, `#526174`, `#8793A3`, `#3F6F68`, `#E8EFED`, `#DCE3EB`) and keep UI understated, accessible, and responsive.
