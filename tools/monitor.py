"""Observe Ministry publications. Only create a new pack set for changed source data."""

import json
import subprocess
import sys
from datetime import UTC, datetime
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

from materials import build, digest, read_catalog, save
from package_data import package

URL = "https://www.gov.pl/web/infrastruktura/prawo-jazdy"


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.href = None
        self.links = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.href = dict(attrs).get("href")
            self.label = ""

    def handle_data(self, data):
        if self.href:
            self.label += data

    def handle_endtag(self, tag):
        if tag == "a" and self.href:
            self.links.append(
                (
                    self.label.replace("\u200b", "").strip().lower(),
                    urljoin(URL, self.href),
                )
            )
            self.href = None


def discover(html):
    parser = Links()
    parser.feed(html)
    tables = [
        link for title, link in parser.links if "katalog" in title and ".xlsx" in title
    ]
    media = [
        link
        for title, link in parser.links
        if title.startswith("multimedia do pytań") and "migow" not in title
    ]
    if len(tables) != 1 or len(media) < 2:
        raise ValueError("Ministry page format changed")
    if not all(
        urlparse(u).scheme == "https" and urlparse(u).hostname == "www.gov.pl"
        for u in tables + media
    ):
        raise ValueError("Unexpected host")
    return tables[0], media


def fetch(url, where):
    subprocess.run(
        [
            "curl",
            "-fsSL",
            "--retry",
            "3",
            "--max-time",
            "3600",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "-o",
            str(where),
            url,
        ],
        check=True,
    )


def inspect():
    with urlopen(URL, timeout=45) as page:
        sheet, media = discover(page.read().decode())
    markers = []
    for url in media:
        with urlopen(Request(url, method="HEAD"), timeout=45) as reply:
            h = reply.headers
            if not (h.get("ETag") or h.get("Last-Modified")):
                raise ValueError("Missing media validator")
            markers.append(
                [url, h.get("ETag"), h.get("Last-Modified"), int(h["Content-Length"])]
            )
    return sheet, markers


def main():
    sheet, markers = inspect()
    folder = Path("dist/B")
    folder.mkdir(parents=True, exist_ok=True)
    prev = Path("build/previous.json")
    old = json.loads(prev.read_text("utf8")) if prev.exists() else {}
    now = datetime.now(UTC).isoformat()
    with TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        f = tmp / "catalog.xlsx"
        fetch(sheet, f)
        rows = read_catalog(f)
        stamp = {
            "catalog": digest(f.read_bytes()),
            "archives": markers,
            "tools": {
                p.name: digest(p.read_bytes())
                for p in sorted(Path("tools").iterdir())
                if p.suffix in (".py", ".txt", ".json")
            },
        }
        print("B:", len(rows), "source:", stamp["catalog"])
        if "--check" in sys.argv:
            return
        if stamp == old.get("fingerprint"):
            old["checkedAt"] = now
            save(folder / "bank.json", old)
            return
        if old and len(rows) < 0.95 * len(old["questions"]):
            raise ValueError("Unexpected catalogue reduction; review required")
        for n, (link, _, __, size) in enumerate(markers):
            file = tmp / f"{n:02}.zip"
            fetch(link, file)
            if file.stat().st_size != size:
                raise ValueError("Truncated archive")
        build(tmp)
    package()
    index = json.loads((folder / "bank.json").read_text("utf8"))
    index.update(fingerprint=stamp, checkedAt=now)
    save(folder / "bank.json", index)
    subprocess.run([sys.executable, "tools/verify.py"], check=True)


if __name__ == "__main__":
    main()
