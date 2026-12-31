import unittest
from unittest.mock import Mock, call

from tools.local.refresh import Release, digest


class LocalRefreshTests(unittest.TestCase):
    def setUp(self):
        self.client = Release.__new__(Release)
        self.old = {"digest": digest(b"old"), "id": 20}
        self.new = {"digest": digest(b"new"), "id": 21}
        self.client.assets = {"info.json": self.old}
        self.client.upload = Mock(return_value=self.new)
        self.client.rename = Mock()
        self.client.request = Mock()

    def test_skip_identical(self):
        self.client.replace("info.json", b"old")
        self.client.upload.assert_not_called()
        self.client.rename.assert_not_called()
        self.client.request.assert_not_called()

    def test_restore_previous_file_if_activation_fails(self):
        self.client.rename.side_effect = [None, RuntimeError("upload busy"), None]
        with self.assertRaisesRegex(RuntimeError, "upload busy"):
            self.client.replace("info.json", b"new")
        self.assertEqual(self.client.rename.call_args_list[1:], [
            call(self.new, "info.json"), call(self.old, "info.json"),
        ])
        self.client.request.assert_not_called()

    def test_keep_existing_file_if_upload_fails(self):
        self.client.upload.side_effect = RuntimeError("invalid digest")
        with self.assertRaisesRegex(RuntimeError, "invalid digest"):
            self.client.replace("info.json", b"new")
        self.client.rename.assert_not_called()
        self.client.request.assert_not_called()

    def test_refuse_to_replace_other_assets(self):
        with self.assertRaises(ValueError):
            self.client.replace("Drive-Ready.apk", b"new")
        self.client.upload.assert_not_called()
