#!/usr/bin/env python3
import sqlite3
import sys

ELSEWHERE = "SELECT id FROM image WHERE url LIKE 'http%'"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: own_photos.py <database>\nTakes out the photos that stay on the site of their owner.")
    database = sqlite3.connect(sys.argv[1])
    database.execute(f"DELETE FROM event_image WHERE image_id IN ({ELSEWHERE})")
    left_out = database.execute(f"DELETE FROM image WHERE id IN ({ELSEWHERE})").rowcount
    database.commit()
    print(left_out, "photos taken out of", sys.argv[1])


if __name__ == "__main__":
    main()
