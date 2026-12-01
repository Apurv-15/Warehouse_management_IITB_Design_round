import React from "react";
import { AlertTriangle, Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-[#F7F7F7] border border-[#D6D6D6] rounded-[27px] p-8 text-center flex flex-col items-center gap-2">
      <div className="p-3 rounded-full bg-white border border-[#D6D6D6] text-[#5E5E5E]">
        <Inbox className="w-6 h-6" />
      </div>
      <h3 className="text-base font-medium text-black">{title}</h3>
      {description && <p className="text-sm text-[#5E5E5E] max-w-sm">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="bg-rose-50 border-b border-rose-200 px-4 py-2 text-sm text-rose-800 flex items-center justify-center gap-2"
    >
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />;
}
