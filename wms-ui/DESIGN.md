# Design & Engineering Decisions (`wms-ui`)

## 1. Overview
`wms-ui` is a React 18 + TypeScript (strict mode) frontend for a 5×5 Warehouse Management System, styled with Tailwind CSS, Radix UI primitives (`@radix-ui/react-dialog`, `@radix-ui/react-toast`), `lucide-react`, and `recharts`.

## 2. TypeScript Architecture & Type Safety
- **Strict Mode (`tsconfig.json`):** `strict: true`, `noEmit: true`, `isolatedModules: true`.
- **Typed API Layer (`src/api/client.ts`):**
  - Explicit interfaces for `Role` (`"ADMIN" | "AUDITOR" | "TECHNICIAN"`), `User`, `Pallet`, `WarehouseLocation`, `WarehouseResponse`, `Shuttle`, `DailyHistoryPoint`, `Movement`, `DashboardResponse`, and `PaginatedResponse<T>`.
  - `ApiError` class carrying `status`, `code`, and `fieldErrors: Record<string, string[]>`.
  - Centralized `apiFetch<T>` with automatic 401 refresh-token retry and redirect to `/login?next=...`.
- **Centralized Role & Navigation Config (`src/lib/navConfig.ts`):**
  - Single `NAV_ITEMS` array with `roles: Role[]` drives desktop sidebar, tablet icon rail, mobile bottom tab bar, and the mobile "More" sheet.
- **Error Mapping (`src/lib/errorMessages.ts`):**
  - Maps backend error codes (`INVALID_CREDENTIALS`, `RATE_LIMITED`, `DUPLICATE_PALLET`, `LOCATION_OCCUPIED`, `LOCATION_EMPTY`, `TRANSFER_POINT`, `LAST_ADMIN`, `SELF_DEACTIVATE`, `FORBIDDEN`, `NOT_FOUND`) to user-friendly copy.

## 3. Responsive & Accessible UX
- **Desktop (≥1024px):** Sticky top header + left sidebar (`AppShell.tsx`) + 380px right-side `LocationDrawer`.
- **Tablet (768–1023px):** Collapsed icon sidebar.
- **Mobile (<768px):** Top app bar + fixed 4-item bottom tab bar (Map, Shuttle, Dashboard/Pallets, More sheet) + bottom-sheet `LocationDrawer` + floating action button (FAB) for Load.
- **Keyboard & Screen Reader Support:**
  - 5×5 grid uses roving `tabIndex` and arrow-key navigation (`ArrowUp`/`Down`/`Left`/`Right`).
  - Every cell has a descriptive `aria-label` and never relies on colour alone (text + icon for `FREE`, `IN USE`, `TRANSFER`).
  - Radix `Dialog` provides focus trapping, Escape-to-close, and focus restoration.

## 4. Scalability & Performance
- **ETag Polling (`fetchWarehouse` + TanStack Query v5):** Polls `GET /api/warehouse/` every 3 seconds (`refetchIntervalInBackground: false`). Unchanged polls send `If-None-Match` and receive `304 Not Modified`, avoiding redundant JSON parsing and re-renders.
- **Debounced Search & Server-Side Pagination:** `PalletsPage` debounces search by 300ms and paginates results; `MovementsPage` paginates and filters by `kind`.
- **Draft Persistence:** `LoadPalletDialog` persists step-1/2 form state in `sessionStorage` so accidental closes do not lose input.
