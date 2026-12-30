import * as SQLite from "expo-sqlite";
import { requireNativeModule } from "expo-modules-core";
import * as FS from "expo-file-system/legacy";
import embedded from "./bank.json";
import {
  Question,
  Attempt,
  Bank,
  checkBank,
  bytes,
  missing,
  sizeText,
  Picked,
} from "./model";

const native = requireNativeModule("DrivePacks");
const db = SQLite.openDatabaseSync("learning-v1.db");
db.execSync(`
 PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS catalog(part INTEGER PRIMARY KEY,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS prefs(k TEXT PRIMARY KEY,v TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS saved(id INTEGER PRIMARY KEY, created INTEGER);
 CREATE TABLE IF NOT EXISTS attempts(n INTEGER PRIMARY KEY,revision TEXT,qid INTEGER,choice TEXT,correct INTEGER,time INTEGER,mode TEXT);
 CREATE INDEX IF NOT EXISTS by_question ON attempts(revision,n);
 CREATE TABLE IF NOT EXISTS exams(id INTEGER PRIMARY KEY,time INTEGER,score INTEGER,answers TEXT);
`);
export function get<T>(key: string, fallback: T): T {
  const row = db.getFirstSync<{ v: string }>(
    "SELECT v FROM prefs WHERE k=?",
    key,
  );
  return row ? JSON.parse(row.v) : fallback;
}
export function set(key: string, value: unknown) {
  db.runSync(
    "INSERT OR REPLACE INTO prefs VALUES(?,?)",
    key,
    JSON.stringify(value),
  );
}
export function stats() {
  const last = db.getAllSync<Attempt>(
    "SELECT * FROM attempts WHERE n IN (SELECT MAX(n) FROM attempts GROUP BY revision) ORDER BY n DESC",
  );
  const errors = db.getAllSync<Attempt>(
    "SELECT * FROM attempts WHERE n IN (SELECT MAX(n) FROM attempts WHERE correct=0 GROUP BY revision) ORDER BY n DESC",
  );
  return {
    last: new Map(last.map((a) => [a.revision, a])),
    errors: new Map(errors.map((a) => [a.revision, a])),
    saved: new Set(
      db
        .getAllSync<{ id: number }>(
          "SELECT id FROM saved ORDER BY created DESC",
        )
        .map((q) => q.id),
    ),
    exams: db.getAllSync<{ id: number; time: number; score: number }>(
      "SELECT id,time,score FROM exams ORDER BY id DESC LIMIT 20",
    ),
  };
}
export function toggle(id: number, saved: boolean) {
  if (saved) db.runSync("DELETE FROM saved WHERE id=?", id);
  else db.runSync("INSERT OR REPLACE INTO saved VALUES(?,?)", id, Date.now());
}
export function remember(q: Question, v: string, mode = "study") {
  db.runSync(
    "INSERT INTO attempts(revision,qid,choice,correct,time,mode) VALUES(?,?,?,?,?,?)",
    q.revision,
    q.id,
    v,
    Number(v === q.key),
    Date.now(),
    mode,
  );
}
export function saveExam(list: Picked[], points: number) {
  db.withTransactionSync(() => {
    for (const a of list) remember(a.q, a.choice, "exam");
    db.runSync(
      "INSERT INTO exams(time,score,answers) VALUES(?,?,?)",
      Date.now(),
      points,
      JSON.stringify(list),
    );
  });
}
export function history(id: number): Picked[] {
  return JSON.parse(
    db.getFirstSync<{ answers: string }>(
      "SELECT answers FROM exams WHERE id=?",
      id,
    )!.answers,
  );
}

