from __future__ import annotations

import argparse
import io
import json
from pathlib import Path
from urllib.parse import unquote

import client
from copy_list import SMALL, WIDE, WIDTHS, copy_all, copy_path, widen, widths_for
from details import details_of
from PIL import Image, ImageOps
from thumbnails import thumbnail_address

LARGEST = 300_000
FETCHED = {SMALL: 960, max(WIDTHS): max(WIDTHS)}
QUALITIES = (60, 50, 40, 30)


def packed(picture: Image.Image) -> tuple[bytes, Image.Image]:
    for quality in QUALITIES:
        content = io.BytesIO()
        picture.save(content, "webp", quality=quality, method=6)
        if content.tell() <= LARGEST:
            return content.getvalue(), picture
    return packed(resized_to(picture, round(picture.width * 0.8)))


def resized_to(picture: Image.Image, width: int) -> Image.Image:
    return picture.resize((width, round(picture.height * width / picture.width)), Image.Resampling.LANCZOS)


def resized(original: bytes, width: int) -> Image.Image:
    picture = ImageOps.exif_transpose(Image.open(io.BytesIO(original))).convert("RGB")
    return picture if picture.width <= width else resized_to(picture, width)


def fetched(image: dict, width: int) -> bytes:
    narrower = image["width"] if image["width"] >= width else image["width"] - 1
    return client.request_bytes(thumbnail_address(title_of(image), min(width, narrower)))


def title_of(image: dict) -> str:
    return unquote(image["page_url"].rsplit("/wiki/", 1)[1]).replace("_", " ")


def saved(root: Path, code: str, number: int, width: int, original: bytes) -> dict[str, int]:
    content, picture = packed(resized(original, width))
    path = copy_path(root, code, number, width)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    return {"width": picture.width, "height": picture.height}


def make_wide(root: Path, code: str, image: dict) -> dict[str, int]:
    title = title_of(image)
    width = details_of([title])[title]["width"]
    original = client.request_bytes(thumbnail_address(title, WIDE if width > WIDE else width - 1))
    return saved(root, code, image["id"], WIDE, original)


def make(root: Path, code: str, image: dict) -> dict[str, int | bool]:
    widths = widths_for(image["kind"])
    original = fetched(image, FETCHED[max(widths)])
    size = [saved(root, code, image["id"], width, original) for width in widths][-1]
    return size | {"small": True} if widths == (SMALL,) else size


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    parser.add_argument("--most", type=int)
    parser.add_argument("--wide", nargs="+", metavar="id")
    options = parser.parse_args()
    if options.wide:
        print(json.dumps(widen(options.region, options.wide, make_wide)))
        return
    report = copy_all(options.region, make, most=options.most)
    print(json.dumps(report))
    if report["failed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
