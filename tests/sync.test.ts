import test from "node:test";
import assert from "node:assert/strict";
import raw from "../src/bank.json";
import {
  setOptions,
  localOptions,
  initialState,
  merge,
  change as patch,
  snapshot,
  sync,
  type Profile,
  type StorageAdapter,
} from "../src/sync";
import type { Bank } from "../src/model";
const bank = raw as unknown as Bank;
function change(a: Profile, d: Parameters<typeof patch>[1], time?: number) {
  return patch(a, d, bank, time);
}
const fresh: Profile = {
  email: "mock@example.invalid",
  id: "mock",
  last: 0,
  version: "0",
  dirty: false,
  state: initialState,
};
const answer = (i: number, time = i + 1, choice = bank.questions[i].key) => ({
  revision: bank.questions[i].revision,
  choice,
  time,
});
test("3 common + 2 phone + 2 web survive a concurrent upload and retry", async () => {
  const initial = change(fresh, {
    attempts: [answer(0), answer(1), answer(2)],
  });
  let phone = change(initial, { attempts: [answer(3), answer(4)] });
  const web = change(initial, { attempts: [answer(5), answer(6)] });
  const original = globalThis.fetch;
  let requests = 0;
  const store: StorageAdapter = {
    mobile: false,
    bank: () => bank,
    guest: () => snapshot(initialState),
    token: async () => null,
    setToken: async () => {},
    account: () => phone,
    save: (p) => {
      phone = p!;
    },
  };
  try {
    globalThis.fetch = async (_, options) => {
      const body = JSON.parse(String(options?.body));
      if (!requests++)
        return Response.json({
          conflict: true,
          version: 1,
          progress: web.state,
        });
      assert.equal(body.version, "1");
      assert.equal(body.progress.attempts.length, 7);
      return Response.json({ version: 2 });
    };
    await sync(store);
    assert.equal(requests, 2);
    assert.equal(phone.dirty, false);
    assert.equal(phone.state.attempts.length, 7);
  } finally {
    globalThis.fetch = original;
  }
});
test("newest answer wins, earlier mistake retained, deleted bookmark and cleared resume stay deleted", () => {
  const a = change(
    fresh,
    {
      attempts: [answer(0, 1, "")],
      bookmarks: [4],
      resume: { name: "A", id: 4 },
    },
    1,
  );
  const b = change(
    a,
    { attempts: [answer(0, 2)], bookmarks: [], resume: null },
    2,
  );
  const both = merge(a.state, b.state, bank);
  assert.deepEqual(both, merge(b.state, a.state, bank));
  assert.deepEqual(both, merge(both, both, bank));
  assert.deepEqual(snapshot(both).bookmarks, []);
  assert.equal(snapshot(both).resume, null);
  assert.deepEqual(both.attempts, [answer(0, 1, ""), answer(0, 2)]);
});
test("exam history capped at 20, no duplicates, newest first", () => {
  const exams = Array.from({ length: 24 }, (_, time) => ({
    time: time + 1,
    answers: [answer(0)],
  }));
  const a = change(fresh, { exams });
  const b = merge(a.state, a.state, bank);
  assert.equal(b.exams.length, 20);
  assert.equal(b.exams[0].time, 24);
});
test("an answer written during sync is sent on the next pass", async () => {
  const original = globalThis.fetch;
  let a = change(fresh, { attempts: [answer(0)] }),
    i = 0;
  try {
    globalThis.fetch = async () => {
      if (!i++) a = change(a, { attempts: [answer(1)] });
      return Response.json({ version: i });
    };
    await sync({
      mobile: false,
      bank: () => bank,
      guest: () => snapshot(initialState),
      token: async () => null,
      setToken: async () => {},
      account: () => a,
      save: (p) => {
        a = p!;
      },
    });
    assert.equal(i, 2);
    assert.equal(a.state.attempts.length, 2);
    assert.equal(a.dirty, false);
  } finally {
    globalThis.fetch = original;
  }
});
test("settings merge independently and exclude device permissions", () => {
  const a = setOptions(fresh, { en: false, theme: "light", minute: 720 }, 1);
  const phone = setOptions(a, { theme: "cute", days: 31, minute: 840 }, 4);
  const web = setOptions(a, { theme: "dark", sound: true, en: true }, 3);
  const both = merge(phone.state, web.state, bank);
  assert.deepEqual(localOptions(both), {
    theme: "cute",
    days: 31,
    minute: 840,
    sound: true,
    en: true,
  });
  assert.deepEqual(merge(web.state, phone.state, bank), both);
  assert.deepEqual(
    localOptions(merge(initialState, both, bank)),
    localOptions(both),
  );
  const device = { enabled: true, days: 10 };
  assert.equal("enabled" in localOptions(setOptions(a, device).state), false);
  const disabled = { ...a, syncSettings: false };
  assert.equal(setOptions(disabled, { theme: "cute" }), disabled);
});
