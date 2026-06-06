type StatusBadgeProps = {
  label: string;
  value: string;
  tone?: "green" | "red" | "yellow" | "blue" | "gray";
  className?: string;
};

export function StatusBadge({ label, value, tone = "gray", className = "" }: StatusBadgeProps) {
  const color = {
    green: "border-emerald-300 bg-emerald-50 text-emerald-800",
    red: "border-red-300 bg-red-50 text-red-800",
    yellow: "border-yellow-300 bg-yellow-50 text-yellow-800",
    blue: "border-sky-300 bg-sky-50 text-sky-800",
    gray: "border-stone-300 bg-[#fffef6] text-stone-700"
  }[tone];

  return (
    <div className={`border px-3 py-2 ${color} ${className}`}>
      <div className="text-[10px] font-black uppercase tracking-[0.14em] opacity-70">{label}</div>
      <div className="data-value text-sm">{value}</div>
    </div>
  );
}
