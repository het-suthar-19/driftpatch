# DriftPatch

DriftPatch is an autonomous multi-agent system that watches third-party API changelogs, detects breaking changes affecting a connected GitHub repository, rewrites the broken code, verifies the fix by running tests, and opens a ready-to-merge pull request — with no human involvement beyond reviewing the PR.

A background scheduler (or a manual "Scan now") triggers the pipeline: **Watcher → Impact Analysis → Fix → Verification → PR Author**. The only human touchpoints are a Slack notification and a GitHub PR.

## Architecture

The project is three independently-run services:

```
agent/    Python + FastAPI + LangGraph — the five agents and the pipeline that chains them
server/   Node.js + Fastify + TypeScript + Prisma + Postgres — multi-tenant API, owns all data
web/      Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Clerk — the dashboard
```

`web` never talks to `agent` directly — it calls `server`, which is the only thing with a database connection and the only thing that calls `agent` (fire-and-forget) and accepts its callbacks.

### The five agents (`agent/agents/`)

1. **Watcher** — polls PyPI / npm / GitHub Releases for a watched package's latest version, asks Groq whether the diff is breaking, and emits a structured change event.
2. **Impact Analysis** — clones the target repo, uses ripgrep + the deprecated patterns from the change event to find call sites, and asks Groq to pinpoint exactly which lines need to change.
3. **Fix** — rewrites each affected file via Groq, given the old code, the new API shape, and the migration guidance.
4. **Verification** — applies the fixes to a temp branch and runs the repo's test suite (or reports "no test suite detected").
5. **PR Author** — commits the fix, opens a GitHub PR with a structured description, and posts a Slack notification.

These are wired together in `agent/orchestrator/pipeline.py` as a LangGraph `StateGraph`, and exposed over HTTP by `agent/main.py`.

### Server (`server/`)

Fastify + Prisma + Postgres, authenticated with Clerk. Key routes:

- `POST /orgs` — create-or-fetch the caller's org
- `POST /repos`, `GET /repos/:orgId`, `GET /repos/detail/:id`, `DELETE /repos/:id`
- `POST /repos/:id/scan` — creates a `PipelineRun` row and fires the agent service (non-blocking)
- `GET /pipeline-runs/:repoId`, `GET /pipeline-runs/org/:orgId`, `GET /pipeline-runs/detail/:runId`
- `GET /pipeline-runs/:runId/stream` — Server-Sent Events, polls the run every 2s until it reaches a terminal status
- `PATCH /pipeline-runs/:runId` — how the agent reports progress back; authenticated by a shared `SCHEDULER_SECRET` header instead of Clerk

### Web (`web/`)

Next.js App Router, Clerk-protected. Repository grid with health scores, a repository detail page (run history + live pipeline visualizer via SSE + syntax-highlighted diffs), an org-wide pipeline-runs table, and a deprecation feed.

## Running it locally

You need three terminals plus Postgres.

```bash
# 1. Database (or point DATABASE_URL at a hosted Postgres instead)
docker compose up -d

# 2. Agent service (port 8000)
pip install -r agent/requirements.txt
python -m uvicorn agent.main:app --port 8000

# 3. Server (port 4000)
cd server
npm install
npx prisma migrate dev
npm run dev

# 4. Web (port 3000)
cd web
npm install
npm run dev
```

### Environment variables

Each service reads its own `.env`. Copy the matching `.env.example` and fill in values (a Groq key, a GitHub personal access token, Clerk keys, a Postgres URL):

- `agent/` reads `GROQ_API_KEY`, `GITHUB_PAT`, `SCHEDULER_SECRET` from the repo-root `.env`.
- `server/.env` — `DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `AGENT_SERVICE_URL`, `SCHEDULER_SECRET`, `WEB_URL`.
- `web/.env.local` — `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_API_URL`.

`SCHEDULER_SECRET` must be the same value in the root `.env` (used by `agent/`) and `server/.env` — it's how the agent authenticates its progress callbacks to the server.

## Using it

1. Sign in, connect a repository (its GitHub `owner/repo`, plus the packages to watch — PyPI/npm packages just need a name and last-known version; GitHub-sourced packages also need the upstream `owner/repo` to check releases against).
2. Click **Scan now** on the repo's detail page.
3. Watch the five-stage pipeline update live. A finished run shows the detected change, the generated diff, and a link to the opened PR — or a clear "needs human review" state if verification failed.

## Project status

Core pipeline (all five agents + orchestration), the server API, and the web dashboard are built and wired end-to-end. Known rough edges:

- No background scheduler yet — scans are triggered manually via the "Scan now" button.
- The deprecation feed and pipeline-runs views are read-only; there's no filtering/pagination yet.
- Repositories connected before the "upstream repo" field was added to GitHub-sourced packages need to be reconnected with that field filled in.
