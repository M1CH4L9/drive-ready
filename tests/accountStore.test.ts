import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import Module from "node:module";
import { initialState, type Profile } from "../src/sync";

// Run the mobile adapter against a disposable SQLite database, with no phone or network.
test("mobile isolates the guest, replays offline writes, applies remote edits and restores the guest", (t) => {
  const sql = new DatabaseSync(":memory:");
  const db = {
    execSync: (s: string) => sql.exec(s),
    runSync: (s: string, ...p: string[]) => sql.prepare(s).run(...p),
    getFirstSync: (s: string, ...p: string[]) => sql.prepare(s).get(...p),
    getAllSync: (s: string, ...p: string[]) => sql.prepare(s).all(...p),
    prepareSync: (s: string) => ({
      executeSync: (...p: string[]) => sql.prepare(s).run(...p),
      finalizeSync: () => {},
    }),
    withTransactionSync: (fn: () => void) => {
      sql.exec("BEGIN");
      try {
        fn();
        sql.exec("COMMIT");
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const mocks: Record<string, unknown> = {
    "expo-sqlite": { openDatabaseSync: () => db },
    "expo-modules-core": { requireNativeModule: () => ({ version: () => 7 }) },
    "expo-secure-store": {},
    "expo-file-system/legacy": {},
    "expo-crypto": {},
    "react-native": { Platform: { OS: "android" } },
  };
  const proto = Module.prototype;
  const original = proto.require;
  t.mock.method(proto, "require", function (this: NodeJS.Module, name: string) {
    return mocks[name] ?? original.call(this, name);
  });
  const data: typeof import("../src/data") = require("../src/data");
  const [q1, q2] = data.initial.questions;
  data.remember(q1, q1.key);
  data.toggle(q1.id, false);
  data.set("resume", { id: q1.id, name: q1.topic });
  const store = data.accountStore(data.initial, () => {});
  const profile: Profile = {
    email: "mock@example.invalid",
    id: "one",
    last: 0,
    version: "0",
    dirty: false,
    state: initialState,
  };
  store.save(profile, true);
  assert.equal(data.stats().last.size, 0);
  assert.equal(data.stats().saved.size, 0);
  data.toggle(q2.id, false);
  data.set("resume", { id: q2.id, name: q2.topic });
  data.remember(q2, q2.key);
  const first = store.account()!;
  assert(first.dirty);
  assert.equal(first.state.attempts.length, 1);
  assert.equal(first.state.position.value?.id, q2.id);
  assert.equal(first.state.marks[0].id, q2.id);
  store.save({ ...first, dirty: false, version: "1" }, false);
  assert.equal(store.account()?.dirty, false);
  const remote = {
    ...first.state,
    attempts: [
      ...first.state.attempts,
      { revision: q1.revision, time: 1, choice: q1.key },
    ],
  };
  store.save({ ...first, state: remote, dirty: false, version: "2" }, true);
  assert.equal(data.stats().last.size, 2);
  data.toggle(q2.id, true);
  assert.equal(store.account()?.state.marks[0].saved, false);
  store.save(null, true);
  assert.equal(data.stats().last.size, 1);
  assert(data.stats().saved.has(q1.id));
  assert(!data.stats().saved.has(q2.id));
  assert.equal(store.guest().resume?.id, q1.id);
  assert.equal(store.account(), null);
  sql.close();
});
