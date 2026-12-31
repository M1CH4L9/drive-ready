"""Use the same monitor and validators as Actions in an isolated work directory."""

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import uuid
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen

ROOT = Path(__file__).resolve().parents[2]
REPO = "M1CH4L9/drive-ready"
TAG = "bank-v1"
PUBLIC = f"https://github.com/{REPO}/releases/download/{TAG}/"


def digest(raw):
    return "sha256:" + hashlib.sha256(raw).hexdigest()


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Release:
    def __init__(self):
        # Restrict authenticated calls to this repository. Never pass credentials to converters.
        credential = subprocess.check_output(
            ["git", "credential", "fill"],
            cwd=ROOT,
            text=True,
            input=f"url=https://github.com/{REPO}.git\n\n",
            env={**os.environ, "GCM_INTERACTIVE": "Never"},
        )
        self.token = next(v[9:] for v in credential.splitlines() if v.startswith("password="))
        meta = self.request("/tags/" + TAG)
        if meta["draft"] or meta["tag_name"] != TAG or meta.get("immutable"):
            raise RuntimeError("Unexpected release")
        self.id = int(meta["id"])
        self.assets = {}
        for page in range(1, 11):
            batch = self.request(f"/{self.id}/assets?per_page=100&page={page}")
            self.assets.update({a["name"]: a for a in batch})
            if len(batch) < 100:
                break

    def request(self, path, method="GET", body=None, mime="application/json"):
        host = "uploads.github.com" if method == "POST" else "api.github.com"
        request = Request(
            f"https://{host}/repos/{REPO}/releases{path}", data=body, method=method,
            headers={"Authorization": "Bearer " + self.token, "Content-Type": mime,
                     "User-Agent": "DriveReadyBank"},
        )
        with build_opener(NoRedirect()).open(request, timeout=420) as response:
            data = response.read()
        return json.loads(data) if data else None

    def upload(self, name, data):
        mime = "application/zip" if name.endswith(".zip") else "application/json"
        obj = self.request(f"/{self.id}/assets?name={name}", "POST", data, mime)
        if obj["digest"] != digest(data) or obj["state"] != "uploaded":
            raise RuntimeError("Upload verification failed for " + name)
        return obj

    def rename(self, obj, name):
        self.request("/assets/" + str(int(obj["id"])), "PATCH", json.dumps({"name": name}).encode())

    def replace(self, name, data):
        if name not in ("info.json", "bank.json"):
            raise ValueError(name)
        old = self.assets[name]
        if old["digest"] == digest(data):
            return
        key = uuid.uuid4().hex
        staged = self.upload("pending-" + key + ".json", data)
        self.rename(old, "previous-" + key + ".json")
        try:
            self.rename(staged, name)
        except Exception:
            self.rename(old, name)
            raise
        self.request("/assets/" + str(int(old["id"])), "DELETE")


def refresh(work, publish):
    with urlopen(PUBLIC + "bank.json?t=" + str(time.time_ns()), timeout=60) as response:
        original = response.read()
    old = json.loads(original)
    if old["tag"] != TAG or old["schema"] != 1:
        raise ValueError("Unexpected public catalogue")
    (work / "build").mkdir()
    (work / "build/previous.json").write_bytes(original)
    shutil.copytree(ROOT / "tools", work / "tools", ignore=shutil.ignore_patterns("__pycache__"))
    subprocess.run(
        [sys.executable, "-u", "tools/monitor.py"], cwd=work, check=True,
        env={**os.environ, "BANK_TAG": TAG},
    )
    folder = work / "dist/B"
    bank = json.loads((folder / "bank.json").read_bytes())
    changed = bank["created"] != old["created"]
    print("New catalogue" if changed else "No changes", bank["checkedAt"])
    if not publish:
        return
    client = Release()
    if client.assets["bank.json"]["digest"] != digest(original):
        raise RuntimeError("Catalogue changed on GitHub during check")
    for pack in bank["packs"]:
        name = pack["name"]
        if not re.fullmatch(r"B-\d\d-[0-9a-f]{16}\.zip", name):
            raise ValueError(name)
        asset = client.assets.get(name)
        if not asset:
            if not changed:
                raise RuntimeError("Missing public pack: " + name)
            client.upload(name, (folder / name).read_bytes())
        elif asset["state"] != "uploaded" or (
            changed and asset["digest"] != digest((folder / name).read_bytes())
        ):
            raise RuntimeError("Invalid public pack: " + name)
    raw = (folder / "bank.json").read_bytes() if changed else original
    if changed:
        client.replace("bank.json", raw)
    info = dict(created=bank["created"], checkedAt=bank["checkedAt"],
                sha256=hashlib.sha256(raw).hexdigest())
    client.replace("info.json", json.dumps(info).encode())
    print("Published", info["checkedAt"])


if __name__ == "__main__":
    with TemporaryDirectory(prefix="drive-ready-") as tmp:
        refresh(Path(tmp), sys.argv[1:] == ["--publish"])
