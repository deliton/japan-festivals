#!/usr/bin/env python3
import json
import sys
from pathlib import Path

READY, PAIR, WAIT = 0, 3, 4


def iphones(answer: dict) -> list[dict]:
    found = []
    for device in answer.get("result", {}).get("devices", []):
        hardware = device.get("hardwareProperties", {})
        if hardware.get("deviceType") != "iPhone" or hardware.get("reality") == "simulated":
            continue
        connection = device.get("connectionProperties", {})
        if connection.get("pairingState") != "paired" or connection.get("tunnelState") != "unavailable":
            found.append(device)
    return sorted(found, key=rank)


def rank(device: dict) -> tuple[bool, bool]:
    connection = device.get("connectionProperties", {})
    return connection.get("transportType") != "wired", connection.get("pairingState") != "paired"


def advice(phones: list[dict]) -> tuple[int, str, str]:
    if not phones:
        return WAIT, "", "Connect the iPhone by cable and unlock it."
    phone = phones[0]
    if phone.get("connectionProperties", {}).get("pairingState") != "paired":
        return PAIR, phone.get("identifier", ""), "Unlock the iPhone and tap Trust."
    if phone.get("deviceProperties", {}).get("developerModeStatus") == "disabled":
        return (
            WAIT,
            "",
            "Turn on Developer Mode on the iPhone: Settings, Privacy & Security, Developer Mode. It restarts once.",
        )
    return READY, phone["hardwareProperties"]["udid"], ""


def main() -> int:
    code, phone, message = advice(iphones(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))))
    if phone:
        print(phone)
    if message:
        print(message, file=sys.stderr)
    return code


if __name__ == "__main__":
    sys.exit(main())
