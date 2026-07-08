import json
import os
import re

from dotenv import load_dotenv
from groq import Groq

from agent.tools.registry_client import (
    get_github_release_latest,
    get_npm_latest,
    get_pypi_latest,
)

load_dotenv()

GROQ_MODEL = "llama-3.3-70b-versatile"

_groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def _fetch_latest(package: dict) -> dict:
    source = package["source"]
    if source == "pypi":
        return get_pypi_latest(package["name"])
    if source == "npm":
        return get_npm_latest(package["name"])
    if source == "github":
        return get_github_release_latest(package["repo"])
    return {"version": "unknown", "summary": "", "release_url": ""}


def _analyze_change(name: str, old_version: str, new_version: str, changelog_summary: str) -> dict:
    prompt = (
        f"Package: {name}\n"
        f"Old version: {old_version}\n"
        f"New version: {new_version}\n"
        f"Changelog summary: {changelog_summary}\n\n"
        "Analyze whether this version change is a breaking change or deprecation for "
        "existing code that depends on this package. Extract any deprecated usage "
        "patterns and their replacements.\n\n"
        'Return ONLY a raw JSON object with no markdown formatting, no explanation text, '
        'no code fences. Return exactly: {"is_breaking": true or false, '
        '"deprecated_patterns": ["list", "of", "old", "usage", "patterns"], '
        '"new_patterns": ["list", "of", "new", "replacement", "patterns"], '
        '"migration_summary": "one paragraph explaining what changed and how to update code"}'
    )

    response = _groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role": "user", "content": prompt}],
    )
    response_text = response.choices[0].message.content

    try:
        match = re.search(r"\{.*\}", response_text, re.DOTALL)
        parsed = json.loads(match.group(0))

        deprecated_patterns = parsed.get("deprecated_patterns", []) or []
        new_patterns = parsed.get("new_patterns", []) or []
        migration_summary = parsed.get("migration_summary", "") or ""

        if not isinstance(deprecated_patterns, list) or not all(
            isinstance(item, str) for item in deprecated_patterns
        ):
            raise ValueError("deprecated_patterns was not a list of strings")
        if not isinstance(new_patterns, list) or not all(
            isinstance(item, str) for item in new_patterns
        ):
            raise ValueError("new_patterns was not a list of strings")
        if not isinstance(migration_summary, str):
            raise ValueError("migration_summary was not a string")

        return {
            "is_breaking": bool(parsed.get("is_breaking", False)),
            "deprecated_patterns": deprecated_patterns,
            "new_patterns": new_patterns,
            "migration_summary": migration_summary,
        }
    except Exception:
        return {
            "is_breaking": True,
            "deprecated_patterns": [],
            "new_patterns": [],
            "migration_summary": response_text or "",
        }


def check_for_changes(watched_packages: list[dict]) -> list[dict]:
    change_events = []

    for package in watched_packages:
        latest = _fetch_latest(package)
        latest_version = latest["version"]
        last_known_version = package["last_known_version"]

        if latest_version == last_known_version:
            continue

        analysis = _analyze_change(
            package["name"], last_known_version, latest_version, latest["summary"]
        )

        if analysis["is_breaking"] or analysis["deprecated_patterns"]:
            change_events.append(
                {
                    "package": package["name"],
                    "old_version": last_known_version,
                    "new_version": latest_version,
                    "source": package["source"],
                    "is_breaking": analysis["is_breaking"],
                    "deprecated_patterns": analysis["deprecated_patterns"],
                    "new_patterns": analysis["new_patterns"],
                    "migration_summary": analysis["migration_summary"],
                }
            )

    return change_events
