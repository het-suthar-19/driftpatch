import json
import os

from dotenv import load_dotenv
from groq import Groq

from agent.tools.code_search import read_file

load_dotenv()

GROQ_MODEL = "llama-3.3-70b-versatile"

_groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def _extract_json_block(response_text: str) -> dict:
    start = response_text.find("{")
    end = response_text.rfind("}")
    if start == -1 or end == -1 or end < start:
        raise ValueError("No JSON object found in response")
    return json.loads(response_text[start : end + 1])


def _coerce_changes_made(value) -> str:
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return "\n".join(f"- {item}" for item in value)
    if value is None:
        return ""
    return str(value)


def _generate_fix_for_file(
    file_path: str,
    original_content: str,
    affected_lines: list,
    deprecated_patterns: list,
    new_patterns: list,
    migration_summary: str,
) -> dict:
    prompt = (
        f"File path: {file_path}\n\n"
        f"Complete file content:\n{original_content}\n\n"
        f"Affected lines and required changes: {affected_lines}\n\n"
        f"Deprecated API patterns: {deprecated_patterns}\n\n"
        f"New replacement patterns: {new_patterns}\n\n"
        f"Migration guidance: {migration_summary}\n\n"
        "You are a code migration expert. Rewrite the following file to replace all "
        "deprecated API usages with their modern equivalents as described. Make ONLY "
        "the necessary changes — do not reformat, reorganize, or change anything else. "
        'Return ONLY raw JSON: {"updated_content": "the complete updated file content as '
        'a string", "changes_made": "a human-readable bullet list of exactly what was changed"}'
    )

    response = _groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role": "user", "content": prompt}],
    )
    response_text = response.choices[0].message.content

    try:
        parsed = _extract_json_block(response_text)
        updated_content = parsed["updated_content"]
        if not isinstance(updated_content, str):
            raise ValueError("updated_content was not a string")
        return {
            "updated_content": updated_content,
            "changes_made": _coerce_changes_made(parsed.get("changes_made", "")),
        }
    except Exception:
        return {
            "updated_content": original_content,
            "changes_made": "FIX GENERATION FAILED — manual review required",
        }


def generate_fixes(impact_report: dict, local_repo_path: str) -> list[dict]:
    change_event = impact_report.get("change_event", {})
    deprecated_patterns = change_event.get("deprecated_patterns", [])
    new_patterns = change_event.get("new_patterns", [])
    migration_summary = change_event.get("migration_summary", "")

    fixes = []
    for affected_file in impact_report.get("affected_files", []):
        file_path = affected_file["file"]
        original_content = read_file(file_path)

        result = _generate_fix_for_file(
            file_path,
            original_content,
            affected_file.get("affected_lines", []),
            deprecated_patterns,
            new_patterns,
            migration_summary,
        )

        updated_content = result["updated_content"]
        if updated_content != original_content:
            fixes.append(
                {
                    "file": file_path,
                    "original_content": original_content,
                    "updated_content": updated_content,
                    "changes_made": result["changes_made"],
                }
            )

    return fixes
