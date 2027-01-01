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
        bg: "#190F20",
        surface: "#291C32",
        ink: "#FFF1FA",
        muted: "#D0B5CC",
        soft: "#48314E",
        green: "#8FE2CB",
        red: "#FF999F",
        blue: "#D7B4FF",
        accent: "#FFAFD7",
        onAccent: "#401731",
        panel: "#472747",
        tinted: "#193B37",
        danger: "#492331",
        info: "#382950",
        warm: "#453022",
        amber: "#FFD18D",
        mutedFill: "#412D49",
        sky: "#372240",
        track: "#533959",
        selected: "#513556",
        media: "#100A18",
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
  cute: palette(true, true),
};
export const Theme = createContext(themes.dark);
export function useTheme() {
  return useContext(Theme);
}
