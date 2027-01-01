import {
  Language,
  LanguageContext,
  questionText,
  useLanguage,
} from "./language";
import {
  Scene,
  MotionProvider,
  Reveal,
  useReducedMotion,
  useLeaving,
} from "./Motion";
import config from "../app.json";
import { TopicSign } from "./TopicSign";
import { Privacy, StudySettings, preferences, applyPreferences } from "./Settings";
import { Theme, themes, Scheme, modeNames, useTheme } from "./theme";
import { Account } from "./Account";
import { useAccount } from "./useAccount";
import { useNetworkState } from "expo-network";
import { useColorScheme, AppState } from "react-native";
import * as NavigationBar from "expo-navigation-bar";
import * as SystemUI from "expo-system-ui";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Keyboard,
  Platform,
  Modal,
  BackHandler,
  FlatList,
  ScrollView,
  TextInput,
  View,
  Linking,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useKeepAwake } from "expo-keep-awake";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import { Feather } from "@expo/vector-icons";
import {
  Question,
  Picked,
  draw,
  reconcileHistory,
  passed,
  answerText,
  bytes,
  sizeText,
} from "./model";
import { Quiz, Results, Session } from "./Quiz";
import { I, Icon, Btn, Logo, Landscape, Tap, T, Bar, Header } from "./ui";
import * as db from "./data";
import { useUpdates } from "./useUpdates";

type Page =
  "Start" | "Nauka" | "Powtórki" | "Baza" | "Settings" | "Account" | "Practice" | "About" | "Egzamin" | "Błędy" | "Zapisane";
// Restore once per mount. Feeding throttled positions back during a fling rewinds it.
function PageScroll({
  initialY,
  ...props
}: React.ComponentProps<typeof ScrollView> & { initialY: number }) {
  const offset = useRef({ x: 0, y: initialY });
  return (
    <ScrollView
      {...props}
      contentOffset={offset.current}
      overScrollMode="never"
      scrollEventThrottle={16}
      onMomentumScrollEnd={props.onScroll}
      onScrollEndDrag={props.onScroll}
    />
  );
}
const tabs: [Page, Icon][] = [
  ["Start", "home"],
  ["Nauka", "book-open"],
  ["Powtórki", "repeat"],
  ["Settings", "settings"],
];
const date = (v: number | string) => new Date(v).toLocaleDateString("pl-PL");
const resumeKey = () =>
  db.get<{ id: number; name: string } | null>("resume", null);

