import { clerkMiddleware } from "@clerk/nextjs/server";

// Establishes Clerk's request context only. Authorization is enforced per
// page/layout via `auth.protect()` — see src/app/page.tsx — not here, per
// Clerk's current guidance (path-matcher-based protection is deprecated).
export default clerkMiddleware();
