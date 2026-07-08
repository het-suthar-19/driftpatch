import os

from dotenv import load_dotenv

from agent.tools.code_search import search_with_ripgrep
from agent.tools.github_client import clone_repo_via_git, get_latest_release
from agent.tools.registry_client import get_pypi_latest

load_dotenv()


def main():
    release = get_latest_release("openai/openai-python")
    print("get_latest_release:", release)

    pypi = get_pypi_latest("requests")
    print("get_pypi_latest:", pypi)

    test_repo = os.getenv("TEST_REPO")
    local_path = "agent/tmp/test-repo/"
    clone_repo_via_git(test_repo, local_path)
    print("clone_repo_via_git: cloned to", local_path)

    matches = search_with_ripgrep("import", local_path)
    print("search_with_ripgrep (first 3):", matches[:3])

    print("All tools working")


if __name__ == "__main__":
    main()
