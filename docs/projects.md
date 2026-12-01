# Automatic GitHub projects

The Pages workflow fetches public repositories owned by `evanwolo` on every push to `main`, manual run, and scheduled run (minutes 17 and 47 each hour). GitHub may delay scheduled runs or disable them after 60 days of inactivity in a public repository.

[projects-source.json](../projects-source.json) selects the username, whether to include forks or archived repositories, and repository names to exclude. Exclusions accept a repository name or `owner/name`, case-insensitively. These filters apply to automatically discovered repositories.

[projects.json](../projects.json) holds curated entries. These remain first, in their existing order, with all custom descriptions, images, technologies, and case studies preserved. A matching repository URL or project ID prevents a duplicate automatic card. To customize an imported repo, add an entry with its GitHub repository URL to this file.

Additional repositories appear newest-pushed first, using their GitHub names, descriptions, primary languages, and topics. Repositories without descriptions show “Public GitHub repository.” Update a repository's About section on GitHub to change its automatic summary. No project results or technical case studies are inferred.

The sync writes the merged list to `_site/projects.json` in the deployment artifact; it never overwrites the curated source. Both the homepage and full portfolio read the merged list. A repository removed or made private disappears from automatic results on the next successful publish. Curated entries remain until manually removed.

The workflow uses its built-in GitHub token; no new secret is needed. Visitors load static JSON from Pages and do not call GitHub's API. An API failure fails the build and keeps the previous deployment online.

To generate a local preview, run `python scripts/sync_projects.py --output _site` and serve a prepared `_site` directory. Without `GH_TOKEN`, local runs use GitHub's lower unauthenticated API limit. Run offline checks with `python -m unittest discover -s tests -v`.
