import { useLanguage } from "./language";
import React from "react";
import { useReducedMotion } from "./Motion";
import { Animated, Easing } from "react-native";
import {
  View,
  Text,
  Pressable,
  StyleProp,
  ViewStyle,
  TextStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Rect, Path, Circle, G } from "react-native-svg";

import { useTheme } from "./theme";
export const fonts = [
  "Inter_400Regular",
  "Inter_600SemiBold",
  "Inter_700Bold",
  "Inter_800ExtraBold",
];
export type Icon = React.ComponentProps<typeof Feather>["name"];
export function I({ n, size = 21, c }: { n: Icon; size?: number; c?: string }) {
  const { ink } = useTheme();
  return <Feather name={n} size={size} color={c ?? ink} />;
}
export function T({
  children,
  size = 15,
  w = 1,
  c,
  style,
  lines,
}: {
  children: React.ReactNode;
  size?: number;
  w?: number;
  c?: string;
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  const { ink } = useTheme();
  const { tr } = useLanguage();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize: size,
          fontFamily: fonts[w],
          color: c ?? ink,
          lineHeight: Math.round(1.34 * size),
          letterSpacing: size > 20 ? -0.7 : -0.18,
        },
        style,
      ]}
    >
      {React.Children.map(children, (c) => (typeof c === "string" ? tr(c) : c))}
    </Text>
  );
}
const Press = Animated.createAnimatedComponent(Pressable);
export function Tap({
  onPress,
  children,
  style,
  label,
  disabled = false,
  dim = true,
}: {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
  dim?: boolean;
}) {
  const { tr } = useLanguage();
  const reduced = useReducedMotion();
  const [scale] = React.useState(() => new Animated.Value(1));
  function press(down: boolean) {
    if (reduced) return;
    if (down)
      Animated.timing(scale, {
        toValue: 0.965,
        duration: 85,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    else
      Animated.spring(scale, {
        toValue: 1,
        damping: 18,
        stiffness: 360,
        mass: 0.6,
        useNativeDriver: true,
      }).start();
  }
  React.useEffect(() => {
    if (disabled || reduced) scale.setValue(1);
  }, [disabled, reduced, scale]);
  return (
    <Press
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      accessibilityRole="button"
      accessibilityLabel={label && tr(label)}
      disabled={disabled}
      onPress={onPress}
      style={[
        style,
        { transform: [{ scale }] },
        disabled && dim && { opacity: 0.48 },
      ]}
    >
      {children}
    </Press>
  );
}
export function Btn({
  title,
  onPress,
  icon,
  light,
  disabled,
}: {
  title: string;
  onPress: () => void;
  icon?: Icon;
  light?: boolean;
  disabled?: boolean;
}) {
  const { s, accent, onAccent, ink, tinted } = useTheme();
  return (
    <Tap
      disabled={disabled}
      onPress={onPress}
      style={[
        s.row,
        s.center,
        {
          backgroundColor: light ? tinted : accent,
          paddingVertical: 15,
          borderRadius: 16,
          paddingHorizontal: 14,
        },
      ]}
    >
      <T size={16} w={2} c={light ? ink : onAccent}>
        {title}
      </T>
      {icon && <I n={icon} c={light ? ink : onAccent} size={19} />}
    </Tap>
  );
}
export function Header({
  title,
  back,
  right,
}: {
  title: string;
  back: () => void;
  right?: React.ReactNode;
}) {
  const { s, surface, soft } = useTheme();
  return (
    <View style={[s.row, { paddingHorizontal: 16, paddingVertical: 12 }]}>
      <Tap
        label="Wróć"
        style={[
          s.center,
          {
            width: 42,
            height: 42,
            borderRadius: 15,
            backgroundColor: surface,
            borderWidth: 1,
            borderColor: soft,
          },
        ]}
        onPress={back}
      >
        <I n="arrow-left" />
      </Tap>
      <View style={s.flex}>
        <T size={19} w={2} lines={2}>
          {title}
        </T>
      </View>
      {right}
    </View>
  );
}
export function Bar({ progress, color }: { progress: number; color?: string }) {
  const { green, track } = useTheme();
  return (
    <View
      style={{
        backgroundColor: track,
        height: 6,
        borderRadius: 4,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          backgroundColor: color ?? green,
          width: (100 * Math.min(progress, 1) + "%") as any,
          height: 6,
          borderRadius: 4,
        }}
      />
    </View>
  );
}
export function Logo() {
  const { mint, cute } = useTheme();
  return (
    <Svg width={38} height={38} viewBox="0 0 1024 1024">
      <Rect
        width="1024"
        height="1024"
        rx="300"
        fill={cute ? "#57345C" : "#16394C"}
      />
      <Path
        fill={mint}
        d="M288 272H505A240 240 0 0 1 505 752H425L465 624H505A112 112 0 0 0 505 400H248Z"
      />
      <Path fill="white" d="M340 465H455L365 752H244Z" />
    </Svg>
  );
}
export function Landscape() {
  const { dark, cute } = useTheme();
  const ink = "#102D41";
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        right: 0,
        bottom: 0,
        width: 350,
        height: 190,
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 350 190">
        {dark && !cute ? (
          <G>
            <Circle cx="288" cy="50" r="23" fill="#FFEBB9" />
            <Circle cx="298" cy="42" r="21" fill="#193345" />
            {[
              [200, 57],
              [243, 24],
              [260, 58],
              [215, 9],
              [192, 31],
              [328, 15],
              [329, 45],
            ].map(([x, y]) => (
              <Circle key={x} cx={x} cy={y} r={1.4} fill="#C5E8FF" />
            ))}
          </G>
        ) : (
          <G>
            <Circle
              cx="288"
              cy="50"
              r="26"
              fill={cute ? "#FFD1DF" : "#FFCD69"}
            />
            {cute && (
              <G fill="#693754">
                <Path
                  fill="#FFE5F6"
                  d="M215 17l2 6 6 2-6 2-2 6-2-6-6-2 6-2z M328 33l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"
                />
                <Circle cx="280" cy="49" r="2" />
                <Circle cx="296" cy="49" r="2" />
                <Path
                  d="M284 54 Q288 60 292 54"
                  stroke="#693754"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
                <Path
                  d="M240 34 C228 25 238 20 240 25 C244 20 252 25 240 34"
                  fill="#FF91CD"
                />
              </G>
            )}
          </G>
        )}
        <Path
          d="M201 40q4-7 11-6q10-19 26 0q8 0 11 6M299 27q6-10 14-7q13-19 25 0q9 0 11 7"
          fill="#fff"
          opacity={dark ? 0.08 : 0.8}
        />
        <Path
          fill={cute ? "#69457C" : dark ? "#355775" : "#9BCBC7"}
          d="M156 144L245 74L268 87L319 56L350 70V190H156Z"
        />
        <Path
          fill={cute ? "#51345E" : dark ? "#24455B" : "#689F99"}
          d="M200 135L286 80L311 97L350 67V190H200Z"
        />
        <Path
          fill={cute ? "#392542" : dark ? "#225354" : "#358875"}
          d="M92 190Q233 86 350 110V190Z"
        />
        <Path
          fill={cute ? "#925581" : dark ? "#317263" : "#91CE94"}
          d="M0 190Q196 123 350 121V190Z"
        />
        <Path
          fill={cute ? "#B67DA1" : dark ? "#779FA2" : "#F9F4DB"}
          d="M259 110Q340 116 262 132Q228 147 386 184V190H146Q158 152 249 127Q321 116 259 110"
        />
        <Path
          fill={cute ? "#35233E" : dark ? "#24364C" : "#405769"}
          d="M260 110Q338 116 259 131Q215 149 363 190H158Q176 150 251 128Q322 116 260 110"
        />
        <Path
          d="M242 191Q198 154 253 130Q311 117 275 113"
          stroke="#fff"
          strokeWidth="2.2"
          strokeDasharray="9 7"
          fill="none"
        />
        {[
          [334, 130, 1.3],
          [314, 121, 0.85],
          [294, 115, 0.45],
          [219, 137, 0.8],
          [198, 145, 1.05],
          [172, 155, 0.7],
          [149, 175, 1.35],
          [96, 184, 0.8],
        ].map(([x, y, a]) => (
          <G
            key={x}
            transform={"translate(" + x + "," + y + ") scale(" + a + ")"}
          >
            <Rect x="-1.7" y="-16" width="3.4" height="17" fill="#235C53" />
            <Path
              fill={cute ? "#382344" : dark ? "#0D393B" : "#145A52"}
              d="M0-51L-10-27H-6L-14-10H14L6-27H10Z"
            />
            <Path
              fill={cute ? "#593561" : dark ? "#194B4A" : "#217360"}
              d="M0-51L-10-27H-6L-14-10H0Z"
            />
          </G>
        ))}
        <G transform="translate(255 142) rotate(-7)">
          <Rect x="-1" y="12" width="9" height="18" rx="3" fill={ink} />
          <Rect x="40" y="12" width="9" height="18" rx="3" fill={ink} />
          <Path
            d="M-2 23V12L6 0Q24-4 42 0L50 12V23Q50 27 46 27H1Q-2 27-2 23"
            fill={cute ? "#CB3875" : "#F07536"}
            stroke={ink}
            strokeWidth="1.6"
          />
          <Path fill={ink} d="M4 10L9 2Q24 0 39 2L44 10Z" />
          <Path d="M13 3H27L22 9H8Z" fill="#699598" />
          <Rect
            y="14"
            width="12"
            height="5"
            rx="2"
            fill={dark ? "#FFDB88" : "#AD2E28"}
          />
          <Rect
            x="36"
            y="14"
            width="12"
            height="5"
            rx="2"
            fill={dark ? "#FFDB88" : "#AD2E28"}
          />
          <Rect x="17" y="19" width="14" height="5" rx="1" fill="#FFF2CC" />
        </G>
      </Svg>
    </View>
  );
}
