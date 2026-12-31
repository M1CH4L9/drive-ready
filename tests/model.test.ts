import { decodeBackup } from "../src/backup";
import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/bank.json";
import {
  Bank,
  reconcileHistory,
  checkBank,
  draw,
  labels,
  clock,
  passed,
  score,
  missing,
  bytes,
  quotas,
  checkUpdate,
  checkIndex,
  planDownload,
  playable,
} from "../src/model";
const bank = raw as unknown as Bank;
const full = bank.questions;
const starter = full.filter(
  (q) => !q.file || Object.hasOwn(raw.starter, q.file),
);
test("offline pool grows by verified file, survives partial packs and reaches the full bank", () => {
  const have: Record<string, number> = { ...raw.starter };
  assert.deepEqual(playable(bank, have), starter);
  const pack = bank.packs.find(p => Object.keys(p.files).some(f => !have[f]))!;
  const name = Object.keys(pack.files).find(f => !have[f])!;
  have[name + ".part"] = pack.files[name];
  have[name] = pack.files[name] - 1;
  assert.deepEqual(playable(bank, have), starter);
  have[name]++;
  const expanded = playable(bank, have);
  assert.equal(expanded.length, starter.length + full.filter(q => q.file === name).length);
  assert.equal(draw(expanded).length, 32);
  Object.assign(have, pack.files);
  assert.ok(!missing(bank, have).includes(pack));
  for (const p of bank.packs) Object.assign(have, p.files);
  assert.deepEqual(playable(bank, have), full);
  assert.equal(planDownload(bank, have).download, 0);
  delete have[name];
  assert.equal(planDownload(bank, have).download, bytes([pack]));
});
test("catalogue and starter are both playable", () => {
  assert.equal(checkBank(bank), bank);
  assert.equal(new Set(full.map((q) => q.id)).size, full.length);
  assert.ok(full.length >= 1800);
  for (const q of full) assert.ok(labels(q).includes(q.key));
  for (const pool of [full, starter]) {
    for (let i = 0; i < 100; i++) {
      const exam = draw(pool);
      assert.equal(new Set(exam.map((q) => q.id)).size, 32);
      for (const [index, list] of [
        exam.slice(0, 20),
        exam.slice(20),
      ].entries()) {
        assert.ok(list.every((q) => q.options.length === index * 3));
        assert.deepEqual(
          [3, 2, 1].map((n) => list.filter((q) => q.points === n).length),
          quotas[index],
        );
      }
      assert.equal(score(exam.map((q) => ({ q, choice: q.key }))), 74);
      assert.equal(score(exam.map((q) => ({ q, choice: "" }))), 0);
    }
  }
});
test("exam threshold and clock", () => {
  assert.equal(passed(67), false);
  assert.equal(passed(68), true);
  assert.equal(passed(74), true);
  assert.equal(clock(25 * 60), "25:00");
  assert.equal(clock(9), "00:09");
});
test("identical text with opposite media keys does not share state", () => {
  const a = full.find((q) => q.id === 99)!,
    b = full.find((q) => q.id === 3531)!;
  assert.equal(a.text, b.text);
  assert.notEqual(a.key, b.key);
  assert.notEqual(a.file, b.file);
  assert.notEqual(a.revision, b.revision);
});
test("format exceptions keep the ministry key", () => {
  for (const id of [3759, 3761, 13560, 13684, 14063])
    assert.equal(full.find((q) => q.id === id)!.options.length, 3);
  for (const id of [4600, 7462])
    assert.equal(full.find((q) => q.id === id)!.options.length, 0);
});
test("resume by package, including truncated media and retired questions", () => {
  const inventory = Object.assign({}, ...bank.packs.map((p) => p.files));
  assert.equal(missing(bank, inventory).length, 0);
  assert.equal(missing(bank, {}).length, bank.packs.length);
  assert.ok(bytes(bank.packs) > 0);
  const file = Object.keys(bank.packs[0].files)[0];
  inventory[file]--;
  assert.deepEqual(missing(bank, inventory), [bank.packs[0]]);
  const newer = { ...bank, questions: full.slice(1) };
  assert.ok(!checkBank(newer).questions.some((q) => q.id === full[0].id));
});
test("old answers cannot be attached to a changed video or explanation", () => {
  const q = {
    ...full[0],
    explanation: { body: "history", date: "2020", source: "old" },
  };
  const original = [{ q, choice: "T" }];
  const amended = [{ ...q, revision: "changed", key: "N" }];
  const row = reconcileHistory(original, amended)[0];
  assert.equal(row.q.archived, true);
  assert.equal(row.q.explanation, undefined);
  assert.equal(row.q.file, "");
  assert.equal(row.q.key, q.key);
  assert.equal(reconcileHistory(original, full)[0].q, full[0]);
});
test("reject invalid updates before activation", () => {
  for (const change of [
    { options: ["A"] },
    { key: "X" },
    { points: 0 },
    { file: "../outside" },
    { id: full[1].id },
    { text: "" },
  ]) {
    assert.throws(() =>
      checkBank({
        ...bank,
        questions: [{ ...full[0], ...change }, ...full.slice(1)],
      }),
    );
  }
  assert.throws(() => checkBank({ ...bank, packs: bank.packs.slice(1) }));
  assert.throws(() => checkBank({ ...bank, questions: full.slice(0, 300) }));
});

