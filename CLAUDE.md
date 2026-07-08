# CLAUDE.md

## Project
DriftPatch — a fully autonomous multi-agent system that monitors third-party API deprecations and breaking changes, scans a connected GitHub repo for affected call sites, rewrites the broken code, runs tests to verify the fix, and opens a ready-to-merge PR — with zero human involvement beyond reviewing the PR.

## What makes it autonomous (not a chatbot)
No human drives the workflow. A background scheduler triggers the Watcher agent on a configured interval. If it finds a breaking change, the full pipeline runs automatically: Watcher -> Impact Analysis -> Fix -> Verification -> PR Author. The human receives a Slack notification and a GitHub PR. That is the only human touchpoint.

## Product shape
- `web/` — Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Clerk auth. A real product UI, not a dashboard. Shows repo health scores, live agent pipeline visualization, PR history with code diffs, deprecation feed, activity log.
- `server/` — Node.js + Fastify + TypeScript + Prisma + Postgres. Multi-tenant. Owns all data. Calls agent service. Exposes SSE stream for real-time UI updates.
- `agent/` — Python + FastAPI + LangGraph. Five distinct agents, each with one job. Connected to GitHub via MCP or GitHub REST API directly.

## The five agents (never collapse into one)
1. **Watcher Agent** — polls configured API changelogs (GitHub Releases API, PyPI JSON API, npm registry API) for new versions. Calls Groq to classify each change as breaking/deprecation/minor. Emits a structured ChangeEvent when something actionable is found.
2. **Impact Analysis Agent** — clones or fetches the repo, uses ripgrep to find call sites of the deprecated/changed API, uses tree-sitter (via `tree-sitter` Python library) for precise AST-level location of each usage. Returns a structured list of affected files, line numbers, and usage patterns.
3. **Fix Agent** — for each affected usage, calls Groq with the old code, the new API signature, and migration guidance from the changelog, to generate the rewritten version. Must handle multiple usages across multiple files.
4. **Verification Agent** — applies the proposed fixes to a temporary branch, runs the repo's existing test suite via subprocess, parses the test output, confirms all tests pass. If tests fail, sends the failure back to the Fix agent for a second attempt (max 2 retries).
5. **PR Author Agent** — creates a branch, commits the verified fixes, opens a GitHub PR with a structured description: what changed in the upstream API, which files were affected, what was changed and why, links to the upstream changelog. Posts a Slack notification with the PR link.

## UI design direction (non-negotiable)
Production-quality, not a student project. Dark-mode first. Use shadcn/ui components throughout (Card, Badge, Button, Dialog, Table, Progress, Tabs, Separator). The agent pipeline visualization is the centerpiece — five stages that light up in real-time as agents run. Code diffs use a two-column before/after view with syntax highlighting (use `react-syntax-highlighter` or `shiki`). The repo health score is a large number with a color gradient (green/yellow/red) based on number of outdated/breaking dependencies detected.

## Tech Stack
- Frontend: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Clerk, Recharts (for health trend chart), react-syntax-highlighter
- Server: Node.js, Fastify, TypeScript, Prisma, Postgres, Server-Sent Events for real-time
- Agent: Python, FastAPI, LangGraph, Groq API, ripgrep (subprocess), tree-sitter Python bindings, GitHub REST API (via httpx), PyPI JSON API, npm registry API
- DB: Postgres (Docker locally, Neon free tier in prod)
- Auth: Clerk
- Notifications: Slack webhook (incoming webhook, no bot needed, dead simple)

## Critical design rules
1. Fix generation must NEVER be applied to the actual repo directly. Always work on a temporary git branch. Only open a PR — never auto-merge.
2. If verification (tests) fail twice, the PR Author agent still opens a PR but marks it clearly as "needs human review — tests did not pass after automated fix" with the test failure output attached. Never silently fail.
3. All structured LLM output must be demanded as "ONLY raw JSON, no markdown, no explanation text" and extracted via regex before `json.loads`. Groq models always add fences or text otherwise — this lesson is from SentinelEval and SupplyGuard, apply it automatically.
4. Run Python scripts as modules from project root (`python -m folder.filename`). Never as direct script paths.
5. Environment variables for all secrets. Never hardcode. Never commit `.env`.
6. Multi-tenancy: every server query scoped by orgId. Every agent run scoped by repoId.

## Working Rules
1. One phase at a time. Stop after each phase checkpoint. Wait for confirmation.
2. Do not build Phase N+1 features while building Phase N.
3. Briefly explain any schema change or new file before creating it.
4. Keep agent Python code in `agent/`, server TypeScript in `server/`, UI in `web/`. No cross-contamination.
5. UI components: always use shadcn/ui first. Only use raw HTML/div when shadcn has no equivalent.

## Phases
- Phase 0: Manual setup, API spike tests
- Phase 1: Core agent pipeline (Python), tested directly
- Phase 2: Server API + database
- Phase 3: Web UI — auth, dashboard, repo management, real-time pipeline view, PR history
- Phase 4: Deploy + polish + demo

## Current Status
Not started. Begin with Phase 0 only.
