import { Users } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function MembersPage() {
  return (
    <div>
      <PageHeader
        title="Members"
        description="People with access to this workspace."
      />
      <div className="px-6 py-10 lg:px-10">
        <EmptyState
          icon={Users}
          title="Just you, for now"
          description="Invite teammates to share repository health and pipeline activity."
        />
      </div>
    </div>
  );
}
