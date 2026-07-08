import { SidebarBrand } from "@/components/shell/sidebar-brand";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { SidebarUser } from "@/components/shell/sidebar-user";

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <SidebarBrand />
      <SidebarNav onNavigate={onNavigate} />
      <SidebarUser />
    </div>
  );
}
