"""Build the B catalogue and normalize the ministry's media without extracting archives."""

import concurrent.futures
import hashlib
import io
import json
import os
import subprocess
import sys
import zipfile
from pathlib import Path
from threading import get_ident

import imageio_ffmpeg
import openpyxl
from PIL import Image, ImageOps

out = Path("build")
out.mkdir(exist_ok=True)
media = out / "media"
media.mkdir(exist_ok=True)


def digest(b):
    return hashlib.sha256(b).hexdigest()


def save(path, data):
    Path(path).write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )


def clean(v):
    return str(v or "").strip()


def read_catalog(path):
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    records = {}
    report = []
    for row in book["katalog"].values:
        if "B" not in [s.strip() for s in clean(row[10]).split(",")]:
            continue
        _, num, question, a, b, c, key, file, kind, pts = map(clean, row[:10])
        id = int(num)
        answers = [a, b, c] if key in ["A", "B", "C"] else []
        if (
            id in records
            or not question
            or pts not in ["1", "2", "3"]
            or key not in ["A", "B", "C", "T", "N"]
            or (answers and not all(answers))
            or (not answers and any([a, b, c]))
        ):
            raise ValueError((id, row[:10]))
        if kind.upper() != ("SPECJALISTYCZNY" if answers else "PODSTAWOWY"):
            if id not in [3759, 3761, 4600, 7462, 13560, 13684, 14063]:
                raise ValueError(("new format mismatch", id))
            report.append(
                {
                    "id": id,
                    "original": kind,
                    "format": "ABC" if answers else "TN",
                    "key": key,
                }
            )
        records[id] = {
            "id": id,
            "text": question,
            "options": answers,
            "key": key,
            "points": int(pts),
            "source": file,
        }
    book.close()
    if len(records) < 1800:
        raise ValueError("Suspiciously short catalogue")
    save(out / "exceptions.json", report)
    return list(records.values())


def convert(name, entry):
    z, i = entry
    raw = z.read(i)
    sha = digest(raw)
    isvideo = name.lower().endswith(".wmv")
    filename = sha + (".mp4" if isvideo else ".jpg")
    target = media / filename
    if not target.exists():
        temp = target.with_suffix(f".{get_ident()}.tmp" + target.suffix)
        if isvideo:
            # Seekable input avoids broken duration/seek tables in some ASF files.
            src = temp.with_suffix(".wmv")
            src.write_bytes(raw)
            cmd = [
                imageio_ffmpeg.get_ffmpeg_exe(),
                "-nostdin",
                "-v",
                "error",
                "-y",
                "-threads",
                "2",
                "-i",
                str(src),
                "-map",
                "0:v:0",
                "-map",
                "0:a:0?",
                "-c:a",
                "aac",
                "-b:a",
                "96k",
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "20",
                "-threads",
                "3",
                "-vf",
                "scale=trunc(iw/2)*2:trunc(ih/2)*2",
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                str(temp),
            ]
            try:
                subprocess.run(cmd, check=True)
            finally:
                src.unlink(missing_ok=True)
        else:
            with Image.open(io.BytesIO(raw)) as im:
                ImageOps.exif_transpose(im).convert("RGB").save(
                    temp, quality=95, subsampling=0
                )
        temp.replace(target)
    return filename


def question_revision(q):
    # Use the original media digest so re-encoding alone doesn't detach a note.
    return digest(
        json.dumps(
            [q[k] for k in ("id", "text", "options", "key", "file", "points")],
            ensure_ascii=False,
        ).encode()
    )


def build(root):
    qs = read_catalog(next(root.glob("*.xlsx")))
    save(out / "raw.json", qs)
    archives = [zipfile.ZipFile(z) for z in sorted(root.glob("*.zip"))]
    files = {
        Path(i.filename).name: (z, i)
        for z in archives
        for i in z.infolist()
        if not i.is_dir()
    }
    names = sorted({q["source"] for q in qs if q["source"]})
    missing = set(names) - files.keys()
    if missing:
        raise ValueError(missing)
    results = {}

    def work(name):
        return convert(name, files[name])

    with concurrent.futures.ThreadPoolExecutor(
        int(os.environ.get("WORKERS", "4"))
    ) as pool:
        for i, (name, f) in enumerate(zip(names, pool.map(work, names))):
            results[name] = f
            if i % 100 == 0:
                print(i, len(names), flush=True)
    for archive in archives:
        archive.close()
    for q in qs:
        q["file"] = results.get(q["source"], "")
        q["revision"] = question_revision(q)
    save(out / "converted.json", qs)
    print(len(qs), "questions", len(set(results.values())), "files")


if __name__ == "__main__":
    build(Path(sys.argv[1] if len(sys.argv) > 1 else "."))
