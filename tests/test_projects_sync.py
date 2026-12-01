import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError


SPEC = importlib.util.spec_from_file_location("sync_projects", Path(__file__).resolve().parents[1] / "scripts/sync_projects.py")
projects = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(projects)


def repo(name, **fields):
    return {"name": name, "owner": {"login": "evanwolo"}, "private": False,
            "pushed_at": "2026-11-30T12:00:00Z", **fields}


class ProjectSyncTests(unittest.TestCase):
    def test_preserves_curated_and_filters_repos(self):
        curated = [{"id": "featured", "repository": "https://github.com/EvanWolo/Featured.git/",
                    "summary": "Custom copy", "image": {"src": "custom.png"}},
                   {"id": "local-only", "repository": None}]
        repositories = [repo("featured"), repo("local-only"), repo("private", private=True),
                        repo("fork", fork=True), repo("archive", archived=True), repo("excluded"),
                        repo("other-owner", owner={"login": "someone-else"}),
                        repo("internal", visibility="internal"), repo("new", description="From GitHub", language="Python", topics=["data"])]
        config = {"username": "evanwolo", "exclude": ["EVANWOLO/EXCLUDED"]}
        result = projects.merge_projects(curated, repositories, config)
        self.assertEqual(result[:2], curated)
        self.assertEqual(len(result), 3)
        self.assertEqual(result[-1]["summary"], "From GitHub")
        self.assertEqual(result[-1]["technologies"], [{"name": "Python"}])
        self.assertEqual(result[-1]["tags"], ["data"])

    def test_order_missing_metadata_and_id_collision(self):
        curated = [{"id": "github-new", "repository": None}]
        repositories = [repo("old", pushed_at=None), repo("new"), repo("new")]
        result = projects.merge_projects(curated, repositories, {"username": "evanwolo"})
        self.assertEqual([p["name"] for p in result[1:]], ["new", "old"])
        self.assertEqual(len({p["id"] for p in result}), 3)
        self.assertEqual(result[1]["description"], "Public GitHub repository.")
        self.assertEqual(result[1]["technologies"], [])

    def test_opt_in_filters(self):
        result = projects.merge_projects([], [repo("fork", fork=True), repo("old", archived=True)],
                                         {"username": "evanwolo", "includeForks": True, "includeArchived": True})
        self.assertEqual(len(result), 2)

    def test_pagination_and_authentication(self):
        with patch.object(projects, "urlopen", side_effect=[io.BytesIO(json.dumps([repo(str(i)) for i in range(100)]).encode()),
                                                          io.BytesIO(json.dumps([repo("last")]).encode())]) as request:
            result = projects.fetch_repositories("evanwolo", "test-token")
        self.assertEqual(len(result), 101)
        self.assertIn("page=2", request.call_args.args[0].full_url)
        self.assertEqual(request.call_args.args[0].get_header("Authorization"), "Bearer test-token")

    def test_api_failure_does_not_replace_output(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "projects.json"
            output.write_text("previous data", encoding="utf-8")
            with patch("sys.argv", ["sync_projects.py", "--output", directory]), patch.object(
                    projects, "fetch_repositories", side_effect=HTTPError("https://api.github.com", 403, "Rate limited", {}, None)):
                with self.assertRaises(HTTPError):
                    projects.main()
            self.assertEqual(output.read_text(encoding="utf-8"), "previous data")


if __name__ == "__main__":
    unittest.main()
