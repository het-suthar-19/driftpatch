import { Bell } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function NotificationsPage() {
  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Slack alerts and in-app notices DriftPatch has sent your team."
      />
      <div className="px-6 py-10 lg:px-10">
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You'll hear from DriftPatch here whenever a pipeline needs your attention."
        />
      </div>
    </div>
  );
}
