import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type RunTone = "success" | "brand" | "destructive" | "info";

const TERMINAL_STATUS_MAP: Record<string, { label: string; tone: RunTone }> = {
  queued: { label: "Queued", tone: "info" },
  no_changes: { label: "Up to date", tone: "info" },
  no_impact: { label: "No impact found", tone: "info" },
  pr_opened: { label: "PR opened", tone: "success" },
  error: { label: "Needs review", tone: "destructive" },
};

const TONE_CLASSES: Record<RunTone, string> = {
  success: "bg-success-subtle text-success-subtle-foreground",
  brand: "bg-brand-subtle text-brand-subtle-foreground",
  destructive: "bg-destructive-subtle text-destructive-subtle-foreground",
  info: "bg-info-subtle text-info-subtle-foreground",
};

const TONE_DOT_CLASSES: Record<RunTone, string> = {
  success: "bg-success",
  brand: "bg-brand",
  destructive: "bg-destructive",
  info: "bg-info",
};

/** Any status string not in the known terminal set is treated as an
 * in-progress agent stage (e.g. "fix_node_completed") and shown as "Scanning". */
export function RunStatusBadge({ status }: { status: string | null }) {
  if (!status) {
    return (
      <Badge variant="outline" className="gap-1.5 border-border text-muted-foreground">
        <span className="size-1.5 rounded-full bg-muted-foreground" />
        No runs yet
      </Badge>
    );
  }

  const known = TERMINAL_STATUS_MAP[status];
  const tone: RunTone = known?.tone ?? "brand";
  const label = known?.label ?? "Scanning";

  return (
    <Badge className={cn("gap-1.5 border-transparent", TONE_CLASSES[tone])}>
      <span className={cn("size-1.5 rounded-full", TONE_DOT_CLASSES[tone])} />
      {label}
    </Badge>
  );
}
