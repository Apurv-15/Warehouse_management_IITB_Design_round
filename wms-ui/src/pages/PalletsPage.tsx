import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { apiFetch, PaginatedResponse, Pallet, WarehouseLocation } from "../api/client";
import { EmptyState, Skeleton } from "../components/EmptyState";
import { LocationDrawer } from "../components/LocationDrawer";

export function PalletsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [selectedPallet, setSelectedPallet] = useState<Pallet | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading } = useQuery({
    queryKey: ["pallets", debounced, page],
    queryFn: () =>
      apiFetch<PaginatedResponse<Pallet>>(
        `/api/pallets/?search=${encodeURIComponent(debounced)}&page=${page}`
      ),
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1;

  const drawerLocation: WarehouseLocation | null = selectedPallet
    ? {
        code: selectedPallet.location_code,
        col: selectedPallet.location_code[0],
        row: Number(selectedPallet.location_code[1]),
        is_transfer_point: false,
        occupied: true,
        pallet: selectedPallet,
      }
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Pallets</h1>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search pallet, barcode, item..."
            className="w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 py-2 text-base md:text-sm"
          />
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : !data || data.results.length === 0 ? (
        <EmptyState
          title="No pallets match your search."
          action={
            searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
              >
                Clear search
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white border border-[#E5E7EB] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Pallet #</th>
                  <th className="py-3 px-4">Barcode</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Qty</th>
                  <th className="py-3 px-4">Loaded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.results.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPallet(p)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-3 px-4 font-semibold">{p.location_code}</td>
                    <td className="py-3 px-4 font-mono">{p.pallet_number}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{p.barcode}</td>
                    <td className="py-3 px-4">{p.item_name}</td>
                    <td className="py-3 px-4">{p.quantity}</td>
                    <td className="py-3 px-4 text-slate-600">{p.loaded_by_username}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list */}
          <div className="md:hidden space-y-2.5">
            {data.results.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPallet(p)}
                className="w-full text-left bg-white border border-[#E5E7EB] rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">
                    {p.item_name}
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {p.pallet_number} · Slot {p.location_code}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-800 shrink-0">
                  Qty {p.quantity}
                </span>
              </button>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!data.previous}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 disabled:opacity-40 min-h-[36px]"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.next}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 disabled:opacity-40 min-h-[36px]"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      <LocationDrawer
        location={drawerLocation}
        open={Boolean(selectedPallet)}
        onOpenChange={(o) => {
          if (!o) setSelectedPallet(null);
        }}
        canOperate={false}
        onLoadHere={() => {}}
        onUnloadClick={() => {}}
      />
    </div>
  );
}
