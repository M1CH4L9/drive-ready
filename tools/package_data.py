"""Package content-addressed media into independent ZIPs plus a versioned manifest."""

import collections
import json
import os
import sys
import zipfile
from datetime import UTC, datetime
from pathlib import Path

from materials import digest, media, out, save
from topics import classify, rules


def pack(path, files):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_STORED) as z:
        for name, src in sorted(files.items()):
            z.writestr(zipfile.ZipInfo(name), src.read_bytes())
    if path.stat().st_size >= 2**31:
        raise ValueError(path)


def package(starter=False):
    data = json.loads((out / "converted.json").read_text("utf8"))
    dest = Path("dist/B")
    dest.mkdir(parents=True, exist_ok=True)
    tag = os.getenv("BANK_TAG", "local")
    mapping = {}
    sizes = {}
    groups = collections.defaultdict(dict)
    overrides = json.loads(Path("tools/overrides.json").read_text("utf8"))
    explanations = json.loads(Path("tools/explanations.json").read_text("utf8"))
    for q in data:
        q["topic"] = overrides.get(str(q["id"]), classify(q))
        if q["revision"] in explanations:
            q["explanation"] = explanations[q["revision"]]
        src = q["file"]
        if not src:
            continue
        if src not in mapping:
            f = media / src
            name = digest(f.read_bytes()) + f.suffix
            mapping[src] = name
            sizes[name] = f.stat().st_size
            groups[int(name[:2], 16) % 64][name] = f
        q["file"] = mapping[src]
    bundle = []
    for group, files in sorted(groups.items()):
        entries = {k: sizes[k] for k in sorted(files)}
        key = digest(json.dumps(entries).encode())[:16]
        name = f"B-{group:02d}-{key}.zip"
        bundle.append({"name": name, "files": entries})
        if not (dest / name).exists():
            pack(dest / name, files)
    index = {
        "schema": 1,
        "tag": tag,
        "created": datetime.now(UTC).isoformat(),
        "questions": data,
        "packs": bundle,
        "topics": [n for n, _ in rules],
    }
    save(dest / "bank.json", index)
    if starter:
        # Keep a playable subset in test builds even before importing the full database.
        sample = {}
        counts = collections.Counter()
        for q in sorted(
            data,
            key=lambda q: (q["topic"] != "Znaki ostrzegawcze", sizes.get(q["file"], 0)),
        ):
            f = q["file"]
            t = q["topic"]
            if f and (
                counts[t] < (18 if t == "Znaki ostrzegawcze" else 5)
                or q["id"] in [99, 3531]
            ):
                sample[f] = media / next(k for k, v in mapping.items() if v == f)
                counts[t] += 1
        for q in sorted(data, key=lambda q: sizes.get(q["file"], 0)):
            if (
                q["file"].endswith(".mp4")
                and sum(k.endswith(".mp4") for k in sample) < 12
            ):
                sample[q["file"]] = media / next(
                    k for k, v in mapping.items() if v == q["file"]
                )
        pack(out / "starter.zip", sample)
        index["starter"] = {k: sizes[k] for k in sample}
        save("src/bank.json", index)
        print("starter", len(sample), (out / "starter.zip").stat().st_size)
    print("full", len(data), len(sizes), sum(sizes.values()), len(bundle))


if __name__ == "__main__":
    package("--starter" in sys.argv)
