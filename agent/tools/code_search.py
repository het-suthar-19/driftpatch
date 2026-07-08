import json
import os
import subprocess


def search_with_ripgrep(pattern: str, directory: str) -> list[dict]:
    try:
        result = subprocess.run(
            ["rg", "--json", "--type", "py", "--type", "js", "--type", "ts", pattern, directory],
            capture_output=True,
            text=True,
            timeout=30,
        )
    except (subprocess.TimeoutExpired, FileNotFoundError):
        return []

    matches = []
    for line in result.stdout.splitlines():
        if not line.strip():
            continue
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get("type") != "match":
            continue
        data = event.get("data", {})
        matches.append(
            {
                "file": data.get("path", {}).get("text", ""),
                "line_number": data.get("line_number", 0),
                "line_content": data.get("lines", {}).get("text", "").rstrip("\n"),
            }
        )
    return matches


def read_file(path: str) -> str:
    if not os.path.isfile(path):
        return ""
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def write_file(path: str, content: str) -> None:
    parent = os.path.dirname(path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def get_file_extension(path: str) -> str:
    return os.path.splitext(path)[1].lstrip(".")
