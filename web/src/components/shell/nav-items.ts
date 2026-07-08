import type { LucideIcon } from "lucide-react";
import { Bell, FolderGit2, RadioTower, Users, Workflow } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Repositories", href: "/repositories", icon: FolderGit2 },
      { label: "Pipeline runs", href: "/pipeline-runs", icon: Workflow },
      { label: "Deprecation feed", href: "/deprecation-feed", icon: RadioTower },
    ],
  },
  {
    label: "Settings",
    items: [
      { label: "Notifications", href: "/notifications", icon: Bell },
      { label: "Members", href: "/members", icon: Users },
    ],
  },
];
