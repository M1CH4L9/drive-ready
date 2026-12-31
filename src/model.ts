export type Question = {
  id: number;
  text: string;
  options: string[];
  key: string;
  points: number;
  file: string;
  topic: string;
  revision: string;
  archived?: boolean;
  explanation?: {
    body: string;
    source: string;
    date: string;
    caution?: boolean;
  };
};
export type Pack = { name: string; files: Record<string, number> };
export type Bank = {
  schema: number;
  created: string;
  checkedAt?: string;
  tag: string;
  questions: Question[];
  packs: Pack[];
  topics: string[];
};
export type Attempt = {
  revision: string;
  qid: number;
  choice: string;
  correct: number;
  time: number;
  mode: string;
};
export type Picked = { q: Question; choice: string };
export const labels = (q: Question) =>
  q.options.length ? ["A", "B", "C"] : ["T", "N"];
export const answerText = (v: string) =>
  ({ T: "Tak", N: "Nie" })[v] ?? (v || "Brak odpowiedzi");
export const score = (answers: Picked[]) =>
  answers.reduce((v, a) => v + (a.q.key === a.choice ? a.q.points : 0), 0);
export const passed = (value: number) => value >= 68;
export const quotas = [
  [10, 6, 4],
  [6, 4, 2],
];
export const examSeconds = 25 * 60;
export function draw(questions: Question[], random = Math.random) {
  const pool: Question[] = [];
  for (const [section, counts] of quotas.entries()) {
    for (const [tier, count] of counts.entries()) {
      const candidates = questions.filter(
        (q) => Number(!!q.options.length) === section && q.points === 3 - tier,
      );
      if (candidates.length < count)
        throw Error("Za mało pytań do przeprowadzenia egzaminu.");
      pool.push(...shuffle(candidates, random).slice(0, count));
    }
  }
  return [
    ...shuffle(pool.slice(0, 20), random),
    ...shuffle(pool.slice(20), random),
  ];
}
function shuffle<T>(input: T[], random: () => number) {
  const a = input.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function checkBank(b: Bank) {
  const valid = (s: string) => /^[a-f0-9]{64}\.(mp4|jpg)$/.test(s);
  function check(ok: boolean) {
    if (!ok)
      throw Error("Nieprawidłowa paczka danych. Pozostawiono poprzednią bazę.");
  }
  check(
    b.schema === 1 &&
      Number.isFinite(Date.parse(b.created)) &&
      /^[\w.-]{1,80}$/.test(b.tag),
  );
  check(!b.checkedAt || Number.isFinite(Date.parse(b.checkedAt)));
  check(
    b.questions.length >= 1800 && b.packs.length > 0 && b.packs.length < 500,
  );
  const files = new Set<string>(),
    ids = new Set<number>();
  for (const p of b.packs) {
    check(/^B-\d{2}-[0-9a-f]{16}\.zip$/.test(p.name));
    for (const [f, size] of Object.entries(p.files)) {
      check(
        valid(f) &&
          Number.isSafeInteger(size) &&
          size > 0 &&
          size <= 128000000 &&
          !files.has(f),
      );
      files.add(f);
    }
  }
  for (const q of b.questions) {
    check(
      Number.isSafeInteger(q.id) &&
        !ids.has(q.id) &&
        /^[0-9a-f]{64}$/.test(q.revision),
    );
    ids.add(q.id);
    check(
      [0, 3].includes(q.options.length) &&
        q.options.every((v) => !!v.trim()) &&
        labels(q).includes(q.key),
    );
    check(
      [1, 2, 3].includes(q.points) &&
        q.text.trim().length > 0 &&
        b.topics.includes(q.topic) &&
        (!q.file || files.has(q.file)),
    );
    if (q.explanation !== undefined) {
      const note = q.explanation;
      check(
        !!note &&
          [note.body, note.source, note.date].every(
            (v) => typeof v === "string" && !!v.trim(),
          ) &&
          Number.isFinite(Date.parse(note.date)) &&
          (note.caution === undefined || typeof note.caution === "boolean"),
      );
    }
  }
  draw(b.questions);
  return b;
}
// Old exam answers stay attached to the original question, never to a replacement with the same id.
export function reconcileHistory(rows: Picked[], current: Question[]) {
  const byRevision = new Map(current.map((q) => [q.revision, q]));
  return rows.map(({ q, choice }) => ({
    choice,
    q: byRevision.get(q.revision) ?? {
      ...q,
      file: "",
      archived: true,
      explanation: undefined,
    },
  }));
}
// Only committed files count. Partial downloads have temporary names and are never exposed.
export function playable(b: Bank, have: Record<string, number>) {
  const ready = new Set<string>();
  for (const p of b.packs)
    for (const [file, size] of Object.entries(p.files))
      if (have[file] === size) ready.add(file);
  return b.questions.filter((q) => !q.file || ready.has(q.file));
}
export function missing(b: Bank, inventory: Record<string, number>) {
  return b.packs.filter((p) =>
    Object.entries(p.files).some(([f, n]) => inventory[f] !== n),
  );
}
export function bytes(packs: Pack[]) {
  return packs.reduce(
    (s, p) => s + Object.values(p.files).reduce((a, b) => a + b, 0),
    0,
  );
}
export const sizeText = (n: number) =>
  n > 1e9
    ? (n / 1e9).toFixed(2).replace(".", ",") + " GB"
    : Math.ceil(n / 1e6) + " MB";
export const clock = (secs: number) =>
  [Math.floor(secs / 60), secs % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");

export type Update = {
  version: string;
  code: number;
  size: number;
  sha256: string;
};
export function checkUpdate(u: Update, installed: number) {
  if (
    !/^\d+\.\d+\.\d+$/.test(u.version) ||
    !Number.isSafeInteger(u.code) ||
    u.code < 1 ||
    !Number.isSafeInteger(u.size) ||
    u.size <= 0 ||
    u.size > 512000000 ||
    !/^[a-f0-9]{64}$/.test(u.sha256)
  )
    throw Error("Nieprawidłowy opis aktualizacji.");
  return u.code > installed ? u : null;
}
export function planDownload(bank: Bank, have: Record<string, number>) {
  const packs = missing(bank, have);
  const required = packs
    .flatMap((p) => Object.entries(p.files))
    .reduce((acc, [name, n]) => acc + (have[name] === n ? 0 : n), 0);
  return { download: bytes(packs), required: required + 140e6 };
}
export function checkIndex(
  info: { created: string; checkedAt: string; sha256: string },
  current: Bank,
  full: boolean,
) {
  if (
    !Number.isFinite(Date.parse(info.created)) ||
    !Number.isFinite(Date.parse(info.checkedAt)) ||
    !/^[a-f0-9]{64}$/.test(info.sha256)
  )
    throw Error("Nieprawidłowy indeks.");
  return !full || Date.parse(info.created) > Date.parse(current.created);
}
