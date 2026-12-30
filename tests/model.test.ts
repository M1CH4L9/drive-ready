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
} from "../src/model";
const bank = raw as unknown as Bank;
const full = bank.questions;
const starter = full.filter(
  (q) => !q.file || Object.hasOwn(raw.starter, q.file),
);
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
