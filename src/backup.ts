import { Bank, labels, score } from "./model";

type Entry = { revision: string; choice: string };
export type Snapshot = {
  format: "drive-ready-v1";
  bookmarks: number[];
  attempts: (Entry & { time: number })[];
  exams: { time: number; answers: Entry[] }[];
  resume: { name: string; id: number } | null;
};

// Restore only references to trusted local questions. Never import question text, keys, SQL or URLs.
export function decodeBackup(raw: string, bank: Bank, allowEmpty=false) {
  function check(value: boolean) {
    if (!value) throw Error("Nieprawidłowa kopia postępów.");
  }
  check(raw.length <= 4000000);
  const b: Snapshot = JSON.parse(raw);
  check(
    b.format === "drive-ready-v1" &&
      Array.isArray(b.bookmarks) &&
      b.bookmarks.length <= 10000 &&
      Array.isArray(b.attempts) &&
      b.attempts.length <= 20000 &&
      Array.isArray(b.exams) &&
      b.exams.length <= 20,
  );
  const ids = new Map(bank.questions.map((q) => [q.id, q]));
  const revisions = new Map(bank.questions.map((q) => [q.revision, q]));
  const bookmarks = [
    ...new Set(
      b.bookmarks.filter((id) => {
        check(Number.isSafeInteger(id));
        return ids.has(id);
      }),
    ),
  ];
  function entry({ revision, choice }: Entry) {
    check(
      typeof revision === "string" &&
        /^[a-f0-9]{64}$/.test(revision) &&
        typeof choice === "string" &&
        ["", "T", "N", "A", "B", "C"].includes(choice),
    );
    const q = revisions.get(revision);
    if (!q) return [];
    check(!choice || labels(q).includes(choice));
    return [{ q, choice }];
  }
  function validTime(t: number) {
    check(Number.isSafeInteger(t) && t > 0 && t < 8640000000000000);
  }
  const attempts = b.attempts.flatMap((a) => {
    validTime(a.time);
    return entry(a).map((v) => ({ ...v, time: a.time }));
  });
  const exams = b.exams.flatMap((e) => {
    validTime(e.time);
    check(
      Array.isArray(e.answers) &&
        e.answers.length === 32 &&
        new Set(e.answers.map((a) => a.revision)).size === 32,
    );
    const answers = e.answers.flatMap(entry);
    if (answers.length !== 32) return [];
    check(answers.reduce((n, a) => n + a.q.points, 0) === 74);
    return [{ answers, time: e.time, points: score(answers) }];
  });
  const q = b.resume && ids.get(b.resume.id);
  const resume = q
    ? {
        id: q.id,
        name: q.topic === b.resume?.name ? q.topic : "Wszystkie pytania",
      }
    : null;
  const skipped =
    b.attempts.length -
    attempts.length +
    b.bookmarks.length -
    bookmarks.length +
    b.exams.length -
    exams.length;
  check(allowEmpty || bookmarks.length + attempts.length + exams.length > 0 || !!resume);
  return { bookmarks, attempts, exams, resume, skipped };
}
