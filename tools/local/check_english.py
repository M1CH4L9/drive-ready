"""Validate the packaged English question text against the Ministry sheet."""
import json
from pathlib import Path

import openpyxl


def read(name):
    return json.loads(Path("src", name).read_text(encoding="utf-8"))


def check():
    source, = Path(".").glob("*.xlsx")
    book = openpyxl.load_workbook(source, read_only=True, data_only=True)
    by_id = {int(row[1]): row for row in book["katalog"].values
             if "B" in [s.strip() for s in str(row[10]).split(",")]}
    english = read("questions.en.json")
    notes = read("notes.en.json")
    bank = read("bank.json")["questions"]
    if len(english) != len(bank) or len(bank) != len(by_id):
        raise ValueError("Coverage changed. Review new and removed questions.")
    for q in bank:
        row = by_id[q["id"]]
        values = english[q["revision"]]
        expected = [str(x or "").strip() for x in row[15:16 + len(q["options"])]]
        if (row[6].strip() != q["key"] or not all(expected)
                or expected != values[:-1] or not notes[values[-1]].strip()):
            raise ValueError(q["id"])
    print("Matching English questions and keys:", len(bank))


if __name__ == "__main__":
    check()
