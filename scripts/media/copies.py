from __future__ import annotations

import argparse
import io
import json
from pathlib import Path
from urllib.parse import unquote

import client
from copy_list import copy_all, copy_path
from PIL import Image, ImageOps
from thumbnails import thumbnail_address

WIDTHS = (640, 1280)
LARGEST = 300_000
QUALITIES = (60, 50, 40, 30)


def packed(picture: Image.Image) -> bytes:
    for quality in QUALITIES:
        content = io.BytesIO()
        picture.save(content, "webp", quality=quality, method=6)
        if content.tell() <= LARGEST:
            return content.getvalue()
    raise ValueError(f"no quality keeps a picture of {picture.size} under {LARGEST} bytes")


def resized(original: bytes, width: int) -> Image.Image:
    picture = ImageOps.exif_transpose(Image.open(io.BytesIO(original))).convert("RGB")
    if picture.width <= width:
        return picture
    return picture.resize((width, round(picture.height * width / picture.width)), Image.Resampling.LANCZOS)


def fetched(image: dict) -> bytes:
    title = unquote(image["page_url"].rsplit("/wiki/", 1)[1])
    narrower = image["width"] if image["width"] >= max(WIDTHS) else image["width"] - 1
    return client.request_bytes(thumbnail_address(title, min(max(WIDTHS), narrower)))


def make(root: Path, code: str, image: dict) -> dict[str, int]:
    original = fetched(image)
    size = {}
    for width in WIDTHS:
        picture = resized(original, width)
        path = copy_path(root, code, image["id"], width)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(packed(picture))
        size = {"width": picture.width, "height": picture.height}
    return size


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    parser.add_argument("--most", type=int)
    options = parser.parse_args()
    print(json.dumps(copy_all(options.region, make, most=options.most)))


if __name__ == "__main__":
    main()
