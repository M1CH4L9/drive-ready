"""Publish data only from the opt-in workflow, with the index as the last asset."""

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
    existing = set()
    if Path("build/previous.json").exists():
        existing = {
            p["name"]
            for p in json.loads(Path("build/previous.json").read_text("utf8"))["packs"]
        }
    if not existing:
        gh(
            "release",
            "create",
            tag,
            "--title",
            "Drive Ready • Baza B",
            "--notes",
            "Materiały do nauki kat. B. Źródło: https://www.gov.pl/web/infrastruktura/prawo-jazdy",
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
    gh("release", "upload", tag, str(path / "bank.json"), "--clobber")
    # Old packs are retained for devices finishing a previous download.


if __name__ == "__main__":
    publish()
