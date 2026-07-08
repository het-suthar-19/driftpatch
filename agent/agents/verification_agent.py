import json
import os
import subprocess

from agent.tools.code_search import write_file
from agent.tools.github_client import create_branch

TEST_TIMEOUT_SECONDS = 120


def _has_npm_test_script(local_repo_path: str) -> bool:
    package_json_path = os.path.join(local_repo_path, "package.json")
    try:
        with open(package_json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return isinstance(data.get("scripts"), dict) and "test" in data["scripts"]
    except Exception:
        return False


def _run_tests(local_repo_path: str) -> dict:
    has_python_test_config = any(
        os.path.exists(os.path.join(local_repo_path, filename))
        for filename in ("pytest.ini", "pyproject.toml", "setup.cfg")
    )
    has_package_json = os.path.exists(os.path.join(local_repo_path, "package.json"))

    if has_python_test_config:
        command = ["python", "-m", "pytest", "--tb=short", "-q"]
    elif has_package_json and _has_npm_test_script(local_repo_path):
        command = ["npm", "test"]
    else:
        return {"passed": True, "test_output": "No test suite detected"}

    try:
        result = subprocess.run(
            command,
            cwd=local_repo_path,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            timeout=TEST_TIMEOUT_SECONDS,
        )
        return {"passed": result.returncode == 0, "test_output": result.stdout}
    except subprocess.TimeoutExpired as e:
        output = (e.stdout or "") + (e.stderr or "")
        return {"passed": False, "test_output": output or f"Test run timed out after {TEST_TIMEOUT_SECONDS}s"}
    except Exception as e:
        return {"passed": False, "test_output": f"Failed to run tests: {str(e)}"}


def apply_and_verify(
    fixes: list[dict], local_repo_path: str, github_repo: str, branch_name: str
) -> dict:
    create_branch(github_repo, branch_name)

    for fix in fixes:
        write_file(fix["file"], fix["updated_content"])

    test_result = _run_tests(local_repo_path)

    return {
        "passed": test_result["passed"],
        "test_output": test_result["test_output"],
        "branch_name": branch_name,
        "fixes_applied": fixes,
    }