export const uri = (q: Question) => FS.documentDirectory + "bank/" + q.file;
export const initial = checkBank(embedded as unknown as Bank);
export const starter = initial.questions.filter(
  (q) =>
    !q.file || Object.prototype.hasOwnProperty.call(embedded.starter, q.file),
);
export const url = process.env.EXPO_PUBLIC_BANK_URL || "";
export type Library = { bank: Bank; full: boolean };
export const active = (l: Library) => (l.full ? l.bank.questions : starter);
export const local: Library = { bank: initial, full: false };
// Chunk the JSON to keep each SQLite cursor row small as explanations grow.
function readBank() {
  const chunks = db.getAllSync<{ data: string }>(
    "SELECT data FROM catalog ORDER BY part",
  );
  if (chunks.length)
    return checkBank(JSON.parse(chunks.map((x) => x.data).join("")));
  return get<Bank | null>("active", null);
}
function activate(b: Bank) {
  const json = JSON.stringify(b);
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM catalog");
    for (let i = 0; i < json.length;) {
      let end = Math.min(json.length, i + 128000);
      if (/[\uD800-\uDBFF]/.test(json[end - 1])) end--;
      db.runSync("INSERT INTO catalog VALUES(?,?)", i, json.slice(i, end));
      i = end;
    }
    db.runSync("DELETE FROM prefs WHERE k='active'");
  });
}
export async function boot(): Promise<Library> {
  const current = readBank();
  if (
    current &&
    Date.parse(initial.created) > Date.parse(current.created) &&
    !missing(initial, await native.inventory()).length
  ) {
    activate(initial);
    return { bank: initial, full: true };
  }
  const files = await native.inventory();
  if (current && !missing(current, files).length)
    return { bank: current, full: true };
  if (Object.entries(embedded.starter).some(([f, s]) => files[f] !== s))
    await native.install("starter", JSON.stringify(embedded.starter));
  return local;
}
export async function remote(current: Library) {
  if (!url.startsWith("https://github.com/")) return null;
  const abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), 25000);
  try {
    const response = await fetch(url + "?t=" + Date.now(), {
      signal: abort.signal,
    });
    if (!response.ok) throw Error("Nie udało się sprawdzić aktualizacji.");
    const next = checkBank(await response.json());
    set("checked", Date.now());
    set("source", next.checkedAt || next.created);
    if (
      current.full &&
      Date.parse(next.created) <= Date.parse(current.bank.created)
    )
      return null;
    return next;
  } finally {
    clearTimeout(timer);
  }
}
export async function install(
  bank: Bank,
  progress: (s: string) => void,
  folder = false,
): Promise<Library> {
  checkBank(bank);
  const have = await native.inventory();
  const needed = missing(bank, have);
  let localFiles: string[] = [];
  if (folder) {
    const access =
      await FS.StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!access.granted) throw Error("Anulowano wybór folderu.");
    localFiles = await FS.StorageAccessFramework.readDirectoryAsync(
      access.directoryUri,
    );
  }
  const free = await FS.getFreeDiskStorageAsync();
  const required =
    needed
      .flatMap((p) => Object.entries(p.files))
      .reduce((acc, [name, n]) => acc + (have[name] === n ? 0 : n), 0) + 140e6;
  if (free < required)
    throw Error("Zwolnij miejsce. Potrzeba ok. " + sizeText(required) + ".");
  for (const [i, p] of needed.entries()) {
    progress("Pakiet " + (i + 1) + " z " + needed.length);
    const src = folder
      ? localFiles.find((x) => decodeURIComponent(x).endsWith("/" + p.name))
      : url.replace(
          /\/download\/[^/]+\/bank.json$/,
          "/download/" + bank.tag + "/" + p.name,
        );
    if (!src)
      throw Error("Brakuje " + p.name + ". Wskaż folder B z kompletem plików.");
    await native.install(src, JSON.stringify(p.files));
  }
  if (missing(bank, await native.inventory()).length)
    throw Error("Brakuje materiałów. Ponów pobieranie.");
  activate(bank);
  const keep = Object.assign(
    {},
    embedded.starter,
    ...bank.packs.map((p) => p.files),
  );
  await native.prune(JSON.stringify(keep)).catch(() => {});
  return { bank, full: true };
}
