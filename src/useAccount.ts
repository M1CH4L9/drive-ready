import { useEffect, useRef, useState } from "react";
import {
  call,
  fromGuest,
  initialState,
  merge,
  sync,
  type StorageAdapter,
} from "./sync";

export function useAccount(
  store: StorageAdapter,
  en: boolean,
  active: boolean,
) {
  const t = (pl: string, eng: string) => (en ? eng : pl);
  const [account, setAccount] = useState(store.account);
  const [email, setEmail] = useState(account?.email || "");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false),
    [error, setError] = useState("");
  const [include, setInclude] = useState(false);
  const lock = useRef(false);
  const ref = useRef(store);
  ref.current = store;
  const refresh = () => setAccount(ref.current.account());
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      const status = e instanceof Error ? e.message : "";
      if (status === "401") setExpired(true);
      setError(
        status === "429"
          ? t(
              "Za dużo prób. Spróbuj za kilkanaście minut.",
              "Too many attempts. Try again in a few minutes.",
            )
          : status === "400"
            ? t(
                "Sprawdź adres lub kod. Jeśli wygasł, poproś o nowy.",
                "Check your email or code. Request a new code if it expired.",
              )
            : status === "401"
              ? t(
                  "Sesja wygasła. Zaloguj się ponownie na to samo konto.",
                  "Session expired. Sign in again to the same account.",
                )
              : status === "503"
                ? t(
                    "Usługa jest chwilowo niedostępna. Spróbuj ponownie.",
                    "Service unavailable. Try again later.",
                  )
                : t(
                    "Nie udało się połączyć. Postępy pozostają na urządzeniu.",
                    "Connection failed. Progress stays on this device.",
                  ),
      );
    } finally {
      lock.current = false;
      refresh();
      setBusy(false);
    }
  }
  const synchronize = () => run(() => sync(ref.current));
  const latest = useRef(synchronize);
  latest.current = synchronize;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function changed() {
    if (!ref.current.mobile) {
      if (!ref.current.account()) return;
      refresh();
    } else setAccount((a) => (a && !a.dirty ? { ...a, dirty: true } : a));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void latest.current(), 2200);
  }
  useEffect(() => {
    if (!account || !active || expired) return;
    const tick = () => void latest.current();
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, [account?.id, active, expired]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const send = () =>
    run(async () => {
      await call(store, "send", { email: account?.email || email.trim() });
      setCode("");
      setSent(true);
    });
  const login = () =>
    run(async () => {
      const result = await call(store, "verify", {
        email: account?.email || email.trim(),
        otp: code,
      });
      const old = store.account();
      if (old && old.id !== result.id) throw Error("401");
      const remote = result.progress || initialState;
      const state = merge(
        old?.state || (include ? fromGuest(store.guest()) : initialState),
        remote,
        store.bank(),
      );
      if (store.mobile) {
        if (!result.token) throw Error("401");
        await store.setToken(result.token);
      }
      store.save(
        {
          id: result.id,
          email: result.email,
          version: String(result.version),
          state,
          dirty: !!old?.dirty || (!old && include),
          last: Date.now(),
        },
        true,
      );
      setExpired(false);
      setSent(false);
      setCode("");
      setInclude(false);
      if (store.account()?.dirty) await sync(store);
    });
  const clearLocal = () =>
    run(async () => {
      if (!expired || store.account()?.id !== account?.id) return;
      if (store.mobile) await store.setToken(null);
      store.save(null, true);
      setEmail("");
      setExpired(false);
      setSent(false);
      setCode("");
      setInclude(false);
    });
  const leave = (remove = false) =>
    run(async () => {
      const profile = store.account();
      if (!profile) return;
      if (profile.dirty) await sync(store);
      if (store.account()?.dirty) throw Error("retry");
      await call(store, remove ? "delete" : "logout", { id: profile.id });
      if (store.account()?.id === profile.id) {
        if (store.mobile) await store.setToken(null);
        store.save(null, true);
      }
      setEmail("");
      setExpired(false);
      setSent(false);
      setCode("");
      setInclude(false);
    });
  const message = busy
    ? t("Łączenie…", "Connecting…")
    : error ||
      (sent
        ? t(
            "Sprawdź pocztę i wpisz sześciocyfrowy kod.",
            "Check your inbox and enter the six-digit code.",
          )
        : account
          ? account.dirty
            ? t("Oczekuje na synchronizację", "Sync pending")
            : t("Zsynchronizowano", "Synced") +
              " · " +
              new Date(account.last).toLocaleString(en ? "en-GB" : "pl-PL")
          : "");
  return {
    account,
    email,
    setEmail,
    code,
    setCode,
    busy,
    sent,
    error,
    message,
    expired,
    include,
    setInclude,
    login,
    send,
    leave,
    clearLocal,
    synchronize,
    changed,
    refresh,
    cancel: () => {
      setSent(false);
      setCode("");
      setError("");
    },
  };
}
export type AccountControls = ReturnType<typeof useAccount>;
