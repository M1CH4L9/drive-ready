import React, { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  PermissionsAndroid,
  Platform,
  Switch,
  View,
  Vibration,
} from "react-native";
import { requireNativeModule } from "expo-modules-core";
import { get, set } from "./data";
import { useLanguage } from "./language";
import { useTheme } from "./theme";
import { T, I, Tap, Icon } from "./ui";
import { defaults, Preferences, timeLabel, toggleDay } from "./study";

const android = Platform.OS === "android";
const native = requireNativeModule("DrivePacks");
export function preferences(): Preferences {
  return { ...defaults, ...get("studyOptions", {}) };
}

export function feedback(p: Preferences, correct: boolean) {
  if (p.vibrate) Vibration.vibrate(correct ? 30 : 80);
  if (android && p.sound) void native.answerTone(correct).catch(() => {});
}

export function StudySettings() {
  const { s, accent, onAccent, mutedFill, muted, ink, green, red } = useTheme();
  const en = useLanguage().lang === "en";
  const [p, update] = useState(preferences);
  const [allowed, allow] = useState(() => android && native.remindersAllowed());
  const [busy, pending] = useState(false);
  useEffect(() => {
    if (!android) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") allow(native.remindersAllowed());
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (android && p.enabled) native.reminder(p.days, p.minute, en);
  }, [en, p.enabled, p.days, p.minute]);

  function save(changes: Partial<Preferences>) {
    const next = { ...p, ...changes };
    if (changes.enabled === false) native.reminder(0, next.minute, en);
    set("studyOptions", next);
    update(next);
  }
  async function enable(value: boolean) {
    if (!value) return save({ enabled: false });
    pending(true);
    try {
      if (Number(Platform.Version) >= 33 && !native.remindersAllowed())
        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
      const ok = native.remindersAllowed();
      allow(ok);
      if (ok) save({ enabled: true });
      else
        Alert.alert(
          en ? "Notifications are off" : "Powiadomienia są wyłączone",
          en
            ? "Allow study notifications in Android, then turn on reminders here."
            : "Zezwól na powiadomienia o nauce w Androidzie, a potem włącz tutaj przypomnienia.",
          [
            { text: en ? "Cancel" : "Anuluj" },
            {
              text: en ? "Settings" : "Ustawienia",
              onPress: () => void Linking.openSettings(),
            },
          ],
        );
    } catch {
      Alert.alert(
        en ? "Could not enable reminders" : "Nie udało się włączyć przypomnień",
      );
    } finally {
      pending(false);
    }
  }
  function option(
    key: Exclude<keyof Preferences, "minute" | "days">,
    icon: Icon,
    label: string,
  ) {
    return (
      <View style={[s.row, { minHeight: 44 }]}>
        <I n={icon} c={muted} size={19} />
        <T style={s.flex}>{label}</T>
        <Switch
          accessibilityLabel={label}
          value={p[key]}
          disabled={busy}
          trackColor={{ true: accent, false: mutedFill }}
          thumbColor={p[key] ? onAccent : muted}
          onValueChange={(v) =>
            key === "enabled" ? void enable(v) : save({ [key]: v })
          }
        />
      </View>
    );
  }
  const days = en
    ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
    : ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];
  const full = en
    ? [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ]
    : [
        "Poniedziałek",
        "Wtorek",
        "Środa",
        "Czwartek",
        "Piątek",
        "Sobota",
        "Niedziela",
      ];
  return (
    <>
      <View style={s.card}>
        <T w={2} size={17}>
          {en ? "Practice settings" : "Ustawienia nauki"}
        </T>
        <T w={0} size={13} c={muted}>
          {en
            ? "These options do not affect mock exams."
            : "Te opcje nie zmieniają przebiegu egzaminu próbnego."}
        </T>
        {option(
          "autoNext",
          "skip-forward",
          en ? "Auto-advance after answering" : "Przechodź dalej po odpowiedzi",
        )}
        {p.autoNext &&
          option(
            "stopOnError",
            "pause-circle",
            en ? "Pause on mistakes" : "Zatrzymaj przy błędzie",
          )}
        {option(
          "autoplay",
          "play-circle",
          en ? "Autoplay videos" : "Odtwarzaj filmy automatycznie",
        )}
        {android &&
          option("sound", "music", en ? "Answer sounds" : "Dźwięki odpowiedzi")}
        {option(
          "vibrate",
          "smartphone",
          en ? "Vibrate on answer" : "Wibracje przy odpowiedzi",
        )}
      </View>
      {android && (
        <View style={s.card}>
          <T w={2} size={17}>
            {en ? "Study reminders" : "Przypomnienia o nauce"}
          </T>
          {option(
            "enabled",
            "bell",
            en ? "Enable reminders" : "Włącz przypomnienia",
          )}
          {p.enabled && (
            <>
              {!allowed && (
                <Tap onPress={() => void Linking.openSettings()}>
                  <T c={red}>
                    {en
                      ? "Notifications blocked · Open settings"
                      : "Powiadomienia zablokowane · Otwórz ustawienia"}
                  </T>
                </Tap>
              )}
              <View style={s.line} />
              <Tap
                style={[s.row, { minHeight: 44 }]}
                onPress={async () => {
                  try {
                    save({ minute: await native.studyTime(p.minute) });
                  } catch {
                    Alert.alert(
                      en
                        ? "Could not set the time"
                        : "Nie udało się ustawić godziny",
                    );
                  }
                }}
              >
                <I n="clock" c={muted} size={19} />
                <T style={s.flex}>{en ? "Time" : "Godzina"}</T>
                <T w={2} c={green}>
                  {timeLabel(p.minute)}
                </T>
                <I n="chevron-right" size={17} c={muted} />
              </Tap>
              <T size={14} w={2}>
                {p.days === 127
                  ? en
                    ? "Every day"
                    : "Codziennie"
                  : en
                    ? "Selected days"
                    : "Wybrane dni"}
              </T>
              <View style={[s.row, { gap: 4 }]}>
                {days.map((day, i) => {
                  const active = !!(p.days & (1 << i));
                  return (
                    <Tap
                      key={day}
                      label={
                        full[i] +
                        (active ? (en ? ", selected" : ", wybrano") : "")
                      }
                      style={[
                        s.flex,
                        s.center,
                        {
                          height: 44,
                          backgroundColor: active ? accent : mutedFill,
                          borderRadius: 12,
                        },
                      ]}
                      onPress={() => save({ days: toggleDay(p.days, i) })}
                    >
                      <T size={13} w={2} c={active ? onAccent : ink}>
                        {day}
                      </T>
                    </Tap>
                  );
                })}
              </View>
              <T size={13} w={0} c={muted}>
                {en
                  ? "Select at least one day. Android may delay delivery to save battery."
                  : "Wybierz przynajmniej jeden dzień. Android może opóźnić powiadomienie, żeby oszczędzać baterię."}
              </T>
            </>
          )}
        </View>
      )}
    </>
  );
}

