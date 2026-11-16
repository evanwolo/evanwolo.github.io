import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image


MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts" / "sync_gallery.py"
SPEC = importlib.util.spec_from_file_location("sync_gallery", MODULE_PATH)
gallery = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(gallery)


def jpeg():
    output = io.BytesIO()
    image = Image.new("RGB", (1200, 600), "#777777")
    exif = Image.Exif()
    exif[274] = 6  # Rotate 90 degrees clockwise.
    exif[270] = "Private camera metadata"
    image.save(output, "JPEG", exif=exif)
    return output.getvalue()


PHOTO = {"id": "photo-1", "name": "01 - Test_photo.jpg", "mimeType": "image/jpeg", "description": "A test photo."}


class GallerySyncTests(unittest.TestCase):
    def test_folder_urls_and_resource_keys(self):
        self.assertEqual(gallery.folder_details("https://drive.google.com/drive/folders/folder-1?resourcekey=key-1"), ("folder-1", "key-1"))
        for url in ("https://evil.example/drive/folders/id", "https://drive.google.com/file/d/id/view", "https://drive.google.com/drive/folders/id'", "http://drive.google.com/drive/folders/id"):
            with self.subTest(url=url), self.assertRaises(gallery.GalleryError):
                gallery.folder_details(url)

    def test_lists_every_page_even_after_an_empty_page(self):
        drive = gallery.Drive("test-key", "folder-1")
        with patch.object(drive, "metadata", side_effect=[
            {"mimeType": "application/vnd.google-apps.folder"},
            {"files": [], "nextPageToken": "page-2"},
            {"files": [PHOTO]},
        ]) as metadata:
            self.assertEqual(drive.photos(), [PHOTO])
        self.assertEqual(metadata.call_args_list[-1].kwargs["params"]["pageToken"], "page-2")
        self.assertIn("'folder-1' in parents", metadata.call_args_list[-1].kwargs["params"]["q"])

    def test_incomplete_search_is_a_failure(self):
        drive = gallery.Drive("test-key", "folder-1")
        with patch.object(drive, "metadata", side_effect=[
            {"mimeType": "application/vnd.google-apps.folder"},
            {"files": [PHOTO], "incompleteSearch": True},
        ]), self.assertRaises(gallery.GalleryError):
            drive.photos()

    def test_key_stays_in_header_and_downloads_are_bounded(self):
        drive = gallery.Drive("test-secret", "folder-1", "folder-key")
        with patch.object(gallery, "urlopen", return_value=io.BytesIO(b"image")) as request:
            self.assertEqual(drive.request("/photo-1", {"alt": "media"}, resource_key="photo-key"), b"image")
        sent = request.call_args.args[0]
        self.assertNotIn("test-secret", sent.full_url)
        self.assertEqual(sent.get_header("X-goog-api-key"), "test-secret")
        self.assertEqual(sent.get_header("X-goog-drive-resource-keys"), "folder-1/folder-key,photo-1/photo-key")
        with patch.object(gallery, "urlopen", return_value=io.BytesIO(b"too large")), self.assertRaises(gallery.GalleryError):
            drive.request(limit=2)

    def test_converts_orients_and_strips_metadata(self):
        with tempfile.TemporaryDirectory() as directory:
            destination = Path(directory)
            data = gallery.render_photo(jpeg(), PHOTO, destination)
            self.assertEqual((data["width"], data["height"]), (600, 1200))
            self.assertEqual(data["title"], "Test photo")
            self.assertEqual(data["alt"], "A test photo.")
            for field in ("src", "thumbnail"):
                with Image.open(destination / Path(data[field]).name) as image:
                    self.assertEqual(image.format, "WEBP")
                    self.assertEqual(len(image.getexif()), 0)
                    self.assertNotIn("xmp", image.info)
                    self.assertNotIn("icc_profile", image.info)
                    if field == "thumbnail":
                        self.assertEqual(image.size, (450, 900))

    def test_failed_conversion_preserves_previous_gallery(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / "index.html").write_text("site")
            (output / "gallery.json").write_text("previous manifest")
            assets = output / "assets" / "gallery"
            assets.mkdir(parents=True)
            (assets / "old.webp").write_bytes(b"previous image")
            drive = gallery.Drive("test-key", "folder-1")
            with patch.object(drive, "photos", return_value=[PHOTO, {**PHOTO, "id": "photo-2"}]), patch.object(drive, "request", side_effect=[jpeg(), b"corrupt"]), self.assertRaises(gallery.GalleryError):
                gallery.sync(drive, output)
            self.assertEqual((output / "gallery.json").read_text(), "previous manifest")
            self.assertEqual((assets / "old.webp").read_bytes(), b"previous image")
            self.assertFalse(list(output.glob("gallery-*")))

    def test_success_replaces_removed_photos_and_is_deterministic(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / "index.html").write_text("site")
            drive = gallery.Drive("test-key", "folder-1")
            with patch.object(drive, "photos", return_value=[PHOTO]), patch.object(drive, "request", return_value=jpeg()):
                gallery.sync(drive, output)
                first = (output / "gallery.json").read_bytes()
                gallery.sync(drive, output)
                self.assertEqual((output / "gallery.json").read_bytes(), first)
            data = json.loads(first)
            self.assertEqual(len(data["photos"]), 1)
            self.assertTrue((output / data["photos"][0]["src"]).is_file())
            with patch.object(drive, "photos", return_value=[]):
                gallery.sync(drive, output)
            self.assertEqual(json.loads((output / "gallery.json").read_text()), {"photos": []})
            self.assertEqual(list((output / "assets" / "gallery").iterdir()), [])


if __name__ == "__main__":
    unittest.main()
