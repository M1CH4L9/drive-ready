import { createContext, useContext } from "react";
import { StyleSheet } from "react-native";

export type Scheme = "dark" | "light" | "cute" | "system";
export const modeNames: Record<Scheme, string> = {
  dark: "Ciemny",
  light: "Jasny",
  cute: "Cute",
  system: "System",
};
function palette(dark: boolean, cute = false) {
  const base = cute
    ? {
        bg: "#FFF4F8",
        surface: "#FFFCFE",
        ink: "#40243E",
        muted: "#75546F",
        soft: "#F1DAE9",
        green: "#146A58",
        red: "#B12849",
        blue: "#68459C",
        accent: "#A02B66",
        onAccent: "#FFFFFF",
        panel: "#57345C",
        tinted: "#DDF7EA",
        danger: "#FFE1E7",
        info: "#F0E7FF",
        warm: "#FFF0D7",
        amber: "#83490E",
        mutedFill: "#F6E3F0",
        sky: "#FADDEC",
        track: "#EDD9EA",
        selected: "#EDE2FF",
        media: "#45273E",
      }
    : dark
      ? {
          bg: "#0D1219",
          surface: "#171F2A",
          ink: "#F2F6FB",
          muted: "#A6B6C7",
          soft: "#2A3644",
          green: "#86E5BD",
          red: "#FF9697",
          blue: "#A7C6FF",
          accent: "#9AEBCA",
          onAccent: "#0D2C29",
          panel: "#203649",
          tinted: "#1D3935",
          danger: "#40272F",
          info: "#202F46",
          warm: "#392E22",
          amber: "#F7CF89",
          mutedFill: "#263340",
          sky: "#193345",
          track: "#32404D",
          selected: "#243D58",
          media: "#070B12",
        }
      : {
          bg: "#F6F8F9",
          surface: "#FFFFFF",
          ink: "#102D41",
          muted: "#566C7C",
          soft: "#E6ECEE",
          green: "#08745D",
          red: "#B03335",
          blue: "#315BAB",
          accent: "#102D41",
          onAccent: "#FFFFFF",
          panel: "#102D41",
          tinted: "#E0F4EB",
          danger: "#FCE6E6",
          info: "#E6EEFF",
          warm: "#FFF2D7",
          amber: "#78562D",
          mutedFill: "#DFE9ED",
          sky: "#D6F1F1",
          track: "#DFE8E9",
          selected: "#DFEBFA",
          media: "#102D41",
        };
  const { bg, surface, soft } = base;
  const s = StyleSheet.create({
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
      backgroundColor: surface,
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

  return { ...base, dark, cute, s, mint: cute ? "#FFBAD8" : "#A4F0C9" };
}
export const themes = {
  dark: palette(true),
  light: palette(false),
  cute: palette(false, true),
};
export const Theme = createContext(themes.dark);
export function useTheme() {
  return useContext(Theme);
}
