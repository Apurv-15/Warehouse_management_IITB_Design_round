import { useQuery } from "@tanstack/react-query";
import { BatteryCharging, Bot, PauseCircle, Zap } from "lucide-react";
import { apiFetch, Shuttle } from "../api/client";
import { ErrorBanner, Skeleton } from "../components/EmptyState";
import { formatRelativeTime } from "../lib/time";

export function ShuttlePage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["shuttle"],
    queryFn: () => apiFetch<Shuttle>("/api/shuttle/"),
  });

  if (isLoading) {
    return (
      <div className="max-w-lg space-y-4">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-44 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return <ErrorBanner message="Unable to load shuttle status." />;
  }

  const statusMeta = {
    IDLE: {
      label: "Idle",
      icon: PauseCircle,
      cls: "bg-slate-100 text-slate-800 border-slate-200",
    },
    ACTIVE: {
      label: "Active",
      icon: Zap,
      cls: "bg-[#ECFDF5] text-[#059669] border-emerald-200",
    },
    CHARGING: {
      label: "Charging",
      icon: BatteryCharging,
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    },
  }[data.status];

  const StatusIcon = statusMeta.icon;

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Shuttle</h1>
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-500">Identifier</div>
              <div className="text-lg font-semibold font-mono text-slate-900">
                {data.identifier}
              </div>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusMeta.cls}`}
          >
            <StatusIcon className="w-3.5 h-3.5" />
            {statusMeta.label}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="text-slate-600">Battery level</span>
            <span className="font-semibold text-slate-900">
              {data.battery_percentage}%
            </span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#059669] rounded-full transition-all"
              style={{ width: `${data.battery_percentage}%` }}
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Status is reported by the warehouse system.</span>
          <span title={new Date(data.updated_at).toLocaleString()}>
            Updated {formatRelativeTime(data.updated_at)}
          </span>
        </div>
      </div>
    </div>
  );
}
