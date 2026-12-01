# Warehouse Management System (WMS)

A full-stack **5×5 Warehouse Floor & Shuttle Control** application built with **Django REST Framework** (`wms-api`) and **React + TypeScript + Tailwind CSS v4** (`wms-ui`).

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (wms-ui · React + Vite)"]
        UI["AppShell & Pages\n(Map, Dashboard, Pallets, Shuttle)"]
        RQ["TanStack Query\n(3s polling · tab-visibility aware)"]
        Auth["AuthContext\n(Session & Role Gate)"]
    end

    subgraph API["Backend (wms-api · Django REST Framework)"]
        Views["REST Views & Serializers"]
        Perms["RBAC Permissions\n(ADMIN / AUDITOR / TECHNICIAN)"]
        Svc["Transactional Services\n(load / unload / shuttle)"]
        DB[("SQLite / PostgreSQL\nLocations, Pallets, Movements")]
    end

    UI --> RQ --> Views
    UI --> Auth --> Views
    Views --> Perms --> Svc --> DB
```

---

## UI Preview

### 5×5 Warehouse Floor Map
![Warehouse Map](docs/screenshots/warehouse-map.png)

### Shuttle Telemetry
![Shuttle Status](docs/screenshots/shuttle.png)

---

## Key Features

- **Interactive 5×5 Warehouse Floor Map**:
  - 24 storage bays + 1 transfer point (`T1`), real-time occupancy status, search by pallet number/barcode/item, and filter (`ALL`, `FREE`, `OCCUPIED`).
  - Keyboard-accessible grid navigation and slide-over `LocationDrawer` for inspecting or acting on any bay.
- **Pallet Lifecycle Management**:
  - Load pallets into free storage locations and unload occupied locations with confirmation dialogs.
  - Full inventory table (`PalletsPage`) and immutable movement audit log (`MovementsPage`).
- **Shuttle Control**:
  - Track and control warehouse shuttle state and target coordinates (`ShuttlePage`).
- **Live & 7-Day UTC Occupancy Dashboard**:
  - Real-time KPI tiles (Occupied, Free, Capacity, Utilisation %) and a 7-day stacked bar chart (`Recharts`).
- **Role-Based Access Control (RBAC)**:
  - `ADMIN`: Full access including user management (`UsersPage`).
  - `TECHNICIAN`: Operational access (load/unload pallets, shuttle control, view map/dashboard).
  - `AUDITOR`: Read-only access to map, dashboard, pallets, and movement logs.

---

## Production-Grade System Design & Challenges Overcome

1. **Race Conditions & Concurrent Pallet Operations**
   - *Challenge*: Two technicians attempting to load a pallet into the same free bay simultaneously.
   - *Solution*: All load/unload/shuttle mutations execute inside atomic database transactions (`transaction.atomic()`), validating bay availability and shuttle state at commit time to prevent double-allocation.
2. **Stale Client State Across Sessions**
   - *Challenge*: A technician viewing an occupied bay in `LocationDrawer` while another session unloads it.
   - *Solution*: `WarehouseMapPage` polls every 3 seconds when the browser tab is visible (`refetchIntervalInBackground: false`) and detects state transitions on the currently open bay, surfacing an inline notice instead of failing silently.
3. **Strict Backend Authorization**
   - *Challenge*: Frontend route guards alone (`RoleGate`) can be bypassed by direct API calls.
   - *Solution*: Every endpoint enforces server-side DRF permission classes (`wms-api/warehouse/permissions.py`) matching the user's role.
4. **Resilient Error Handling**
   - *Challenge*: Raw HTTP/stack-trace errors leaking to operators.
   - *Solution*: `wms-ui/src/lib/errorMessages.ts` maps API status codes (e.g., `401`, `403`, `409`, `429`) to clear, actionable operator messages.

---

## Quickstart (Clone & Run)

### 1. Clone the repository
```bash
git clone https://github.com/Apurv-15/Warehouse_management_IITB_Design_round.git
cd Warehouse_management_IITB_Design_round
```

### 2. Backend Setup (`wms-api`)
```bash
cd wms-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
cd ..
```

### 3. Frontend Setup (`wms-ui`)
```bash
cd wms-ui
npm install
cd ..
```

### 4. Start Both Services
Use the included [start.sh](file:///Users/apurv/Documents/Apurv/Apurv%20Codes/IIT_Design_round/start.sh) script from the repository root:
```bash
./start.sh
```
- **API**: `http://127.0.0.1:8000`
- **UI**: `http://127.0.0.1:5173`

### Demo Accounts
| Username | Role | Access |
| :--- | :--- | :--- |
| `demo_admin` | `ADMIN` | Full access + User Management |
| `demo_technician` | `TECHNICIAN` | Load/Unload Pallets + Shuttle |
| `demo_auditor` | `AUDITOR` | Read-only Map, Dashboard & Logs |

---

## Running Tests

- **Backend (`wms-api`)**:
  ```bash
  cd wms-api && python manage.py test
  ```
- **Frontend Build & E2E (`wms-ui`)**:
  ```bash
  cd wms-ui && npm run build
  cd wms-ui && npm test
  ```
