import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
} from "react-native";

const Reduced = createContext(true);
const Leaving = createContext(false);
export const useReducedMotion = () => useContext(Reduced);
export const useLeaving = () => useContext(Leaving);

export function MotionProvider({ children }: React.PropsWithChildren) {
  const [reduced, set] = useState(true);
  useEffect(() => {
    let active = true;
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (active) set(v);
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return <Reduced.Provider value={reduced}>{children}</Reduced.Provider>;
}

const ease = Easing.out(Easing.cubic);
type Frame = {
  retainPrevious?: boolean;
  id: string;
  rank: number;
  children: React.ReactNode;
};

// Preserve scroll position and component state on the outgoing screen until it fades.
export function Scene({
  id,
  rank,
  children,
  retainPrevious,
  standby,
}: Frame & { standby?: Frame }) {
  const reduced = useReducedMotion();
  const leaving = useLeaving();
  const current = { id, rank, children };
  const previous = useRef<Frame>(current);
  // Preserve the actual list under a quiz. Never retain an outgoing player.
  const parked = useRef<Frame | null>(null);
  const [from, setFrom] = useState<Frame | null>(null);
  const switching = previous.current.id !== id;
  const outgoing = switching ? previous.current : from;
  const below = retainPrevious
    ? switching
      ? previous.current
      : parked.current
    : null;
  const reverse = !!outgoing && outgoing.rank > rank;
  const progress = useMemo(
    () => new Animated.Value(previous.current.id === id || reduced ? 1 : 0),
    [id, reduced],
  );
  useLayoutEffect(() => {
    if (previous.current.id !== id) setFrom(reduced ? null : previous.current);
    parked.current = below;
    previous.current = current;
  });
  useLayoutEffect(() => {
    if (!outgoing || reduced) {
      setFrom(null);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: reverse ? 100 : 145,
      easing: ease,
      useNativeDriver: true,
    });
    anim.start(({ finished }) => {
      if (finished) setFrom(null);
    });
    return () => anim.stop();
  }, [progress, reduced, outgoing?.id, reverse]);
  const dir = reverse ? -1 : 1;
  function layer(frame: Frame, old: boolean, hidden = false) {
    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: old ? [0, -12 * dir] : [(reverse ? 10 : 20) * dir, 0],
    });
    const opacity = progress.interpolate({
      inputRange: [0, 0.7, 1],
      outputRange: old ? [1, 0.08, 0] : [0, 0.7, 1],
    });
    return (
      <Animated.View
        key={frame.id}
        renderToHardwareTextureAndroid={
          !!outgoing && !hidden && !reduced && frame.id !== "quiz"
        }
        style={[
          StyleSheet.absoluteFill,
          hidden ? { opacity: 0 } : { opacity, transform: [{ translateX }] },
        ]}
        pointerEvents={old ? "none" : "auto"}
        importantForAccessibility={old ? "no-hide-descendants" : "auto"}
      >
        <Leaving.Provider value={leaving || old}>
          {frame.children}
        </Leaving.Provider>
      </Animated.View>
    );
  }
  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      {[
        ...(outgoing && !reduced
          ? [layer(outgoing, true)]
          : below
            ? [layer(below, true, true)]
            : []),
        // A stable key preserves the study list's native scroll position and mounted cells.
        ...(standby && standby.id !== outgoing?.id && standby.id !== id
          ? [layer(standby, true, true)]
          : []),
        layer(current, false),
      ]}
    </View>
  );
}

export function Reveal({
  children,
  pop = false,
  fill,
}: React.PropsWithChildren<{ pop?: boolean; fill?: string }>) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    const anim = Animated.timing(v, {
      toValue: 1,
      duration: pop ? 225 : 205,
      easing: pop ? Easing.out(Easing.back(1.6)) : ease,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [v, reduced, pop]);
  const travel = v.interpolate({
    inputRange: [0, 1],
    outputRange: pop ? [0.65, 1] : [10, 0],
  });
  return (
    <Animated.View
      style={{
        ...(fill
          ? {
              ...StyleSheet.absoluteFillObject,
              backgroundColor: fill,
              borderRadius: 14,
            }
          : { gap: 10 }),
        opacity: v.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
        transform: fill
          ? []
          : pop
            ? [{ scale: travel }]
            : [{ translateY: travel }],
      }}
    >
      {children}
    </Animated.View>
  );
}
