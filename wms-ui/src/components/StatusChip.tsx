import { Role } from "../api/client";

export function RoleBadge({ role }: { role: Role }) {
  const styles: Record<Role, string> = {
    ADMIN: "bg-[#E0A533] text-black border-[#E0A533]",
    AUDITOR: "bg-[#CCDAE3] text-black border-[#CCDAE3]",
    TECHNICIAN: "bg-[#F7F7F7] text-[#5E5E5E] border-[#D6D6D6]",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-inter font-bold border ${styles[role]}`}
    >
      {role}
    </span>
  );
}

export function StatusChip({
  label,
  tone,
}: {
  label: string;
  tone: "free" | "occupied" | "neutral" | "amber";
}) {
  const styles = {
    free: "bg-[#CCDAE3] text-black border-[#CCDAE3]",
    occupied: "bg-black text-white border-black",
    neutral: "bg-[#F7F7F7] text-[#5E5E5E] border-[#D6D6D6]",
    amber: "bg-[#E0A533] text-black border-[#E0A533]",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-inter font-bold border ${styles[tone]}`}
    >
      {label}
    </span>
  );
}

export function KpiTile({
  label,
  value,
  sublabel,
  tone = "neutral",
  testId,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tone?: "free" | "occupied" | "neutral" | "amber";
  testId?: string;
}) {
  const valueColors = {
    free: "text-black",
    occupied: "text-black",
    neutral: "text-black",
    amber: "text-[#E0A533]",
  };
  return (
    <div
      data-testid={testId}
      className="bg-[#F7F7F7] border border-[#D6D6D6] rounded-[27px] p-5 flex flex-col justify-between"
    >
      <span className="text-[13px] font-inter font-bold text-[#5E5E5E]">{label}</span>
      <span
        className={`text-[32px] leading-[1.35] tracking-[-1.6px] font-normal mt-1 ${valueColors[tone]}`}
      >
        {value}
      </span>
      {sublabel && <span className="text-xs text-[#5E5E5E] mt-1">{sublabel}</span>}
    </div>
  );
}
