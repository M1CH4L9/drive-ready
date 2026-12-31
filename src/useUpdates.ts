import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { Update } from "./model";
import * as db from "./data";

function available(key: string) {
  const value = db.get<Update | null>(key, null);
  return value && value.code > db.version ? value : null;
}
function describe(e: unknown) {
  return e instanceof Error &&
    !/network|aborted|JSON|native|rejected/i.test(e.message) &&
    e.message.length < 140
    ? e.message
    : "Nie udało się połączyć. Sprawdź internet i spróbuj ponownie.";
}
export function useUpdates(
  lib: db.Library | null,
  library: (v: db.Library) => void,
  quiz: { current: boolean },
) {
  const [transfer, sync] = useState(db.transfer);
  const [checking, check] = useState(false);
  const [message, note] = useState("");
  const [wifi, changeWifi] = useState(() => db.get("wifi", true));
  const [apk, offer] = useState(() => available("offer"));
  const [installer, ready] = useState(() => available("installer"));
  const [kind, select] = useState(() => db.get("transferKind", "bank"));
  const lock = useRef(false),
    settings = useRef(false),
    prompt = useRef(false);
  const lastScan = useRef(0);
  const running = transfer.state === "running" || transfer.state === "done";
  const paused = transfer.state === "paused";
  const latestInstaller =
    installer && (!apk || installer.code >= apk.code) ? installer : null;
  const app = latestInstaller || apk;
  function setWifi() {
    db.set("wifi", !wifi);
    changeWifi(!wifi);
  }
  async function install(a: Update) {
    try {
      const opened = await db.openInstaller(a);
      settings.current = !opened;
      note(
        opened
          ? "Potwierdź aktualizację w Androidzie."
          : "Zezwól na instalowanie z tego źródła i wróć do aplikacji.",
      );
    } catch {
      settings.current = false;
      db.set("installer", null);
      ready(null);
      note(
        "Android nie otworzył instalatora. Sprawdź podpis i wersję aplikacji.",
      );
    }
  }
  async function run(action: "auto" | "bank" | "apk") {
    if (!lib || quiz.current || lock.current) return;
    const state = db.transfer().state;
    if (state === "running" || state === "done") return;
    const auto = action === "auto";
    lock.current = true;
    check(true);
    if (!auto) note("");
    try {
      if (action === "apk" && latestInstaller) {
        await install(latestInstaller);
        return;
      }
      if (action !== "apk") {
        void db
          .release()
          .then((value) => {
            db.set("offer", value);
            offer(value);
          })
          .catch(() => {
            if (!auto) note("Nie udało się sprawdzić wersji aplikacji.");
          });
        if (auto && (state === "paused" || !lib.full)) return;
      }
      if (wifi && db.metered() && (action === "apk" || !lib.full)) {
        if (!auto) note("Połącz się z Wi-Fi lub wyłącz ograniczenie poniżej.");
        return;
      }
      if (action === "apk" && apk) {
        select(action);
        db.set("transferKind", action);
        await db.beginApk(apk, wifi);
        prompt.current = true;
      } else {
        const bank = await db.remote(lib, !auto);
        if (!bank) {
          if (!auto) note("Masz najnowszą bazę pytań.");
          return;
        }
        if (quiz.current || AppState.currentState !== "active") return;
        if (wifi && db.metered()) {
          note("Jest nowa baza. Połącz się z Wi-Fi i wybierz aktualizację.");
          return;
        }
        select("bank");
        db.set("transferKind", "bank");
        await db.beginBank(bank, wifi);
      }
      note("");
    } catch (e) {
      if (!auto) note(describe(e));
    } finally {
      lock.current = false;
      check(false);
      sync(db.transfer());
    }
  }
  useEffect(() => {
    if (!lib) return;
    let active = true;
    async function poll() {
      if (
        !active ||
        lock.current ||
        quiz.current ||
        AppState.currentState !== "active" ||
        !lib
      )
        return;
      const t = db.transfer();
      if (t.state !== "done") {
        if (
          !lib.full && kind === "bank" &&
          (t.state === "paused" || Date.now() - lastScan.current >= 4000)
        ) {
          lastScan.current = Date.now();
          lock.current = true;
          try {
            const expanded = await db.expand(lib);
            if (active && !quiz.current && expanded !== lib) library(expanded);
          } catch {
            // A transient read error must not interrupt the background transfer.
          } finally {
            lock.current = false;
          }
        }
        if (active && !quiz.current) sync(t);
        return;
      }
      lock.current = true;
      try {
        const result = await db.complete(lib, () => quiz.current || !active);
        if (!result) return;
        if (result.ready) {
          library(result.ready);
          note("Pełna baza jest gotowa do nauki offline.");
        }
        if (result.apk) {
          ready(result.apk);
          if (prompt.current && !quiz.current) await install(result.apk);
          prompt.current = false;
        }
        await db.clearTransfer();
      } catch {
        await db.clearTransfer();
        note("Nie udało się aktywować aktualizacji. Ponów pobieranie.");
      } finally {
        lock.current = false;
        sync(db.transfer());
      }
    }
    if (running) void poll();
    const timer = running ? setInterval(poll, 1000) : undefined;
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [lib, running, kind]);
  useEffect(() => {
    if (!lib) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" || quiz.current) return;
      if (settings.current && installer) {
        settings.current = false;
        if (db.canInstall()) void install(installer);
        return;
      }
      if (Date.now() - db.get("lastCheck", 0) > 6 * 3600000) {
        db.set("lastCheck", Date.now());
        void run("auto");
      }
    });
    return () => sub.remove();
  });
  useEffect(() => {
    if (lib) {
      db.set("lastCheck", Date.now());
      void run("auto");
    }
  }, [!!lib]);
  return {
    wifi,
    setWifi,
    app,
    installer: latestInstaller,
    running,
    paused,
    kind,
    checking,
    transfer,
    message,
    run,
  };
}
