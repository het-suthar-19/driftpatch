import json
import os
from datetime import datetime, timezone
from typing import TypedDict

import httpx
from dotenv import load_dotenv
from langgraph.graph import END, StateGraph

from agent.agents.fix_agent import generate_fixes
from agent.agents.impact_agent import analyze_impact
from agent.agents.pr_agent import publish_pr
from agent.agents.verification_agent import apply_and_verify
from agent.agents.watcher_agent import check_for_changes
from agent.tools.github_client import clone_repo_via_git

load_dotenv()

SCHEDULER_SECRET = os.getenv("SCHEDULER_SECRET")
TERMINAL_STATUSES = {"pr_opened", "no_changes", "no_impact", "error"}


class PipelineState(TypedDict, total=False):
    repo: str
    watched_packages: list[dict]
    local_repo_path: str
    change_events: list[dict]
    current_change_event: dict
    impact_report: dict
    fixes: list[dict]
    verification_result: dict
    pr_url: str
    status: str
    error: str
    run_id: str
    server_callback_url: str


def _notify_server(node_name: str, state: PipelineState, extra_fields: dict | None = None) -> None:
    server_callback_url = state.get("server_callback_url")
    run_id = state.get("run_id")
    if not server_callback_url or not run_id:
        return

    # A node sets state["status"] itself only when it's a terminal outcome
    # (no_changes, no_impact, error, pr_opened). Otherwise this is still an
    # in-progress run, so report node completion as the status.
    status = state.get("status") or f"{node_name}_completed"

    payload: dict = {"status": status}
    if extra_fields:
        payload.update(extra_fields)
    if status in TERMINAL_STATUSES:
        payload["completedAt"] = datetime.now(timezone.utc).isoformat()

    try:
        response = httpx.patch(
            f"{server_callback_url}/pipeline-runs/{run_id}",
            json=payload,
            headers={"x-scheduler-secret": SCHEDULER_SECRET or ""},
            timeout=5,
        )
        if response.status_code >= 400:
            print(f"[pipeline] server callback rejected ({response.status_code}): {response.text}")
    except Exception as e:
        print(f"[pipeline] failed to notify server: {e}")


def _notify_error(node_name: str, state: PipelineState) -> None:
    _notify_server(node_name, state, {"errorMessage": state.get("error", "")})


def watch_node(state: PipelineState) -> PipelineState:
    try:
        change_events = check_for_changes(state["watched_packages"])
        state["change_events"] = change_events
        if not change_events:
            state["status"] = "no_changes"
        else:
            state["current_change_event"] = change_events[0]
    except Exception as e:
        state["status"] = "error"
        state["error"] = str(e)
        _notify_error("watch_node", state)
        return state

    extra_fields = {}
    if state.get("current_change_event"):
        extra_fields["changeEventJson"] = json.dumps(state["current_change_event"])

    _notify_server("watch_node", state, extra_fields)
    return state


def clone_node(state: PipelineState) -> PipelineState:
    try:
        local_path = f"agent/tmp/{state['repo'].replace('/', '_')}"
        local_repo_path = clone_repo_via_git(state["repo"], local_path)
        state["local_repo_path"] = local_repo_path
    except Exception as e:
        state["status"] = "error"
        state["error"] = str(e)
        _notify_error("clone_node", state)
        return state

    _notify_server("clone_node", state)
    return state


def analyze_node(state: PipelineState) -> PipelineState:
    try:
        impact_report = analyze_impact(state["local_repo_path"], state["current_change_event"])
        state["impact_report"] = impact_report
        if impact_report.get("total_files_affected", 0) == 0:
            state["status"] = "no_impact"
    except Exception as e:
        state["status"] = "error"
        state["error"] = str(e)
        _notify_error("analyze_node", state)
        return state

    _notify_server("analyze_node", state, {"impactReportJson": json.dumps(state["impact_report"])})
    return state


def fix_node(state: PipelineState) -> PipelineState:
    try:
        fixes = generate_fixes(state["impact_report"], state["local_repo_path"])
        state["fixes"] = fixes
    except Exception as e:
        state["status"] = "error"
        state["error"] = str(e)
        _notify_error("fix_node", state)
        return state

    _notify_server("fix_node", state, {"fixesJson": json.dumps(state["fixes"])})
    return state


def verify_node(state: PipelineState) -> PipelineState:
    try:
        branch_name = f"driftpatch/{state['current_change_event']['package']}-fix"
        verification_result = apply_and_verify(
            state["fixes"], state["local_repo_path"], state["repo"], branch_name
        )
        state["verification_result"] = verification_result
    except Exception as e:
        state["status"] = "error"
        state["error"] = str(e)
        _notify_error("verify_node", state)
        return state

    _notify_server("verify_node", state)
    return state


def publish_node(state: PipelineState) -> PipelineState:
    try:
        pr_url = publish_pr(
            state["verification_result"], state["current_change_event"], state["repo"]
        )
        state["pr_url"] = pr_url
        state["status"] = "pr_opened"
    except Exception as e:
        state["status"] = "error"
        state["error"] = str(e)
        _notify_error("publish_node", state)
        return state

    _notify_server("publish_node", state, {"prUrl": state.get("pr_url")})
    return state


def _route_after_watch(state: PipelineState) -> str:
    if state.get("status") in ("error", "no_changes"):
        return END
    return "clone_node"


def _route_after_clone(state: PipelineState) -> str:
    if state.get("status") == "error":
        return END
    return "analyze_node"


def _route_after_analyze(state: PipelineState) -> str:
    if state.get("status") in ("error", "no_impact"):
        return END
    return "fix_node"


def _route_after_fix(state: PipelineState) -> str:
    if state.get("status") == "error":
        return END
    return "verify_node"


def _route_after_verify(state: PipelineState) -> str:
    if state.get("status") == "error":
        return END
    return "publish_node"


def build_graph():
    graph = StateGraph(PipelineState)

    graph.add_node("watch_node", watch_node)
    graph.add_node("clone_node", clone_node)
    graph.add_node("analyze_node", analyze_node)
    graph.add_node("fix_node", fix_node)
    graph.add_node("verify_node", verify_node)
    graph.add_node("publish_node", publish_node)

    graph.set_entry_point("watch_node")

    graph.add_conditional_edges("watch_node", _route_after_watch)
    graph.add_conditional_edges("clone_node", _route_after_clone)
    graph.add_conditional_edges("analyze_node", _route_after_analyze)
    graph.add_conditional_edges("fix_node", _route_after_fix)
    graph.add_conditional_edges("verify_node", _route_after_verify)
    graph.add_edge("publish_node", END)

    return graph.compile()


def run_pipeline(
    repo: str,
    watched_packages: list[dict],
    run_id: str = "",
    server_callback_url: str = "",
) -> dict:
    graph = build_graph()

    initial_state: PipelineState = {
        "repo": repo,
        "watched_packages": watched_packages,
        "run_id": run_id,
        "server_callback_url": server_callback_url,
    }

    final_state = graph.invoke(initial_state)
    return dict(final_state)
