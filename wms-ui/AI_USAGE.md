# AI Usage Summary

## Tools Used
- **Antigravity AI coding assistant** for architecture planning, backend/frontend implementation, Playwright test authoring, and documentation.

## Tasks Supported
- Implementing `wms-api` (Django REST Framework models, atomic service layer, JWT auth, role permissions, `seed_demo`, and unit tests).
- Implementing `wms-ui` (React 18 + TypeScript strict mode, Tailwind CSS, Radix UI dialogs/toasts, Recharts dashboard, TanStack Query ETag polling, and responsive mobile/desktop shell).
- Authoring the Playwright E2E test suite (`tests/e2e.spec.ts`).

## Verification & Checks Performed
- **Backend (`wms-api`):** Ran `python manage.py test` — 5/5 tests passed (idempotent `seed_demo`, load/unload + ETag `304`, validation/`409` conflicts, transaction rollback atomicity, and role permission matrix).
- **Frontend Build (`wms-ui`):** Ran `npm run build` (`tsc -b && vite build`) — 0 TypeScript or build errors.
- **Playwright E2E (`wms-ui`):** Ran `npm test` (Chromium) against live local API and UI servers — 7/7 tests passed (load/unload, duplicate pallet validation, auditor read-only + 403 check, 7-day dashboard chart, cross-session sync <5s, mobile 375×812 viewport, unauthenticated redirect).
