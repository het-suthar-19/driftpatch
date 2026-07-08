import os

from dotenv import load_dotenv
from git import Repo
from github import Github, GithubException

load_dotenv()

GITHUB_PAT = os.getenv("GITHUB_PAT")

_gh = Github(GITHUB_PAT)


def get_latest_release(repo: str) -> dict:
    try:
        gh_repo = _gh.get_repo(repo)
        try:
            release = gh_repo.get_latest_release()
        except GithubException as e:
            if e.status == 404:
                return {"tag": "0.0.0", "body": "", "published_at": ""}
            raise
        return {
            "tag": release.tag_name,
            "body": release.body or "",
            "published_at": release.published_at.isoformat() if release.published_at else "",
        }
    except Exception as e:
        raise RuntimeError(f"GitHub error in get_latest_release: {str(e)}")


def clone_repo_via_git(repo: str, local_path: str) -> str:
    try:
        remote_url = f"https://{GITHUB_PAT}@github.com/{repo}.git"
        if os.path.isdir(os.path.join(local_path, ".git")):
            git_repo = Repo(local_path)
            git_repo.remotes.origin.pull()
        else:
            Repo.clone_from(remote_url, local_path)
        return local_path
    except Exception as e:
        raise RuntimeError(f"GitHub error in clone_repo_via_git: {str(e)}")


def create_branch(repo: str, branch_name: str, base: str = "main") -> None:
    try:
        gh_repo = _gh.get_repo(repo)
        base_ref = gh_repo.get_branch(base)
        gh_repo.create_git_ref(ref=f"refs/heads/{branch_name}", sha=base_ref.commit.sha)
    except Exception as e:
        raise RuntimeError(f"GitHub error in create_branch: {str(e)}")


def get_file_content(repo: str, path: str, branch: str = "main") -> str:
    try:
        gh_repo = _gh.get_repo(repo)
        content_file = gh_repo.get_contents(path, ref=branch)
        return content_file.decoded_content.decode("utf-8")
    except Exception as e:
        raise RuntimeError(f"GitHub error in get_file_content: {str(e)}")


def update_file(repo: str, path: str, new_content: str, commit_message: str, branch: str) -> str:
    try:
        gh_repo = _gh.get_repo(repo)
        try:
            existing = gh_repo.get_contents(path, ref=branch)
            result = gh_repo.update_file(
                path=path,
                message=commit_message,
                content=new_content,
                sha=existing.sha,
                branch=branch,
            )
        except GithubException as e:
            if e.status == 404:
                result = gh_repo.create_file(
                    path=path,
                    message=commit_message,
                    content=new_content,
                    branch=branch,
                )
            else:
                raise
        return result["commit"].sha
    except Exception as e:
        raise RuntimeError(f"GitHub error in update_file: {str(e)}")


def open_pull_request(repo: str, title: str, body: str, head_branch: str, base: str = "main") -> str:
    try:
        gh_repo = _gh.get_repo(repo)
        pr = gh_repo.create_pull(title=title, body=body, head=head_branch, base=base)
        return pr.html_url
    except Exception as e:
        raise RuntimeError(f"GitHub error in open_pull_request: {str(e)}")
