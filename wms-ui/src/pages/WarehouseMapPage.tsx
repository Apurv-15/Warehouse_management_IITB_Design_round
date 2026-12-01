import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CheckCircle2,
  Package,
  Plus,
  Search,
} from "lucide-react";
import { fetchWarehouse, WarehouseLocation } from "../api/client";
import { ErrorBanner, Skeleton } from "../components/EmptyState";
import { LoadPalletDialog } from "../components/LoadPalletDialog";
import { LocationDrawer } from "../components/LocationDrawer";
import { KpiTile } from "../components/StatusChip";
import { UnloadConfirmDialog } from "../components/UnloadConfirmDialog";
import { useAuth } from "../context/AuthContext";

type FilterMode = "ALL" | "FREE" | "OCCUPIED";

export function WarehouseMapPage() {
  const { user } = useAuth();
  const canOperate = user?.role === "TECHNICIAN" || user?.role === "ADMIN";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["warehouse"],
    queryFn: fetchWarehouse,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

  const [filter, setFilter] = useState<FilterMode>("ALL");
  const [search, setSearch] = useState("");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loadOpen, setLoadOpen] = useState(false);
  const [loadDest, setLoadDest] = useState<string | undefined>(undefined);
  const [unloadTarget, setUnloadTarget] = useState<WarehouseLocation | null>(null);
  const [wasUnloadedNotice, setWasUnloadedNotice] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [tabVisible, setTabVisible] = useState(!document.hidden);

  const prevOccupiedRef = useRef<Record<string, boolean>>({});
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const selectedLocation = useMemo(
    () => data?.locations.find((l) => l.code === selectedCode) ?? null,
    [data, selectedCode]
  );

  // Detect if an open occupied pallet was unloaded by another session
  useEffect(() => {
    if (!data || !selectedCode) return;
    const prevWasOccupied = prevOccupiedRef.current[selectedCode];
    const nowLoc = data.locations.find((l) => l.code === selectedCode);
    if (drawerOpen && prevWasOccupied && nowLoc && !nowLoc.occupied) {
      setWasUnloadedNotice(true);
    }
    const nextMap: Record<string, boolean> = {};
    data.locations.forEach((l) => {
      nextMap[l.code] = l.occupied;
    });
    prevOccupiedRef.current = nextMap;
  }, [data, selectedCode, drawerOpen]);

  const freeLocations = useMemo(
    () => data?.locations.filter((l) => !l.is_transfer_point && !l.occupied) ?? [],
    [data]
  );

  const matchingCodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !data) return new Set<string>();
    return new Set(
      data.locations
        .filter((l) => {
          if (!l.pallet) return false;
          return (
            l.pallet.pallet_number.toLowerCase().includes(q) ||
            l.pallet.barcode.toLowerCase().includes(q) ||
            l.pallet.item_name.toLowerCase().includes(q)
          );
        })
        .map((l) => l.code)
    );
  }, [data, search]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let next = idx;
    if (e.key === "ArrowRight") next = Math.min(24, idx + 1);
    else if (e.key === "ArrowLeft") next = Math.max(0, idx - 1);
    else if (e.key === "ArrowDown") next = Math.min(24, idx + 5);
    else if (e.key === "ArrowUp") next = Math.max(0, idx - 5);
    else return;
    e.preventDefault();
    setFocusedIdx(next);
    cellRefs.current[next]?.focus();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!data) {
    return (
      <ErrorBanner message="Can't reach the warehouse system. Retrying…" />
    );
  }

  const utilPct = Math.round((data.summary.occupied / 24) * 100);

  return (
    <div className="space-y-5">
      {isError && (
        <ErrorBanner message="Can't reach the warehouse system. Retrying…" />
      )}

      {/* Header + Desktop Load CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-slate-900">
            Warehouse Map
          </h1>
          <span
            data-testid="live-indicator"
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-white border border-[#E5E7EB] text-slate-600"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                tabVisible ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            {tabVisible ? "Live" : "Paused"}
          </span>
        </div>

        {canOperate && (
          <button
            type="button"
            data-testid="load-open"
            disabled={freeLocations.length === 0}
            onClick={() => {
              setLoadDest(undefined);
              setLoadOpen(true);
            }}
            className="hidden md:inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] text-[#141414] font-semibold px-4 py-2 text-sm hover:bg-amber-400 disabled:opacity-50 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Load pallet
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <KpiTile
          testId="kpi-occupied"
          label="Occupied"
          value={data.summary.occupied}
          tone="occupied"
        />
        <KpiTile
          testId="kpi-free"
          label="Free"
          value={data.summary.free}
          tone="free"
        />
        <KpiTile
          label="Utilisation"
          value={`${utilPct}%`}
          sublabel="24 storage slots"
          tone="amber"
        />
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="inline-flex rounded-lg bg-white border border-[#E5E7EB] p-1">
          {(
            [
              ["ALL", "All", "filter-all"],
              ["FREE", "Free", "filter-free"],
              ["OCCUPIED", "Occupied", "filter-occupied"],
            ] as const
          ).map(([mode, label, tid]) => (
            <button
              key={mode}
              type="button"
              data-testid={tid}
              onClick={() => setFilter(mode)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition min-h-[36px] ${
                filter === mode
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            data-testid="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pallet no., barcode or item"
            className="w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 py-2 text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          {search.trim() && (
            <span className="text-xs text-slate-500 mt-1 block">
              {matchingCodes.size} {matchingCodes.size === 1 ? "match" : "matches"}
            </span>
          )}
        </div>
      </div>

      {/* 5x5 Grid */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-3 sm:p-5">
        <div
          data-testid="grid"
          className="grid grid-cols-5 gap-1.5 sm:gap-3"
        >
          {data.locations.map((loc, idx) => {
            const isMatch = matchingCodes.has(loc.code);
            const dimmed =
              (filter === "FREE" && (loc.occupied || loc.is_transfer_point)) ||
              (filter === "OCCUPIED" && (!loc.occupied || loc.is_transfer_point));

            if (loc.is_transfer_point) {
              return (
                <button
                  key={loc.code}
                  ref={(el) => {
                    cellRefs.current[idx] = el;
                  }}
                  type="button"
                  data-testid={`cell-${loc.code}`}
                  tabIndex={focusedIdx === idx ? 0 : -1}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  onClick={() => {
                    setWasUnloadedNotice(false);
                    setSelectedCode(loc.code);
                    setDrawerOpen(true);
                  }}
                  aria-label="A1, transfer point"
                  className={`aspect-square rounded-xl border-2 border-dashed border-slate-400 bg-slate-50 text-slate-700 p-1.5 sm:p-2.5 flex flex-col justify-between text-left transition hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    dimmed ? "opacity-35" : ""
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[11px] sm:text-xs font-bold">
                      {loc.code}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </div>
                  <span className="text-[9px] sm:text-xs font-semibold uppercase tracking-wide">
                    <span className="sm:hidden">TRANSFER</span>
                    <span className="hidden sm:inline">A1 · TRANSFER</span>
                  </span>
                </button>
              );
            }

            const occupied = loc.occupied && loc.pallet;
            return (
              <button
                key={loc.code}
                ref={(el) => {
                  cellRefs.current[idx] = el;
                }}
                type="button"
                data-testid={`cell-${loc.code}`}
                tabIndex={focusedIdx === idx ? 0 : -1}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                onClick={() => {
                  setWasUnloadedNotice(false);
                  setSelectedCode(loc.code);
                  setDrawerOpen(true);
                }}
                aria-label={
                  occupied
                    ? `${loc.code}, occupied, pallet ${loc.pallet!.pallet_number}, ${loc.pallet!.item_name}, quantity ${loc.pallet!.quantity}`
                    : `${loc.code}, free`
                }
                className={`aspect-square rounded-xl border p-1.5 sm:p-2.5 flex flex-col justify-between text-left transition md:hover:-translate-y-0.5 md:hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  occupied
                    ? "bg-[#FFF1F2] border-rose-300 text-[#E11D48]"
                    : "bg-[#ECFDF5] border-emerald-300 text-[#059669]"
                } ${dimmed ? "opacity-35" : ""} ${
                  isMatch ? "ring-2 ring-amber-500 ring-offset-1" : ""
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] sm:text-xs font-bold text-slate-800">
                    {loc.code}
                  </span>
                  {occupied ? (
                    <Package className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                </div>

                <div className="min-w-0">
                  {occupied ? (
                    <>
                      <div className="text-[10px] sm:text-xs font-mono font-semibold truncate">
                        {loc.pallet!.pallet_number}
                      </div>
                      <div className="text-[9px] sm:text-[10px] font-semibold uppercase">
                        IN USE
                      </div>
                    </>
                  ) : (
                    <div className="text-[10px] sm:text-xs font-semibold uppercase">
                      FREE
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Always-visible Legend */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
            Free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-[#E11D48]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-600" />
            Transfer point A1 (dashed)
          </span>
        </div>
      </div>

      {/* Mobile FAB */}
      {canOperate && (
        <button
          type="button"
          data-testid="load-open"
          disabled={freeLocations.length === 0}
          onClick={() => {
            setLoadDest(undefined);
            setLoadOpen(true);
          }}
          aria-label="Load pallet"
          className="md:hidden fixed bottom-20 right-4 z-30 w-14 h-14 rounded-full bg-[#F59E0B] text-[#141414] shadow-lg flex items-center justify-center hover:bg-amber-400 disabled:opacity-50"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      <LocationDrawer
        location={selectedLocation}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        canOperate={canOperate}
        wasUnloadedNotice={wasUnloadedNotice}
        onLoadHere={(code) => {
          setDrawerOpen(false);
          setLoadDest(code);
          setLoadOpen(true);
        }}
        onUnloadClick={(loc) => setUnloadTarget(loc)}
      />

      <LoadPalletDialog
        open={loadOpen}
        onOpenChange={setLoadOpen}
        freeLocations={freeLocations}
        initialDestination={loadDest}
        onLoaded={(code) => setSelectedCode(code)}
      />

      <UnloadConfirmDialog
        location={unloadTarget}
        open={Boolean(unloadTarget)}
        onOpenChange={(o) => {
          if (!o) setUnloadTarget(null);
        }}
        onUnloaded={() => setDrawerOpen(false)}
      />
    </div>
  );
}
