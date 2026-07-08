import json
import os
import re

from dotenv import load_dotenv
from groq import Groq

from agent.tools.code_search import read_file, search_with_ripgrep

load_dotenv()

GROQ_MODEL = "llama-3.3-70b-versatile"

_groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def _find_affected_files(local_repo_path: str, deprecated_patterns: list) -> list:
    files = set()
    for pattern in deprecated_patterns:
        matches = search_with_ripgrep(pattern, local_repo_path)
        for match in matches:
            files.add(match["file"])
    return sorted(files)


def _analyze_file(file_path: str, content: str, deprecated_patterns: list, migration_summary: str) -> dict:
    prompt = (
        f"File path: {file_path}\n\n"
        f"File content:\n{content}\n\n"
        f"Deprecated API patterns: {deprecated_patterns}\n\n"
        f"Migration guidance: {migration_summary}\n\n"
        "Given this file content and these deprecated API patterns, identify exactly "
        "which lines need to be changed and briefly describe what each change requires. "
        'Return ONLY raw JSON: {"affected_lines": [{"line_number": int, "current_code": str, '
        '"needs_change": str}], "overall_assessment": str}'
    )

    response = _groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role": "user", "content": prompt}],
    )
    response_text = response.choices[0].message.content

    try:
        match = re.search(r"\{.*\}", response_text, re.DOTALL)
        parsed = json.loads(match.group(0))

        affected_lines = parsed.get("affected_lines", []) or []
        overall_assessment = parsed.get("overall_assessment", "") or ""

        if not isinstance(affected_lines, list):
            raise ValueError("affected_lines was not a list")
        for entry in affected_lines:
            if not isinstance(entry, dict):
                raise ValueError("affected_lines entry was not an object")
            if not isinstance(entry.get("line_number"), int):
                raise ValueError("affected_lines entry missing valid line_number")
            if not isinstance(entry.get("current_code"), str):
                raise ValueError("affected_lines entry missing valid current_code")
            if not isinstance(entry.get("needs_change"), str):
                raise ValueError("affected_lines entry missing valid needs_change")
        if not isinstance(overall_assessment, str):
            raise ValueError("overall_assessment was not a string")

        return {
            "affected_lines": affected_lines,
            "overall_assessment": overall_assessment,
        }
    except Exception:
        return {
            "affected_lines": [],
            "overall_assessment": "manual review required",
        }


def analyze_impact(local_repo_path: str, change_event: dict) -> dict:
    deprecated_patterns = change_event.get("deprecated_patterns", [])
    affected_files_paths = _find_affected_files(local_repo_path, deprecated_patterns)

    if not affected_files_paths:
        return {
            "total_files_affected": 0,
            "affected_files": [],
            "change_event": change_event,
        }

    affected_files = []
    for file_path in affected_files_paths:
        content = read_file(file_path)
        analysis = _analyze_file(
            file_path, content, deprecated_patterns, change_event.get("migration_summary", "")
        )
        affected_files.append(
            {
                "file": file_path,
                "affected_lines": analysis["affected_lines"],
                "overall_assessment": analysis["overall_assessment"],
            }
        )

    return {
        "total_files_affected": len(affected_files),
        "affected_files": affected_files,
        "change_event": change_event,
    }
