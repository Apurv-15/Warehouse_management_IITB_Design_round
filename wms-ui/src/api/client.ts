import { getFriendlyErrorMessage } from "../lib/errorMessages";

export type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN";

export interface User {
  id: number;
  username: string;
  full_name?: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
  last_login?: string | null;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  loaded_by_username: string;
  loaded_at: string;
}

export interface WarehouseLocation {
  code: string;
  col: string;
  row: number;
  is_transfer_point: boolean;
  occupied: boolean;
  pallet: Pallet | null;
}

export interface WarehouseResponse {
  revision: number;
  summary: {
    total_storage: number;
    occupied: number;
    free: number;
  };
  locations: WarehouseLocation[];
}

export interface Shuttle {
  id: number;
  identifier: string;
  status: "IDLE" | "ACTIVE" | "CHARGING";
  battery_percentage: number;
  updated_at: string;
}

export interface DailyHistoryPoint {
  date: string;
  occupied_count: number;
  free_count: number;
  sample: boolean;
}

export interface Movement {
  id: number;
  kind: "LOAD" | "UNLOAD";
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  actor_username: string | null;
  created_at: string;
}

export interface DashboardResponse {
  current: {
    total_storage: number;
    occupied: number;
    free: number;
  };
  history: DailyHistoryPoint[];
  recent_movements: Movement[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors: Record<string, string[]> = {}
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

const TOKENS_KEY = "wms_tokens";

interface StoredTokens {
  access: string;
  refresh: string;
}

export function getTokens(): StoredTokens | null {
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as StoredTokens) : null;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return getTokens()?.access ?? null;
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem(TOKENS_KEY, JSON.stringify({ access, refresh }));
}

export function clearTokens() {
  localStorage.removeItem(TOKENS_KEY);
}

let warehouseEtag: string | null = null;
let cachedWarehouse: WarehouseResponse | null = null;

export function resetWarehouseCache() {
  warehouseEtag = null;
  cachedWarehouse = null;
}

async function tryRefreshToken(): Promise<string | null> {
  const tokens = getTokens();
  if (!tokens?.refresh) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: tokens.refresh }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access: string; refresh?: string };
    setTokens(data.access, data.refresh || tokens.refresh);
    return data.access;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOn401 && !path.includes("/auth/login/")) {
    const newAccess = await tryRefreshToken();
    if (newAccess) {
      return apiFetch<T>(path, options, false);
    }
    clearTokens();
    if (!window.location.pathname.startsWith("/login")) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?next=${next}`;
    }
  }

  if (!res.ok) {
    let code = res.status === 429 ? "RATE_LIMITED" : "REQUEST_FAILED";
    let message = `Request failed (${res.status})`;
    let fieldErrors: Record<string, string[]> = {};
    try {
      const data = await res.json();
      if (data?.error) {
        code = data.error.code || code;
        message = getFriendlyErrorMessage(code, data.error.message || message);
        fieldErrors = data.error.field_errors || {};
      } else if (data?.detail) {
        message = getFriendlyErrorMessage(code, String(data.detail));
      }
    } catch {
      message = getFriendlyErrorMessage(code, message);
    }
    throw new ApiError(res.status, code, message, fieldErrors);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function fetchWarehouse(): Promise<WarehouseResponse> {
  const token = getAccessToken();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (warehouseEtag) headers.set("If-None-Match", warehouseEtag);

  const res = await fetch(`${API_BASE_URL}/api/warehouse/`, { headers });
  if (res.status === 304 && cachedWarehouse) {
    return cachedWarehouse;
  }
  if (res.status === 401) {
    const newAccess = await tryRefreshToken();
    if (newAccess) {
      return fetchWarehouse();
    }
    clearTokens();
    throw new ApiError(401, "UNAUTHORIZED", "Session expired.");
  }
  if (!res.ok) {
    throw new ApiError(res.status, "WAREHOUSE_FETCH_FAILED", "Failed to load warehouse.");
  }
  const etag = res.headers.get("ETag");
  if (etag) warehouseEtag = etag;
  const data = (await res.json()) as WarehouseResponse;
  cachedWarehouse = data;
  return data;
}
