import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, Movement, PaginatedResponse } from "../api/client";
import { EmptyState, Skeleton } from "../components/EmptyState";
import { StatusChip } from "../components/StatusChip";
import { formatRelativeTime } from "../lib/time";

export function MovementsPage() {
  const [kind, setKind] = useState<"" | "LOAD" | "UNLOAD">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["movements", kind, page],
    queryFn: () =>
      apiFetch<PaginatedResponse<Movement>>(
        `/api/movements/?kind=${kind}&page=${page}`
      ),
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.count / 20)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Movements</h1>
        <div className="inline-flex rounded-lg bg-white border border-[#E5E7EB] p-1">
          {(
            [
              ["", "All"],
              ["LOAD", "Load"],
              ["UNLOAD", "Unload"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setKind(val);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[36px] ${
                kind === val
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : !data || data.results.length === 0 ? (
        <EmptyState title="No movements recorded." />
      ) : (
        <>
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Pallet #</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Qty</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.results.map((m) => (
                  <tr key={m.id}>
                    <td
                      className="py-3 px-4 text-slate-500 whitespace-nowrap"
                      title={new Date(m.created_at).toLocaleString()}
                    >
                      {formatRelativeTime(m.created_at)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusChip
                        label={m.kind}
                        tone={m.kind === "LOAD" ? "free" : "occupied"}
                      />
                    </td>
                    <td className="py-3 px-4 font-mono">{m.pallet_number}</td>
                    <td className="py-3 px-4">{m.item_name}</td>
                    <td className="py-3 px-4">{m.quantity}</td>
                    <td className="py-3 px-4 font-semibold">{m.location_code}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {m.actor_username || "system"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!data.previous}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.next}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
