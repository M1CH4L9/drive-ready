import React, { useState } from "react";
import { Alert, TextInput, View, Switch } from "react-native";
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
  const [open, expand] = useState(false);
  const { account, sent, busy, expired } = c;
  const input = {
    color: ink,
    fontSize: 16,
    borderRadius: 14,
    backgroundColor: mutedFill,
    paddingHorizontal: 14,
    paddingVertical: 13,
  };
  function remove() {
    Alert.alert(
      t("Usunąć konto?", "Delete account?"),
      t(
        "Konto i zsynchronizowane postępy zostaną trwale usunięte z serwera. Na urządzeniu wrócisz do trybu gościa.",
        "Your account and cloud progress will be permanently deleted. This device will return to guest mode.",
      ),
      [
        { text: t("Anuluj", "Cancel"), style: "cancel" },
        {
          text: t("Usuń konto", "Delete account"),
          style: "destructive",
          onPress: () => void c.leave(true),
        },
      ],
    );
  }
  return (
    <View style={s.card}>
      <View style={s.row}>
        <I n="cloud" c={green} />
        <T w={2} style={s.flex}>
          {t("Konto i synchronizacja", "Account & sync")}
        </T>
      </View>
      {account ? (
        <T w={2}>{account.email}</T>
      ) : (
        <T size={14} c={muted}>
          {t(
            "Ucz się jako gość lub połącz urządzenia. Po zalogowaniu zsynchronizujemy odpowiedzi, zakładki, ostatnie miejsce nauki i 20 egzaminów.",
            "Study as a guest or connect your devices. Sign in to sync answers, bookmarks, study position and 20 exams.",
          )}
        </T>
      )}
      {!online && (
        <T c={muted} size={14}>
          {t(
            "Jesteś offline. Możesz dalej się uczyć.",
            "Offline. Keep studying on this device.",
          )}
        </T>
      )}
      {!!c.message && (
        <T c={c.error ? red : muted} size={14}>
          {c.message}
        </T>
      )}
      {account && !expired ? (
        <>
          <Btn
            light
            icon="refresh-cw"
            disabled={busy || !online}
            title={t("Synchronizuj teraz", "Sync now")}
            onPress={c.synchronize}
          />
          <View style={[s.row, { justifyContent: "space-between" }]}>
            <Tap
              style={{ paddingVertical: 12 }}
              disabled={busy}
              onPress={() => void c.leave()}
            >
              <T w={2}>{t("Wyloguj się", "Sign out")}</T>
            </Tap>
            <Tap
              disabled={busy}
              style={{ paddingVertical: 12 }}
              onPress={remove}
            >
              <T c={red}>{t("Usuń konto", "Delete account")}</T>
            </Tap>
          </View>
        </>
      ) : !open && !expired ? (
        <Btn
          icon="mail"
          light
          title={t("Zaloguj się lub utwórz konto", "Sign in or create account")}
          onPress={() => expand(true)}
        />
      ) : (
        <>
          <TextInput
            accessibilityLabel="E-mail"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            placeholder="E-mail"
            placeholderTextColor={muted}
            style={input}
            value={c.email}
            onChangeText={c.setEmail}
            editable={!sent && !expired && !busy}
            maxLength={254}
          />
          {sent && (
            <TextInput
              accessibilityLabel={t("Kod z e-maila", "Email code")}
              autoFocus
              keyboardType="number-pad"
              autoComplete="one-time-code"
              placeholder="000000"
              placeholderTextColor={muted}
              style={input}
              maxLength={6}
              value={c.code}
              onChangeText={c.setCode}
            />
          )}
          {!account && hasGuest && (
            <View style={s.row}>
              <T style={s.flex} size={14}>
                {t(
                  "Dołącz lokalne postępy gościa do konta",
                  "Merge guest progress into my account",
                )}
              </T>
              <Switch value={c.include} onValueChange={c.setInclude} />
            </View>
          )}
          <T size={14} c={muted}>
            {t(
              "Kod wyśle Neon. Pierwsze logowanie utworzy konto. Postępy gościa pozostaną osobno na tym urządzeniu.",
              "Neon will email your code. First sign-in creates an account. Guest progress remains separate on this device.",
            )}
          </T>
          <Btn
            disabled={
              busy ||
              !online ||
              (sent ? c.code.length !== 6 : !c.email.includes("@"))
            }
            title={
              sent
                ? t("Potwierdź kod", "Verify code")
                : t("Wyślij kod", "Send code")
            }
            onPress={sent ? c.login : c.send}
          />
          {sent && (
            <Btn
              light
              disabled={busy}
              title={t("Wróć do adresu e-mail", "Back to email")}
              onPress={c.cancel}
            />
          )}
          {expired && (
            <Tap
              disabled={busy}
              onPress={() =>
                Alert.alert(
                  t("Odłączyć konto?", "Disconnect account?"),
                  t(
                    "Usuniesz lokalną kopię konta wraz z niewysłanymi zmianami. Najpierw zapisz kopię postępów. Dane na serwerze pozostaną bez zmian.",
                    "Local account data including pending edits will be removed. Export a backup first. Cloud data will remain unchanged.",
                  ),
                  [
                    { text: t("Anuluj", "Cancel"), style: "cancel" },
                    {
                      text: t("Odłącz", "Disconnect"),
                      style: "destructive",
                      onPress: c.clearLocal,
                    },
                  ],
                )
              }
            >
              <T c={red}>
                {t(
                  "Odłącz konto na tym urządzeniu",
                  "Disconnect on this device",
                )}
              </T>
            </Tap>
          )}
        </>
      )}
    </View>
  );
}
