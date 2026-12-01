"""Merge public GitHub repositories with curated projects for the Pages artifact."""

import argparse
import json
import os
from pathlib import Path
import re
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]


def fetch_repositories(username, token=""):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]{0,38}", username):
        raise ValueError("Invalid GitHub username")
    repositories = []
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "portfolio-project-sync",
               "X-GitHub-Api-Version": "2022-11-28"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    page = 1
    while True:
        query = urlencode({"type": "owner", "sort": "pushed", "per_page": 100, "page": page})
        request = Request(f"https://api.github.com/users/{username}/repos?{query}", headers=headers)
        with urlopen(request, timeout=30) as response:
            batch = json.load(response)
        if not isinstance(batch, list):
            raise ValueError("GitHub did not return a repository list")
        repositories.extend(batch)
        if len(batch) < 100:
            return repositories
        page += 1


def repository_key(url):
    parsed = urlparse(url or "")
    if parsed.scheme == "https" and parsed.netloc.lower() == "github.com":
        return parsed.path.strip("/").removesuffix(".git").lower()
    return ""


def merge_projects(curated, repositories, config):
    """Keep curated entries first and unchanged; append eligible repos once."""
    username = config["username"].lower()
    excluded = {name.lower() for name in config.get("exclude", [])}
    seen = {repository_key(project.get("repository")) for project in curated}
    ids = {project["id"] for project in curated}
    projects = list(curated)
    for repo in sorted(repositories, key=lambda item: (item.get("pushed_at") or "", item["name"].lower()), reverse=True):
        name = repo["name"]
        key = f"{username}/{name.lower()}"
        if (repo.get("private") or repo.get("visibility", "public") != "public"
                or repo.get("owner", {}).get("login", "").lower() != username
                or (repo.get("fork") and not config.get("includeForks", False))
                or (repo.get("archived") and not config.get("includeArchived", False))
                or name.lower() in excluded or key in excluded or key in seen):
            continue
        # Existing IDs also identify curated repos that have no repository URL yet.
        if name in ids:
            continue
        project_id = f"github-{name}"
        while project_id in ids:
            project_id = f"github-{project_id}"
        description = (repo.get("description") or "").strip() or "Public GitHub repository."
        language = repo.get("language")
        projects.append({
            "id": project_id,
            "name": name,
            "repository": f"https://github.com/{config['username']}/{name}",
            "description": description,
            "summary": description,
            "technologies": [{"name": language}] if language else [],
            "tags": repo.get("topics") or [],
        })
        seen.add(key)
        ids.add(project_id)
    return projects


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "_site", help="Static site directory")
    args = parser.parse_args()
    config = json.loads((ROOT / "projects-source.json").read_text(encoding="utf-8"))
    curated = json.loads((ROOT / "projects.json").read_text(encoding="utf-8"))
    repositories = fetch_repositories(config["username"], os.environ.get("GH_TOKEN", ""))
    projects = merge_projects(curated, repositories, config)
    # Only write after every page has loaded, so API failures cannot publish partial data.
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "projects.json").write_text(json.dumps(projects, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Published {len(curated)} curated projects and {len(projects) - len(curated)} GitHub repositories.")


if __name__ == "__main__":
    main()
