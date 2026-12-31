"""Exercise upload order and the daily fast path without contacting GitHub."""

import hashlib
import json
import os
import unittest
from contextlib import chdir
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from tools import publish


class ReleaseTest(unittest.TestCase):
    def test_release_and_daily_check(self):
        calls = []

        def github(*args):
            calls.append(args)
            return json.dumps({"assets": [{"name": "old.zip"}]})

        with TemporaryDirectory() as tmp, chdir(tmp), patch.object(
            publish, "gh", github
        ), patch.dict(os.environ, ENABLE_BANK="true", GITHUB_ACTIONS="true", BANK_TAG="bank-v1"):
            folder = Path("dist/B")
            folder.mkdir(parents=True)
            index = folder / "bank.json"
            info = folder / "info.json"
            data = dict(created="a", checkedAt="b", packs=[{"name": "old.zip"}, {"name": "new.zip"}])
            index.write_text(json.dumps(data))
            publish.publish()
            self.assertEqual(
                [Path(c[3]).name for c in calls if c[1] == "upload"],
                ["new.zip", "bank.json", "info.json"],
            )
            previous = index.read_bytes()
            Path("build").mkdir()
            Path("build/previous.json").write_bytes(previous)
            data["checkedAt"] = "c"
            index.write_text(json.dumps(data))
            calls.clear()
            with patch.object(publish, "gh", wraps=github) as gh:
                gh.side_effect = lambda *a: json.dumps({"assets": data["packs"]})
                publish.publish()
                self.assertEqual(gh.call_count, 2)
                self.assertEqual(Path(gh.call_args.args[3]).name, "info.json")
            self.assertEqual(json.loads(info.read_text()), {
                "created": "a", "checkedAt": "c", "sha256": hashlib.sha256(previous).hexdigest(),
            })

    def test_disabled(self):
        with patch.dict(os.environ, ENABLE_BANK="false"):
            with self.assertRaises(RuntimeError):
                publish.publish()
