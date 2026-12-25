#!/usr/bin/env python3
import json
import sys
from pathlib import Path


def iphones(answer: dict) -> list[dict]:
    found = []
    for device in answer.get("result", {}).get("devices", []):
        hardware = device.get("hardwareProperties", {})
        connection = device.get("connectionProperties", {})
        if hardware.get("deviceType") != "iPhone" or hardware.get("reality") == "simulated":
            continue
        if connection.get("pairingState") != "paired":
            continue
        if connection.get("tunnelState") == "unavailable":
            continue
        found.append(device)
    return sorted(found, key=lambda device: device["connectionProperties"].get("transportType") != "wired")


def main() -> int:
    phones = iphones(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    if not phones:
        print("error: no iPhone in reach. Connect it by cable, unlock it and tap Trust", file=sys.stderr)
        return 1
    phone = phones[0]
    if phone.get("deviceProperties", {}).get("developerModeStatus") == "disabled":
        print("error: turn on Developer Mode in Settings, Privacy & Security, on the iPhone", file=sys.stderr)
        return 1
    print(phone["hardwareProperties"]["udid"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
