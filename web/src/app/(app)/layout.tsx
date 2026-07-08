import { auth } from "@clerk/nextjs/server";

import { AppShell } from "@/components/shell/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await auth.protect();

  return <AppShell>{children}</AppShell>;
}
