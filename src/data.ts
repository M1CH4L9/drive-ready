import { Snapshot, decodeBackup } from "./backup";
import type { Profile, StorageAdapter } from "./sync";
import { change, snapshot } from "./sync";
import * as SecureStore from "expo-secure-store";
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
let notify: (() => void) | undefined;
export function watchProgress(fn: () => void) {
  notify = fn;
  return () => {
    notify = undefined;
  };
}
function track(field: string, value: unknown) {
  if (!get("signedIn", false)) return;
  db.runSync(
    "INSERT INTO sync_pending(field,payload,stamp) VALUES(?,?,?)",
    field,
    JSON.stringify(value),
    Date.now(),
  );
  notify?.();
}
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
  if (key === "resume") track("resume", value);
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
  track("mark", { id, saved: !saved });
}
export function remember(q: Question, v: string, mode = "study") {
  const time = Date.now();
  db.runSync(
    "INSERT INTO attempts(revision,qid,choice,correct,time,mode) VALUES(?,?,?,?,?,?)",
    q.revision,
    q.id,
    v,
    Number(v === q.key),
    time,
    mode,
  );
  if (mode === "study")
    track("attempt", { revision: q.revision, choice: v, time });
}
export function saveExam(list: Picked[], points: number) {
  db.withTransactionSync(() => {
    const time = Date.now();
    for (const a of list) remember(a.q, a.choice, "exam");
    db.runSync(
      "INSERT INTO exams(time,score,answers) VALUES(?,?,?)",
      time,
      points,
      JSON.stringify(list),
    );
    track("exam", {
      time,
      answers: list.map(({ q, choice }) => ({ revision: q.revision, choice })),
    });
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
export const active = (l: Library) =>
  l.full ? l.bank.questions : l.ready || starter;
export const local: Library = { bank: initial, full: false };
// Keep the installed question revisions until activation of a fully downloaded update.
export async function expand(current: Library): Promise<Library> {
  if (current.full) return current;
  const ready = playable(current.bank, await native.inventory());
  return ready.length > active(current).length
    ? { ...current, ready }
    : current;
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

function capture() {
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
  return payload;
}
export async function exportProgress() {
  const payload = capture();
  if (
    !payload.resume &&
    !payload.bookmarks.length &&
    !payload.attempts.length &&
    !payload.exams.length
  )
    return "Nie masz jeszcze postępów do zapisania.";
  if (Platform.OS === "ios")
    return (await native.exportBackup(JSON.stringify(payload)))
      ? "Zapisano kopię postępów."
      : "";
  const path = await native.backupFile(true);
  if (!path) return "";
  await native.writeBackup(path, JSON.stringify(payload));
  return "Zapisano kopię postępów.";
}
export async function importProgress(bank: Bank) {
  const text =
    Platform.OS === "ios"
      ? await native.importBackup()
      : await readAndroidBackup();
  if (!text) return null;
  const data = decodeBackup(text, bank);
  return {
    data,
    apply: () =>
      db.withTransactionSync(() => {
        if (get("signedIn", false)) throw Error("guest only");
        restore(data);
      }),
  };
}
function restore(data: ReturnType<typeof decodeBackup>) {
  db.execSync("DELETE FROM saved; DELETE FROM attempts; DELETE FROM exams;");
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
}
async function readAndroidBackup() {
  const path = await native.backupFile(false);
  return path ? await native.readBackup(path) : "";
}

// Preserve the complete guest history while a cloud profile is active.
db.execSync(`
 CREATE TABLE IF NOT EXISTS sync_pending(n INTEGER PRIMARY KEY, field TEXT, payload TEXT, stamp INTEGER);
 CREATE TABLE IF NOT EXISTS guest_saved AS SELECT * FROM saved WHERE 0;
 CREATE TABLE IF NOT EXISTS guest_attempts AS SELECT * FROM attempts WHERE 0;
 CREATE TABLE IF NOT EXISTS guest_exams AS SELECT * FROM exams WHERE 0;
`);
export function accountStore(bank: Bank, redraw: () => void): StorageAdapter {
  const key = "drive-ready-session";
  return {
    mobile: true,
    bank: () => bank,
    guest: capture,
    token: () => SecureStore.getItemAsync(key),
    setToken: (token) =>
      token
        ? SecureStore.setItemAsync(key, token)
        : SecureStore.deleteItemAsync(key),
    account() {
      const account = get<Profile | null>("account", null);
      if (!account) return null;
      const pending = db.getAllSync<{
        field: string;
        payload: string;
        stamp: number;
      }>("SELECT * FROM sync_pending ORDER BY n");
      if (!pending.length) return account;
      const exams: Snapshot["exams"] = [],
        attempts: Snapshot["attempts"] = [];
      const marks = new Map(account.state.marks.map((m) => [m.id, m]));
      let position = account.state.position;
      for (const { field, payload, stamp } of pending) {
        const x = JSON.parse(payload);
        if (field === "mark")
          marks.set(x.id, {
            ...x,
            at: Math.max(stamp, (marks.get(x.id)?.at || 0) + 1),
          });
        if (field === "resume")
          position = { at: Math.max(stamp, position.at + 1), value: x };
        if (field === "attempt") attempts.push(x);
        if (field === "exam") {
          exams.push(x);
          for (const row of x.answers) attempts.push({ ...row, time: x.time });
        }
      }
      return change(
        {
          ...account,
          state: { ...account.state, marks: [...marks.values()], position },
        },
        { attempts, exams },
        bank,
      );
    },
    save(next, apply) {
      db.withTransactionSync(() => {
        const signed = get("signedIn", false);
        if (!signed && next) {
          db.execSync(`INSERT INTO guest_saved SELECT * FROM saved;
     INSERT INTO guest_attempts SELECT * FROM attempts;
     INSERT INTO guest_exams SELECT * FROM exams;`);
          set("guestResume", get("resume", null));
        }
        set("signedIn", false);
        if (!next && signed) {
          db.execSync(`DELETE FROM attempts;DELETE FROM exams;DELETE FROM saved;
     INSERT INTO attempts SELECT * FROM guest_attempts;
     INSERT INTO exams SELECT * FROM guest_exams;
     INSERT INTO saved SELECT * FROM guest_saved;
     DELETE FROM guest_saved;DELETE FROM guest_attempts;DELETE FROM guest_exams;`);
          set("resume", get("guestResume", null));
          set("guestResume", null);
        } else if (next && apply) {
          const snap = snapshot(next.state);
          snap.exams.reverse();
          restore(decodeBackup(JSON.stringify(snap), bank, true));
        }
        db.execSync("DELETE FROM sync_pending");
        set("account", next);
        set("signedIn", !!next);
      });
      if (apply) redraw();
    },
  };
}
