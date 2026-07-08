import { cn } from "@/lib/utils";

function toneFor(score: number) {
  if (score >= 80) return "text-success";
  if (score >= 50) return "text-brand";
  return "text-destructive";
}

/** `scanned` should be false when the repo has never run a pipeline —
 * showing a confident colored "100" for a repo that's never been checked
 * overstates certainty, so it renders as a neutral dash instead. */
export function HealthScore({
  score,
  scanned = true,
}: {
  score: number;
  scanned?: boolean;
}) {
  return (
    <div className="flex flex-col items-end">
      <span
        className={cn(
          "font-mono text-3xl font-semibold leading-none tabular-nums",
          scanned ? toneFor(score) : "text-muted-foreground",
        )}
      >
        {scanned ? score : "—"}
      </span>
      <span className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        Health
      </span>
    </div>
  );
}
