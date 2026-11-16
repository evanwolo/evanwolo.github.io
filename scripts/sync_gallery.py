"""Build static gallery assets from one publicly shared Google Drive folder."""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen
import warnings

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
API = "https://www.googleapis.com/drive/v3/files"
MAX_DOWNLOAD = 40 * 1024 * 1024
MAX_PHOTOS = 300
PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/tiff"}
warnings.simplefilter("error", Image.DecompressionBombWarning)


class GalleryError(Exception):
    pass


def folder_details(url):
    parsed = urlparse(url)
    match = re.fullmatch(r"/drive/(?:u/\d+/)?folders/([\w-]+)/?", parsed.path)
    if parsed.scheme != "https" or parsed.netloc != "drive.google.com" or not match:
        raise GalleryError("gallery-source.json must contain a Google Drive folder URL.")
    return match[1], parse_qs(parsed.query).get("resourcekey", [""])[0]


class Drive:
    def __init__(self, api_key, folder_id, resource_key=""):
        self.api_key = api_key
        self.folder_id = folder_id
        self.resource_key = resource_key

    def request(self, path="", params=None, resource_key="", limit=10 * 1024 * 1024):
        headers = {"X-Goog-Api-Key": self.api_key}
        keys = []
        if self.resource_key:
            keys.append(f"{self.folder_id}/{self.resource_key}")
        if resource_key:
            keys.append(f"{path.strip('/')}/{resource_key}")
        if keys:
            headers["X-Goog-Drive-Resource-Keys"] = ",".join(keys)
        request = Request(API + path + "?" + urlencode(params or {}), headers=headers)
        for attempt in range(3):
            try:
                with urlopen(request, timeout=60) as response:
                    data = response.read(limit + 1)
                if len(data) > limit:
                    raise GalleryError("A Drive response exceeded the download limit (40 MB per photo).")
                return data
            except HTTPError as error:
                if error.code in {429, 500, 502, 503, 504} and attempt < 2:
                    time.sleep(2 ** attempt)
                    continue
                # Do not print request URLs, response bodies, or credentials to Actions logs.
                raise GalleryError(
                    f"Drive returned HTTP {error.code}. Check the public folder, API key, and Drive API access."
                ) from None
            except (URLError, TimeoutError):
                if attempt < 2:
                    time.sleep(2 ** attempt)
                    continue
                raise GalleryError("Could not reach Google Drive; the previous deployment is unchanged.") from None

    def metadata(self, path="", params=None):
        return json.loads(self.request(path, params))

    def photos(self):
        folder = self.metadata("/" + self.folder_id, {
            "fields": "mimeType,trashed", "supportsAllDrives": "true",
        })
        if folder.get("mimeType") != "application/vnd.google-apps.folder" or folder.get("trashed"):
            raise GalleryError("The source must be an accessible, non-trashed folder.")
        files = []
        page_token = None
        seen_tokens = set()
        while True:
            params = {
                "q": f"'{self.folder_id}' in parents and trashed = false and mimeType contains 'image/'",
                "fields": "nextPageToken,incompleteSearch,files(id,name,mimeType,description,resourceKey)",
                "orderBy": "name_natural", "pageSize": "100",
                "supportsAllDrives": "true", "includeItemsFromAllDrives": "true",
            }
            if page_token:
                params["pageToken"] = page_token
            page = self.metadata(params=params)
            if page.get("incompleteSearch"):
                raise GalleryError("Drive returned an incomplete folder listing; refusing a partial gallery.")
            for file in page.get("files", []):
                if file.get("mimeType") in PHOTO_TYPES:
                    if not re.fullmatch(r"[\w-]+", file.get("id", "")):
                        raise GalleryError("Drive returned an invalid photo ID.")
                    files.append(file)
                else:
                    print("Skipping an unsupported image type; use JPEG, PNG, WebP, AVIF, GIF, or TIFF.")
            if len(files) > MAX_PHOTOS:
                raise GalleryError(f"The folder exceeds the {MAX_PHOTOS}-photo gallery limit.")
            page_token = page.get("nextPageToken")
            if not page_token:
                return files
            if page_token in seen_tokens:
                raise GalleryError("Drive repeated a page token; refusing a partial gallery.")
            seen_tokens.add(page_token)


def render_photo(raw, photo, destination):
    digest = hashlib.sha256(raw).hexdigest()[:16]
    identifier = hashlib.sha256(photo["id"].encode()).hexdigest()[:12]
    name = f"{identifier}-{digest}"
    with Image.open(io.BytesIO(raw)) as original:
        # First frame only. Rotate before resizing, and discard EXIF/GPS and other metadata.
        image = ImageOps.exif_transpose(original).convert("RGB")
        full = image.copy()
        full.thumbnail((2400, 2400), Image.Resampling.LANCZOS)
        thumb = image.copy()
        thumb.thumbnail((900, 900), Image.Resampling.LANCZOS)
        for output, suffix in ((full, ""), (thumb, "-thumb")):
            output.info.clear()
            output.save(destination / f"{name}{suffix}.webp", "WEBP", quality=84, method=6)
    title = re.sub(r"^\d{1,3}\s*[-_]\s*", "", Path(photo["name"]).stem).replace("_", " ").strip() or "Untitled photo"
    description = photo.get("description", "").strip()
    return {
        "src": f"assets/gallery/{name}.webp",
        "thumbnail": f"assets/gallery/{name}-thumb.webp",
        "title": title,
        "alt": description or title,
        "caption": description,
        "width": full.width,
        "height": full.height,
    }


def sync(drive, output):
    output = Path(output).resolve()
    if not (output / "index.html").is_file():
        raise GalleryError("Prepare the static site output before syncing photos.")
    destination = output / "assets" / "gallery"
    if destination.is_symlink() or not destination.resolve().is_relative_to(output):
        raise GalleryError("The gallery output must stay inside the static site directory.")
    files = drive.photos()
    # Complete every download and conversion before replacing any previous gallery.
    with tempfile.TemporaryDirectory(prefix="gallery-", dir=output) as temporary:
        staged = Path(temporary) / "gallery"
        staged.mkdir()
        photos = []
        for photo in files:
            raw = drive.request("/" + photo["id"], {"alt": "media", "supportsAllDrives": "true"},
                                resource_key=photo.get("resourceKey", ""), limit=MAX_DOWNLOAD)
            try:
                photos.append(render_photo(raw, photo, staged))
            except (OSError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning):
                raise GalleryError("A photo could not be decoded safely; the previous gallery is unchanged.") from None
        if destination.exists():
            shutil.rmtree(destination)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(staged), str(destination))
        (output / "gallery.json").write_text(json.dumps({"photos": photos}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Synced {len(photos)} photos from Google Drive.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "_site")
    args = parser.parse_args()
    api_key = os.environ.get("GOOGLE_DRIVE_API_KEY", "").strip()
    if not api_key:
        raise GalleryError("Add the GOOGLE_DRIVE_API_KEY repository Actions secret before syncing.")
    source = json.loads((ROOT / "gallery-source.json").read_text(encoding="utf-8"))
    folder_id, resource_key = folder_details(source["folderUrl"])
    sync(Drive(api_key, folder_id, resource_key), args.output)


if __name__ == "__main__":
    try:
        main()
    except (GalleryError, OSError, ValueError, KeyError) as error:
        print(f"Gallery sync failed: {error}", file=sys.stderr)
        sys.exit(1)
