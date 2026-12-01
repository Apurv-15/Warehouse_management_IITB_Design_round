# System Architecture (`wms-api` + `wms-ui`)

## 1. High-Level Architecture
```mermaid
flowchart LR
  UI["wms-ui (React + TypeScript SPA)"] -->|"HTTPS + Bearer JWT<br/>3s ETag Polling"| API["wms-api (Django REST Framework)"]
  API -->|"views → services → ORM"| DB[("PostgreSQL (Hosted)<br/>SQLite (Local)")]
```

- **Stateless API:** All state lives in the relational database. Any Gunicorn worker can serve any request.
- **Service Layer (`wms-api/warehouse/services.py`):** Business rules and `@transaction.atomic` blocks live in `load_pallet` and `unload_pallet`, not in views or the frontend.

## 2. Warehouse Invariants
1. 25 locations (`A1`–`E5`), unique by `(col, row)`. `A1` is the transient transfer point; 24 locations are storage.
2. `A1` never holds stock at rest.
3. Each storage location holds at most one pallet (`OneToOneField`).
4. `pallet_number` and `barcode` are unique among stored pallets.
5. Every load/unload writes an append-only `StockMovement` row and increments `WarehouseState.revision` in the same transaction.
6. Users are deactivated (`is_active=False`), never hard-deleted, preserving audit history.

## 3. Concurrency & Database Differences
- `load_pallet` and `unload_pallet` acquire `Location.objects.select_for_update()` inside `@transaction.atomic`.
- **PostgreSQL (Hosted):** Enforces row-level locks across multiple Gunicorn workers; concurrent requests targeting the same slot serialize cleanly, with the loser receiving `409 Conflict`.
- **SQLite (Local):** Ignores `select_for_update()` and relies on single-writer database locking.

## 4. Occupancy History
- `occupied_count` = storage locations holding a pallet at end of day (UTC); `free_count = 24 - occupied_count` (`A1` excluded).
- Days 1–6 ago are deterministically seeded in `DailyOccupancy` and marked `sample: true`.
- Today is computed live from current `Pallet` rows and marked `sample: false`.
