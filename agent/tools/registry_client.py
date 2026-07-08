import httpx

DEFAULT_RESULT = {"version": "unknown", "summary": "", "release_url": ""}


def get_pypi_latest(package: str) -> dict:
    try:
        response = httpx.get(f"https://pypi.org/pypi/{package}/json", timeout=10.0)
        response.raise_for_status()
        data = response.json()
        info = data.get("info", {})
        version = info.get("version", "unknown")
        return {
            "version": version,
            "summary": info.get("summary") or "",
            "release_url": f"https://pypi.org/project/{package}/{version}/",
        }
    except Exception:
        return dict(DEFAULT_RESULT)


def get_npm_latest(package: str) -> dict:
    try:
        response = httpx.get(f"https://registry.npmjs.org/{package}/latest", timeout=10.0)
        response.raise_for_status()
        data = response.json()
        version = data.get("version", "unknown")
        return {
            "version": version,
            "summary": data.get("description") or "",
            "release_url": f"https://www.npmjs.com/package/{package}/v/{version}",
        }
    except Exception:
        return dict(DEFAULT_RESULT)


def get_github_release_latest(repo: str) -> dict:
    try:
        response = httpx.get(f"https://api.github.com/repos/{repo}/releases/latest", timeout=10.0)
        response.raise_for_status()
        data = response.json()
        body = data.get("body") or ""
        return {
            "version": data.get("tag_name", "unknown"),
            "summary": body[:500],
            "release_url": data.get("html_url") or "",
        }
    except Exception:
        return dict(DEFAULT_RESULT)
