import { useReducedMotion, Reveal } from "./Motion";
import React, { useEffect, useRef } from "react";
import { FlatList, View } from "react-native";
import { Question } from "./model";
import { I, Tap, T } from "./ui";
import { useTheme } from "./theme";

const step = 54;
export function QuestionRail({
  list,
  index,
  marks,
  jump,
}: {
  list: Question[];
  index: number;
  marks: Map<string, boolean>;
  jump: (i: number) => void;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<FlatList<Question>>(null);
  const {
    s,
    surface,
    accent,
    ink,
    muted,
    soft,
    green,
    red,
    tinted,
    danger,
    mutedFill,
  } = useTheme();
  useEffect(() => {
    ref.current?.scrollToIndex({
      index,
      animated: !reduced,
      viewPosition: 0.5,
    });
  }, [index, reduced]);
  return (
    <View style={{ marginBottom: 10 }}>
      <FlatList
        horizontal
        ref={ref}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        data={list}
        initialNumToRender={12}
        windowSize={4}
        keyExtractor={(q) => q.revision}
        initialScrollIndex={Math.max(0, index - 2)}
        getItemLayout={(_, n) => ({ length: step, offset: step * n, index: n })}
        renderItem={({ item, index: n }) => {
          const current = n === index,
            mark = marks.get(item.revision);
          const color =
            mark === undefined ? (current ? accent : soft) : mark ? green : red;
          const label =
            mark === undefined
              ? "bez odpowiedzi"
              : mark
                ? "poprawnie"
                : "błędnie";
          return (
            <View style={[s.center, { width: step, height: 55 }]}>
              <Tap
                label={
                  "Pytanie " +
                  (n + 1) +
                  ", " +
                  label +
                  (current ? ", bieżące" : "")
                }
                onPress={() => jump(n)}
                style={[
                  s.center,
                  {
                    width: 48,
                    height: 43,
                    borderRadius: 13,
                    borderColor: color,
                    borderWidth: current ? 2.5 : mark === undefined ? 1 : 1.6,
                    backgroundColor:
                      mark === undefined
                        ? current
                          ? mutedFill
                          : surface
                        : mark
                          ? tinted
                          : danger,
                  },
                ]}
              >
                <T
                  size={n > 998 ? 13 : 15}
                  w={current ? 3 : 2}
                  c={mark === undefined ? (current ? ink : muted) : color}
                >
                  {n + 1}
                </T>
                {mark !== undefined && (
                  <View
                    style={[
                      s.center,
                      {
                        position: "absolute",
                        top: -5,
                        right: -4,
                        width: 15,
                        height: 15,
                        borderRadius: 8,
                        backgroundColor: color,
                      },
                    ]}
                  >
                    <Reveal key={label} pop>
                      <I size={11} n={mark ? "check" : "x"} c={surface} />
                    </Reveal>
                  </View>
                )}
              </Tap>
              {current && (
                <View
                  style={{
                    backgroundColor: accent,
                    height: 3,
                    width: 19,
                    borderRadius: 2,
                    position: "absolute",
                    bottom: 0,
                  }}
                />
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
