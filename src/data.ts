import { Snapshot, decodeBackup } from "./backup";
import { Platform } from "react-native";
import * as SQLite from "expo-sqlite";
import { requireNativeModule } from "expo-modules-core";
import * as FS from "expo-file-system/legacy";
import embedded from "./bank.json";
import {
  Question,
  Attempt,
  Bank,
  checkBank,
  checkUpdate,
  checkIndex,
  planDownload,
  playable,
  Update,
  missing,
  sizeText,
  Picked,
} from "./model";

import * as Crypto from "expo-crypto";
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
const releases = "https://github.com/M1CH4L9/drive-ready/releases/";
const base = releases + "download/bank-v1/";
export const version: number = native.version();
export const canInstall = (): boolean => native.canInstall();
export const pause = () => native.pause();
export const metered = (): boolean => native.metered();
export type Transfer = {
  state: "idle" | "running" | "paused" | "done";
  progress: number;
  issue: string;
};
export function transfer(): Transfer {
  return native.transfer();
}
export const clearTransfer = () => native.clearTransfer();
export const openInstaller = (apk: Update): Promise<boolean> =>
  native.openInstaller(JSON.stringify(apk));

export type Library = { bank: Bank; full: boolean; ready?: Question[] };
export const active = (l: Library) => (l.full ? l.bank.questions : l.ready || starter);
export const local: Library = { bank: initial, full: false };
// Keep the installed question revisions until activation of a fully downloaded update.
export async function expand(current: Library): Promise<Library> {
  if (current.full) return current;
  const ready = playable(current.bank, await native.inventory());
  return ready.length > active(current).length ? { ...current, ready } : current;
}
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
  const installer = get<Update | null>("installer", null);
  await native.cleanup(!!installer && installer.code > version).catch(() => {});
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
  return expand(local);
}

async function request(path: string, limit: number) {
  const abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), 20000);
  try {
    const res = await fetch(path + "?t=" + Date.now(), {
      signal: abort.signal,
    });
    if (res.status === 404) return null;
    if (!res.ok || Number(res.headers.get("content-length")) > limit)
      throw Error("Błąd serwera.");
    const raw = await res.text();
    if (!raw || raw.length > limit) throw Error("Nieprawidłowy rozmiar pliku.");
    return raw;
  } finally {
    clearTimeout(timer);
  }
}
export async function release() {
  if (Platform.OS !== "android") return null;
  const raw = await request(releases + "latest/download/update.json", 4096);
  return raw ? checkUpdate(JSON.parse(raw), version) : null;
}
export async function remote(current: Library, manual: boolean) {
  const raw = await request(base + "info.json", 4096);
  if (!raw)
    throw Error(
      "Pakiet offline czeka na publikację. Obecne materiały są dostępne.",
    );
  const info = JSON.parse(raw);
  const newer = checkIndex(info, current.bank, current.full);
  let next: Bank | null = null;
  if (newer && (manual || current.full)) {
    const content = await request(base + "bank.json", 16000000);
    if (
      !content ||
      (await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        content,
      )) !== info.sha256
    )
      throw Error("Indeks zmienił się w czasie pobierania. Spróbuj ponownie.");
    next = checkBank(JSON.parse(content));
    if (next.created !== info.created || next.tag !== "bank-v1")
      throw Error("Niezgodna wersja katalogu.");
  }
  set("checked", Date.now());
  set("source", info.checkedAt);
  return next;
}
export async function beginBank(bank: Bank, wifi: boolean) {
  const { required } = planDownload(bank, await native.inventory());
  const space = required + (Platform.OS === "ios" ? 350e6 : 0);
  if ((await FS.getFreeDiskStorageAsync()) < space)
    throw Error("Zwolnij miejsce. Potrzeba ok. " + sizeText(space) + ".");
  await native.begin(JSON.stringify({ kind: "bank", bank }), wifi);
}
export async function beginApk(apk: Update, wifi: boolean) {
  if ((await FS.getFreeDiskStorageAsync()) < apk.size * 3)
    throw Error("Za mało miejsca na aktualizację.");
  await native.begin(JSON.stringify({ kind: "apk", apk }), wifi);
}
export async function complete(current: Library, busy: () => boolean) {
  const task = JSON.parse(await native.completed());
  if (busy()) return null;
  if (task.kind === "apk") {
    const apk = checkUpdate(task.apk, version);
    if (apk) set("installer", apk);
    return { apk };
  }
  const bank = checkBank(task.bank);
  if (
    current.full &&
    Date.parse(current.bank.created) > Date.parse(bank.created)
  )
    return {};
  if (missing(bank, await native.inventory()).length)
    throw Error("Niepełna baza.");
  if (busy()) return null;
  return { ready: activateVerified(bank) };
}
function activateVerified(bank: Bank): Library {
  activate(bank);
  const keep = Object.assign(
    {},
    embedded.starter,
    ...bank.packs.map((p) => p.files),
  );
  void native.prune(JSON.stringify(keep)).catch(() => {});
  return { bank, full: true };
}

export async function exportProgress() {
  const state = stats();
  const attempts = db.getAllSync<{
    revision: string;
    time: number;
    choice: string;
  }>(`
 SELECT revision,time,choice FROM attempts WHERE n IN (
 SELECT MAX(n) FROM attempts GROUP BY revision UNION
 SELECT MAX(n) FROM attempts WHERE correct=0 GROUP BY revision
 ) ORDER BY n`);
  const payload: Snapshot = {
    format: "drive-ready-v1",
    bookmarks: [...state.saved],
    attempts,
    exams: state.exams
      .slice()
      .reverse()
      .map((e) => ({
        time: e.time,
        answers: history(e.id).map((a) => ({
          revision: a.q.revision,
          choice: a.choice,
        })),
      })),
    resume: get("resume", null),
  };
  if (
    !payload.resume &&
    !payload.bookmarks.length &&
    !attempts.length &&
    !payload.exams.length
  )
    return "Nie masz jeszcze postępów do zapisania.";
  if (Platform.OS === "ios")
    return await native.exportBackup(JSON.stringify(payload)) ? "Zapisano kopię postępów." : "";
  const path = await native.backupFile(true);
  if (!path) return "";
  await native.writeBackup(path, JSON.stringify(payload));
  return "Zapisano kopię postępów.";
}
export async function importProgress(bank: Bank) {
  const text = Platform.OS === "ios" ? await native.importBackup() : await readAndroidBackup();
  if (!text) return null;
  const data = decodeBackup(text, bank);
  return {
    data,
    apply: () =>
      db.withTransactionSync(() => {
        db.execSync(
          "DELETE FROM saved; DELETE FROM attempts; DELETE FROM exams;",
        );
        const now = Date.now();
        data.bookmarks.forEach((id, i) =>
          db.runSync("INSERT INTO saved VALUES(?,?)", id, now - i),
        );
        const insert = db.prepareSync(
          "INSERT INTO attempts(revision,qid,choice,correct,time,mode) VALUES(?,?,?,?,?,'restore')",
        );
        try {
          for (const { q, choice, time } of data.attempts)
            insert.executeSync(
              q.revision,
              q.id,
              choice,
              Number(choice === q.key),
              time,
            );
        } finally {
          insert.finalizeSync();
        }
        for (const e of data.exams)
          db.runSync(
            "INSERT INTO exams(time,score,answers) VALUES(?,?,?)",
            e.time,
            e.points,
            JSON.stringify(e.answers),
          );
        set("resume", data.resume);
      }),
  };
}
async function readAndroidBackup() {
  const path = await native.backupFile(false);
  return path ? await native.readBackup(path) : "";
}
