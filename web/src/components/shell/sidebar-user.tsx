"use client";

import { UserButton, useUser } from "@clerk/nextjs";

export function SidebarUser() {
  const { user, isLoaded } = useUser();

  return (
    <div className="flex h-16 shrink-0 items-center gap-2.5 border-t border-sidebar-border px-4">
      <UserButton
        appearance={{
          elements: { avatarBox: "size-7" },
        }}
      />
      <div className="min-w-0 flex-1">
        {isLoaded ? (
          <>
            <div className="truncate text-[13px] font-medium text-sidebar-foreground">
              {user?.fullName ?? user?.primaryEmailAddress?.emailAddress}
            </div>
            {user?.fullName ? (
              <div className="truncate text-[11px] text-sidebar-foreground/50">
                {user.primaryEmailAddress?.emailAddress}
              </div>
            ) : null}
          </>
        ) : (
          <div className="h-3.5 w-24 animate-pulse rounded-xs bg-sidebar-accent" />
        )}
      </div>
    </div>
  );
}