function Awake() {
  useKeepAwake();
  return null;
}
export default function App() {
  const [language, setLanguage] = useState<Language>(() =>
    db.get<Language>(
      "language",
      Intl.DateTimeFormat().resolvedOptions().locale.startsWith("en")
        ? "en"
        : "pl",
    ),
  );
  const system = useColorScheme();
  const [mode, changeMode] = useState<Scheme>(() =>
    db.get<Scheme>("theme", "system"),
  );
  const theme =
    themes[mode === "system" ? (system === "dark" ? "dark" : "light") : mode];
  function select(next: Scheme) {
    changeMode(next);
    db.set("theme", next);
  }
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.bg);
    if (Platform.OS === "android")
      void NavigationBar.setButtonStyleAsync(theme.dark ? "light" : "dark");
  }, [theme]);

  return (
    <Theme.Provider value={theme}>
      <SafeAreaProvider>
        <StatusBar style={theme.dark ? "light" : "dark"} />
        <SafeAreaView style={theme.s.page}>
          <MotionProvider>
            <LanguageContext.Provider value={language}>
              <Main
                mode={mode}
                select={select}
                changeLanguage={(v) => {
                  db.set("language", v);
                  setLanguage(v);
                }}
              />
            </LanguageContext.Provider>
          </MotionProvider>
        </SafeAreaView>
      </SafeAreaProvider>
    </Theme.Provider>
  );
}
function ExitPrompt({
  open,
  stay,
  leave,
}: {
  open: boolean;
  stay: () => void;
  leave: () => void;
}) {
  const { s, muted, red, danger } = useTheme();
  const reduced = useReducedMotion();
  const leaving = useLeaving();
  return (
    <Modal
      visible={open && !leaving}
      transparent
      animationType={reduced ? "none" : "fade"}
      onRequestClose={stay}
    >
      <View
        style={[
          s.flex,
          s.center,
          { backgroundColor: "#030911A8", padding: 24 },
        ]}
      >
        <View style={{ width: "100%", maxWidth: 400 }}>
          <Reveal>
            <View style={[s.card, { padding: 22, gap: 16 }]}>
              <T size={22} w={3}>
                Przerwać egzamin?
              </T>
              <T c={muted} w={0}>
                Jeśli teraz wyjdziesz, ta próba nie zostanie zapisana. Czas
                nadal płynie.
              </T>
              <Btn title="Wróć do pytań" onPress={stay} />
              <Tap
                onPress={leave}
                style={[
                  s.center,
                  {
                    borderRadius: 16,
                    backgroundColor: danger,
                    paddingVertical: 14,
                  },
                ]}
              >
                <T c={red} w={2}>
                  Przerwij egzamin
                </T>
              </Tap>
            </View>
          </Reveal>
        </View>
      </View>
    </Modal>
  );
}
function scene(id: string, rank: number, child: React.ReactNode) {
  return (
    <Scene id={id} rank={rank} retainPrevious={id === "quiz"}>
      {child}
    </Scene>
  );
}
function Main({
  mode,
  select,
  changeLanguage,
}: {
  changeLanguage: (v: Language) => void;
  mode: Scheme;
  select: (m: Scheme) => void;
}) {
  const {
    s,
    ink,
    muted,
    soft,
    green,
    mint,
    red,
    dark,
    blue,
    info,
    tinted,
    amber,
    danger,
    accent,
    onAccent,
    panel,
    warm,
    mutedFill,
    sky,
    surface,
  } = useTheme();
  const { lang, tr } = useLanguage();
  const [fonts, error] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    ...Feather.font,
  });
  const [lib, library] = useState<db.Library | null>(null);
  const [page, show] = useState<Page>("Start");
  const [data, refresh] = useState(db.stats);
  const [session, quiz] = useState<Session | null>(null);
  const [result, results] = useState<Picked[] | null>(null);
  const [confirmExit, askExit] = useState(false);
  const [query, search] = useState("");
  const [progress, busy] = useState("Przygotowuję materiały…");
  const [message, note] = useState("");
  const [retry, again] = useState(0);
  const [fixedOnly, filter] = useState(false);

  const origin = useRef<Page>("Start");
  const offsets = useRef<Partial<Record<Page, number>>>({});
  const [backupMessage, backupNote] = useState("");
  const [picking, setPicking] = useState(false);
  const openBackup = useRef(false);
  const current = lib || db.local;
  const bank = current.bank,
    full = current.full;
  const network=useNetworkState();
  const online=network.isConnected!==false&&network.isInternetReachable!==false;
  const [foreground,setForeground]=useState(AppState.currentState==="active");
  useEffect(()=>{
    const listener=AppState.addEventListener("change",v=>setForeground(v==="active"));
    return ()=>listener.remove();
  },[]);
  const [preferencesVersion,bumpPreferences]=useState(0);
  const cloud=useAccount(db.accountStore(bank,()=>refresh(db.stats())),lang==="en",!!lib&&online&&foreground,
   {...preferences(),theme:mode,en:lang==="en"},
   ({theme,en,...next})=>{
     if(theme&&theme!==mode)select(theme as Scheme);
     if(en!==undefined&&en!==(lang==="en"))changeLanguage(en?"en":"pl");
     if(applyPreferences(next,en??lang==="en"))bumpPreferences(v=>v+1);
   });
  useEffect(()=>db.watchProgress(cloud.changed),[cloud.account?.id]);
  const all = db.active(current);
  const byId = useMemo(() => new Map(all.map((q) => [q.id, q])), [all]);
  const find = (id: number) => byId.get(id);
  const done = (qs: Question[]) =>
    qs.filter((q) => data.last.has(q.revision)).length;
  const count = useMemo(() => done(all), [all, data.last]);
  const resume = useMemo(resumeKey, [session, data, lib]);
  const saved = [...data.saved].map(find).filter((q): q is Question => !!q);
  const wrong = Array.from(data.errors.values())
    .map((a) => find(a.qid))
    .filter((q): q is Question => !!q && data.errors.has(q.revision));
  const open = wrong.filter((q) => !data.last.get(q.revision)?.correct);
  const topics = useMemo(
    () =>
      bank.topics
        .map((name) => ({
          name,
          list: all.filter((q) => q.topic === name),
        }))
        .filter((t) => t.list.length),
    [all, bank],
  );
  const inQuiz = useRef(false);
  inQuiz.current = !!session || !!result;
  const updates = useUpdates(lib, library, inQuiz);

  const settingsLabel=lang==="en"?"Settings":"Ustawienia";
  const detailTitles:Partial<Record<Page,string>>={Baza:lang==="en"?"Question bank":"Baza pytań",Account:lang==="en"?"Account":"Konto",Practice:lang==="en"?"Practice":"Nauka",About:lang==="en"?"Data and privacy":"Dane i prywatność"};
  const detail=detailTitles[page];
  const parent=useRef<Page>("Start");
  function go(p: Page) {
    if(p===page)return;
    if(detailTitles[p]){parent.current=page;offsets.current[p]=0;}
    if(page==="Account"&&p!=="Account"&&!cloud.busy&&!cloud.expired)cloud.open("closed");
    if (p === "Błędy" || p === "Zapisane") origin.current = page;
    if (page === "Nauka") Keyboard.dismiss();
    show(p);
  }
  function bookmark(id: number) {
    db.toggle(id, data.saved.has(id));
    const saved = new Set(data.saved);
    if (!saved.delete(id)) saved.add(id);
    refresh({ ...data, saved });
  }
  // Release the back gesture before querying the complete attempt history.
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    [],
  );
  function refreshLater() {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => refresh(db.stats()), 145);
  }
  function closeSession() {
    askExit(false);
    quiz(null);
    refreshLater();
  }
  function back() {
    if (session) {
      if (session.exam) askExit(true);
      else closeSession();
    } else if (result) {
      results(null);
      refreshLater();
    } else if (page === "Błędy" || page === "Zapisane") go(origin.current);
    else if (detail) go(parent.current);
    else if (page !== "Start") go("Start");
    else return false;
    return true;
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  });
  useEffect(() => {
    db.boot()
      .then((l) => {
        library(l);
        busy("");
        if (!l.full && !db.get("offeredBank", false)) {
          db.set("offeredBank", true);
          show("Baza");
        }
      })
      .catch(() => {
        busy("");
        note("Nie udało się rozpakować materiałów. Sprawdź wolne miejsce.");
      });
  }, [retry]);
  function start(name: string, list: Question[], i = 0, resumable = true) {
    if (!list.length || progress) return;
    if (resumable) db.set("resume", { name, id: list[i].id });
    quiz({ list, name, start: i, resume: resumable });
  }
  // Prepare the first viewport during idle time, without delaying the home screen.
  const [prepared, prepare] = useState(false);
  const studyVisible = page === "Nauka";
  useEffect(() => {
    if (!lib || prepared) return;
    if (studyVisible) {
      prepare(true);
      return;
    }
    const id = requestIdleCallback(() => prepare(true));
    return () => cancelIdleCallback(id);
  }, [lib, prepared, studyVisible]);
  const readyForStudy = prepared || studyVisible;
  const filterText = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      filterText
        ? all.filter((q) =>
            (q.id + " " + questionText(q, lang))
              .toLowerCase()
              .includes(filterText),
          )
        : [],
    [all, filterText, lang],
  );
  // Reuse card elements across tab changes and updates to download progress.
  const topicCards = useMemo(
    () =>
      readyForStudy
        ? topics
            .filter((t) => tr(t.name).toLowerCase().includes(filterText))
            .map((t) => {
              const answered = done(t.list);
              const mistakes = t.list.filter(
                (q) => data.last.get(q.revision)?.correct === 0,
              );
              const percent = answered
                ? Math.round((1 - mistakes.length / answered) * 100)
                : null;
              return (
                <View key={t.name} style={[s.card, { padding: 0, gap: 0 }]}>
                  <Tap
                    onPress={() => start(t.name, t.list)}
                    style={[s.row, { padding: 15 }]}
                  >
                    <View
                      style={[
                        s.center,
                        {
                          width: 55,
                          height: 55,
                          borderRadius: 16,
                          backgroundColor: dark ? "#232F3E" : "#F1F4F7",
                        },
                      ]}
                    >
                      <TopicSign name={t.name} />
                    </View>
                    <View style={[s.flex, { gap: 8 }]}>
                      <View style={s.between}>
                        <T w={2} style={s.flex} size={16}>
                          {t.name}
                        </T>
                        <T c={muted} size={13}>
                          {Math.floor((answered * 100) / t.list.length)}%
                        </T>
                      </View>
                      <Bar progress={answered / t.list.length} />
                      <T c={muted} size={12}>
                        {answered} / {t.list.length}
                        {percent !== null
                          ? "  ·  " + percent + "% poprawnych"
                          : ""}
                      </T>
                    </View>
                  </Tap>
                  {mistakes.length > 0 && (
                    <Tap
                      onPress={() => start(t.name, mistakes, 0, false)}
                      style={[
                        s.row,
                        {
                          gap: 6,
                          alignSelf: "flex-start",
                          marginLeft: 82,
                          marginBottom: 14,
                          backgroundColor: danger,
                          borderRadius: 16,
                          paddingVertical: 7,
                          paddingHorizontal: 12,
                        },
                      ]}
                    >
                      <I n="rotate-ccw" size={14} c={red} />
                      <T c={red} w={2} size={13}>
                        Do poprawy · {mistakes.length}
                      </T>
                    </Tap>
                  )}
                </View>
              );
            })
        : null,
    [
      readyForStudy,
      topics,
      filterText,
      lang,
      data.last,
      dark,
      s,
      muted,
      red,
      danger,
      progress,
    ],
  );
  function resumeStudy() {
    const t = topics.find((t) => t.name === resume?.name);
    const list = t?.list || all;
    if (!resume || !find(resume.id)) go("Nauka");
    else
      start(
        t?.name || "Wszystkie pytania",
        list,
        Math.max(
          0,
          list.findIndex((q) => q.id === resume.id),
        ),
      );
  }
  if ((!fonts && !error) || !lib || progress)
    return scene(
      "boot",
      -1,
      <View style={[s.flex, s.center, { gap: 16, padding: 24 }]}>
        <Logo />
        {fonts && (
          <>
            <T size={20} w={2}>
              {progress || message}
            </T>
            {progress ? (
              <>
                <Awake />
                <ActivityIndicator color={green} />
              </>
            ) : (
              <Btn
                title="Spróbuj ponownie"
                onPress={() => {
                  busy("Przygotowuję materiały…");
                  again(retry + 1);
                }}
              />
            )}
          </>
        )}
      </View>,
    );
  if (session)
    return scene(
      "quiz",
      session.review ? 4 : 2,
      <>
        {session.exam && (
          <>
            <Awake />
            <ExitPrompt
              open={confirmExit}
              stay={() => askExit(false)}
              leave={closeSession}
            />
          </>
        )}
        <Quiz
          session={session}
          exit={back}
          bookmark={bookmark}
          lastAttempts={data.last}
          saved={data.saved}
          finish={(a) => {
            closeSession();
            results(a);
          }}
        />
      </>,
    );
  if (result)
    return scene(
      "result",
      3,
      <Results
        list={result}
        back={back}
        review={(i) =>
          quiz({
            list: result.map((a) => a.q),
            review: result,
            start: i,
            name: "Omówienie",
          })
        }
      />,
    );
  function tile(
    title: string,
    n: Icon,
    color: string,
    shade: string,
    goTo: Page,
    num: number,
  ) {
    return (
      <Tap
        onPress={() => go(goTo)}
        style={[s.flex, s.card, { padding: 15, gap: 11 }]}
      >
        <View style={s.between}>
          <View
            style={[
              s.badge,
              {
                width: 37,
                height: 37,
                borderRadius: 13,
                backgroundColor: shade,
              },
            ]}
          >
            <I n={n} size={19} c={color} />
          </View>
          <T size={23} w={2}>
            {num}
          </T>
        </View>
        <View style={s.between}>
          <T w={2} size={16}>
            {title}
          </T>
          <I n="chevron-right" size={18} c={muted} />
        </View>
      </Tap>
    );
  }
  const tiles = (
    <View style={s.row}>
      {tile("Błędy", "x-circle", red, danger, "Błędy", wrong.length)}
      {tile("Zapisane", "bookmark", blue, info, "Zapisane", saved.length)}
    </View>
  );
  const heading = (t: string) => (
    <T size={26} w={3} style={{ paddingVertical: 6 }}>
      {t}
    </T>
  );
  const searchBox = (hint: string) => (
    <View style={[s.card, s.row, { padding: 11, borderRadius: 15 }]}>
      <I n="search" c={muted} size={18} />
      <TextInput
        style={[s.flex, { fontSize: 15, color: ink, padding: 0, height: 28 }]}
        placeholder={tr(hint)}
        placeholderTextColor={muted}
        value={query}
        onChangeText={search}
      />
      {!!query && (
        <Tap onPress={() => search("")}>
          <I n="x" size={18} />
        </Tap>
      )}
    </View>
  );
  const source = db.get("source", bank.checkedAt || bank.created);
  const bankInfo = (
    <Tap
      style={[
        s.row,
        {
          backgroundColor: full ? tinted : warm,
          borderRadius: 15,
          padding: 13,
        },
      ]}
      onPress={() => {
        offsets.current.Baza = 0;
        go("Baza");
      }}
    >
      <I
        n={full ? "check-circle" : "download"}
        size={19}
        c={full ? green : amber}
      />
      <View style={s.flex}>
        <T size={14} w={2}>
          {full
            ? "Pełna baza offline"
            : "Dostępne offline · " +
              all.length +
              " z " +
              bank.questions.length}
        </T>
        {full && Date.now() - Date.parse(source) > 3 * 86400000 && (
          <T size={13} c={red}>
            Sprawdź aktualność bazy
          </T>
        )}
        {!full && (
          <T size={13} c={amber}>
            {updates.running && updates.kind === "bank"
              ? "Pobieranie w tle"
              : "Pobierz komplet do nauki offline"}
          </T>
        )}
      </View>
      <I n="chevron-right" size={17} />
    </Tap>
  );
  const history = (
    <>
      <T size={19} w={2}>
        Ostatnie egzaminy
      </T>
      {data.exams.length ? (
        data.exams.map((h) => (
          <Tap
            key={h.id}
            style={[s.card, s.row]}
            onPress={() => results(reconcileHistory(db.history(h.id), all))}
          >
            <I
              n={passed(h.score) ? "check-circle" : "x-circle"}
              c={passed(h.score) ? green : red}
            />
            <View style={s.flex}>
              <T w={2}>{h.score} / 74 pkt</T>
              <T c={muted} size={13}>
                {date(h.time)} · {passed(h.score) ? "Zdany" : "Niezdany"}
              </T>
            </View>
            <I n="chevron-right" />
          </Tap>
        ))
      ) : (
        <T c={muted} w={0}>
          Po pierwszym egzaminie znajdziesz tu wynik i omówienie odpowiedzi.
        </T>
      )}
    </>
  );
  const pending = !!resume && !!find(resume.id);

  const { running, paused, transfer, checking, app, installer, kind, wifi } =
    updates;
  const appCard = app && !running && (
    <View style={[s.card, { backgroundColor: tinted }]}>
      <View style={s.row}>
        <I n="arrow-up-circle" c={green} />
        <T w={2}>Drive Ready {app.version}</T>
      </View>
      <T w={0}>
        {installer
          ? "Instalator jest gotowy. Potwierdź instalację w Androidzie."
          : "Pobierz " +
            sizeText(app.size) +
            " i potwierdź instalację w Androidzie."}
      </T>
      <Btn
        title={installer ? "Zainstaluj" : "Aktualizuj aplikację"}
        disabled={checking}
        icon="download"
        onPress={() => void updates.run("apk")}
      />
      {page === "Start" && !!updates.message && (
        <T c={muted}>{updates.message}</T>
      )}
      {page === "Start" && wifi && (
        <Tap onPress={() => go("Baza")}>
          <T c={green}>Ustawienia pobierania</T>
        </Tap>
      )}
    </View>
  );
  const downloadCard = (
    <View style={s.card}>
      <View style={s.row}>
        <I
          n={running ? "download-cloud" : full ? "check-circle" : "download"}
          c={green}
        />
        <T size={19} w={2} style={s.flex}>
          {running
            ? kind === "apk"
              ? "Aktualizacja aplikacji"
              : "Pobieranie bazy"
            : paused
              ? "Pobieranie wstrzymane"
              : full
                ? "Pełna baza offline"
                : "Pobierz wszystkie pytania"}
        </T>
      </View>
      {running ? (
        <>
          <Bar progress={transfer.progress} />
          <T c={muted}>
            {Math.floor(transfer.progress * 100)}% ·{" "}
            {kind === "bank" && !full
              ? `Dostępne pytania: ${all.length} z ${bank.questions.length}`
              : "Możesz dalej się uczyć."}
          </T>
          {kind === "bank" && !full && (
            <T size={14}>
              Możesz już ćwiczyć. Kolejne pytania pojawią się w miarę pobierania
              materiałów.
            </T>
          )}
          <Btn light icon="pause" title="Wstrzymaj" onPress={db.pause} />
        </>
      ) : (
        <>
          {!full && (
            <T w={0}>
              Teraz możesz rozwiązać {all.length} z {bank.questions.length}{" "}
              pytań. Pobierz zdjęcia i filmy, żeby odblokować resztę offline.{" "}
              Pełny zestaw zajmuje {sizeText(bytes(bank.packs))}. Możesz się
              uczyć w trakcie pobierania.
            </T>
          )}
          {paused && (
            <T c={muted}>
              {transfer.issue && transfer.issue !== "Pobieranie wstrzymane."
                ? transfer.issue
                : kind === "bank"
                  ? "Przy wznowieniu pominiemy gotowe paczki."
                  : "Ponów pobieranie instalatora."}
            </T>
          )}
          {!(paused && kind === "apk" && app) && (
            <Btn
              disabled={checking}
              icon={full ? "refresh-cw" : "download"}
              title={
                checking
                  ? "Sprawdzam…"
                  : paused && kind === "bank"
                    ? "Wznów pobieranie"
                    : full
                      ? "Sprawdź aktualizacje"
                      : "Pobierz pełną bazę"
              }
              onPress={() => void updates.run("bank")}
            />
          )}
          <Tap style={s.row} onPress={updates.setWifi}>
            <I c={wifi ? green : muted} n={wifi ? "check-square" : "square"} />
            <T size={14} style={s.flex}>
              Pobieraj tylko przez Wi-Fi
            </T>
          </Tap>
          {!full && (
            <Tap onPress={() => go("Start")} style={s.center}>
              <T size={14} c={green}>
                Ucz się teraz · {all.length} pytań
              </T>
            </Tap>
          )}
        </>
      )}
      {!!updates.message && (
        <T c={muted} w={0}>
          {updates.message}
        </T>
      )}
    </View>
  );
  function home() {
    return (
      <>
        <View style={[s.between, { paddingVertical: 5 }]}>
          <View style={[s.row, { gap: 9 }]}>
            <Logo />
            <T w={3} size={21}>
              Drive Ready
            </T>
          </View>
          <View style={[s.row, { gap: 8 }]}>
            <View
              style={[
                s.tag,
                { backgroundColor: mutedFill, alignSelf: "center" },
              ]}
            >
              <T size={13} w={2}>
                Kat. B
              </T>
            </View>
            <Tap label={lang==="en"?"My account":"Moje konto"} style={[s.center,{width:44,height:44,borderRadius:22,backgroundColor:cloud.account?tinted:surface,borderWidth:1,borderColor:soft}]} onPress={()=>go("Account")}>
              {cloud.account?<T w={3} size={18} c={green}>{cloud.account.email.slice(0,1).toUpperCase()}</T>:<I n="user" size={21}/>}
            </Tap>
          </View>
        </View>
        {appCard}
        {(running || paused) && (
          <Tap style={s.card} onPress={() => go("Baza")}>
            <T w={2}>
              {paused
                ? "Wznów pobieranie"
                : (kind === "bank" ? "Baza offline" : "Aktualizacja") +
                  " · " +
                  Math.floor(transfer.progress * 100) +
                  "%"}
            </T>
            {running && <Bar progress={transfer.progress} />}
          </Tap>
        )}
        <Tap
          style={{
            borderRadius: 25,
            overflow: "hidden",
            backgroundColor: sky,
            padding: 20,
            minHeight: 198,
            justifyContent: "space-between",
            gap: 16,
          }}
          onPress={resumeStudy}
        >
          <Landscape />
          <View style={{ width: "63%", gap: 4 }}>
            <T style={s.tiny} c={green} w={3}>
              Nauka teorii
            </T>
            <T size={25} w={3} lines={3}>
              {pending
                ? resume!.name.length > 27
                  ? "Wróć do nauki"
                  : resume!.name
                : "Gotowy do\njazdy?"}
            </T>
          </View>
          <View
            style={[
              s.row,
              {
                alignSelf: "flex-start",
                backgroundColor: accent,
                borderRadius: 15,
                paddingVertical: 13,
                paddingHorizontal: 17,
              },
            ]}
          >
            <T w={2} c={onAccent}>
              {pending ? "Kontynuuj" : "Ucz się"}
            </T>
            <I n="arrow-right" size={18} c={onAccent} />
          </View>
        </Tap>
        <View style={[s.card, { gap: 12 }]}>
          <View style={s.between}>
            <T size={16} w={2}>
              Twój postęp
            </T>
            <T w={2} c={green}>
              {count > 0 && count < all.length / 100
                ? "<1"
                : Math.floor((count / all.length) * 100)}
              %
            </T>
          </View>
          <Bar progress={count / all.length} />
          <View style={s.between}>
            <T size={13} c={muted}>
              {count} z {all.length} pytań
            </T>
            <T c={muted} size={13}>
              {open.length} do poprawy
            </T>
          </View>
        </View>
        <Tap
          style={[
            s.row,
            { padding: 17, backgroundColor: panel, borderRadius: 21 },
          ]}
          onPress={() => go("Egzamin")}
        >
          <View style={[s.badge, { backgroundColor: "#28485C" }]}>
            <I n="clipboard" c={mint} />
          </View>
          <View style={s.flex}>
            <T w={2} c="white" size={17}>
              Egzamin próbny
            </T>
            <T size={13} c="#CFDEE5">
              32 pytania · 25 minut
            </T>
          </View>
          <I n="arrow-up-right" c={mint} />
        </Tap>
        {tiles}
        {bankInfo}
      </>
    );
  }
  function learn() {
    const match = matches;
    return (
      <FlatList
        data={topicCards}
        keyExtractor={(item) => String(item.key)}
        renderItem={({ item }) => item}
        initialNumToRender={8}
        maxToRenderPerBatch={4}
        windowSize={5}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.pad, { paddingTop: 10 }]}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            {heading("Nauka")}
            {searchBox("Szukaj działu, treści lub numeru")}
            {!query && (
              <Btn
                title="Wszystkie pytania"
                onPress={() => start("Wszystkie pytania", all)}
                icon="arrow-right"
              />
            )}
          </View>
        }
        ListFooterComponent={
          <View style={{ gap: 14 }}>
            {!!query && (
              <>
                <T w={2}>Pasujące pytania ({match.length})</T>
                {match.slice(0, 60).map((q, i) => (
                  <Tap
                    key={q.id}
                    onPress={() =>
                      start("Wyniki wyszukiwania", match, i, false)
                    }
                    style={s.card}
                  >
                    <T c={green} size={12}>
                      #{q.id} · {q.topic}
                    </T>
                    <T>{questionText(q, lang)}</T>
                  </Tap>
                ))}
                {match.length > 60 && (
                  <T c={muted}>Doprecyzuj wyszukiwanie, aby zawęzić listę.</T>
                )}
              </>
            )}
            {!full && bankInfo}
          </View>
        }
      />
    );
  }
  async function backup(restore: boolean) {
    if (openBackup.current) return;
    openBackup.current = true;
    setPicking(true);
    backupNote("");
    try {
      if (!restore) {
        backupNote(await db.exportProgress());
        return;
      }
      const saved = await db.importProgress(bank);
      if (!saved) return;
      const { bookmarks, exams, attempts, skipped } = saved.data;
      Alert.alert(
        tr("Przywrócić kopię?"),
        tr("Zastąpisz obecne postępy. Zakładki · ") +
          bookmarks.length +
          tr("   Próby · ") +
          attempts.length +
          tr("   Egzaminy · ") +
          exams.length +
          (skipped
            ? tr("\nPominięte wpisy z innej wersji bazy · ") + skipped
            : ""),
        [
          { text: tr("Anuluj"), style: "cancel" },
          {
            text: tr("Przywróć"),
            onPress: () => {
              try {
                saved.apply();
                refresh(db.stats());
                backupNote("Przywrócono postępy.");
              } catch {
                backupNote("Nie udało się przywrócić kopii.");
              }
            },
          },
        ],
      );
    } catch {
      backupNote(
        restore
          ? "Nie można odczytać kopii lub brak zgodnych wpisów. Postępy są bez zmian."
          : "Nie udało się zapisać kopii. Sprawdź wolne miejsce.",
      );
    } finally {
      setPicking(false);
      openBackup.current = false;
    }
  }
  function settingsPage(){
    const en=lang==="en";
    const row=(target:Page,icon:Icon,name:string,subtitle:string)=>(
      <Tap style={[s.row,{paddingVertical:12}]} onPress={()=>go(target)}>
        <View style={[s.center,{width:40,height:40,borderRadius:14,backgroundColor:tinted}]}><I n={icon} c={green} size={20}/></View>
        <View style={[s.flex,{gap:3}]}><T w={2} size={16}>{name}</T><T lines={1} c={muted} size={13}>{subtitle}</T></View>
        <I n="chevron-right" c={muted} size={18}/>
      </Tap>);
    return <>
      {heading(settingsLabel)}
      <View style={[s.card,{paddingVertical:6,gap:0}]}>
        {row("Account","user",en?"My account":"Moje konto",cloud.account?.email||(en?"Sign in or create an account":"Zaloguj się lub utwórz konto"))}
        <View style={s.line}/>
        {row("Practice","sliders",en?"Practice and reminders":"Nauka i przypomnienia",en?"Playback, feedback and schedule":"Filmy, dźwięki, wibracje i harmonogram")}
        <View style={s.line}/>
        {row("Baza","database",en?"Question bank and updates":"Baza pytań i aktualizacje",running?progress:app?"Drive Ready "+app.version:all.length+" / "+bank.questions.length+(en?" questions offline":" pytań offline"))}
        <View style={s.line}/>
        {row("About","shield",en?"Data and privacy":"Dane i prywatność",en?"Backups, privacy policy and sources":"Kopie postępów, polityka i źródła")}
      </View>
        <View style={s.card}>
          <T w={2}>{lang === "en" ? "Language" : "Język aplikacji"}</T>
          <View style={s.row}>
            {(["pl", "en"] as const).map((v) => (
              <Tap
                key={v}
                onPress={() => {changeLanguage(v);cloud.editOptions({en:v==="en"})}}
                style={[
                  s.flex,
                  s.center,
                  {
                    backgroundColor: lang === v ? accent : mutedFill,
                    paddingVertical: 12,
                    borderRadius: 12,
                  },
                ]}
              >
                <T w={2} c={lang === v ? onAccent : ink}>
                  {v === "pl" ? "Polski" : "English"}
                </T>
              </Tap>
            ))}
          </View>
        </View>
        <View style={s.card}>
          <View style={s.row}>
            <I
              n={mode === "cute" ? "heart" : dark ? "moon" : "sun"}
              size={18}
            />
            <T w={2}>Motyw aplikacji</T>
          </View>
          <View style={[s.row, { gap: 6 }]}>
            {(Object.keys(modeNames) as Scheme[]).map((m) => (
              <Tap
                key={m}
                onPress={() => {select(m);cloud.editOptions({theme:m})}}
                style={[
                  s.center,
                  s.flex,
                  {
                    borderRadius: 12,
                    paddingVertical: 11,
                    backgroundColor: mode === m ? accent : mutedFill,
                  },
                ]}
              >
                <T c={mode === m ? onAccent : ink} size={14} w={2}>
                  {modeNames[m]}
                </T>
              </Tap>
            ))}
          </View>
        </View>
      <T c={muted} size={13} style={{textAlign:"center"}}>Drive Ready · {config.expo.version}</T>
      </>
  }
  function bankPage(){return <>
      {appCard}
      {downloadCard}
        <View style={s.card}>
          <View style={s.row}>
            <View style={[s.badge, { backgroundColor: tinted }]}>
              <I n="database" c={green} />
            </View>
            <View style={s.flex}>
              <T w={2} size={18}>
                {full ? "Pełna baza" : "Dostępne pytania"}
              </T>
              <T size={13} c={muted}>
                Kategoria B · język polski
              </T>
            </View>
          </View>
          <T size={26} w={3}>
            {all.length} / {bank.questions.length}
          </T>
          <Bar progress={all.length / bank.questions.length} />
          <T w={0} c={muted}>
            Pytania dostępne bez internetu
          </T>
        </View>
        <View style={s.card}>
          <T w={2} size={17}>
            Aktualność materiałów
          </T>
          <T w={0}>
            Pakiet z {date(bank.created)} ·{" "}
            {bank.tag === "local" ? "zestaw startowy" : bank.tag}
          </T>
          {db.get("checked", 0) ? (
            <>
              <T w={0}>Ostatnia kontrola źródła: {date(source)}</T>
              <T w={0}>
                Sprawdzenie w telefonie:{" "}
                {db.get("checked", 0)
                  ? date(db.get("checked", 0))
                  : "jeszcze nie sprawdzono"}
              </T>
              {Date.now() - Date.parse(source) > 3 * 86400000 && (
                <T c={red}>
                  Nie udało się potwierdzić aktualności źródła w ostatnich
                  dniach.
                </T>
              )}
            </>
          ) : (
            <T w={0} c={muted}>
              Aktualność źródła nie została jeszcze potwierdzona.
            </T>
          )}
          <T w={0} c={muted}>
            Wyjaśnienia offline · {all.filter((q) => q.explanation).length} z{" "}
            {all.length}
          </T>
          <T w={0} c={muted}>
            W nauce zobaczysz je po odpowiedzi, a na egzaminie w omówieniu
            wyniku. Punktacja pochodzi z klucza ministerstwa. Bursztynowa karta
            oznacza zastrzeżenie do pytania lub odpowiedzi.
          </T>
        </View>
      </>}
  function aboutPage(){return (<>
        <View style={s.card}>
          <View style={s.row}>
            <I n="save" size={18} />
            <T w={2}>Kopia postępów</T>
          </View>
          <T w={0} size={14} c={muted}>
            Zapisz zakładki, ostatnie odpowiedzi, błędy i do 20 egzaminów w
            jednym pliku. Filmy i zdjęcia pozostają w aplikacji.
          </T>
          <Btn
            light
            disabled={picking}
            title="Zapisz kopię"
            onPress={() => void backup(false)}
            icon="upload"
          />
          <Btn
            light
            disabled={picking || running || !!cloud.account}
            title="Przywróć z pliku"
            onPress={() => void backup(true)}
            icon="rotate-ccw"
          />
          {cloud.account&&<T size={14} c={muted}>{lang==="en"?"Restore backups in guest mode.":"Kopię przywrócisz w trybie gościa."}</T>}
          {!!backupMessage && (
            <T c={green} size={14}>
              {backupMessage}
            </T>
          )}
        </View>
        <Privacy />
        <Tap
          style={s.card}
          onPress={() =>
            Linking.openURL("https://www.gov.pl/web/infrastruktura/prawo-jazdy")
          }
        >
          <View style={s.between}>
            <T w={2}>Ministerstwo Infrastruktury</T>
            <I n="external-link" size={18} />
          </View>
          <T w={0} size={13} c={muted}>
            Źródło pytań i materiałów. Filmy przekonwertowano do MP4, obrazy do
            JPEG. Podział na tematy i objaśnienia są autorskie. Materiały
            ministerstwa na licencji CC BY 3.0 PL.
          </T>
        </Tap>
        <Tap
          style={s.row}
          onPress={() =>
            Linking.openURL("https://creativecommons.org/licenses/by/3.0/pl/")
          }
        >
          <I n="external-link" c={green} size={16} />
          <T c={green} size={14}>
            Warunki licencji CC BY 3.0 PL
          </T>
        </Tap>
        <T w={0} size={13} c={muted}>
          Drive Ready {config.expo.version} · Niezależna aplikacja edukacyjna.
          Objaśnienia mogą zawierać błędy. W razie wątpliwości omów pytanie z
          instruktorem.
        </T>
      </>
    );
  }
  if (page === "Błędy" || page === "Zapisane") {
    const errors = page === "Błędy",
      list = errors ? (fixedOnly ? open : wrong) : saved;
    return scene(
      page,
      1,
      <View style={s.flex}>
        <Header back={back} title={page + " · " + list.length} />
        <FlatList
          contentContainerStyle={s.pad}
          data={list}
          keyExtractor={(q) => String(q.id)}
          ListHeaderComponent={
            <View style={{ gap: 12 }}>
              {errors && (
                <Tap style={s.row} onPress={() => filter(!fixedOnly)}>
                  <I n={fixedOnly ? "check-square" : "square"} c={green} />
                  <T>Tylko do poprawy ({open.length})</T>
                </Tap>
              )}
              {!!list.length && (
                <Btn
                  title="Rozwiąż ponownie"
                  icon="repeat"
                  onPress={() => start(page, list, 0, false)}
                />
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={s.card}>
              <T w={0}>
                {errors
                  ? "Brak błędów na tej liście."
                  : "Dotknij zakładki przy pytaniu, żeby je tu zapisać."}
              </T>
            </View>
          }
          renderItem={({ item: q, index: i }) => {
            const a = errors
              ? data.errors.get(q.revision)
              : data.last.get(q.revision);
            return (
              <Tap
                style={s.card}
                onPress={() =>
                  a
                    ? quiz({
                        name: page,
                        start: i,
                        list,
                        review: list.map((r) => ({
                          q: r,
                          choice:
                            (errors ? data.errors : data.last).get(r.revision)
                              ?.choice || "",
                        })),
                      })
                    : start(page, list, i, false)
                }
              >
                <View style={s.between}>
                  <T c={green} size={12} style={s.flex}>
                    #{q.id} · {q.topic}
                  </T>
                  <I n="chevron-right" size={16} />
                </View>
                <T lines={3}>{questionText(q, lang)}</T>
                {a && (
                  <T size={13} c={muted}>
                    Zaznaczono: {answerText(a.choice)} · Poprawna:{" "}
                    {answerText(q.key)}
                  </T>
                )}
                {errors && !!data.last.get(q.revision)?.correct && (
                  <T size={13} c={green}>
                    ✓ Poprawione
                  </T>
                )}
              </Tap>
            );
          }}
        />
      </View>,
    );
  }
  if(detail)return scene(page,1,<View style={s.flex}>
   <Header title={detail} back={back}/>
   <PageScroll initialY={0} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.pad,{paddingTop:10}]}>
   {page==="Baza"?bankPage():page==="About"?aboutPage():page==="Practice"?<StudySettings key={preferencesVersion} onChange={cloud.editOptions}/>:<Account c={cloud} hasGuest={!!(resume||data.saved.size||data.last.size||data.exams.length)} online={online}/>}
   </PageScroll>
  </View>);
  const exam = page === "Egzamin";
  return scene(
    exam ? page : "tabs",
    exam ? 1 : 0,
    <View style={s.flex}>
      {exam && <Header title="Egzamin próbny" back={back} />}
      <Scene
        id={page}
        rank={tabs.findIndex(([p]) => p === page)}
        standby={
          readyForStudy && !exam && !studyVisible
            ? { id: "Nauka", rank: 1, children: learn() }
            : undefined
        }
      >
        {studyVisible ? (
          learn()
        ) : (
          <PageScroll
            initialY={offsets.current[page] || 0}
            onScroll={(e) => {
              offsets.current[page] = Math.max(
                0,
                e.nativeEvent.contentOffset.y,
              );
            }}
            contentContainerStyle={[s.pad, { paddingTop: 10 }]}
            keyboardShouldPersistTaps="handled"
          >
            {page === "Start" ? (
              home()
            ) : page === "Settings" ? (
              settingsPage()
            ) : exam ? (
              <>
                <View style={s.card}>
                  <T w={3} size={24}>
                    25 minut · 32 pytania
                  </T>
                  <T c={green} w={2}>
                    Próg zdania 68 / 74 pkt
                  </T>
                  <View style={s.line} />
                  <T w={2}>20 pytań podstawowych</T>
                  <T w={0}>
                    20 s na przeczytanie, 15 s na odpowiedź TAK lub NIE. Film
                    obejrzysz raz. Możesz skrócić czytanie przyciskiem na dole.
                    Po 20 s aplikacja sama przejdzie dalej.
                  </T>
                  <T w={2}>12 pytań specjalistycznych</T>
                  <T w={0}>50 s na przeczytanie i wybór A, B lub C.</T>
                  <T c={muted} size={14}>
                    Po przejściu dalej nie można wrócić. Brak odpowiedzi to 0
                    pkt.
                  </T>
                </View>
                {!full && bankInfo}
                <Btn
                  title="Rozpocznij egzamin"
                  icon="play"
                  onPress={() =>
                    quiz({
                      name: "Egzamin",
                      list: draw(all),
                      start: 0,
                      exam: true,
                    })
                  }
                />
                {history}
              </>
            ) : (
              <>
                {heading("Powtórki")}
                {tiles}
                {history}
              </>
            )}
          </PageScroll>
        )}
      </Scene>
      {!exam && (
        <View
          style={[
            s.row,
            {
              gap: 0,
              paddingVertical: 8,
              backgroundColor: surface,
              borderTopColor: soft,
              borderTopWidth: 1,
            },
          ]}
        >
          {tabs.map(([p, n]) => (
            <Tap
              key={p}
              style={[s.flex, s.center, { gap: 4 }]}
              onPress={() => go(p)}
            >
              <View
                style={[
                  s.center,
                  {
                    width: 52,
                    height: 31,
                    borderRadius: 15,
                    backgroundColor: p === page ? tinted : "transparent",
                  },
                ]}
              >
                {p === page ? (
                  <Reveal pop>
                    <I n={n} size={20} c={green} />
                  </Reveal>
                ) : (
                  <I n={n} size={20} c={muted} />
                )}
              </View>
              <T
                size={12}
                c={p === page ? green : muted}
                w={p === page ? 2 : 1}
              >
                {p==="Settings"?settingsLabel:p}
              </T>
            </Tap>
          ))}
        </View>
      )}
    </View>,
  );
}
