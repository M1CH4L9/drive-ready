import type { Snapshot } from "./backup";
import type { Bank } from "./model";

type Mark = { id: number; at: number; saved: boolean };
type Attempt = Snapshot["attempts"][number];
import type { Preferences } from "./study";
export type Options = Omit<Preferences, "enabled"> & {
  theme: string;
  en: boolean;
};
type Settings = Partial<
  Record<keyof Options, { at: number; value: string | boolean | number }>
>;
const allowed: (keyof Options)[] = [
  "theme",
  "en",
  "autoNext",
  "stopOnError",
  "autoplay",
  "sound",
  "vibrate",
  "soundStyle",
  "vibrationStyle",
  "minute",
  "days",
];
export function combineSettings(a: Settings = {}, b: Settings = {}) {
  const result: Settings = {};
  for (const k of allowed) {
    const x = a[k],
      y = b[k];
    if (x || y)
      result[k] = !x
        ? y
        : !y
          ? x
          : x.at > y.at || (x.at === y.at && String(x.value) > String(y.value))
            ? x
            : y;
  }
  return result;
}
export function localOptions(state: Progress): Partial<Options> {
  const result: Partial<Options> = {};
  for (const [k, v] of Object.entries(combineSettings(state.settings)))
    Object.assign(result, { [k]: v.value });
  return result;
}
export function setOptions(
  p: Profile,
  delta: Partial<Options>,
  now = Date.now(),
): Profile {
  if (p.syncSettings === false) return p;
  const settings = { ...p.state.settings };
  let dirty = false;
  for (const k of allowed) {
    const value = delta[k],
      prev = settings[k];
    if (value === undefined || value === prev?.value) continue;
    settings[k] = { value, at: Math.max(now, (prev?.at || 0) + 1) };
    dirty = true;
  }
  return dirty ? { ...p, state: { ...p.state, settings }, dirty: true } : p;
}
export type Progress = {
  settings?: Settings;
  schema: 1;
  marks: Mark[];
  attempts: Attempt[];
  exams: Snapshot["exams"];
  position: { at: number; value: Snapshot["resume"] };
};
export type Profile = {
  syncSettings?: boolean;
  id: string;
  email: string;
  version: string;
  dirty: boolean;
  state: Progress;
  last: number;
};
export const initialState: Progress = {
  schema: 1,
  marks: [],
  attempts: [],
  exams: [],
  position: { at: 0, value: null },
};

