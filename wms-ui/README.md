# Warehouse Management System (WMS)

A full-stack 5×5 Warehouse Management System with a **React + TypeScript** frontend (`wms-ui`) and a **Django REST Framework** API (`wms-api`).

## Repositories & Hosted Services
- **UI Repository:** `wms-ui`
- **API Repository:** `wms-api` (see [wms-api/README.md](../wms-api/README.md) for backend setup)
- **Hosted UI / API:** *(Add hosted URLs after deployment)*

## Supported Runtimes
- **Node.js:** v24+ (tested on v24.18.0)
- **Python:** 3.12+ (tested on 3.12.13)

## Local Setup & Start
1. Start the backend API (see `wms-api/README.md` for `migrate` and `seed_demo`).
2. Install UI dependencies and start the dev server:
   ```bash
   npm install
   cp .env.example .env
   HOST=127.0.0.1 PORT=5173 npm start
   ```

## Environment Variables
- `VITE_API_BASE_URL` / `API_BASE_URL` / `REACT_APP_API_BASE_URL`: Base URL of the Django API (default `http://127.0.0.1:8000`).
- `UI_BASE_URL` / `BASE_URL`: Target URL for Playwright tests (default `http://127.0.0.1:5173`).
- `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD`
- `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD`
- `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD`

## Demo Accounts
- **Admin:** `demo_admin`
- **Auditor:** `demo_auditor`
- **Technician:** `demo_technician`

*(Passwords are supplied via `EVAL_*_PASSWORD` environment variables and are never committed to the repository.)*

## Playwright E2E Tests
```bash
PLAYWRIGHT_JSON_OUTPUT_FILE=playwright-report.json npm test
```
Recorded local result: **7 passed (8.4s)** on Chromium (`tests/e2e.spec.ts`), covering load/unload, duplicate pallet validation, auditor read-only + 403 enforcement, auditor 7-day dashboard, cross-session sync (<5s), mobile viewport (375×812), and unauthenticated redirect.

## Documentation
- [DESIGN.md](./DESIGN.md) — Architecture, data relationships, workflows, permissions, and historical chart design.
- [AI_USAGE.md](./AI_USAGE.md) — AI tools used, verification steps, and concrete checks.

## Known Limitations
- Hosted free-tier APIs may experience cold starts after inactivity.
- Daily occupancy history for days 1–6 ago is seeded deterministically as sample data; today's bar is computed live.
