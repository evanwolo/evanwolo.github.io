# Photo gallery

The gallery uses this [Google Drive folder](https://drive.google.com/drive/folders/1SoYlmwNZCy2RtOkhjt_zc7ywW74UOKIo), configured in `gallery-source.json`.

Upload photos directly into the folder. The site uses natural filename order; use names such as `01 - Rochester.jpg` to choose the order. Filenames become titles, with the numeric prefix and extension removed. A file's Drive description becomes its caption and alternative text. Write descriptions that explain the image. Subfolders and shortcuts are excluded. JPEG, PNG, WebP, AVIF, GIF, and TIFF are supported; animated files use the first frame. Export HEIC photos as JPEG first.

## One-time activation

1. Keep this dedicated folder shared as **Anyone with the link — Viewer**. Upload only photos intended for the public portfolio. Restricted files cannot be downloaded by the sync.
2. In [Google Cloud Console](https://console.cloud.google.com/apis/library/drive.googleapis.com), choose or create a project and enable **Google Drive API**.
3. Under **APIs & Services → Credentials**, create a dedicated API key. Under its **API restrictions**, restrict it to **Google Drive API**. GitHub-hosted runners do not have fixed IPs, so a browser referrer restriction will not work here. This key stays in GitHub Actions and is never shipped to visitors. No OAuth client or service-account key is needed for this public folder.
4. In this repository's **Settings → Secrets and variables → Actions**, add a repository secret named `GOOGLE_DRIVE_API_KEY`. Paste the key there, not in a repository file or chat.
5. In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. Commit/push these changes to `main`, then run **Actions → Publish site and sync photos → Run workflow**.

After activation, uploads, renames, description changes, and removals appear after the next successful scheduled deployment. The workflow runs at minutes 17 and 47 each hour; GitHub may delay scheduled jobs. Run it manually for an earlier update. Scheduled workflows run from the default branch; GitHub disables schedules in public repositories after 60 days without repository activity, so re-enable the workflow if necessary. The workflow assumes the default branch is `main`.

The workflow downloads originals during the build, rotates them correctly, removes embedded metadata including EXIF/GPS, and produces WebP images up to 2400 px and thumbnails up to 900 px. Generated images live only in the deployment artifact, keeping the Git repository small. Visitors load everything from GitHub Pages, with no Drive login or API key. Downloads are limited to 40 MB per image and 300 photos per folder.

An unavailable folder, failed download, or corrupt supported image fails the build and leaves the previous deployment online. An accessible empty folder publishes an empty gallery. Unsupported image types are skipped with a workflow warning. Removing a photo removes it from the next site build; previously downloaded copies cannot be recalled.

Before activation, the site displays **Photos coming soon.** If the API key is absent, the workflow publishes the site with that empty gallery and logs a setup warning. `gallery.json` in the checkout is the empty source fallback; the workflow generates the populated version in `_site`.

## Local preview

To preview the empty state, run `python -m http.server 8000 --bind 127.0.0.1` from the repository and open `http://127.0.0.1:8000/#gallery-section`.

To preview real Drive images, install `scripts/requirements-gallery.txt`, copy the site's HTML, JSON, and assets into `_site`, set `GOOGLE_DRIVE_API_KEY` in your shell environment, and run `python scripts/sync_gallery.py --output _site`. Serve `_site` over HTTP. Never put the key in source files.

Run the offline sync checks with `python -m unittest discover -s tests -v`.

## References

- [Google: list files in a public folder with an API key](https://developers.google.com/workspace/drive/api/guides/search-files#list_files_in_a_public_folder)
- [Google: download file content](https://developers.google.com/workspace/drive/api/guides/manage-downloads)
- [GitHub: custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub: scheduled workflow behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
