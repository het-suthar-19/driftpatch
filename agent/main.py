from fastapi import BackgroundTasks, FastAPI
from pydantic import BaseModel

from agent.orchestrator.pipeline import run_pipeline

app = FastAPI(title="DriftPatch Agent Service")


class WatchedPackageIn(BaseModel):
    name: str
    source: str
    lastKnownVersion: str
    repo: str | None = None


class RunPipelineRequest(BaseModel):
    repo: str
    watched_packages: list[WatchedPackageIn]
    run_id: str
    server_callback_url: str


def _to_agent_shape(package: WatchedPackageIn) -> dict:
    return {
        "name": package.name,
        "source": package.source,
        "last_known_version": package.lastKnownVersion,
        "repo": package.repo,
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/run-pipeline")
def trigger_pipeline(request: RunPipelineRequest, background_tasks: BackgroundTasks):
    watched_packages = [_to_agent_shape(pkg) for pkg in request.watched_packages]

    background_tasks.add_task(
        run_pipeline,
        repo=request.repo,
        watched_packages=watched_packages,
        run_id=request.run_id,
        server_callback_url=request.server_callback_url,
    )

    return {"status": "started", "run_id": request.run_id}