export function Privacy() {
  const { s, muted, green } = useTheme();
  const en = useLanguage().lang === "en";
  const [open, expand] = useState(false);
  return (
    <View style={s.card}>
      <Tap style={[s.row, { minHeight: 44 }]} onPress={() => expand(!open)}>
        <I n="shield" size={19} />
        <T w={2} style={s.flex}>
          {en ? "Privacy policy" : "Polityka prywatności"}
        </T>
        <I n={open ? "chevron-up" : "chevron-down"} size={18} />
      </Tap>
      {open && (
        <>
          <T size={14} w={0} c={muted}>
            {en
              ? "Your progress, bookmarks and settings stay on this device. Reminders run locally. Drive Ready has no accounts, ads or analytics. Clearing app data deletes local progress and downloads. Delete exported backups separately."
              : "Postępy, zakładki i ustawienia zostają na urządzeniu. Przypomnienia działają lokalnie. Drive Ready nie ma kont, reklam ani analityki. Wyczyszczenie danych aplikacji usuwa lokalny postęp i pobrane materiały. Wyeksportowane kopie usuń osobno."}
          </T>
          <T size={14} w={0} c={muted}>
            {en
              ? "Automatic update checks and downloads connect to GitHub, which receives technical data such as your IP address. Answers are not sent. Issue reports you submit on GitHub are public."
              : "Automatyczne sprawdzanie aktualizacji i pobieranie plików łączy aplikację z GitHubem, który otrzymuje dane techniczne, m.in. adres IP. Aplikacja nie wysyła odpowiedzi. Zgłoszenia opublikowane przez Ciebie na GitHubie są publiczne."}
          </T>
          <Tap
            onPress={() =>
              void Linking.openURL(
                "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
              )
            }
          >
            <T c={green}>
              {en ? "GitHub privacy statement ↗" : "Prywatność na GitHubie ↗"}
            </T>
          </Tap>
        </>
      )}
      <View style={s.line} />
      <T w={2}>{en ? "Disclaimer" : "Zastrzeżenie"}</T>
      <T size={14} w={0} c={muted}>
        {en
          ? "Drive Ready is an independent study aid with no government affiliation. Explanations may contain errors. Check the current regulations if in doubt."
          : "Drive Ready to niezależna pomoc w nauce, bez powiązań z instytucjami państwowymi. Wyjaśnienia mogą zawierać błędy. W razie wątpliwości sprawdź aktualne przepisy."}
      </T>
    </View>
  );
}