// Union by revision. Preserve a past mistake even after the answer was corrected.
export function merge(a: Progress, b: Progress, bank: Bank): Progress {
  if (a.schema !== 1 || b.schema !== 1) throw Error("schema");
  const keys = new Map(bank.questions.map((q) => [q.revision, q.key]));
  const latest = new Map<string, Attempt>(),
    wrong = new Map<string, Attempt>();
  function keep(map: Map<string, Attempt>, v: Attempt) {
    const old = map.get(v.revision);
    if (
      !old ||
      v.time > old.time ||
      (v.time === old.time && v.choice > old.choice)
    )
      map.set(v.revision, v);
  }
  for (const v of [...a.attempts, ...b.attempts]) {
    keep(latest, v);
    if (keys.get(v.revision) !== v.choice) keep(wrong, v);
  }
  const attempts = [
    ...latest.values(),
    ...[...wrong.values()].filter(
      (v) =>
        v !== latest.get(v.revision) && v.time < latest.get(v.revision)!.time,
    ),
  ].sort((x, y) => x.time - y.time || x.revision.localeCompare(y.revision));
  const marks = new Map<number, Mark>();
  for (const m of [...a.marks, ...b.marks]) {
    const old = marks.get(m.id);
    if (!old || m.at > old.at || (m.at === old.at && !m.saved))
      marks.set(m.id, m);
  }
  const exams = new Map<string, Snapshot["exams"][number]>();
  for (const e of [...a.exams, ...b.exams]) {
    const answers = e.answers.map(({ revision, choice }) => ({
      revision,
      choice,
    }));
    exams.set(e.time + JSON.stringify(answers), { time: e.time, answers });
  }
  const x = a.position,
    y = b.position;
  const position =
    x.at === y.at
      ? JSON.stringify([x.value?.id, x.value?.name]) >
        JSON.stringify([y.value?.id, y.value?.name])
        ? x
        : y
      : x.at > y.at
        ? x
        : y;
  return {
    schema: 1,
    attempts,
    ...(a.settings || b.settings
      ? { settings: combineSettings(a.settings, b.settings) }
      : {}),
    marks: [...marks.values()].sort((x, y) => y.at - x.at || x.id - y.id),
    exams: [...exams.entries()]
      .sort(([i, v], [j, w]) => w.time - v.time || i.localeCompare(j))
      .slice(0, 20)
      .map(([, v]) => v),
    position,
  };
}
export function fromGuest(d: Snapshot): Progress {
  return {
    schema: 1,
    attempts: d.attempts,
    exams: d.exams,
    marks: d.bookmarks.map((id, i) => ({
      id,
      saved: true,
      at: 1 + (d.bookmarks.length - i),
    })),
    position: { at: d.resume ? 1 : 0, value: d.resume },
  };
}
export function snapshot(p: Progress): Snapshot {
  return {
    format: "drive-ready-v1",
    attempts: p.attempts,
    exams: p.exams,
    bookmarks: p.marks.filter((m) => m.saved).map((m) => m.id),
    resume: p.position.value,
  };
}
export function change(
  profile: Profile,
  delta: Partial<Snapshot>,
  bank: Bank,
  now = Date.now(),
): Profile {
  const old = profile.state,
    add = {
      ...initialState,
      attempts: delta.attempts || [],
      exams: delta.exams || [],
    };
  if (delta.resume !== undefined)
    add.position = {
      at: Math.max(now, old.position.at + 1),
      value: delta.resume,
    };
  if (delta.bookmarks) {
    const wanted = new Set(delta.bookmarks),
      have = new Map(old.marks.map((m) => [m.id, m]));
    for (const id of new Set([...wanted, ...have.keys()])) {
      const prev = have.get(id);
      if (!!prev?.saved !== wanted.has(id))
        add.marks.push({
          id,
          saved: wanted.has(id),
          at: Math.max(now, (prev?.at || 0) + 1),
        });
    }
  }
  return { ...profile, dirty: true, state: merge(old, add, bank) };
}

type Reply = {
  version: string;
  progress?: Progress;
  conflict?: boolean;
  token?: string;
  email: string;
  id: string;
};
export type StorageAdapter = {
  account: () => Profile | null;
  save: (next: Profile | null, apply: boolean) => void;
  guest: () => Snapshot;
  bank: () => Bank;
  mobile: boolean;
  token: () => Promise<string | null>;
  setToken: (token: string | null) => Promise<void>;
};
export async function call(
  store: StorageAdapter,
  action: string,
  fields: object = {},
): Promise<Reply> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (store.mobile) {
    headers["X-Drive-Client"] = "mobile";
    const token = await store.token();
    if (token) headers.Authorization = "Bearer " + token;
  }
  const stop = new AbortController(),
    timeout = setTimeout(() => stop.abort(), 27000);
  try {
    const r = await fetch(
      (store.mobile ? "https://drive-ready-web.vercel.app" : "") +
        "/api/account",
      {
        method: "POST",
        headers,
        credentials: store.mobile ? "omit" : "same-origin",
        body: JSON.stringify({ action, ...fields }),
        signal: stop.signal,
      },
    );
    if (!r.ok) throw Error(String(r.status));
    return await r.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function sync(store: StorageAdapter) {
  const start = store.account();
  if (!start) return;
  for (let retry = 0; retry < 5; retry++) {
    const sent = store.account();
    if (!sent || sent.id !== start.id) return;
    const reply = await call(store, sent.dirty ? "push" : "pull", {
      id: sent.id,
      version: sent.version,
      progress: sent.dirty ? sent.state : undefined,
    });
    const current = store.account();
    if (!current || current.id !== sent.id) return;
    if (current.version !== sent.version) continue;
    const remote = reply.progress;
    const state = remote
      ? merge(current.state, remote, store.bank())
      : current.state;
    const pending =
      !!reply.conflict ||
      JSON.stringify(sent.state) !== JSON.stringify(current.state);
    store.save(
      {
        ...current,
        state,
        version: String(reply.version),
        dirty: pending,
        last: pending ? current.last : Date.now(),
      },
      !!remote,
    );
    if (!pending) return;
  }
  throw Error("retry");
}
