from __future__ import annotations

import argparse
import json

import client
from region import MEDIA, Region, load_region, read, write

FIELDS = (
    "Artist|Attribution|Credit|DateTimeOriginal|GPSLatitude|GPSLongitude|ImageDescription"
    "|LicenseShortName|LicenseUrl|Restrictions"
)


def details_of(titles: list[str]) -> dict[str, dict]:
    found = {}
    for batch in client.batches(titles, 50):
        answers = client.mediawiki(
            client.COMMONS,
            prop="imageinfo",
            iiprop="url|size|mime|sha1|user|extmetadata",
            iiurlwidth=1280,
            iiextmetadatafilter=FIELDS,
            titles="|".join(batch),
        )
        for query in (answer["query"] for answer in answers):
            asked = {change["to"]: change["from"] for change in query.get("normalized", [])}
            for page in query["pages"]:
                if "imageinfo" in page:
                    found[asked.get(page["title"], page["title"])] = page["imageinfo"][0]
    return found


def collect(region: Region) -> dict[str, object]:
    reviewed = MEDIA / "reviews" / f"{region.code}.json"
    files = set(read(region.work / "files.json"))
    files |= {row["file"] for row in read(reviewed)} if reviewed.exists() else set()
    path = region.work / "details.json"
    known = read(path) if path.exists() else {}
    known |= details_of(sorted(files - set(known)))
    write(path, known)
    return {"details": len(known), "no answer": sorted(files - set(known))}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("region")
    print(json.dumps(collect(load_region(parser.parse_args().region)), ensure_ascii=False))


if __name__ == "__main__":
    main()
