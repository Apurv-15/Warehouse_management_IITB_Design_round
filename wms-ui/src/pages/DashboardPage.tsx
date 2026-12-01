import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { apiFetch, DashboardResponse } from "../api/client";
import { ErrorBanner, Skeleton } from "../components/EmptyState";
import { KpiTile } from "../components/StatusChip";
import { formatRelativeTime } from "../lib/time";

export function DashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiFetch<DashboardResponse>("/api/dashboard/"),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorBanner message="Unable to load dashboard." />;
  }

  const utilPct = Math.round((data.current.occupied / 24) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] leading-[1.35] tracking-[-1.6px] font-normal text-black">
          Dashboard
        </h1>
        <p className="text-sm text-[#5E5E5E]">
          Live warehouse capacity, 7-day UTC occupancy, and recent movements.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiTile label="Occupied now" value={data.current.occupied} tone="occupied" />
        <KpiTile label="Free now" value={data.current.free} tone="free" />
        <KpiTile
          testId="kpi-capacity"
          label="Capacity"
          value={data.current.total_storage}
          sublabel="24 storage locations"
        />
        <KpiTile label="Utilisation" value={`${utilPct}%`} tone="amber" />
      </div>

      {/* 7-Day Stacked Bar Chart */}
      <div
        data-testid="chart"
        className="bg-white border border-[#D6D6D6] rounded-[27px] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[20px] leading-[1.8] tracking-[-0.8px] font-normal text-black">
              7-Day Occupancy &amp; Free Capacity
            </h2>
            <p className="text-xs text-[#5E5E5E]">
              Past days are sample data. Today is live (end-of-day count in UTC).
            </p>
          </div>
          <div className="flex items-center gap-3 text-[13px] font-inter font-bold text-[#5E5E5E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-black" />
              Occupied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#CCDAE3]" />
              Free
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.history}>
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => d.slice(5)}
                tick={{ fontSize: 12 }}
              />
              <YAxis domain={[0, 24]} tick={{ fontSize: 12 }} />
              <Tooltip
                formatter={(val, name) => [
                  val ?? 0,
                  name === "occupied_count" ? "Occupied" : "Free",
                ]}
                labelFormatter={(label, payload) => {
                  const isSample = payload?.[0]?.payload?.sample;
                  return `${String(label)}${isSample ? " (Sample)" : " (Live)"}`;
                }}
              />
              <Bar
                dataKey="occupied_count"
                stackId="a"
                fill="#E11D48"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="free_count"
                stackId="a"
                fill="#10B981"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Accessible bar summary markers */}
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-500">
          {data.history.map((pt) => (
            <div key={pt.date} data-testid="history-bar">
              <span className="font-mono">{pt.date.slice(5)}</span>{" "}
              <span className="text-[10px] text-slate-400">
                {pt.sample ? "Sample" : "Live"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Movements Timeline */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Recent Movements
        </h2>
        <ul className="divide-y divide-slate-100">
          {data.recent_movements.map((m) => (
            <li key={m.id} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`p-1.5 rounded-lg shrink-0 ${
                    m.kind === "LOAD"
                      ? "bg-[#ECFDF5] text-[#059669]"
                      : "bg-[#FFF1F2] text-[#E11D48]"
                  }`}
                >
                  {m.kind === "LOAD" ? (
                    <ArrowDownLeft className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </span>
                <span className="truncate text-slate-800">
                  <strong className="font-mono">{m.pallet_number}</strong>{" "}
                  {m.kind === "LOAD" ? "loaded to" : "unloaded from"}{" "}
                  <strong>{m.location_code}</strong> by{" "}
                  {m.actor_username || "system"}
                </span>
              </div>
              <span
                title={new Date(m.created_at).toLocaleString()}
                className="text-xs text-slate-500 shrink-0"
              >
                {formatRelativeTime(m.created_at)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
