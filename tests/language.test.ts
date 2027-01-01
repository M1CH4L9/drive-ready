import test from "node:test";
import assert from "node:assert/strict";
import bank from "../src/bank.json";
import { questionText, translate, explanation } from "../src/language";
import type { Bank } from "../src/model";
import rows from "../src/questions.en.json";

test("English covers the launch bank, with unchanged option positions and revision fallback", () => {
  const { questions, topics } = bank as unknown as Bank;
  for (const topic of topics) assert.notEqual(translate(topic), topic);
  for (const q of questions) {
    const row = (rows as Record<string, (string | number)[]>)[q.revision];
    assert.equal(row.length, q.options.length + 2);
    assert.equal(questionText(q, "pl"), q.text);
    assert.equal(questionText(q, "en"), row[0]);
    assert.ok(String(row[0]).trim());
    q.options.forEach((v, i) => {
      assert.equal(questionText(q, "pl", i), v);
      assert.equal(questionText(q, "en", i), row[i + 1]);
      assert.ok(String(row[i + 1]).trim());
    });
    assert.ok(explanation(q)?.text);
    assert.equal(questionText({ ...q, revision: "changed" }, "en"), q.text);
    assert.equal(explanation({ ...q, revision: "changed" }), null);
  }
});
test("dynamic labels and download actions", () => {
  assert.equal(translate("Nie wolno."), "Nie wolno.");
  assert.equal(
    translate("Twoja odpowiedź: Nie  ·  Poprawna: Tak"),
    "Your answer: No  ·  Correct: Yes",
  );
  assert.equal(translate("Wstrzymaj"), "Pause");
  assert.equal(translate("Pobierz pełną bazę"), "Download full bank");
  assert.equal(
    translate("Dostępne offline · 420 z 2135"),
    "Available offline · 420 of 2135",
  );
  assert.equal(translate("Dlaczego „Nie”?"), "Why “No”?");
});

test("reviewed and draft explanations retain their status after indexes move", () => {
  const { questions } = bank as unknown as Bank;
  const firstAid = questions.filter((q) => q.topic === "Pierwsza pomoc");
  assert.ok(firstAid.length > 0);
  for (const q of firstAid) assert.equal(explanation(q)?.draft, false);
  assert.equal(
    questions.filter((q) => explanation(q)?.draft === false).length,
    1709,
  );
  assert.ok(questions.some((q) => explanation(q)?.draft));
});
