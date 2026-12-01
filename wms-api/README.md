# WMS API (Django REST Framework)

Backend API for the 5×5 Warehouse Management System.

## Supported Runtime
- Python 3.12 (tested on 3.12.13)

## Local Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate --noinput
```

## Seeding Demo Data
Set the six `EVAL_*` environment variables (see `.env.example`), then run:
```bash
python manage.py seed_demo
```
`seed_demo` is idempotent: it upserts the three demo accounts (`demo_admin`, `demo_auditor`, `demo_technician`), all 25 locations (`A1`–`E5`), and shuttle `SH-01`, and seeds sample pallets only when no pallets exist.

## Running Locally
```bash
python manage.py runserver 127.0.0.1:8000 --noreload
```

## Running Tests
```bash
python manage.py test
```

## Local vs. Hosted Differences
- **Database:** Local evaluation uses SQLite (`SQLITE_PATH`); hosted production uses PostgreSQL (`DATABASE_URL`).
- **Concurrency:** SQLite ignores `select_for_update()` and relies on single-writer locking; PostgreSQL enforces row-level locks across Gunicorn workers.
