"""Reproduce the launch bank for a clean simulator checkout without re-encoding 9 GB."""
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen
import zipfile


def download(path, expected):
    base = "https://github.com/M1CH4L9/drive-ready/releases/download/"
    with urlopen(base + path, timeout=120) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"{path} changed, review before updating the snapshot")
    return data


def prepare():
    Path("build").mkdir(exist_ok=True)
    apk = Path("build/launch.apk")
    apk.write_bytes(download("v1.0.1/Drive-Ready.apk",
                             "3e24541f6a3ef176dbccbc1323c805144110d8afff0d48c68ab0c3e42edaf444"))
    bank = json.loads(download("bank-v1/bank.json",
                               "4b7576e7cb6955d83bca475911636c2453994993c10e1b9e89d711d82f14a09f"))
    starter = Path("build/starter.zip")
    with zipfile.ZipFile(apk) as build:
        starter.write_bytes(build.read("assets/starter.zip"))
    with zipfile.ZipFile(starter) as contents:
        bank["starter"] = {item.filename: item.file_size for item in contents.infolist()}
    Path("src/bank.json").write_text(json.dumps(bank, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    prepare()
