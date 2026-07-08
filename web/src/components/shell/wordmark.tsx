export function Wordmark({
  markColor = "var(--sidebar-primary)",
  textClassName = "text-sidebar-foreground",
}: {
  markColor?: string;
  textClassName?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
        <circle cx="10" cy="10" r="8.5" stroke={markColor} strokeWidth="1.4" />
        <circle cx="10" cy="10" r="2.2" fill={markColor} />
      </svg>
      <span className={`text-[13px] font-semibold tracking-tight ${textClassName}`}>
        DriftPatch
      </span>
    </div>
  );
}
