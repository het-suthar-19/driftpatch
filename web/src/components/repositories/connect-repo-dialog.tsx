"use client";

import { useAuth } from "@clerk/nextjs";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import { createRepo } from "@/lib/api/repos";
import type { WatchedPackage } from "@/lib/api/types";

const GITHUB_REPO_PATTERN = /^[^/\s]+\/[^/\s]+$/;

function emptyPackage(): WatchedPackage {
  return { name: "", source: "pypi", lastKnownVersion: "" };
}

export function ConnectRepoDialog({
  orgId,
  triggerLabel = "Connect a repository",
}: {
  orgId: string;
  triggerLabel?: string;
}) {
  const { getToken } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [packages, setPackages] = useState<WatchedPackage[]>([emptyPackage()]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setName("");
    setGithubRepo("");
    setPackages([emptyPackage()]);
    setError(null);
  }

  function updatePackage(index: number, patch: Partial<WatchedPackage>) {
    setPackages((prev) =>
      prev.map((pkg, i) => (i === index ? { ...pkg, ...patch } : pkg)),
    );
  }

  function isValid() {
    if (!name.trim() || !GITHUB_REPO_PATTERN.test(githubRepo.trim())) return false;
    return packages.every((pkg) => {
      if (!pkg.name.trim() || !pkg.lastKnownVersion.trim()) return false;
      if (pkg.source === "github") return GITHUB_REPO_PATTERN.test((pkg.repo ?? "").trim());
      return true;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValid()) {
      setError(
        "Fill in a repository (owner/repo), and for each package a version — GitHub-sourced packages also need an upstream owner/repo.",
      );
      return;
    }

    startTransition(async () => {
      try {
        const token = await getToken();
        await createRepo(token, {
          orgId,
          name: name.trim(),
          githubRepo: githubRepo.trim(),
          watchedPackages: packages.map((pkg) => ({
            name: pkg.name.trim(),
            source: pkg.source,
            lastKnownVersion: pkg.lastKnownVersion.trim(),
            ...(pkg.source === "github" ? { repo: pkg.repo?.trim() } : {}),
          })),
        });
        setOpen(false);
        reset();
        router.refresh();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button>{triggerLabel}</Button>} />
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Connect a repository</DialogTitle>
            <DialogDescription>
              Tell DriftPatch which repository and packages to watch for breaking changes.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="repo-name">Display name</Label>
            <Input
              id="repo-name"
              placeholder="openai-python"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="repo-github">GitHub repository</Label>
            <Input
              id="repo-github"
              placeholder="het-suthar-19/driftpatch-test-repo"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Watched packages</Label>
            {packages.map((pkg, index) => (
              <div key={index} className="flex flex-col gap-1.5 rounded-md border border-border p-2">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="package name"
                    value={pkg.name}
                    onChange={(e) => updatePackage(index, { name: e.target.value })}
                    className="min-w-0 flex-1"
                  />
                  <Select
                    value={pkg.source}
                    onValueChange={(value) =>
                      updatePackage(index, { source: value as WatchedPackage["source"] })
                    }
                  >
                    <SelectTrigger className="w-28 shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pypi">PyPI</SelectItem>
                      <SelectItem value="npm">npm</SelectItem>
                      <SelectItem value="github">GitHub</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="version"
                    value={pkg.lastKnownVersion}
                    onChange={(e) => updatePackage(index, { lastKnownVersion: e.target.value })}
                    className="w-24 shrink-0"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Remove package"
                    disabled={packages.length === 1}
                    onClick={() => setPackages((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="size-3.5" strokeWidth={1.75} />
                  </Button>
                </div>
                {pkg.source === "github" ? (
                  <Input
                    placeholder="upstream owner/repo (e.g. openai/openai-python)"
                    value={pkg.repo ?? ""}
                    onChange={(e) => updatePackage(index, { repo: e.target.value })}
                    className="text-xs"
                  />
                ) : null}
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => setPackages((prev) => [...prev, emptyPackage()])}
            >
              <Plus className="size-3.5" strokeWidth={1.75} />
              Add package
            </Button>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-md border border-destructive-subtle bg-destructive-subtle p-3 text-xs text-destructive-subtle-foreground">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
              {error}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Connecting…" : "Connect repository"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
