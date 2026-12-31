import concurrent.futures
import hashlib
import io
import json
import subprocess
import zipfile
from pathlib import Path

import imageio_ffmpeg
from PIL import Image

from materials import question_revision

root = Path("dist/B")
index = json.loads((root / "bank.json").read_text("utf8"))
ff = imageio_ffmpeg.get_ffmpeg_exe()


def verify_notes():
    notes = json.loads(Path("tools/explanations.json").read_text("utf8"))
    originals = json.loads(Path("build/converted.json").read_text("utf8"))
    revisions = {q["id"]: question_revision(q) for q in originals}
    questions = index["questions"]
    assert len(questions) == len(revisions)
    count = 0
    for q in questions:
        rev = revisions[q["id"]]
        assert q["revision"] == rev and q.get("explanation") == notes.get(rev), q["id"]
        count += rev in notes
    print("Matching explanations:", count, "of", len(questions))


def verify(pack):
    with zipfile.ZipFile(root / pack["name"]) as z:
        assert set(z.namelist()) == set(pack["files"])
        for name, size in pack["files"].items():
            data = z.read(name)
            assert (
                len(data) == size
                and hashlib.sha256(data).hexdigest() == name.split(".")[0]
            )
            if name.endswith(".mp4"):
                subprocess.run(
                    [
                        ff,
                        "-v",
                        "error",
                        "-xerror",
                        "-threads",
                        "2",
                        "-i",
                        "pipe:0",
                        "-f",
                        "null",
                        "-",
                    ],
                    input=data,
                    check=True,
                )
            else:
                Image.open(io.BytesIO(data)).load()
    return len(pack["files"])


verify_notes()
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    print("Verified", sum(pool.map(verify, index["packs"])), "files.")