test("explanations match the revision in the packaged bank, including the starter", () => {
  const notes: Record<string, unknown> = require("../tools/explanations.json");
  for (const q of full)
    assert.deepEqual(q.explanation, notes[q.revision], "question " + q.id);
  // New ministry questions may ship without a note, but never silently lose one from this edition.
  assert.ok(Object.keys(notes).length >= 2135);
  for (const note of Object.values(notes) as NonNullable<
    Bank["questions"][number]["explanation"]
  >[]) {
    assert.ok(note.body.trim().length >= 45 && note.source.trim().length >= 5);
    assert.ok(!/[\uFFFD]|TODO|FIXME/.test(note.body + note.source));
    assert.ok(Number.isFinite(Date.parse(note.date)));
  }
  const changed = {
    ...full[0],
    revision: "a".repeat(64),
    explanation: undefined,
  };
  assert.ok(checkBank({ ...bank, questions: [changed, ...full.slice(1)] }));
  for (const change of [
    { source: " " },
    { body: "" },
    { date: "bad" },
    { caution: "false" },
  ]) {
    const bad = {
      ...full[0],
      explanation: { body: "x", source: "y", date: "2026-01-01", ...change },
    };
    assert.throws(() =>
      checkBank({
        ...bank,
        questions: [bad as unknown as (typeof full)[number], ...full.slice(1)],
      }),
    );
  }
});

test("specific diagrams and disputed answers keep their own notes", () => {
  const notes: Record<
    string,
    NonNullable<Bank["questions"][number]["explanation"]>
  > = require("../tools/explanations.json");
  // These are revisions from catalogue 072026. Replacements can have different keys or imagery.
  const stop =
    notes["b66b2529002271c8c36dcac36ea269e203d2b3a578cb8a2562c303d34c922891"];
  const turn =
    notes["fdb1e62f5a5bd817df4e173b9279e61d21c29c848ee18ad2a5dd5eea34b1804c"];
  assert.match(stop.body, /P-14/);
  assert.match(stop.body, /P-12/);
  assert.match(turn.body, /ciężar/);
  assert.match(turn.body, /osobow/);
  assert.equal(
    notes["489d4f8fe7338f7b7567c182716537b3f335f98ef03712a9ea8b53bdbf0690d3"]
      .caution,
    true,
  );
  assert.ok(
    !notes["ffb6a3b3d6a91e7895298d6363627b8907c19522feb55605ef94916f9a0e1d62"]
      .caution,
  );
});

test("update offers require a newer build and bounded metadata", () => {
  const apk = {
    code: 6,
    version: "0.3.1",
    size: 103000000,
    sha256: "a".repeat(64),
  };
  assert.equal(checkUpdate(apk, 5), apk);
  assert.equal(checkUpdate(apk, 6), null);
  assert.equal(checkUpdate(apk, 7), null);
  for (const patch of [
    { size: 0 },
    { size: 513e6 },
    { version: "../dev" },
    { code: 5.1 },
    { sha256: "bad" },
  ])
    assert.throws(() => checkUpdate({ ...apk, ...patch }, 5));
});
test("daily metadata, interrupted downloads and space needed", () => {
  const info = {
    created: bank.created,
    checkedAt: bank.created,
    sha256: "a".repeat(64),
  };
  assert.equal(checkIndex(info, bank, true), false);
  assert.equal(checkIndex(info, bank, false), true);
  assert.throws(() => checkIndex({ ...info, created: "bad" }, bank, true));
  const have = Object.assign({}, ...bank.packs.map((p) => p.files));
  assert.equal(planDownload(bank, have).download, 0);
  const pack = bank.packs[0];
  const file = Object.keys(pack.files)[0];
  delete have[file];
  assert.deepEqual(planDownload(bank, have), {
    required: pack.files[file] + 140e6,
    download: bytes([pack]),
  });
});

test("backups restore only trusted question revisions and recalculate scores", () => {
  const sample = draw(bank.questions);
  const entry = {
    revision: sample[0].revision,
    choice: sample[0].key,
    time: 123,
  };
  const payload = {
    format: "drive-ready-v1",
    bookmarks: [sample[0].id],
    attempts: [entry],
    resume: null,
    exams: [
      {
        answers: sample.map((q) => ({ revision: q.revision, choice: q.key })),
        time: 124,
        points: 0,
      },
    ],
  };
  const restored = decodeBackup(JSON.stringify(payload), bank);
  assert.equal(restored.exams[0].points, 74);
  assert.equal(restored.attempts[0].q, sample[0]);
  entry.revision = "f".repeat(64);
  assert.equal(decodeBackup(JSON.stringify(payload), bank).skipped, 1);
  entry.choice = "FAKE";
  assert.throws(() => decodeBackup(JSON.stringify(payload), bank));
  assert.throws(() => decodeBackup("{}", bank));
});
