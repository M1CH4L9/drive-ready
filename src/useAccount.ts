import { useEffect, useRef, useState } from "react";
import {
  call,
  setOptions,
  localOptions,
  type Options,
  fromGuest,
  initialState,
  merge,
  sync,
  type StorageAdapter,
} from "./sync";

type Mode = "closed" | "login" | "register" | "confirm" | "recover" | "reset";
export function useAccount(
  store: StorageAdapter,
  en: boolean,
  active: boolean,
  options: Options,
  apply: (v: Partial<Options>) => void,
) {
  const t = (pl: string, eng: string) => (en ? eng : pl);
  const [account, setAccount] = useState(store.account);
  const [email, setEmail] = useState(account?.email || "");
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<Mode>("closed");
  const [password, setPassword] = useState(""),
    [again, setAgain] = useState(""),
    [visible, reveal] = useState(false);
  const sent = mode === "confirm" || mode === "reset";
  const [busy, setBusy] = useState(false);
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
      if (status === "401") {
        setExpired(true);
        open("login");
      }
      if (status === "412") {
        setMode("confirm");
        setCode("");
      }
      setError(
        status === "403"
          ? t(
              "Błędny e-mail lub hasło. Jeśli logowałeś się kodem, wybierz opcję ustawienia hasła.",
              "Incorrect email or password. If you used a code, select Set first password.",
            )
          : status === "412"
            ? t(
                "Potwierdź e-mail. Jeśli potrzebujesz nowego kodu, wybierz Wyślij ponownie.",
                "Verify your email. Select Resend if you need a new code.",
              )
            : status === "422"
              ? t(
                  "Nie udało się utworzyć konta. Sprawdź dane lub skorzystaj z odzyskiwania hasła.",
                  "Could not create an account. Check your details or try password recovery.",
                )
              : status === "429"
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
  const synchronize = () =>
    run(async () => {
      const p = ref.current.account();
      if (p && !p.state.settings && p.syncSettings !== false) {
        // An older device may already have the latest version but no cached settings.
        ref.current.save(
          setOptions({ ...p, version: "-1" }, options, 1),
          false,
        );
      }
      await sync(ref.current);
    });
  const fingerprint =
    account && account.syncSettings !== false
      ? JSON.stringify(account.state.settings)
      : "";
  useEffect(() => {
    if (account && fingerprint) apply(localOptions(account.state));
  }, [fingerprint, account?.id]);
  function editOptions(delta: Partial<Options>) {
    const p = ref.current.account();
    if (!p || p.id !== account?.id) return;
    const next = setOptions(p, delta);
    if (p === next) return;
    ref.current.save(next, false);
    refresh();
    changed();
  }
  function toggleSettings(value: boolean) {
    const p = ref.current.account();
    if (!p || p.id !== account?.id) return;
    ref.current.save({ ...p, syncSettings: value }, false);
    refresh();
    if (value) void synchronize();
  }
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
    const tick = () => {
      if (mode === "closed") void latest.current();
    };
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, [account?.id, active, expired, mode]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function open(next: Mode) {
    setMode(next);
    setCode("");
    setPassword("");
    setAgain("");
    reveal(false);
    setError("");
    setInclude(false);
  }
  const address = account?.email || email.trim();
  const resend = () =>
    run(async () => {
      await call(store, mode === "reset" ? "recover" : "resend", {
        email: address,
      });
      setCode("");
    });
  const submit = () => {
    if (!address.includes("@"))
      return setError(
        t("Wpisz poprawny e-mail.", "Enter a valid email address."),
      );
    if (mode !== "recover" && (password.length < 8 || password.length > 128))
      return setError(
        t("Hasło musi mieć od 8 do 128 znaków.", "Use 8 to 128 characters."),
      );
    if ((mode === "register" || mode === "reset") && password !== again)
      return setError(t("Hasła się różnią.", "Passwords do not match."));
    if (sent && !/^\d{6}$/.test(code))
      return setError(
        t("Wpisz 6 cyfr z e-maila.", "Enter the six digits from your email."),
      );
    return run(async () => {
      if (mode === "recover" || mode === "register") {
        await call(store, mode, {
          email: address,
          ...(mode === "register" ? { password } : {}),
        });
        setMode(mode === "recover" ? "reset" : "confirm");
        setAgain("");
        reveal(false);
        return;
      }
      const result = await call(store, mode, {
        email: address,
        password,
        ...(sent ? { otp: code } : {}),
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
      const base = {
        syncSettings: old?.syncSettings ?? true,
        id: result.id,
        email: result.email,
        version: String(result.version),
        state,
        dirty: !!old?.dirty || (!old && include),
        last: Date.now(),
      };
      store.save(state.settings ? base : setOptions(base, options, 1), true);
      setExpired(false);
      open("closed");
      setCode("");
      setInclude(false);
      if (store.account()?.dirty) await sync(store);
    });
  };
  const clearLocal = () =>
    run(async () => {
      if (!expired || store.account()?.id !== account?.id) return;
      if (store.mobile) await store.setToken(null);
      store.save(null, true);
      setEmail("");
      setExpired(false);
      open("closed");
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
      open("closed");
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
    mode,
    open,
    submit,
    resend,
    password,
    setPassword,
    again,
    setAgain,
    visible,
    reveal,
    editOptions,
    toggleSettings,
    syncSettings: account?.syncSettings !== false,
    label:
      mode === "register"
        ? t("Utwórz konto", "Create account")
        : mode === "confirm"
          ? t("Potwierdź e-mail", "Verify email")
          : mode === "recover"
            ? t("Wyślij kod", "Send code")
            : mode === "reset"
              ? t("Zapisz hasło", "Save password")
              : t("Zaloguj się", "Sign in"),
    leave,
    clearLocal,
    synchronize,
    changed,
    refresh,
  };
}
export type AccountControls = ReturnType<typeof useAccount>;
