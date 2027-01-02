import React, { useState } from "react";
import { Alert, Modal, Pressable, TextInput, View, Switch } from "react-native";
import { useTheme } from "./theme";
import { Btn, I, T, Tap } from "./ui";
import { useLanguage } from "./language";
import type { AccountControls } from "./useAccount";

export function Account({
  c,
  hasGuest,
  online,
}: {
  c: AccountControls;
  hasGuest: boolean;
  online: boolean;
}) {
  const { s, ink, muted, green, red, mutedFill } = useTheme();
  const en = useLanguage().lang === "en",
    t = (pl: string, eng: string) => (en ? eng : pl);
  const { mode } = c;
  const { account, sent, busy, expired } = c;
  const input = {
    color: ink,
    fontSize: 16,
    borderRadius: 14,
    backgroundColor: mutedFill,
    paddingHorizontal: 14,
    paddingVertical: 13,
  };
  const [deleting, setDeleting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  function closeDeletion() {
    setDeleting(false);
    setConfirmed(false);
  }
  function deleteAccount() {
    if (!confirmed || busy) return;
    closeDeletion();
    void c.leave(true);
  }

  const text = (pl: string, eng: string) => (
    <T c={muted} size={14} w={0}>
      {t(pl, eng)}
    </T>
  );
  const link = (title: string, fn: () => void, color = green) => (
    <Tap
      style={{ minHeight: 44, justifyContent: "center" }}
      disabled={busy}
      onPress={fn}
    >
      <T c={color} w={2}>
        {title}
      </T>
    </Tap>
  );
  const signed = account && !expired;
  const recover = mode === "recover" || mode === "reset";
  const registering = mode === "register";
  const secret = (repeat: boolean) => {
    const name = repeat
      ? t("Powtórz hasło", "Repeat password")
      : mode === "login"
        ? t("Hasło", "Password")
        : t("Nowe hasło", "New password");
    return (
      <View style={[s.row, { backgroundColor: mutedFill, borderRadius: 14 }]}>
        <TextInput
          accessibilityLabel={name}
          placeholder={name}
          style={[input, s.flex]}
          placeholderTextColor={muted}
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={128}
          secureTextEntry={!c.visible}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={repeat ? c.again : c.password}
          onChangeText={repeat ? c.setAgain : c.setPassword}
          editable={!busy}
        />
        {!repeat && (
          <Tap
            style={{ padding: 14 }}
            label={
              c.visible
                ? t("Ukryj hasło", "Hide password")
                : t("Pokaż hasło", "Show password")
            }
            onPress={() => c.reveal(!c.visible)}
          >
            <I n={c.visible ? "eye-off" : "eye"} />
          </Tap>
        )}
      </View>
    );
  };
  return (
    <View style={s.card}>
      <View style={s.row}>
        <I n="user" c={green} />
        <T w={2} style={s.flex}>
          {t("Moje konto", "My account")}
        </T>
        {signed && <I n={online ? "cloud" : "cloud-off"} c={muted} />}
      </View>
      <Modal
        visible={deleting && !!signed}
        transparent
        animationType="fade"
        onRequestClose={closeDeletion}
      >
        <View
          style={[
            s.flex,
            s.center,
            { padding: 20, backgroundColor: "#030911A8" },
          ]}
        >
          <View
            accessibilityViewIsModal
            style={[s.card, { width: "100%", maxWidth: 420 }]}
          >
            <T size={22} w={3}>
              {t("Usunąć konto?", "Delete account?")}
            </T>
            {text(
              "Usuniemy konto i zsynchronizowane postępy. Tej operacji nie można cofnąć.",
              "Your account and synced progress will be permanently deleted.",
            )}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: confirmed }}
              accessibilityLabel={t(
                "Potwierdzam, że chcę trwale usunąć konto",
                "I confirm that I want to permanently delete my account",
              )}
              style={[s.row, { paddingVertical: 12 }]}
              onPress={() => setConfirmed((value) => !value)}
            >
              <I
                n={confirmed ? "check-square" : "square"}
                c={confirmed ? green : muted}
              />
              <T style={s.flex}>
                {t(
                  "Potwierdzam, że chcę trwale usunąć konto",
                  "I confirm that I want to permanently delete my account",
                )}
              </T>
            </Pressable>
            <View
              style={[
                s.row,
                { justifyContent: "space-between", flexWrap: "wrap" },
              ]}
            >
              {link(t("Anuluj", "Cancel"), closeDeletion, ink)}
              <Pressable
                accessibilityRole="button"
                disabled={!confirmed || busy}
                accessibilityState={{ disabled: !confirmed || busy }}
                style={{ padding: 12, opacity: confirmed && !busy ? 1 : 0.45 }}
                onPress={deleteAccount}
              >
                <T w={2} c={red}>
                  {t("Usuń konto", "Delete account")}
                </T>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      {account && <T w={2}>{account.email}</T>}
      {!online &&
        text(
          "Jesteś offline. Możesz dalej się uczyć.",
          "Offline. Keep studying on this device.",
        )}
      {!!c.message && (
        <T c={c.error ? red : muted} size={14}>
          {c.message}
        </T>
      )}
      {mode === "closed" ? (
        signed ? (
          <>
            <Btn
              light
              icon="refresh-cw"
              disabled={busy || !online}
              title={t("Synchronizuj teraz", "Sync now")}
              onPress={c.synchronize}
            />
            <View style={s.line} />
            <View style={s.row}>
              <T style={s.flex} w={2}>
                {t("Synchronizuj ustawienia", "Sync settings")}
              </T>
              <Switch
                disabled={busy}
                value={c.syncSettings}
                onValueChange={c.toggleSettings}
              />
            </View>
            {text(
              "Motyw, język, nauka, dźwięki, wibracje i harmonogram. Powiadomienia włączasz na każdym urządzeniu osobno.",
              "Theme, language, study options, sound, vibration and schedule. Enable notifications per device.",
            )}
            <View style={s.line} />
            {link(t("Ustaw lub zmień hasło", "Set or change password"), () =>
              c.open("recover"),
            )}
            <View style={[s.row, { justifyContent: "space-between" }]}>
              {link(
                t("Usuń konto", "Delete account"),
                () => setDeleting(true),
                red,
              )}
              {link(t("Wyloguj się", "Sign out"), () => void c.leave(), ink)}
            </View>
          </>
        ) : (
          <>
            {text(
              "Połącz telefon i komputer. Odpowiedzi, zakładki, miejsce nauki, ostatnie 20 egzaminów i ustawienia będą dostępne na obu urządzeniach.",
              "Connect your phone and computer to sync answers, bookmarks, study position, your last 20 exams and preferences.",
            )}
            <Btn
              title={t("Zaloguj się", "Sign in")}
              icon="log-in"
              onPress={() => c.open("login")}
            />
            <Btn
              title={t("Utwórz konto", "Create account")}
              light
              onPress={() => c.open("register")}
            />
          </>
        )
      ) : (
        <>
          {!account && (
            <TextInput
              accessibilityLabel="E-mail"
              placeholder="E-mail"
              style={input}
              placeholderTextColor={muted}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              editable={!busy && !sent}
              value={c.email}
              onChangeText={c.setEmail}
              maxLength={254}
            />
          )}
          {mode === "recover" &&
            text(
              "Kod na Twój e-mail pozwoli ustawić pierwsze hasło lub zmienić obecne. Po zmianie zaloguj się ponownie na pozostałych urządzeniach.",
              "Use an email code to set or change your password. Sign back in on your other devices afterwards.",
            )}
          {sent && (
            <TextInput
              accessibilityLabel={t("Kod z e-maila", "Email code")}
              placeholder={t("Kod z e-maila", "Email code")}
              style={input}
              placeholderTextColor={muted}
              autoComplete="one-time-code"
              keyboardType="number-pad"
              maxLength={6}
              value={c.code}
              onChangeText={c.setCode}
            />
          )}
          {mode !== "recover" && mode !== "confirm" && secret(false)}
          {(registering || mode === "reset") && (
            <>
              {secret(true)}
              {text("Od 8 do 128 znaków.", "Use 8 to 128 characters.")}
            </>
          )}
          {hasGuest && !account && mode !== "recover" && (
            <View style={s.row}>
              <T style={s.flex} size={14}>
                {t(
                  "Dołącz postępy gościa do konta",
                  "Merge guest progress into my account",
                )}
              </T>
              <Switch value={c.include} onValueChange={c.setInclude} />
            </View>
          )}
          <Btn disabled={busy || !online} title={c.label} onPress={c.submit} />
          {mode === "login" &&
            link(
              t(
                "Nie pamiętam hasła lub jeszcze go nie mam",
                "Forgot password or need a first password?",
              ),
              () => c.open("recover"),
            )}
          {mode === "login" &&
            !expired &&
            link(t("Utwórz konto", "Create account"), () => c.open("register"))}
          {sent && link(t("Wyślij ponownie", "Resend code"), c.resend)}
          {(!expired || recover) &&
            link(
              t("Wróć", "Back"),
              () =>
                c.open(
                  expired || (!account && mode !== "login")
                    ? "login"
                    : "closed",
                ),
              muted,
            )}
          {expired &&
            link(
              t("Odłącz konto na urządzeniu", "Disconnect on this device"),
              () =>
                Alert.alert(
                  t("Odłączyć konto?", "Disconnect account?"),
                  t(
                    "Utracisz niewysłane zmiany. Najpierw zapisz kopię postępów.",
                    "Pending changes will be lost. Export a backup first.",
                  ),
                  [
                    { text: t("Anuluj", "Cancel"), style: "cancel" },
                    { text: t("Odłącz", "Disconnect"), onPress: c.clearLocal },
                  ],
                ),
              red,
            )}
        </>
      )}
    </View>
  );
}
