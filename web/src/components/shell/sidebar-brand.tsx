import { Wordmark } from "@/components/shell/wordmark";

export function SidebarBrand() {
  return (
    <div className="flex h-14 shrink-0 items-center border-b border-sidebar-border px-4">
      <Wordmark />
    </div>
  );
}
