import { questionText, explanation, useLanguage } from "./language";
import { Scene, Reveal, useReducedMotion, useLeaving } from "./Motion";
import { QuestionRail } from "./QuestionRail";
import { preferences, feedback } from "./Settings";
import { shouldAdvance } from "./study";
import { useTheme } from "./theme";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  ScrollView,
  Image,
  Modal,
  Pressable,
  Linking,
  Alert,
  FlatList,
  TextInput,
  AppState,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { useEventListener } from "expo";
import {
  Question,
  Picked,
  labels,
  clock,
  score,
  passed,
  answerText,
  examSeconds,
} from "./model";
import { SafeAreaView } from "react-native-safe-area-context";
import { remember, saveExam, uri, set } from "./data";
import { T, I, Bar, Btn, Tap, Header } from "./ui";

export type Session = {
  list: Question[];
  name: string;
  start: number;
  exam?: boolean;
  review?: Picked[];
  resume?: boolean;
};
type Props = {
  session: Session;
  exit: () => void;
  lastAttempts: Map<string, { correct: number }>;
  saved: Set<number>;
  bookmark: (id: number) => void;
  finish: (a: Picked[]) => void;
};
function StudyMovie({
  q,
  fail,
  autoplay,
}: {
  q: Question;
  fail: () => void;
  autoplay: boolean;
}) {
  const [started, start] = useState(autoplay);
  const { s, mint } = useTheme();
  if (started) return <Movie study q={q} ended={() => {}} fail={fail} />;
  return (
    <Tap
      label="Odtwórz film"
      style={[s.flex, s.center]}
      onPress={() => start(true)}
    >
      <I n="play-circle" size={54} c={mint} />
    </Tap>
  );
}
function Movie({
  q,
  study,
  ended,
  fail,
}: {
  q: Question;
  study: boolean;
  ended: () => void;
  fail: () => void;
}) {
  const { s } = useTheme();
  const [state, change] = useState<"playing" | "paused" | "ended">("playing");
  const { tr } = useLanguage();
  const player = useVideoPlayer(uri(q), (p) => {
    p.play();
  });
  const leaving = useLeaving();
  useEffect(() => {
    if (leaving) player.pause();
  }, [leaving, player]);
  useEventListener(player, "playToEnd", () => {
    if (!leaving) {
      if (study) change("ended");
      else ended();
    }
  });
  useEventListener(player, "statusChange", (e) => {
    if (!leaving && e.status === "error") fail();
  });
  return (
    <View style={s.flex}>
      <VideoView
        surfaceType="textureView"
        style={s.flex}
        nativeControls={false}
        fullscreenOptions={{ enable: false }}
        contentFit="contain"
        player={player}
      />
      {study && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            state === "playing"
              ? tr("Wstrzymaj film")
              : state === "ended"
                ? tr("Powtórz film")
                : tr("Wznów film")
          }
          style={[
            s.center,
            { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
          ]}
          onPress={() => {
            if (state === "playing") {
              player.pause();
              change("paused");
            } else {
              if (state === "ended") player.replay();
              else player.play();
              change("playing");
            }
          }}
        >
          {state !== "playing" && (
            <View
              style={[
                s.center,
                {
                  backgroundColor: "#06101B99",
                  width: 62,
                  height: 62,
                  borderRadius: 31,
                },
              ]}
            >
              <I
                n={state === "ended" ? "rotate-ccw" : "play"}
                size={30}
                c="white"
              />
            </View>
          )}
        </Pressable>
      )}
    </View>
  );
}
function Explanation({ q, onExpand }: { q: Question; onExpand: () => void }) {
  const { s, soft, muted, tinted, green, warm, amber } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const { lang, tr } = useLanguage();
  const en = lang === "en" ? explanation(q) : null;
  const [alternate, toggle] = useState(false);
  const note = q.explanation;
  if (!note)
    return (
      <T c={muted}>Wyjaśnienie do tej wersji pytania jest w przygotowaniu.</T>
    );
  const highlight = note.caution ? amber : green;
  const legal = /\b(art\.|Kodeks|Warunki techniczne pojazdów)|§/.test(
    note.source,
  );
  const label = legal
    ? "Podstawa prawna"
    : note.source.includes("Wytyczne")
      ? "Wytyczne"
      : /^(Pacjent\.gov\.pl|St John Ambulance|Ministerstwo|Państwowa|FDA|PKP|NHTSA|Michelin|Bosch|The Highway Code)/.test(
            note.source,
          )
        ? "Źródło"
        : "Zakres tematyczny";
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: note.caution ? warm : tinted,
          borderColor: soft,
          paddingBottom: 8,
        },
      ]}
    >
      <View style={s.row}>
        <I
          n={note.caution ? "alert-triangle" : "book-open"}
          size={18}
          c={highlight}
        />
        <T w={2} c={highlight} style={s.flex}>
          {note.caution
            ? "Ważne zastrzeżenie"
            : "Dlaczego „" + answerText(q.key) + "”?"}
        </T>
      </View>
      <T w={0} style={{ lineHeight: 22 }}>
        {en && !alternate ? en : note.body}
      </T>
      {en && (
        <Tap onPress={() => toggle(!alternate)} style={{ paddingVertical: 9 }}>
          <T w={2} c={highlight}>
            {alternate ? "Show English" : "Polish original"}
          </T>
        </Tap>
      )}
      <Tap
        label={tr(expanded ? "Zwiń " : "Rozwiń ") + tr(label).toLowerCase()}
        onPress={() => {
          if (!expanded) onExpand();
          setExpanded((v) => !v);
        }}
        style={[
          s.between,
          { minHeight: 44, borderTopColor: soft, borderTopWidth: 1 },
        ]}
      >
        <T c={highlight} size={14}>
          {label}
        </T>
        <I
          n={expanded ? "chevron-up" : "chevron-down"}
          c={highlight}
          size={18}
        />
      </Tap>
      {expanded && (
        <Reveal>
          <T w={0} size={14}>
            {note.source}
          </T>
          <T c={muted} size={12} style={{ marginTop: 8, marginBottom: 8 }}>
            Opracowano {note.date.split("-").reverse().join(".")}
          </T>
        </Reveal>
      )}
    </View>
  );
}
type Phase = "read" | "movie" | "answer";
export function Quiz({
  session,
  exit,
  saved,
  bookmark,
  finish,
  lastAttempts,
}: Props) {
  const {
    s,
    ink,
    muted,
    soft,
    green,
    red,
    surface,
    amber,
    warm,
    selected,
    tinted,
    danger,
    media,
    mint,
    dark,
  } = useTheme();
  const { exam, list, review, name } = session;
  const [options] = useState(preferences);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelAdvance = React.useCallback(() => {
    if (advance.current !== null) clearTimeout(advance.current);
    advance.current = null;
  }, []);
  const [i, index] = useState(session.start);
  const q = list[i],
    movie = q.file.endsWith(".mp4");
  const [choice, choose] = useState("");
  const [picker, showPicker] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [marks, setMarks] = useState<Map<string, boolean>>(() => {
    if (exam) return new Map();
    if (review)
      return new Map(
        review.map(({ q, choice }) => [q.revision, choice === q.key]),
      );
    return new Map(
      Array.from(lastAttempts, ([revision, a]) => [revision, !!a.correct]),
    );
  });
  // Scene keeps the outgoing question mounted during transitions. Its unmount must
  // not clear the new question's scroll target.
  const content = React.useMemo(
    () => React.createRef<ScrollView>(),
    [q.revision],
  );
  const revealFor = useRef<string | null>(null);
  const sessionChoices = useRef(new Map<string, string>());
  const { lang, tr } = useLanguage();
  const reduced = useReducedMotion();
  const leaving = useLeaving();
  const jump = React.useCallback(
    (n: number) => {
      cancelAdvance();
      if (exam || n === i || n < 0 || n >= list.length) return;
      const item = list[n];
      revealFor.current = null;
      choose(sessionChoices.current.get(item.revision) ?? "");
      fail(false);
      index(n);
      if (session.resume) set("resume", { name, id: item.id });
    },
    [exam, i, list, session.resume, name, cancelAdvance],
  );
  useEffect(() => {
    if (leaving || exam || review || !options.autoNext) return;
    const sub = AppState.addEventListener("change", cancelAdvance);
    return () => {
      sub.remove();
      cancelAdvance();
    };
  }, [leaving, exam, review, options.autoNext, cancelAdvance]);
  const [zoom, setZoom] = useState(false);
  const [failed, fail] = useState(false);
  const [phase, stage] = useState<Phase>(
    exam && !q.options.length ? "read" : "answer",
  );
  const started = useRef(Date.now()),
    deadline = useRef(started.current + (q.options.length ? 50000 : 20000));
  const [now, tick] = useState(started.current);
  const answers = useRef<Picked[]>([]),
    lock = useRef(false);
  const marked = review ? review[i].choice : choice;
  const reveal = !!review || (!exam && !!choice);
  const last = i === list.length - 1;
  function readDone() {
    if (phase !== "read") return;
    deadline.current = Date.now() + 15000;
    stage(movie ? "movie" : "answer");
    tick(Date.now());
  }
  function go(end = false) {
    if (lock.current) return;
    lock.current = true;
    if (exam) {
      answers.current.push({ q, choice });
      if (last || end) {
        const result = answers.current.concat(
          list.slice(i + 1).map((next) => ({ q: next, choice: "" })),
        );
        saveExam(result, score(result));
        finish(result);
        return;
      }
    }
    if (last) {
      if (session.resume) set("resume", null);
      exit();
      return;
    }
    if (!exam) {
      jump(i + 1);
      return;
    }
    const next = list[i + 1];
    choose("");
    index(i + 1);
    fail(false);
    stage(exam && !next.options.length ? "read" : "answer");
    deadline.current = Date.now() + (next.options.length ? 50000 : 20000);
    tick(Date.now());
  }
  useEffect(() => {
    lock.current = false;
  }, [i]);
  useEffect(() => {
    if (leaving || !exam) return;
    // Schedule only visible clock changes and deadlines.
    const nextTick = (end: number) => 1 + (Math.max(0, end - now - 1) % 1000);
    const delay = Math.min(
      nextTick(started.current + examSeconds * 1000),
      phase === "movie" ? 1000 : nextTick(deadline.current),
    );
    const id = setTimeout(
      () => tick(Date.now()),
      Math.max(1, now + delay - Date.now()),
    );
    return () => clearTimeout(id);
  }, [exam, leaving, now, phase]);
  const total = Math.max(
    0,
    Math.ceil((started.current + examSeconds * 1000 - now) / 1000),
  );
  const left = Math.max(0, Math.ceil((deadline.current - now) / 1000));
  useEffect(() => {
    if (leaving || !exam || failed) return;
    if (!total) go(true);
    else if (!left && phase === "read") readDone();
    else if (!left && phase === "answer") go();
  }, [now, phase, leaving]);
  function pick(v: string) {
    if (reveal || phase !== "answer" || failed) return;
    if (
      exam &&
      (Date.now() >= deadline.current ||
        Date.now() >= started.current + examSeconds * 1000)
    )
      return;
    if (!exam) {
      if (sessionChoices.current.has(q.revision)) return;
      remember(q, v);
      feedback(options, v === q.key);
      if (
        !last &&
        !leaving &&
        shouldAdvance(options, v === q.key, !!q.explanation?.caution)
      ) {
        advance.current = setTimeout(() => jump(i + 1), 1600);
      }
      revealFor.current = q.revision;
      sessionChoices.current.set(q.revision, v);
      setMarks((old) => new Map(old).set(q.revision, v === q.key));
    }
    choose(v);
  }
  return (
    <View style={s.flex} onTouchStart={cancelAdvance}>
      <Header
        title={exam ? "Egzamin próbny" : name}
        back={exit}
        right={
          !q.archived && (
            <Tap
              label={saved.has(q.id) ? "Usuń z zapisanych" : "Zapisz pytanie"}
              onPress={() => bookmark(q.id)}
              style={[
                s.badge,
                { backgroundColor: saved.has(q.id) ? tinted : surface },
              ]}
            >
              <Reveal pop key={String(saved.has(q.id))}>
                <I n="bookmark" c={saved.has(q.id) ? green : ink} />
              </Reveal>
            </Tap>
          )
        }
      />
      <View style={{ paddingHorizontal: 20, paddingBottom: exam ? 10 : 4 }}>
        <View style={s.between}>
          {exam ? (
            <T size={13} c={muted}>
              Pytanie {i + 1} z {list.length} · {q.points}{" "}
              {lang === "en" && q.points === 1 ? "pt" : "pkt"}
            </T>
          ) : (
            <Tap
              label="Wybierz pytanie z listy"
              style={[s.row, { gap: 6, paddingVertical: 6 }]}
              onPress={() => {
                setPhrase("");
                showPicker(true);
              }}
            >
              <I n="list" c={green} size={17} />
              <T size={14} c={green}>
                Pytanie {i + 1} z {list.length}
              </T>
              <I n="chevron-down" c={green} size={15} />
            </Tap>
          )}
          {exam ? (
            <T w={2}>{clock(total)}</T>
          ) : (
            <T size={13} c={muted}>
              {q.points} {lang === "en" && q.points === 1 ? "pt" : "pkt"} · #
              {q.id}
            </T>
          )}
        </View>
      </View>
      {!exam && (
        <QuestionRail list={list} index={i} marks={marks} jump={jump} />
      )}
      <Scene id={q.revision} rank={i}>
        <ScrollView
          ref={content}
          contentContainerStyle={[s.pad, { gap: 12 }]}
          onContentSizeChange={() => {
            if (reveal && revealFor.current === q.revision) {
              revealFor.current = null;
              content.current?.scrollToEnd({ animated: !reduced });
            }
          }}
        >
          {exam && <Bar progress={(i + 1) / list.length} />}
          {exam && (
            <View style={s.between}>
              <T size={14}>
                {phase === "read"
                  ? movie
                    ? "Film za"
                    : q.file
                      ? "Zdjęcie za"
                      : "Czas na czytanie"
                  : phase === "movie"
                    ? "Obejrzyj film"
                    : "Wybierz odpowiedź"}
              </T>
              <T c={left < 6 && phase !== "movie" ? red : green} w={2}>
                {phase === "movie" ? "▶" : left + " s"}
              </T>
            </View>
          )}
          {!!q.file && (
            <View
              style={{
                aspectRatio: 16 / 9,
                backgroundColor: media,
                borderRadius: 17,
                overflow: "hidden",
              }}
            >
              {failed ? (
                <View style={[s.flex, s.center]}>
                  <T c="white">Nie można odtworzyć materiału.</T>
                </View>
              ) : phase === "read" ? (
                <Tap style={[s.flex, s.center, { gap: 8 }]} onPress={readDone}>
                  <I n={movie ? "play-circle" : "image"} size={34} c={mint} />
                  <T c="white">Pokaż {movie ? "film" : "zdjęcie"}</T>
                </Tap>
              ) : movie && !exam ? (
                <StudyMovie
                  q={q}
                  autoplay={!review && options.autoplay}
                  fail={() => fail(true)}
                />
              ) : movie ? (
                <Movie
                  key={q.file}
                  q={q}
                  study={!exam}
                  ended={() => {
                    if (phase === "movie") {
                      deadline.current = Date.now() + 15000;
                      tick(Date.now());
                      stage("answer");
                    }
                  }}
                  fail={() => fail(true)}
                />
              ) : (
                <Pressable
                  disabled={exam}
                  accessibilityLabel={tr("Powiększ zdjęcie")}
                  style={s.flex}
                  onPress={() => setZoom(true)}
                >
                  <Image
                    resizeMode="contain"
                    source={{ uri: uri(q) }}
                    style={s.flex}
                    onError={() => fail(true)}
                  />
                  {!exam && (
                    <View
                      style={[
                        s.center,
                        {
                          position: "absolute",
                          right: 8,
                          bottom: 8,
                          backgroundColor: "#0009",
                          padding: 7,
                          borderRadius: 10,
                        },
                      ]}
                    >
                      <I n="maximize-2" size={15} c="white" />
                    </View>
                  )}
                </Pressable>
              )}
            </View>
          )}
          {q.archived && (
            <T c={red}>
              Wersja archiwalna. Pytanie zmieniono lub wycofano. Widoczny klucz
              dotyczy dawnego egzaminu.
            </T>
          )}
          <T size={18} w={2}>
            {questionText(q, lang)}
          </T>
          <View
            style={{
              gap: 9,
              flexDirection: q.options.length ? "column" : "row",
            }}
          >
            {labels(q).map((v, n) => {
              const correct = reveal && q.key === v,
                bad = reveal && marked === v && !correct,
                chosen = marked === v;
              const caveat = correct && q.explanation?.caution;
              const color = caveat
                ? amber
                : correct
                  ? green
                  : bad
                    ? red
                    : chosen
                      ? ink
                      : soft;
              return (
                <Tap
                  dim={false}
                  key={v}
                  disabled={reveal || phase !== "answer" || failed}
                  onPress={() => pick(v)}
                  style={[
                    s.row,
                    {
                      minHeight: 54,
                      borderWidth: 1.6,
                      borderColor: color,
                      borderRadius: 16,
                      backgroundColor: surface,
                      padding: 12,
                      opacity: phase === "answer" ? 1 : 0.45,
                    },
                    !q.options.length && [s.flex, s.center],
                  ]}
                >
                  {(correct || chosen) && (
                    <Reveal
                      fill={
                        caveat
                          ? warm
                          : correct
                            ? tinted
                            : bad
                              ? danger
                              : selected
                      }
                    />
                  )}
                  {!!q.options.length && (
                    <View
                      style={[
                        s.center,
                        {
                          borderRadius: 9,
                          width: 29,
                          height: 29,
                          backgroundColor: chosen || correct ? color : soft,
                        },
                      ]}
                    >
                      <T
                        w={2}
                        c={
                          chosen || correct ? (dark ? "#102D41" : "white") : ink
                        }
                      >
                        {v}
                      </T>
                    </View>
                  )}
                  <T
                    size={q.options.length ? 15 : 17}
                    style={q.options.length ? s.flex : null}
                    w={chosen || correct ? 2 : 1}
                  >
                    {questionText(q, lang, n) || answerText(v)}
                  </T>
                  {(correct || bad) && (
                    <Reveal pop>
                      <I
                        n={
                          caveat
                            ? "alert-triangle"
                            : correct
                              ? "check-circle"
                              : "x-circle"
                        }
                        c={color}
                        size={20}
                      />
                    </Reveal>
                  )}
                </Tap>
              );
            })}
          </View>
          {reveal && (
            <Reveal>
              <T
                c={
                  q.explanation?.caution
                    ? muted
                    : marked === q.key
                      ? green
                      : red
                }
                w={2}
              >
                {q.explanation?.caution
                  ? "Twój wybór · " +
                    answerText(marked) +
                    "    Klucz · " +
                    answerText(q.key)
                  : marked === q.key
                    ? "Dobra odpowiedź!"
                    : (marked
                        ? "Twoja odpowiedź: " + answerText(marked)
                        : "Brak odpowiedzi") +
                      "  ·  Poprawna: " +
                      answerText(q.key)}
              </T>
              {!exam && !q.archived && (
                <Explanation
                  key={q.revision}
                  q={q}
                  onExpand={() => {
                    cancelAdvance();
                    revealFor.current = q.revision;
                  }}
                />
              )}
              {!exam && !q.archived && (
                <Tap
                  style={[s.row, s.center, { minHeight: 44 }]}
                  onPress={() => {
                    const title = encodeURIComponent(
                      tr("Pytanie #") + q.id + " · " + tr(q.topic),
                    );
                    const body = encodeURIComponent(
                      tr("Wersja pytania ") +
                        q.revision +
                        tr("\n\nCo wymaga sprawdzenia?\n"),
                    );
                    void Linking.openURL(
                      "https://github.com/M1CH4L9/drive-ready/issues/new?title=" +
                        title +
                        "&body=" +
                        body,
                    ).catch(() =>
                      Alert.alert(tr("Nie udało się otworzyć GitHuba.")),
                    );
                  }}
                >
                  <I n="flag" c={muted} size={14} />
                  <T c={muted} size={13}>
                    Zgłoś błąd na GitHubie
                  </T>
                </Tap>
              )}
            </Reveal>
          )}
          {failed && (
            <T c={red}>Wróć do bazy i sprawdź materiały przed kolejną próbą.</T>
          )}
        </ScrollView>
      </Scene>
      <View
        style={{
          padding: 14,
          backgroundColor: surface,
          borderTopColor: soft,
          borderTopWidth: 1,
        }}
      >
        {!exam ? (
          <View style={s.row}>
            <Tap
              label="Poprzednie pytanie"
              disabled={!i}
              onPress={() => jump(i - 1)}
              style={[
                s.center,
                {
                  backgroundColor: soft,
                  width: 54,
                  height: 52,
                  borderRadius: 16,
                },
              ]}
            >
              <I n="arrow-left" />
            </Tap>
            {!review && choice !== "" && (
              <Reveal pop>
                <Tap
                  label="Spróbuj ponownie"
                  onPress={() => {
                    sessionChoices.current.delete(q.revision);
                    choose("");
                  }}
                  style={[
                    s.center,
                    {
                      backgroundColor: soft,
                      width: 50,
                      height: 52,
                      borderRadius: 16,
                    },
                  ]}
                >
                  <I n="rotate-ccw" />
                </Tap>
              </Reveal>
            )}
            <View style={s.flex}>
              <Btn
                title={
                  last ? "Zakończ" : choice || review ? "Następne" : "Dalej"
                }
                icon={last ? "check" : "arrow-right"}
                onPress={() => go()}
              />
            </View>
          </View>
        ) : failed ? (
          <Btn title="Wróć" onPress={exit} />
        ) : phase === "read" ? (
          <Btn
            title={
              movie
                ? "Odtwórz film"
                : q.file
                  ? "Pokaż zdjęcie"
                  : "Przejdź do odpowiedzi"
            }
            onPress={readDone}
            icon={movie ? "play" : q.file ? "image" : "arrow-right"}
          />
        ) : (
          <Btn
            title={
              phase === "movie"
                ? "Trwa film…"
                : last
                  ? exam
                    ? "Zakończ egzamin"
                    : "Zakończ"
                  : "Następne pytanie"
            }
            icon="arrow-right"
            disabled={phase === "movie" || (!exam && !reveal)}
            onPress={() => go()}
          />
        )}
      </View>
      {picker && (
        <Modal
          visible
          onRequestClose={() => showPicker(false)}
          animationType={reduced ? "none" : "slide"}
        >
          <SafeAreaView style={s.page}>
            <Header title="Wybierz pytanie" back={() => showPicker(false)} />
            <TextInput
              value={phrase}
              onChangeText={setPhrase}
              style={[
                s.card,
                {
                  color: ink,
                  fontSize: 16,
                  marginHorizontal: 20,
                  marginBottom: 12,
                },
              ]}
              placeholderTextColor={muted}
              placeholder={tr("Szukaj treści lub numeru")}
            />
            <FlatList
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.pad}
              data={list
                .map((item, n) => ({ item, n }))
                .filter(({ item }) =>
                  (item.id + " " + questionText(item, lang))
                    .toLowerCase()
                    .includes(phrase.toLowerCase().trim()),
                )}
              keyExtractor={(row) => row.item.revision}
              renderItem={({ item: { item, n } }) => {
                const a = marks.get(item.revision);
                return (
                  <Tap
                    style={[s.card, n === i && { borderColor: green }]}
                    onPress={() => {
                      jump(n);
                      showPicker(false);
                    }}
                  >
                    <View style={s.between}>
                      <T size={13} c={muted}>
                        {n + 1}. · #{item.id}
                      </T>
                      {a !== undefined && (
                        <I
                          size={17}
                          n={a ? "check-circle" : "x-circle"}
                          c={a ? green : red}
                        />
                      )}
                    </View>
                    <T lines={3}>{questionText(item, lang)}</T>
                  </Tap>
                );
              }}
              ListEmptyComponent={<T c={muted}>Nie znaleziono pytania.</T>}
            />
          </SafeAreaView>
        </Modal>
      )}
      <Modal
        animationType={reduced ? "none" : "fade"}
        visible={zoom}
        transparent
        onRequestClose={() => setZoom(false)}
      >
        <Pressable
          onPress={() => setZoom(false)}
          style={[s.flex, s.center, { backgroundColor: "#09161FFB" }]}
        >
          <Image
            resizeMode="contain"
            source={{ uri: uri(q) }}
            style={{ width: "100%", height: "82%" }}
          />
          <T c="white">Dotknij, aby zamknąć</T>
        </Pressable>
      </Modal>
    </View>
  );
}
export function Results({
  list,
  back,
  review,
}: {
  list: Picked[];
  back: () => void;
  review: (i: number) => void;
}) {
  const { s, mint, muted, red, green, panel, amber } = useTheme();
  const { lang } = useLanguage();
  const result = score(list);
  return (
    <View style={s.flex}>
      <Header back={back} title="Wynik egzaminu" />
      <ScrollView contentContainerStyle={s.pad}>
        <View style={[s.card, { backgroundColor: panel }]}>
          <T size={18} c={passed(result) ? mint : "#FFD495"} w={2}>
            {passed(result) ? "Egzamin zdany!" : "Jeszcze trochę praktyki"}
          </T>
          <Reveal>
            <T size={34} w={3} c="white">
              {result} / 74 pkt
            </T>
          </Reveal>
          <Bar color={mint} progress={result / 74} />
          <T c="white">
            Próg zdania 68 pkt ·{" "}
            {list.filter((a) => a.q.key === a.choice).length}/32 poprawnych
          </T>
        </View>
        <T size={19} w={2}>
          Omówienie odpowiedzi
        </T>
        {list.map(({ q, choice }, n) => (
          <Tap key={q.id} style={[s.card, s.row]} onPress={() => review(n)}>
            <I
              n={q.key === choice ? "check-circle" : "x-circle"}
              c={q.key === choice ? green : red}
            />
            <View style={s.flex}>
              <T lines={2}>
                {n + 1}. {questionText(q, lang)}
              </T>
              <T size={13} c={muted}>
                {answerText(choice)} · {q.key === choice ? q.points : 0}/
                {q.points} {lang === "en" && q.points === 1 ? "pt" : "pkt"}
              </T>
            </View>
            {q.explanation?.caution && (
              <I n="alert-triangle" c={amber} size={18} />
            )}
            <I n="chevron-right" />
          </Tap>
        ))}
      </ScrollView>
    </View>
  );
}
