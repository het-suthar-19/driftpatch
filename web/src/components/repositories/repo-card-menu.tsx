"use client";

import { useAuth } from "@clerk/nextjs";
import { ExternalLink, MoreHorizontal, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteRepo } from "@/lib/api/repos";
import { cn } from "@/lib/utils";

export function RepoCardMenu({
  repoId,
  repoName,
  githubRepo,
  onDeleted,
  triggerClassName = "opacity-0 transition-opacity group-hover/repo-card:opacity-100 data-popup-open:opacity-100",
}: {
  repoId: string;
  repoName: string;
  githubRepo: string;
  /** Defaults to refreshing the current route (list view). Pass e.g.
   * `() => router.push("/repositories")` when this menu lives on the repo
   * being deleted, so the user isn't left on a now-404ing page. */
  onDeleted?: () => void;
  triggerClassName?: string;
}) {
  const { getToken } = useAuth();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const token = await getToken();
      await deleteRepo(token, repoId);
      setConfirmOpen(false);
      (onDeleted ?? (() => router.refresh()))();
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${repoName}`}
              className={cn(triggerClassName)}
            />
          }
        >
          <MoreHorizontal className="size-4" strokeWidth={1.75} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            render={
              <a
                href={`https://github.com/${githubRepo}`}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <ExternalLink className="size-4" strokeWidth={1.75} />
            View on GitHub
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-4" strokeWidth={1.75} />
            Remove repository
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {repoName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This stops DriftPatch from watching {githubRepo} and deletes its
              pipeline run history. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? "Removing…" : "Remove repository"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
