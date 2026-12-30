import React from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Rect, Path, Circle, G } from "react-native-svg";

export const ink = "#102D41",
  muted = "#566C7C",
  soft = "#E6ECEE",
  bg = "#F6F8F9",
  green = "#08745D",
  mint = "#A4F0C9",
  red = "#B03335";
export const fonts = [
  "Inter_400Regular",
  "Inter_600SemiBold",
  "Inter_700Bold",
  "Inter_800ExtraBold",
];
export type Icon = React.ComponentProps<typeof Feather>["name"];
export function I({
  n,
  size = 21,
  c = ink,
}: {
  n: Icon;
  size?: number;
  c?: string;
}) {
  return <Feather name={n} size={size} color={c} />;
}
export function T({
  children,
  size = 15,
  w = 1,
  c = ink,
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
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize: size,
          fontFamily: fonts[w],
          color: c,
          lineHeight: Math.round(1.34 * size),
          letterSpacing: size > 20 ? -0.7 : -0.18,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export const s = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: bg },
  pad: { paddingHorizontal: 20, paddingBottom: 24, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  card: {
    padding: 17,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: soft,
    backgroundColor: "white",
    gap: 10,
  },
  center: { alignItems: "center", justifyContent: "center" },
  tag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  badge: {
    height: 44,
    width: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  tiny: { fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase" },
  line: { height: 1, backgroundColor: soft },
});
export function Tap({
  onPress,
  children,
  style,
  label,
  disabled = false,
}: {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.68 },
        disabled && { opacity: 0.48 },
      ]}
    >
      {children}
    </Pressable>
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
  return (
    <Tap
      disabled={disabled}
      onPress={onPress}
      style={[
        s.row,
        s.center,
        {
          backgroundColor: light ? "#E2EFEC" : ink,
          paddingVertical: 15,
          borderRadius: 16,
          paddingHorizontal: 14,
        },
      ]}
    >
      <T size={16} w={2} c={light ? ink : "white"}>
        {title}
      </T>
      {icon && <I n={icon} c={light ? ink : mint} size={19} />}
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
            backgroundColor: "white",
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
export function Bar({
  progress,
  color = green,
}: {
  progress: number;
  color?: string;
}) {
  return (
    <View
      style={{
        backgroundColor: "#DFE8E9",
        height: 6,
        borderRadius: 4,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          backgroundColor: color,
          width: (100 * Math.min(progress, 1) + "%") as any,
          height: 6,
          borderRadius: 4,
        }}
      />
    </View>
  );
}
export function Logo() {
  return (
    <Svg width={38} height={38} viewBox="0 0 1024 1024">
      <Rect width="1024" height="1024" rx="300" fill={ink} />
      <Path
        fill={mint}
        d="M288 272H505A240 240 0 0 1 505 752H425L465 624H505A112 112 0 0 0 505 400H248Z"
      />
      <Path fill="white" d="M340 465H455L365 752H244Z" />
    </Svg>
  );
}
export function Landscape() {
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
        <Circle cx="288" cy="50" r="26" fill="#FFCD69" />
        <Path
          d="M201 40q4-7 11-6q10-19 26 0q8 0 11 6M299 27q6-10 14-7q13-19 25 0q9 0 11 7"
          fill="#fff"
          opacity=".8"
        />
        <Path
          fill="#9BCBC7"
          d="M156 144L245 74L268 87L319 56L350 70V190H156Z"
        />
        <Path fill="#689F99" d="M200 135L286 80L311 97L350 67V190H200Z" />
        <Path fill="#358875" d="M92 190Q233 86 350 110V190Z" />
        <Path fill="#91CE94" d="M0 190Q196 123 350 121V190Z" />
        <Path
          fill="#F9F4DB"
          d="M259 110Q340 116 262 132Q228 147 386 184V190H146Q158 152 249 127Q321 116 259 110"
        />
        <Path
          fill="#405769"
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
            <Path fill="#145A52" d="M0-51L-10-27H-6L-14-10H14L6-27H10Z" />
            <Path fill="#217360" d="M0-51L-10-27H-6L-14-10H0Z" />
          </G>
        ))}
        <G transform="translate(255 142) rotate(-7)">
          <Rect x="-1" y="12" width="9" height="18" rx="3" fill={ink} />
          <Rect x="40" y="12" width="9" height="18" rx="3" fill={ink} />
          <Path
            d="M-2 23V12L6 0Q24-4 42 0L50 12V23Q50 27 46 27H1Q-2 27-2 23"
            fill="#F07536"
            stroke={ink}
            strokeWidth="1.6"
          />
          <Path fill={ink} d="M4 10L9 2Q24 0 39 2L44 10Z" />
          <Path d="M13 3H27L22 9H8Z" fill="#699598" />
          <Rect y="14" width="12" height="5" rx="2" fill="#AD2E28" />
          <Rect x="36" y="14" width="12" height="5" rx="2" fill="#AD2E28" />
          <Rect x="17" y="19" width="14" height="5" rx="1" fill="#FFF2CC" />
        </G>
      </Svg>
    </View>
  );
}
