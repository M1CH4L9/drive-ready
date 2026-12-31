"""Publish data only from the opt-in workflow, with the index as the last asset."""

import hashlib
import json
import os
import subprocess as sp
from pathlib import Path


def gh(*args):
    return sp.check_output(["gh", *args], text=True)


def publish():
    if os.getenv("ENABLE_BANK") != "true" or os.getenv("GITHUB_ACTIONS") != "true":
        raise RuntimeError("Publishing disabled")
    path = Path("dist/B")
    tag = os.environ["BANK_TAG"]
    previous = {}
    if Path("build/previous.json").exists():
        previous = json.loads(Path("build/previous.json").read_text("utf8"))
    if not previous and not Path("build/has-release").exists():
        gh(
            "release",
            "create",
            tag,
            "--title",
            "Drive Ready • Baza B",
            "--notes",
            "Ministerstwo Infrastruktury • https://www.gov.pl/web/infrastruktura/prawo-jazdy\n"
            "Kategoria B, język polski. Zmieniono format na JSON, MP4 i JPEG. "
            "Dodano autorski podział tematyczny i objaśnienia.\n"
            "https://www.gov.pl/web/infrastruktura/ponowne-wykorzystanie-informacji-sektora-publicznego",
            "--latest=false",
        )
    data = json.loads((path / "bank.json").read_text("utf8"))
    actual = {
        x["name"]
        for x in json.loads(gh("release", "view", tag, "--json", "assets"))["assets"]
    }
    for p in data["packs"]:
        if p["name"] not in actual:
            gh("release", "upload", tag, str(path / p["name"]))
    # Daily checks only replace the small pointer. Hash the bytes users actually receive.
    index = path / "bank.json"
    if previous.get("created") == data["created"]:
        index = Path("build/previous.json")
    else:
        gh("release", "upload", tag, str(index), "--clobber")
    info = {
        "created": data["created"],
        "checkedAt": data["checkedAt"],
        "sha256": hashlib.sha256(index.read_bytes()).hexdigest(),
    }
    pointer = path / "info.json"
    pointer.write_text(json.dumps(info), encoding="utf8")
    gh("release", "upload", tag, str(pointer), "--clobber")
    # Old packs are retained for devices finishing a previous download.


if __name__ == "__main__":
    publish()
